---
title: "A config error sat dormant from June, then withdrew 1.1.1.1 from the whole Internet"
dek: "In June, a change for an unreleased Cloudflare service accidentally linked the 1.1.1.1 resolver's IP prefixes to it. Nothing happened, so nothing alerted. In July, attaching a test location to that service refreshed routing everywhere and shrank 1.1.1.1's footprint to one offline data center."
belief: "The June change touched a service that wasn't live yet, and it changed nothing in production. It had quietly linked 1.1.1.1's addresses to that service, and the next routine edit withdrew them worldwide."
date: 2025-07-14
published: 2026-12-06
company: Cloudflare
kind: outage
topics: [config-change, bgp, dns, deploy]
stack: [anycast, bgp, dns, 1.1.1.1]
duration_min: 62
impact: "Cloudflare's 1.1.1.1 public DNS resolver was unavailable worldwide from 21:52 to 22:54 UTC, affecting the majority of its users, with intermittent degradation for Gateway DNS."
detected_by: alert
rule: "A config change with no visible effect is not proven safe; it may only be waiting. Validate what a change references, not just whether production changed, and roll every routing change out progressively."
postmortem: https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/
sources: [https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/]
---

# A config error sat dormant from June, then withdrew 1.1.1.1 from the whole Internet

On 14 July 2025, Cloudflare's public DNS resolver, 1.1.1.1, disappeared from the Internet. From [21:52 UTC to 22:54 UTC](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/) it was unreachable worldwide. Cloudflare says [the majority of 1.1.1.1 users globally were affected](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/), and for many of them, losing DNS meant [basically all Internet services were unavailable](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/): a browser that can't turn a name into an address can't load anything. Cloudflare's Gateway DNS was intermittently degraded as well.

Cloudflare puts the downtime at [62 minutes](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/) and says the root cause was [an internal configuration error and not the result of an attack or a BGP hijack](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/).

The change that caused it was not made on 14 July. It was made on 6 June, it had no visible effect, and it sat in production until a second, unrelated change brought it into play.

## What happened

All times UTC, from Cloudflare's [postmortem](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/).

- **2025-06-06 17:38. Issue introduced, no impact.** A configuration change for a Data Localization Suite (DLS) service that isn't yet in production accidentally includes a reference to the 1.1.1.1 Resolver service, and through it, the resolver's IP prefixes. Network configuration doesn't change, traffic doesn't change, and no alert fires.
- **2025-07-14 21:48. Impact starts.** Another change to the same DLS service attaches a test location, which isn't live, to the non-production service. The change triggers a global refresh of network configuration. The 1.1.1.1 prefixes start being withdrawn from Cloudflare data centers everywhere.
- **21:52.** DNS traffic to 1.1.1.1 begins dropping globally.
- **21:54.** An unrelated BGP origin hijack of 1.1.1.0/24 becomes visible as Cloudflare's own route disappears.
- **22:01.** Internal alerts fire for the resolver. Incident declared.
- **22:20.** Fix deployed: the previous configuration is reverted, and a manually triggered action to speed up restoration is validated in test locations first.
- **22:54.** Impact ends; resolver traffic returns to normal levels.
- **22:55.** Incident resolved.

## What the engineers believed

The June change was for a service that wasn't in production. It didn't alter routing, so no traffic moved and no dashboard changed. By every signal available, it was a safe change, and a change with no effect looks like a correct one.

The July change looked even safer. It attached a data center location that was itself offline to a service that wasn't live, so internal testing could start. It should have been a no-op for the outside world.

Cloudflare's postmortem gives the reason no alarm went off in June: [because there was no impact, no alerts were fired](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/).

## What was actually going on

### Anycast, and why routing problems are global

Cloudflare publishes most of its services by **anycast**: the same IP prefix is announced over BGP from many data centers, and the Internet routes each user to a nearby one. That gives capacity and performance, but Cloudflare notes the flip side: [problems with the advertisement of this address space can result in a global outage](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). If the announcements stop, nobody can reach the address from anywhere.

### Service topologies

Not every Cloudflare service should be reachable everywhere. The Data Localization Suite lets customers keep traffic within certain regions for compliance. Cloudflare handles that with a **service topology** per service, a statement of [which locations traffic for that service should be routed to](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). A service's IP prefixes are announced only from the locations in its topology.

1.1.1.1's topology was every location; it is a global service.

