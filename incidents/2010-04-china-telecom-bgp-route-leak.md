---
title: "A China Telecom network briefly announced tens of thousands of routes it didn't own"
dek: "For about 15 minutes, a China Telecom data-centre network that normally originated about 40 prefixes announced tens of thousands belonging to others, including Dell, CNN and US government networks. BGP had no way to tell the routes were false, and some networks preferred them because the path was shorter."
belief: "Internet routing trusted that networks only announce address space they own. One China Telecom network announced tens of thousands of prefixes it didn't, and some of the Internet believed it."
date: 2010-04-08
published: 2026-12-06
company: China Telecom
kind: outage
topics: [bgp, networking]
stack: [bgp]
duration_min: 15
impact: "AS23724 originated about 37,000 prefixes not assigned to it (later research counted about 50,000), including routes for dell.com, cnn.com and US government networks; part of the Internet's traffic for those prefixes was drawn toward China Telecom."
detected_by: third-party
rule: "Never let a peer or customer announce prefixes you haven't verified they hold. BGP believes what it's told, so the filtering has to happen at the edge."
postmortem: https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/
sources: [https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282, https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/]
---

# A China Telecom network briefly announced tens of thousands of routes it didn't own

On 8 April 2010, many users of the BGP monitoring service BGPmon got an alert: a Chinese network was announcing their address space. The network was AS23724, a data-centre network operated by [China Telecom, China's largest ISP](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282). It normally originates [only about 40 prefixes](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282). For [about 15 minutes](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282) that day, it originated [about 37,000 unique prefixes that are not assigned to them](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282).

Among them were routes for [dell.com, cnn.com, www.amazon.de, www.rapidshare.com and www.geocities.jp](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282). BGPmon found [most of the affected prefixes were from the US and China](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282). A later academic study, summarised by the Citizen Lab, counted [50,000 IP prefixes](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) and noted that some belonged to the [US Department of Defense, Department of Transport and US Patent and Trademark Office](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/). That brought it to the attention of the US government, in [a report by the US-China Economic and Security Review Commission](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/).

Nobody published a postmortem from inside China Telecom. What we have are two outside analyses: BGPmon's same-day write-up and a 2012 measurement study. Neither settles the cause. BGPmon said it did not believe the hijack was intentional and guessed at a configuration issue, ["i.e. fat fingers"](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282), but called that ["just speculation"](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282). The Citizen Lab study says there is [no way to definitively distinguish accidental incidents from those with malicious intent](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) using purely empirical data.

## What happened

From [BGPmon's analysis](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282):

- **17:54:31 UTC.** First anomalous announcement detected. AS23724 starts originating prefixes belonging to other networks, propagated through China Telecom's backbone, AS4134.
- **Over the next minutes.** Networks peering with AS4134 pick up some of these routes and pass them to their customers. BGPmon sees the event from peers in the Netherlands, UK, Russia, Italy, Sweden, the USA, Japan and Brazil. [28% of the RIS collectors](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282) BGPmon uses detect it.
- **18:10:14 UTC.** Last "hijack" announcement detected. Most alerts clear within a few minutes.

The two sources differ on scale: BGPmon counted about 37,000 prefixes, of which only [about 10%](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282) propagated outside China. The Citizen Lab study counted about 50,000. They used different vantage points, and both are measurements from outside.

## What the engineers believed

BGP, the protocol networks use to tell each other which IP addresses they can reach, was built on trust. When a network says "I originate 203.0.113.0/24", its neighbours generally believe it, and pass the route on. The protocol itself has no field proving the announcer owns the address space.

*Background, not from the sources:* the safeguard is supposed to be filtering at the edges: a transit provider should only accept from a customer the prefixes that customer is known to hold. The working assumption across the Internet was that big carriers do this filtering, both inside their own networks and between their networks and their peers.

That assumption is the one this incident tested. A single data-centre network inside China Telecom started announcing a huge number of foreign prefixes, and China Telecom's backbone passed them on to the world.

## What was actually going on

### A leak that looked like a whole routing table

BGPmon's reading was that AS23724 had ["leaked a whole table"](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282). *Background:* every router at a large ISP carries routes to most of the Internet. If a router is misconfigured to re-originate those learned routes as if they were its own, it announces everyone's address space with itself as the origin. That would match what was seen: a network with 40 prefixes suddenly claims tens of thousands, all at once, for a few minutes.

The Citizen Lab analysis tested whether the leaked prefixes looked targeted or random. It found a [disproportionate number of Chinese prefixes](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) and, compared with the global distribution, ["little evidence for attack"](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/). The US had fewer hijacked prefixes than expected, and Asia-Pacific countries more. The study framed this test as asking whether the prefixes were a random subset of the Chinese router's table, which [would support the conclusion that it was an accidental leak](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/).

### Why this wasn't a YouTube-style blackout

Routers prefer the longest matching prefix, so announcing a **more specific** prefix than the real owner's pulls traffic toward you wherever the route is seen. The Citizen Lab notes [this is what happened in the case of Pakistan Telecom when they hijacked YouTube](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) in 2008.

China Telecom's leak was different. The Citizen Lab study found that [subprefix hijacking was extremely rare](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/): excluding Chinese networks, [less than 1%](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) of the hijacked prefixes were longer than prefixes already in the routing table. For the rest, China Telecom's route competed on equal prefix length, so each network chose using its normal BGP rules: business relationships first, then shortest AS path.

That's why the effect was patchy. Networks that saw China Telecom's route as shorter chose it; for [98 percent](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) of cases where a network routed toward China Telecom, its path was shorter than the existing one. Networks with a customer route, or a shorter path, ignored it. The study observed [44 networks](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) routing traffic toward China Telecom, mostly in Europe and Asia-Pacific, including academic networks.

### Interception: traffic went in and came back out

The unusual part of this incident is what happened to the traffic. In most hijacks, traffic sent to the wrong network dies there. Here, the Citizen Lab found that traffic was able to [flow into China Telecom's network and back out to the correct destination](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/). This is called interception, and it's hard to notice because the connection still works; at most it gets slower.

The study notes that interception was [highly unusual and indeed makes this incident appear even more suspicious](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/), so it set out to see how it could have happened, including whether inconsistencies inside China Telecom's network could explain it. Two routing decisions have to occur for a given prefix:

1. Some neighbour of China Telecom chooses the bad route. In the study's example topology, AT&T picks China Telecom's path because it's shorter, [3 hops vs. 4 hops](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/).
2. A **different** neighbour of China Telecom does not. In the example, Level 3 keeps routing to its paying customer Verizon instead of to its peer China Telecom, because ISPs prefer customer routes.

Traffic from AT&T goes into China Telecom. China Telecom forwards it out through Level 3, which still has the correct route, and it arrives. In the traceroutes where interception was observed, [39 percent](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/) involved a neighbour that kept its existing customer path and continued exporting it to China Telecom.

```diagram
title: how traffic was intercepted
flow: AT&T -> China Telecom (shorter path) -> Level 3 -> Verizon
flow!: leaked route -> pulls traffic in -> exits via correct route
note: users saw working connections, maybe slower; the detour was invisible
```

The study also says that the size of China Telecom's network meant it [had the capacity to handle the volume of traffic](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/). *Interpretation:* a small network that leaked this many routes would likely have dropped the traffic and caused a visible outage; a large one could carry it.

## How they fixed it

There's no account of the fix from China Telecom. The announcements stopped by [18:10:14 UTC](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282), and once they were withdrawn, BGP converged back to the legitimate routes. Most BGPmon alerts [typically lasted a few minutes](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282).

## What changed afterwards

The incident's main legacy is in how routing incidents are discussed. The Citizen Lab paper draws two conclusions:

- **Intent can't be proven from routing data.** Empirical analysis can support or refute hypotheses, but [cannot prove the intent behind the incident](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/).
- **More monitoring is needed.** Because conclusions can lead to real-world reactions, the data has to be as complete as possible, which means more BGP monitors and careful statements of what the data can and can't show.

BGPmon noted that this was the second concerning routing incident from China in [2 weeks](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282).

## The rule

BGP will believe almost anything a neighbour tells it. In 2010 the main defence was transit providers filtering what their customers, including other parts of their own company, could announce. When that filter isn't there, one misconfigured router can announce much of the Internet's address space.

Two lessons for anyone running a network, as interpretation. First, filter what you accept from every customer and internal network by the prefixes they actually hold, and set a maximum-prefix limit so a session that suddenly sends 37,000 routes instead of 40 is shut down automatically. Second, if you own address space, monitor how the world sees it. Interception doesn't break your service, so your own uptime checks won't notice. Only an outside view of the routing table will.

## Sources

- [BGPmon, "Chinese ISP hijacked 10% of the Internet", BGPmon.net blog, 8 April 2010 (Internet Archive copy)](https://web.archive.org/web/20101209093933/http://bgpmon.net/blog/?p=282): same-day analysis with prefix counts, timestamps, affected sites, AS path and detection by country.
- [Citizen Lab, "Characterizing Large-scale Routing Anomalies: A Case Study of the China Telecom Incident", December 2012](https://citizenlab.ca/2012/12/characterizing-large-scale-routing-anomalies-a-case-study-of-the-china-telecom-incident/): summary of a peer-reviewed measurement study (PAM 2013) on the geography of the leaked prefixes, subprefix hijacking, path lengths and traffic interception.
