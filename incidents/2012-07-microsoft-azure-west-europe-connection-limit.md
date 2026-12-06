---
title: "Azure added capacity in West Europe but left the network's safety limit where it was"
dek: "Windows Azure's network devices had a connection limit meant to stop cascading failures. New capacity went into West Europe without raising it, usage grew past it, and the resulting flood of management messages exposed device bugs that pinned CPUs at 100% and cut a cluster off from the internet for 2 hours 24 minutes."
belief: "The connection limit was a safety valve that protected Azure from cascading network failures. Left at its old value after new capacity was added, it caused the failure."
date: 2012-07-26
published: 2026-12-06
company: Microsoft
kind: outage
topics: [config-change, capacity, networking, software-bug]
stack: [windows-azure, network-devices]
duration_min: 144
impact: "One Windows Azure compute cluster in the West Europe sub-region lost external connectivity to the internet and other parts of Windows Azure for 2 hours and 24 minutes."
rule: "When you scale capacity, scale every limit that was sized for the old capacity, and make the validation check them automatically."
postmortem: https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/
sources: [https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/]
---

# Azure added capacity in West Europe but left the network's safety limit where it was

On 26 July 2012, a Windows Azure compute cluster in the West Europe sub-region dropped off the internet. Services running there couldn't reach, or be reached from, [the Internet and other parts of Windows Azure](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/). The incident started at [11:09 AM GMT and lasted 2 hours and 24 minutes](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/). Microsoft said no other regions or services were affected.

Microsoft's root cause analysis, published a week later by Mike Neil, is short. It describes a pattern worth knowing: a protective limit sized for the old system stopped protecting and started causing harm once the system grew.

## What happened

From Microsoft's [root cause analysis](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/):

- **Before the incident.** In response to increased demand, Microsoft adds new capacity to the West Europe sub-region. During validation, the connection limit on the corresponding network devices isn't adjusted to match.
- **26 July.** A rapid increase in usage in one cluster pushes it past that limit.
- **Then.** Exceeding the threshold produces a large volume of network management messages. That traffic triggers bugs in some of the cluster's hardware devices, which go to 100% CPU and can no longer pass data traffic properly.
- **11:09 AM GMT.** The cluster loses external connectivity.
- **2 hours 24 minutes later.** Service is restored by raising the limit settings in the affected cluster.

## What the engineers believed

The limit existed for safety. Microsoft calls it a ["safety valve" mechanism](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/) that guards against cascading network failures by limiting the scope of connections datacenter network devices will accept. The reasoning is sound: if something misbehaves, a hard cap on connections keeps one failure from swamping the network gear and spreading.

Adding capacity went through a validation process. The RCA doesn't describe that process, but the implicit assumption was that it brought everything the new capacity relied on into line. It didn't, and the RCA says so directly: the limit [was not adjusted during the validation process to match this new capacity](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/).

## What was actually going on

### A limit sized for a smaller cluster

A connection cap is set against an expected load. When the cap was chosen, it presumably had headroom over the cluster's normal peak (Microsoft doesn't give the values). Adding capacity to the sub-region raised the ceiling on how much legitimate work the cluster could take on, but the cap stayed the same. The margin between normal operation and the cap got smaller without anyone deciding it should, and a [rapid increase in usage](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/) used up the rest.

At that point the safety valve was firing on *legitimate* traffic, which is the case it wasn't built for.

### The valve itself generated load

What happened at the limit is the important part. Crossing it produced [a sizeable amount of network management messages](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/). Microsoft doesn't say what those messages were. Generically (background, not from the RCA), network devices handle data traffic in hardware but send control and management work to a general-purpose CPU, which has far less capacity. A flood of management events lands on that CPU.

That flood [triggered bugs in some of the cluster's hardware devices](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/), and they hit 100% CPU, which hurt data traffic. The safety mechanism's side effects ended up impacting data traffic, and the cluster lost external connectivity.

```diagram
title: how the safety valve took the cluster down
flow: new capacity added -> limit not raised -> usage grows past limit
flow!: management message flood -> device bugs hit 100% CPU -> cluster cut off
note: the protection's own failure mode was never exercised at this scale
```

### Three latent problems, one trigger

Reading the RCA as a chain (interpretation), three things had to line up:

1. **A stale configuration value.** The limit wasn't updated with capacity.
2. **A costly failure mode at the limit.** Hitting it generated a lot of management traffic, instead of a cheap rejection.
3. **Device software bugs** that turned that traffic into CPU exhaustion.

Any one alone would probably have been survivable. The RCA doesn't say how often the limit had fired before, but if it rarely did, its behaviour under real load (items 2 and 3) had little chance to be exercised before a live cluster hit it.

## How they fixed it

Microsoft [resolved the issue by increasing limit settings in the affected cluster](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/). The RCA doesn't detail the recovery sequence; presumably, with the threshold above actual usage, the management traffic subsided and the devices could pass data again.

## What changed afterwards

From the [RCA](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/):

- **Limits raised everywhere.** Microsoft increased the limit settings across all Windows Azure datacenters, not only West Europe.
- **Automated validation.** It improved automated validation across all datacenters, so a capacity change that leaves a limit behind is caught.
- **Device fixes.** Microsoft said it was applying fixes for the identified bugs to the device software.
- **Earlier detection.** Network monitoring was improved to detect and mitigate connectivity issues before they affect running services.

## The rule

Every hard limit encodes an assumption about how big the system is. When the system grows, the assumption expires, often silently. Treat limits as part of capacity: when you add capacity, list every cap, quota, pool size and threshold that was sized for the old footprint and update them in the same change, with validation that fails the change if one is missed.

And test the protective mechanism itself (interpretation). A circuit breaker, rate limiter or connection cap that rarely fires has an untested failure path. Find out what it does when it trips, how much work that creates, and on which CPU, before production finds out for you.

## Sources

- [Mike Neil, "Root Cause Analysis for recent Windows Azure Service Interruption in Western Europe", Windows Azure blog, 2 August 2012 (archived)](https://web.archive.org/web/20221209022358/https://azure.microsoft.com/en-us/blog/root-cause-analysis-for-recent-windows-azure-service-interruption-in-western-europe/): Microsoft's official root cause analysis, covering the safety-valve limit, the capacity change, the device bugs, the fix and follow-up actions.