### How a reference became a withdrawal

In June, the resolver's prefixes were [inadvertently included alongside the prefixes that were intended for the new DLS service](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). The change [did not result in a change of network configuration](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/), so routing for 1.1.1.1 was unaffected, and the error [sat dormant in the production network as the new DLS service was not yet in use](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/).

In July, attaching the offline test location [triggered a refresh of network configuration globally](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). Because of the June error, the 1.1.1.1 addresses were [inadvertently included when we changed how the non-production service was set up](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). In Cloudflare's words, [the service topology for the 1.1.1.1 Resolver's prefixes was reduced from all locations down to a single, offline location](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). That triggered the [global and immediate withdrawal of all 1.1.1.1 prefixes](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/), and 1.1.1.1 fell off the Internet.

```diagram
title: a dormant link, then a refresh
flow: June change -> 1.1.1.1 linked -> no change, no alert
flow!: July test site -> global refresh -> 1 offline location
note: the second change was harmless on its own; the first gave it reach
```

The affected prefixes included [1.1.1.0/24, 1.0.0.0/24 and 2606:4700:4700::/48](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/) among others. UDP, TCP and DNS-over-TLS queries dropped sharply. DNS over HTTPS stayed [relatively stable](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/), because most DoH users reach the resolver through the hostname cloudflare-dns.com, which uses different IP addresses.

### Legacy plus strategic, and no canary

Cloudflare explains why one edit could do this. Service topologies were managed by [a combination of a legacy and a strategic system that are synced](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). The legacy approach hard-codes lists of data center locations against prefixes, which Cloudflare calls error-prone. More importantly, legacy updates [do not follow a progressive deployment methodology](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). Although the release was peer-reviewed by multiple engineers, it [didn't go through a series of canary deployments](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/) before reaching every data center.

The newer system describes topologies without hard-coding IP addresses and allows [a staged deployment model, so changes can propagate slowly with health monitoring](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/). *Interpretation, not Cloudflare's claim:* a canary would likely have withdrawn 1.1.1.1 from a few locations, health checks would have noticed, and the rollout would have stopped.

### A hijack that wasn't the cause

While investigating, Cloudflare saw Tata Communications India (AS4755) [advertising 1.1.1.0/24](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/), which looked like a prefix hijack. Cloudflare is clear that it [was not the cause of the outage](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/): it was an unrelated issue that only became visible once Cloudflare's own route was gone. Cloudflare says it is following up with Tata Communications.

## How they fixed it

At 22:20 Cloudflare reverted to the previous configuration and began re-announcing the withdrawn prefixes almost instantly. That brought resolver traffic back to [roughly 77%](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/) of pre-incident levels. The remainder took longer: while the prefixes were withdrawn, [approximately 23% of the fleet of edge servers](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/) had been automatically reconfigured to remove the IP bindings they needed. Re-adding them goes through change management, which deliberately rolls out over hours. Given the severity, Cloudflare accelerated that rollout after validating it in test locations, and traffic was back to normal at 22:54.

One detail on recovery: when the fix landed at 22:20, a [large spike in traffic](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/) appeared from clients retrying their queries, then dropped off again until routing was restored everywhere.

## What changed afterwards

From the [postmortem](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/):

- **Staged addressing deployments.** Deprecate the legacy components that don't support gradual rollout, so address changes go through progressive, health-mediated deployment with earlier detection and rollback.
- **Accelerated deprecation of legacy systems.** Stop running two systems that must be updated together, and raise the bar for documentation and test coverage.

## The rule

A config change that changes nothing in production hasn't been tested, only deferred. The question to ask of a change is what it now references and what would happen when that reference is exercised, not just whether traffic moved. Here, "this service's topology now includes 1.1.1.1's prefixes" was a visible fact in June, waiting for someone to check it.

And anything that controls routing for anycast addresses needs a progressive rollout, because there is no partial failure: when announcements are withdrawn, the address disappears everywhere at once. Peer review checks intent. A canary checks what actually happens.

## Sources

- [Cloudflare, "Cloudflare 1.1.1.1 Incident on July 14, 2025"](https://blog.cloudflare.com/cloudflare-1-1-1-1-incident-on-july-14-2025/): Cloudflare's official postmortem, covering anycast and service topologies, the June and July changes, the incident timeline, affected prefixes, the unrelated 1.1.1.0/24 hijack, recovery and remediation.
