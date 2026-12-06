---
title: "A /32 nobody authorised and a leaked /24 made 1.1.1.1 vanish from 300 networks"
dek: "A Brazilian network originated 1.1.1.1/32 as its own, and a Tier 1 provider accepted it as a blackhole route. At the same time a small customer network leaked 1.1.1.0/24 upstream. Cloudflare had signed its prefix in RPKI, but signing only helps when the networks in the path check the signature."
belief: "Cloudflare had signed 1.1.1.0/24 in RPKI, so a hijack of its resolver should have been rejected. Multiple networks, including a Tier 1, accepted an RPKI-invalid /32 anyway."
date: 2024-06-27
company: Cloudflare
kind: outage
topics: [bgp, networking, dns, security]
stack: [bgp, rpki, anycast, rtbh]
impact: "Users on over 300 networks in 70 countries could not reach the 1.1.1.1 DNS resolver, or reached it with high latency; under 1% of users in the UK and Germany were affected."
rule: "Signing your routes protects you only on networks that validate them. Reject RPKI-invalid routes and anything longer than a /24 from the default-free zone, and never let a blackhole request through without proof that the requester owns the prefix."
postmortem: https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/
sources: [https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/]
published: 2026-12-06
---

# A /32 nobody authorised and a leaked /24 made 1.1.1.1 vanish from 300 networks

On 27 June 2024, starting at [18:51 UTC](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), some people trying to resolve DNS through Cloudflare's public resolver at 1.1.1.1 got nothing back. Others got answers, but slowly, because their packets were taking a detour through Brazil. Cloudflare counted [over 300 networks in 70 countries](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) from which the resolver was unreachable.

As a share of users the damage was small. Cloudflare puts it at [less than 1% of users in the UK and Germany](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), with some countries seeing no impact at all. Cloudflare says the root cause was [external to Cloudflare](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/). What broke was the Internet's agreement about *where* 1.1.1.1 lives.

Two different BGP failures overlapped. One network announced a more specific route for 1.1.1.1 with itself as the origin, which is a hijack. A second network passed Cloudflare's legitimate route to a provider it should never have gone to, which is a route leak. Cloudflare's [postmortem](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) walks through both, and through why the protections Cloudflare had already put in place didn't save it.

## What happened

All times UTC, from the [postmortem](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/).

- **18:51, 27 June.** ELETRONET S.A. (AS267613) starts announcing 1.1.1.1/32 to its peers, providers and customers, with **its own** AS number as origin.
- **18:52.** Nova Rede de Telecomunicações (AS262504), a customer of AS267613, leaks 1.1.1.0/24 (which it had learned from AS267613) upstream to Peer-1 Global Internet Exchange (AS1031). The AS path is `1031 262504 267613 13335`.
- **18:52.** AS1031 propagates that /24 to Internet Exchange peers and route servers, widening the leak.
- **18:52.** One Tier 1 provider receives 1.1.1.1/32 from AS267613 **as a Remote Triggered Blackhole (RTBH) route** and starts discarding traffic to 1.1.1.1 for all of its customers.
- **20:03.** Cloudflare raises an internal incident for 1.1.1.1 reachability problems from various countries.
- **20:08.** Cloudflare disables a peering location with AS267613 that is receiving traffic for 1.1.1.0/24 and contacts AS267613.
- **20:10.** AS262504 leaks 1.1.1.0/24 again with a new path, `262504 53072 7738 13335`, which AS1031 also redistributes. Traffic on this path does reach Cloudflare, with high latency.
- **20:17.** Cloudflare contacts AS262504 about the leak.
- **21:56.** Cloudflare disables a second peering point with AS267613 that is receiving 1.1.1.0/24 traffic from sources outside Brazil.
- **22:16.** AS262504 leaks the /24 again, pulling some traffic to a Cloudflare peering with AS267613 in São Paulo. The /32 hijack and the blackholing appear resolved.
- **02:28, 28 June.** AS262504 fully resolves the route leak.

