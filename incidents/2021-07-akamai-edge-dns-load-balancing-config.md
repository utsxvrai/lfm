---
title: "A malformed load-balancing directive made Akamai's DNS answer SERVFAIL for an hour"
dek: "A routine weekly config update for an Akamai load-balancing component had a formatting error. The component safely fell back to a minimal config, but that config had no data for most Enhanced TLS slots, so Akamai's authoritative DNS answered SERVFAIL for them, and customer sites behind Akamai stopped resolving."
belief: "Akamai's load balancer was built to reject a bad config and fall back to a safe minimum. That safe minimum left DNS with nothing to answer."
date: 2021-07-22
published: 2026-12-06
company: Akamai
kind: outage
topics: [config-change, dns, monitoring]
stack: [dns, cdn, tls, load-balancing]
duration_min: 60
impact: "Some customer websites served through Akamai's Secure Edge CDN were unavailable for up to an hour, mostly for connections that had not been established before the incident began."
detected_by: alert
rule: "A safe fallback is only safe if the systems downstream of it can still do their job with what it produces; test the fallback path end to end, and let deployment alerts stop a rollout instead of just recording it."
postmortem: https://seclists.org/nanog/2021/Jul/207
sources: [https://seclists.org/nanog/2021/Jul/207, https://web.archive.org/web/20250815152255/https://www.akamai.com/blog/news/akamai-summarizes-service-disruption-resolved, https://blog.apnic.net/2021/07/27/opinion-why-is-this-unusual/, https://seclists.org/nanog/2021/Jul/208]
---

# A malformed load-balancing directive made Akamai's DNS answer SERVFAIL for an hour

At [15:45 UTC on 22 July 2021](https://web.archive.org/web/20250815152255/https://www.akamai.com/blog/news/akamai-summarizes-service-disruption-resolved), some customer websites behind Akamai's Secure Edge content delivery network stopped resolving and returned DNS errors instead of pages. Akamai's first public note said a software configuration update "triggered a bug" in the Secure Edge CDN's DNS system and that the disruption [lasted up to an hour](https://web.archive.org/web/20250815152255/https://www.akamai.com/blog/news/akamai-summarizes-service-disruption-resolved). It also said, early and plainly, that this [was not a cyberattack](https://web.archive.org/web/20250815152255/https://www.akamai.com/blog/news/akamai-summarizes-service-disruption-resolved).

The outage was short. What made it worth studying was the root-cause note Akamai posted to its status page two days later, which was reproduced in full on the [NANOG mailing list](https://seclists.org/nanog/2021/Jul/207) and on the [APNIC blog](https://blog.apnic.net/2021/07/27/opinion-why-is-this-unusual/), where Geoff Huston called the report "unusual" for how much it said. It describes a safety mechanism working exactly as designed and still taking sites offline.

It came about a month after a separate Akamai incident in June 2021, which APNIC's write-up says [appeared to reach some 500 services](https://blog.apnic.net/2021/07/27/opinion-why-is-this-unusual/), including large banks in Australia and New Zealand. That June incident is a different story and isn't covered here.

## What happened

All times UTC, from Akamai's status updates as reproduced on [NANOG](https://seclists.org/nanog/2021/Jul/207).

- **15:45.** A configuration directive for a load-balancing component inside Akamai's mapping system propagates to the network. Customer sites start failing to resolve. Akamai later said affected sites were [significantly impacted for connections that were not established before the incident began](https://seclists.org/nanog/2021/Jul/207).
- **During the rollout.** Akamai's deployment process ("zoning") raises alerts about the change, but they don't stop it from propagating and don't page the engineers who own the component.
- **Investigation.** The alerts that did reach subject-matter experts were for the Edge DNS system, a consumer of the load-balancing data, not the mapping component that had changed. Later alerts pointed more clearly at mapping.
- **About 16:44.** Akamai identifies a change in a mapping component as the cause and [completes the rollback at 16:44 UTC](https://seclists.org/nanog/2021/Jul/207). The platform stabilises.
- **18:30.** Status update: the disruption [began at 15:45 UTC and lasted for approximately one hour](https://seclists.org/nanog/2021/Jul/207).
- **23 July.** Akamai amends its blog post: the impact was [isolated to a DNS component of Akamai's secure edge content delivery network](https://web.archive.org/web/20250815152255/https://www.akamai.com/blog/news/akamai-summarizes-service-disruption-resolved), not Akamai's DNS service as the post first said.
- **07:35 UTC, 24 July.** Akamai publishes the root cause and corrective actions.

## What the engineers believed

Two beliefs were in play, and both were reasonable.

The first was about the change itself. This wasn't a novel deployment. Akamai says updates to the configuration directive for this load-balancing component [had routinely been made on approximately a weekly basis](https://seclists.org/nanog/2021/Jul/207). This one was [preparation for independent load balancing control of a forthcoming product](https://seclists.org/nanog/2021/Jul/207). A channel that ships every week builds up trust.

The second was about failure handling. The load-balancing component had an input safety check. If it received a configuration it couldn't parse, it wouldn't apply garbage: it would disregard the bad config and fall back to a known minimal one. That's what good defensive code is supposed to do. It's the opposite of the "crash on bad input" failure you read about in other postmortems.

And the rollout had a guard of its own. The zoning process that pushes config changes across the network includes [an alert check for potential issues caused by the configuration changes](https://seclists.org/nanog/2021/Jul/207).

So the mental model was: the change is routine, the component rejects bad input, and the rollout watches for trouble. Each layer existed. None of them stopped the outage.

## What was actually going on

### The fallback was safe for the component, not for its consumers

The directive [included a formatting error](https://seclists.org/nanog/2021/Jul/207). The load-balancing component did what it was built to do: it disregarded the improper configuration and [fell back to a minimal configuration](https://seclists.org/nanog/2021/Jul/207).

The minimal configuration was "VIP-only", and in that state it [did not support load balancing for Enhanced TLS slots greater than 6145](https://seclists.org/nanog/2021/Jul/207). The postmortem doesn't define a "slot" (from context, it appears to identify a block of Enhanced TLS customer configuration), and it says only that "many" slots were affected, not what share.

So the component stayed up and healthy by its own measure. What it stopped producing was the data other systems needed.

### What authoritative DNS does when it has no directive

*Background, standard to how CDNs use DNS:* a site on a CDN usually points its hostname, through a CNAME chain, at a name in the CDN's own zone. The CDN's authoritative name servers answer queries for that zone, and the answer isn't fixed: the mapping system decides, per query, which edge servers a user should reach. If the name server has no instruction for a name, it has nothing to hand back.

For Akamai's Enhanced TLS, that zone is `akamaiedge.net`. With the load-balancing data missing, Akamai's authoritative DNS for `akamaiedge.net` [would not receive any directive for how to respond to DNS queries for many Enhanced TLS slots](https://seclists.org/nanog/2021/Jul/207).

In that situation the name server is designed to [respond with a SERVFAIL when there is no directive](https://seclists.org/nanog/2021/Jul/207). Akamai explains why: during localized failures, [resolvers will retry an alternate authority](https://seclists.org/nanog/2021/Jul/207). A SERVFAIL from one name server is a way of saying "ask someone else", which is a sensible response if the problem is local to that server.

Here the problem wasn't local. The postmortem doesn't spell this out, but since the same config had propagated across the network, the alternate authorities would have had the same missing data and given the same answer. A behaviour designed to route around a single broken server did nothing when they were all broken in the same way.

```diagram
title: how a safe fallback became SERVFAIL
flow: weekly LB config -> format error -> fallback config
flow!: fallback config -> no data slot > 6145 -> DNS SERVFAIL
note: each step was designed behaviour; the combination took sites offline
```

Akamai's note that sites were hit hardest [for connections that were not established before the incident began](https://seclists.org/nanog/2021/Jul/207) fits this mechanism (interpretation): a client with an existing connection, or a cached DNS answer, didn't need a new resolution.

### Why the rollout guard didn't stop it

The zoning process did see a problem: it [did result in alerts during the deployment](https://seclists.org/nanog/2021/Jul/207). But because of how that particular safety check was configured, the alerts [did not prevent the configuration from continuing to propagate, and did not result in escalation to engineering SMEs](https://seclists.org/nanog/2021/Jul/207). The component's input check also [did not automatically roll back the change upon detecting the error](https://seclists.org/nanog/2021/Jul/207).

So the system knew, twice, that something was wrong: once in the rollout and once in the component that rejected the input. Neither signal was wired to stop or undo the change.

### Why diagnosis took most of the hour

Akamai lists four contributing factors. Three are about the alerts:

1. The alerting specific to the load-balancing component didn't block propagation and didn't page its owners.
2. An alert and procedure for widespread SERVFAILs "potentially due to issues with mapping systems" [did not lead to an appropriately urgent and timely response](https://seclists.org/nanog/2021/Jul/207).
3. The alert that did page experts was for a separate component that uses the load-balancing data. It [initially fired for the Edge DNS system rather than the mapping system](https://seclists.org/nanog/2021/Jul/207), which delayed looking at the component that had actually changed.

The fourth is the recursive one. The broken service was the one Akamai's own staff used: the impact to Enhanced TLS [affected Akamai staff access to internal tools and websites](https://seclists.org/nanog/2021/Jul/207), which delayed escalation, troubleshooting, and "especially initiation of the incident process."

## How they fixed it

Once the mapping change was identified, Akamai rolled it back, completing at [16:44 UTC](https://seclists.org/nanog/2021/Jul/207). With the full load-balancing configuration restored, the authoritative servers had directives again for every slot, and [DNS services resumed normal operations](https://seclists.org/nanog/2021/Jul/207). Akamai also immediately [blocked any further changes to the involved configuration channel](https://seclists.org/nanog/2021/Jul/207).

## What changed afterwards

From Akamai's root-cause note as reproduced on [NANOG](https://seclists.org/nanog/2021/Jul/207):

- **Freeze the channel.** Further changes to this configuration channel are blocked until additional safety measures are in place. Related channels were being reviewed and might get the same block.
- **Make zoning checks blocking.** "Validate and strengthen the safety checks for the configuration deployment zoning process."
- **Take SERVFAIL rates seriously.** Increase the sensitivity and priority of alerting for high rates of SERVFAILs.
- **Input checks on mapping components.** Review and improve input safety checks across mapping components.
- **Audit monitoring gaps.** Audit critical systems for gaps in monitoring and alerting and close the unacceptable ones.

On NANOG, Saku Ytti pushed back on corrective actions like these, arguing that many of them read like versions of ["dont make mistakes"](https://seclists.org/nanog/2021/Jul/208) and asking whether fully independent A and B sides, with clients failing over between them, would be more robust than trying to fail less often. That is one engineer's opinion, not Akamai's, but it's the right question to ask of any fix that amounts to "check harder".

## The rule

A fallback that keeps one component alive can still break the system around it. Akamai's load balancer protected itself perfectly from a malformed config, and in doing so stopped feeding the DNS servers that many Enhanced TLS sites depended on. When you design "reject bad input and fall back", ask what the fallback produces for everything downstream, and test that path, not just the component.

The other lesson (interpretation, drawn from the postmortem's contributing factors): an alert on a rollout that doesn't stop the rollout is a log line. If your deployment system can see that a change is causing errors, it should halt or reverse the change on its own, not wait for a page that may go to the wrong team. And be careful when the thing that breaks is also the thing your responders use to log in.

## Sources

- [Akamai root-cause and corrective-action update, 24 July 2021, as reproduced on the NANOG list (seclists.org archive)](https://seclists.org/nanog/2021/Jul/207): Akamai's status-page RCA, the 18:30 UTC 22 July update, root cause, contributing factors and follow-up actions. Used as the primary source because Akamai's status page no longer carries it.
- [Mani Sundaram, "Akamai Summarizes Service Disruption (RESOLVED)", Akamai blog, 22 July 2021 (archived)](https://web.archive.org/web/20250815152255/https://www.akamai.com/blog/news/akamai-summarizes-service-disruption-resolved): Akamai's official short statement, including the 23 July correction.
- [Geoff Huston, "Opinion: Why is this unusual?", APNIC blog, 27 July 2021](https://blog.apnic.net/2021/07/27/opinion-why-is-this-unusual/): reproduces Akamai's report and gives context on the June 2021 Akamai and Fastly outages.
- [Saku Ytti, reply on the NANOG "Global Akamai Outage" thread, 25 July 2021](https://seclists.org/nanog/2021/Jul/208): commentary on the corrective actions.
