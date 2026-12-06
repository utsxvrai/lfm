---
title: "A BGP hijack of Route 53's addresses turned DNS into a phishing tool"
dek: "For almost two hours, an ISP in Ohio announced more-specific routes for Amazon's Route 53 DNS servers. Networks that accepted them sent DNS queries to an impostor server that answered for one name, myetherwallet.com, and pointed it at a phishing site."
belief: "Resolvers assumed a query sent to Route 53's addresses reached Amazon. The attacker never hacked Amazon; they made part of the internet route those addresses to a different machine."
date: 2018-04-24
published: 2026-12-06
company: Amazon
kind: security-breach
topics: [bgp, dns, security]
stack: [route-53, bgp, dns, tls]
impact: "Resolvers that accepted the hijacked routes returned attacker-controlled IPs for myetherwallet.com, and users who clicked past a certificate warning had cryptocurrency stolen; The Register put the theft at approximately $150,000."
rule: "Routing is part of your trust chain. Sign DNS (DNSSEC), enforce valid TLS (HSTS), and publish and validate route origins (RPKI); each layer makes this attack harder, and here none was in the way."
postmortem: https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/
sources: [https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/, https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/, https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/]
---

# A BGP hijack of Route 53's addresses turned DNS into a phishing tool

On the morning of 24 April 2018 (UTC), people who typed myetherwallet.com into a browser, an Ethereum wallet service, sometimes ended up somewhere else. The site that loaded looked like the real one, but it was hosted in Russia and presented a [self-signed TLS certificate](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/). Users who clicked past the warning and logged in had their wallets drained. One victim wrote, as quoted by [The Register](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/): "As soon as I logged in [to myetherwallet.com], there was a countdown for about 10 seconds and a transfer was made".