Note the gap between the first two entries and the internal incident at 20:03. The postmortem doesn't say how the problem was first noticed, but faster detection is one of the follow-ups below.

## What the engineers believed

Cloudflare had done the thing the industry asks every prefix owner to do. It was [an early adopter of RPKI](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) for route origin validation, and 1.1.1.0/24 was a signed resource. Its Route Origin Authorization says only AS13335 may originate the prefix, and only up to [a maximum prefix length of /24](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/).

The belief that follows is reasonable: if someone else announces 1.1.1.1, or announces something more specific than /24, the route is RPKI-invalid and validating networks will drop it. Cloudflare's own routers did exactly that. Its BGP Monitoring Protocol data shows it received the bogus 1.1.1.1/32 from route servers and [rejected it on import as both RPKI Invalid and DFZ Invalid](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/).

The second belief was about size. The longest IPv4 prefix normally accepted in the default-free zone is a /24, so a /32 for a public address [should not exist in the global routing table](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) at all.

Both protections depend on *other* networks applying them. On 27 June, enough of them didn't.

## What was actually going on

### Why a /32 wins

Routers forward on **longest prefix match**. If a routing table contains both 1.1.1.0/24 (Cloudflare's anycast route) and 1.1.1.1/32, a packet for 1.1.1.1 matches both, and the /32 wins because it is [the most specific route available](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/). It doesn't matter how short or long the AS path is, or what the local preference says. Specificity beats everything.

So any network that accepted AS267613's /32 stopped sending 1.1.1.1 traffic to the nearest Cloudflare data centre and started sending it into AS267613, where the address was terminated somewhere inside the network and [many requests failed at some device](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/). Public route collectors show AS398465 and AS13760 [reporting the /32 from AS267613](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) right as impact began.

The postmortem doesn't say why AS267613 originated the route. It does explain why 1.1.1.1 attracts this sort of accident: the address has a long history of [use by networks in labs or as a testing IP address](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), so it tends to be hijacked or leaked more than other addresses.

### The blackhole that turned a hijack into a wall

The worst part was not ordinary forwarding. One Tier 1 transit provider accepted the /32 as an **RTBH** route. Remote Triggered Blackholing is a DDoS tool: a customer under attack tells its upstream "drop everything for this destination at your edge", and the upstream does. The postmortem calls the filtering on RTBH sessions [loose in nature](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), often relying only on AS-SET objects in Internet Routing Registries.

An AS-SET says which networks sit behind a customer. It says nothing about who has the right to blackhole a given address. Cloudflare's point is blunt: [AS267613 was unauthorized to blackhole 1.1.1.1/32](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), and only Cloudflare should be able to blackhole its own space. Because the Tier 1 obeyed, every network routing to 1.1.1.1 through that provider simply lost it. Cloudflare calls this [a very dangerous](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) form of hijack.

### The leak that was "valid"

The second failure was a route leak, and it slipped past RPKI for a different reason. AS262504's announcement of 1.1.1.0/24 had **AS13335 as origin**, so it was [RPKI Valid](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/). Origin validation checks only the last AS in the path. It cannot tell whether the path itself makes commercial sense.

This path didn't. AS267613 is functionally a peer of Cloudflare, so it should pass Cloudflare's routes only to its own customers. AS262504, a customer of AS267613, was entitled to receive the route but not to [announce it to its upstream AS1031](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/). That makes AS262504 [the leaking network](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/). (Passing a provider's route up to another provider is the "type 1" leak from RFC 7908 that the postmortem uses as its example.)

AS1031 then made it big. Cloudflare says AS1031 appears not to [perform any extensive filtering for customer BGP sessions](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), matching on the adjacent AS and redistributing everything to its peers, route servers and upstreams.

Why would anyone prefer a leaked path over a direct one, when Cloudflare connects to [over 13,000 networks](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/)? Because BGP is a business policy engine. Networks typically give routes learned from paying customers a higher local preference than routes learned from peers, so [a leaked route can beat a direct one](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/).

During most of the incident the leak and the hijack fed each other: leaked paths led traffic towards AS267613, which was [discarding 1.1.1.1/32 traffic](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) somewhere in its network.

```diagram
title: three ways a packet for 1.1.1.1 went wrong
flow: user ISP -> nearest Cloudflare -> answer
flow!: accepts the /32 -> AS267613 -> dropped
flow!: uses the Tier 1 -> RTBH discard -> dropped
flow!: takes leaked /24 -> AS1031 -> slow via São Paulo
note: the /32 was RPKI-invalid; the leaked /24 was RPKI-valid
```

### Why it flickered

Users didn't see a clean outage. Cloudflare's graphs show requests from Germany and the US [landing in Brazilian data centres](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), which normally never happens, in spikes separated by gaps. The gaps are blackholed periods. The spikes are moments when the /32 [flapped inside AS267613](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) and let some traffic through to Cloudflare, with long round trips.

## How they fixed it

Cloudflare could not withdraw someone else's announcement. What it could do was cut the paths that delivered the bad traffic and lean on the networks involved. It disabled peering with AS267613 [in multiple locations](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), at 20:08 and again at 21:56, and contacted both AS267613 and AS262504.

That did not end it. AS262504 kept leaking [a stale path pointing to São Paulo](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), so requests that landed there were served, slowly. The hijack and blackholing appeared resolved by 22:16, and AS262504 fully resolved the leak at 02:28 on 28 June. Cloudflare says it has been working with all the networks named and with [at least one Tier 1 transit provider](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/) that accepted the blackhole route.

## What changed afterwards

Most of Cloudflare's list is aimed at the rest of the Internet, because that's where the failure was. From the [postmortem](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/):

- **Better leak detection.** Cloudflare expanded the data sources for its route leak detection and is adding real-time data, to respond faster next time.
- **Enforce ROV.** RPKI has reached about 50% of prefixes signed by ROA, but signing is only half the job. Cloudflare's line: [we need all networks to do their part](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/), especially large networks with many downstream ASes.
- **Reject anything longer than a /24.** Following MANRS practice and dropping IPv4 prefixes longer than /24 in the default-free zone would by itself have [reduced impact to 1.1.1.1](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/).
- **Authorise blackholes properly.** Creating ROAs for every possible /32 is infeasible and would itself create new risks. Cloudflare points to the expired draft for a **Discard Origin Authorization** object, which would let a prefix owner sign who may request blackholing. Under it, AS267613's request would have been invalid.
- **Validate paths, not just origins.** **ASPA** objects let an AS sign the list of providers allowed to propagate its routes, so AS1031 could have spotted that AS262504 had no business sending it 1.1.1.0/24. Cloudflare admits this is [a long-term effort](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/). RFC 9234's "Only-To-Customer" attribute is another option, pending vendor support.

## The rule

A security control that runs on other people's routers is only as strong as the weakest router on the path. Cloudflare did everything a prefix owner can do, and its own edge rejected the bad route, but the outage happened in networks that did not check. If you operate BGP: enforce route origin validation, drop anything longer than a /24 from the default-free zone, filter customer sessions by what each customer is actually entitled to send, and treat a blackhole request as a privileged action that needs proof of ownership, not just membership in an AS-SET.

For service owners, a second lesson (interpretation, not from the postmortem): a single well-known anycast IP is a single routing identity. Clients that can fall back to a second resolver address announced from a different prefix ride out a hijack of the first.

## Sources

- [Bryton Herdes, Mingwei Zhang and Tanner Ryan, "Cloudflare 1.1.1.1 incident on June 27, 2024", Cloudflare blog, 4 July 2024](https://blog.cloudflare.com/cloudflare-1111-incident-on-june-27-2024/): Cloudflare's official postmortem, with the UTC timeline, route-collector evidence, the hijack and leak analysis, and the remediation proposals (ROV, DOA, ASPA, RFC 9234).