MyEtherWallet had not been breached. Neither had Amazon. AWS said plainly that [neither AWS nor Amazon Route 53 were hacked or compromised](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/). Instead, AWS said, [an upstream Internet Service Provider (ISP) was compromised by a malicious actor](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/) who used it to announce a subset of Route 53 IP addresses, and peered networks [incorrectly directed a small percentage of traffic for a single customer's domain](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/) to the malicious copy. Amazon was a victim here, not the party that made the mistake; it gave a statement to the press but, as far as we could find, published no postmortem of its own, so this post relies on Cloudflare's and the Internet Society's analyses.

The Register estimated the theft at [approximately $150,000 in Ethereum](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/). The bigger lesson is how many layers of trust the attack went through, and how few of them were checked.

## What happened

Times are UTC.

- **Until 11:04:00.** The Isolario route collectors see Amazon's Route 53 prefixes, `205.251.192.0/23`, `205.251.194.0/23`, `205.251.196.0/23` and `205.251.198.0/23`, [originated from Amazon (AS16509)](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/), as normal.
- **11:05:41.** Isolario records the first malicious, more-specific `/24` announcements, [originated from eNET (AS10297)](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/) via its peer 1&1 Internet (AS8560).
- **11:05:42.** RIPE Stat sees the same, this time [through peer Hurricane Electric (AS6939)](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/). Cloudflare's collectors log the first `/24` announcements inside Amazon's ranges at [11:05:42](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/).
- **During the hijack.** The servers now reachable at Route 53's addresses [only responded to queries for myetherwallet.com](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/). Other queries got SERVFAIL.
- **Around 12:55.** RIPE Stat and Isolario see the malicious prefixes [start withdrawing](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/).

Sources disagree slightly on the end. Cloudflare saw the announcements [between approximately 11:05:00 UTC and 12:55:00 UTC](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/); Internet Intelligence (@InternetIntel), in a tweet The Register quoted, said [from 11:05 to 13:03 UTC](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/).

## What the engineers believed

The whole chain rests on a few assumptions most of us never think about:

- If I ask a DNS resolver for `myetherwallet.com`, it will ask the authoritative servers the domain's owner chose, here Route 53.
- A packet sent to a Route 53 IP address reaches Amazon.
- A site that loads at the right name is the right site.

Each assumption was reasonable most of the time, and Amazon's own systems were fine. The weak point was the second one. "A packet to this address reaches its owner" is not something IP guarantees. It's something BGP, the routing protocol between networks, arranges, based on what networks tell each other.

## What was actually going on

### How BGP decides where an address lives

Networks on the internet announce, over BGP, which address ranges (prefixes) they can deliver to. Their neighbours pass those announcements on. Cloudflare's write-up gives the basic rule for how a leaked route wins: to be accepted over a legitimate route, it has to be [a smaller prefix, or have better metrics than a prefix with the same length](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/).

*Background, standard routing behaviour:* routers forward each packet using the longest, most specific matching prefix in their table. Amazon announced `/23`s. The attacker announced `/24`s inside them. For any router that accepted the `/24`, the `/24` matched more specifically and won outright, regardless of path length or how long the legitimate route had been there. That is why more-specific announcements are the standard hijacking tool.

The announcements came from [eNet Inc (AS10297)](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/), which passed them to peers including Hurricane Electric. The Internet Society notes Hurricane Electric's reach: by its own website, [over 20,000 BGP sessions with over 7,000 different networks](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/). The announcements were shared onward, rerouting Route 53 DNS traffic toward [a malicious DNS server hosted in the Equinix Chicago IBX](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/). Equinix said the server was [customer equipment deployed at one of our Chicago IBX data centres](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/), not its own.

### Why it wasn't global

Not every network took the bait. The Internet Society reports that Level3, Cogent and NTT [had prefix filters in place](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/). Dyn recorded that [only 15% of their nodes](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/) received the malicious announcements. On the NLNOG RING, 15 new paths for one of the hijacked `/24`s appeared, [12 of them via Hurricane Electric](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/).

Geography followed peering. Cloudflare's own resolver, 1.1.1.1, was affected in [Chicago, Sydney, Melbourne, Perth, Brisbane, Cebu, Bangkok, Auckland, Muscat, Djibouti and Manilla](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/), and worked normally elsewhere. Cloudflare explains that Hurricane Electric has a strong presence in Australia, and Chicago was affected because of direct peering there.

### From routing to DNS to phishing

Hijacking DNS addresses rather than the website's addresses was the clever part. A recursive resolver that needed any Route 53-hosted name would query the authoritative servers that [had been taken over via the BGP leak](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/). For `myetherwallet.com`, the impostor answered with IPs belonging to [a Russian provider (AS48693 and AS41995)](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/). The resolver then cached that answer and handed it to every client that asked.

So, as Cloudflare puts it, [you did not need to accept the hijacked route to be victim of the attack, just use a DNS resolver that had been poisoned](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/).

```diagram
title: how a route leak became stolen wallets
flow: resolver asks Route 53 -> Amazon answers -> real site
flow!: /24 more-specific -> impostor DNS -> poisoned resolver -> phishing site
note: users still had to click past a TLS warning
```

### The last line of defence was a warning dialog

TLS should have stopped it. The phishing server couldn't get a valid certificate for the domain, so it served [a self-signed one](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/). Browsers warned. The attack only worked on users who clicked continue. After that, login cookies or typed credentials went to the attacker, who [used them on the legitimate website to transfer and steal Ethereum](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/).

Cloudflare says it is hard to determine fault and lists the actors involved: the ISP that announced a subnet it didn't own, the transit providers that relayed it unchecked, the lack of protection on DNS resolvers and authoritative servers, the phishing site's hosting in Russia, the website that didn't enforce valid certificates, and the user who clicked through.

## How they fixed it

There was no fix in the usual sense. The announcements were withdrawn at the end of what Cloudflare calls [the two hours leak](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/). Some DNS caches could [still hold the wrong IP addresses for a while](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/). MyEtherWallet told users to check for a valid certificate before using the site, to run an offline copy, and to [use hardware wallets](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/).

## What changed afterwards

The write-ups point at fixes at each layer rather than a single patch:

- **Routing.** Publish route origin information, through IRR records and [RPKI/ROA records](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/), so other networks can reject announcements from the wrong origin. The Internet Society argues the hijack [could have been easily avoided](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/) had the peers that accepted it filtered prefixes.
- **DNS.** With DNSSEC, the impostor's answers [would not have been signed](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/), so a validating resolver would reject them.
- **HTTPS.** With HSTS, the browser [will require a valid certificate all the time](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/): no click-through option.

## The rule

"Our servers weren't compromised" is true and nearly irrelevant if someone else can receive the traffic addressed to them. Any service whose trust ends at "this IP address" is trusting every network on the path. Each layer here had an available integrity check, RPKI for routes, DNSSEC for answers, HSTS for the site, and none of them was in the way. Cloudflare's own conclusion is more modest: [there is no perfect and unique solution](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/), and the more of these protections are in place, the harder the attack gets.

For backend teams (interpretation): if you run anything worth stealing, turn on HSTS so the click-through option doesn't exist, sign your DNS zones, and ask your providers whether they validate route origins. And don't build security on a user correctly reading a certificate warning.

## Sources

- [Louis Poinsignon, "BGP leaks and cryptocurrencies", Cloudflare blog, 24 April 2018](https://blog.cloudflare.com/bgp-leaks-and-crypto-currencies/): technical analysis from Cloudflare's BGP collectors and its affected 1.1.1.1 resolver, including the prefixes, ASNs, DNS behaviour and mitigations.
- [Aftab Siddiqui, "What Happened? The Amazon Route 53 BGP Hijack to Take Over Ethereum Cryptocurrency Wallets", Internet Society, 27 April 2018](https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/): timeline from Isolario and RIPE Stat data, propagation paths, the Equinix statement and which networks filtered.
- [The Register, "AWS DNS network hijack turns MyEtherWallet into ThievesEtherWallet", 24 April 2018](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/): AWS's statement, victim and MyEtherWallet quotes, the Internet Intelligence timing and the theft estimate.
