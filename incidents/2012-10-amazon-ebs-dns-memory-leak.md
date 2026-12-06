---
title: "A DNS record that didn't fully propagate woke a memory leak on EBS storage servers"
dek: "AWS replaced one failed data collection server and updated its DNS name. Some EBS storage servers never saw the update, and their reporting agent leaked memory retrying the dead host until the servers could no longer serve customer volumes."
belief: "The data collection system was designed to tolerate late or missing data, so storage servers that could not reach their collector raised no alarm. The reporting agent's failed retries slowly ate the memory the storage servers needed to serve volumes."
date: 2012-10-22
published: 2026-12-06
company: Amazon
kind: outage
topics: [dns, monitoring, software-bug, cascading-failure]
stack: [aws, ebs, ec2, rds, elb]
impact: "EBS volumes in one us-east-1 Availability Zone degraded or became stuck, taking down Single-AZ RDS databases and ELB load balancers, while aggressive API throttling hampered customers in other zones."
rule: "A background agent that is allowed to fail quietly must also be prevented from consuming the host quietly: give low-priority processes hard resource limits and alarm on per-process memory, not just the total."
postmortem: https://aws.amazon.com/message/680342/
sources: [https://aws.amazon.com/message/680342/]
---

# A DNS record that didn't fully propagate woke a memory leak on EBS storage servers

On Monday 22 October 2012, at [10:00 AM PDT](https://aws.amazon.com/message/680342/), a small number of Amazon Elastic Block Store (EBS) volumes in one of the five Availability Zones in AWS's US-East region started to slow down. Some became "stuck", unable to process any more I/O. Within an hour, [a large number of volumes](https://aws.amazon.com/message/680342/) in that zone were stuck.

EBS provides the network-attached block volumes that EC2 instances use, so stuck volumes hurt the instances using them. RDS databases and Elastic Load Balancers in the zone also used EBS, so a portion of them became inaccessible too. And in trying to keep the region stable, AWS turned on an API throttling policy so aggressive that many customers [struggled to use the APIs for several hours](https://aws.amazon.com/message/680342/).

The trigger, traced back a week, was a server swap and a DNS update that only partly propagated. The thing that turned it into an outage was a latent memory leak in a low-priority reporting agent.

## What happened

All times are PDT, from [AWS's summary](https://aws.amazon.com/message/680342/).

- **The week before.** One of the data collection servers in the affected Availability Zone has a hardware failure and is replaced. A DNS record is updated to remove the failed server and add the replacement. The update doesn't reach all of the internal DNS servers, and nobody notices.
- **Over the following days.** A fraction of the EBS storage servers keep trying to contact the failed collector. Their reporting agent starts leaking memory as it retries. No alarm fires.
- **Monday 10:00 AM.** A small number of EBS volumes in the zone degrade or get stuck.
- **Monday morning to about 11:00 AM.** Memory-exhausted storage servers can't keep up, the system starts failing over, there aren't enough healthy servers to fail over to, and by about 11:00 AM a large number of volumes are stuck.
- **11:10 AM.** The team adjusts the system to reduce the failover rate.
- **11:35 AM.** The system begins recovering many volumes automatically.
- **11:49 AM.** ELB shifts traffic away from the impaired zone for most multi-zone load balancers.
- **12:06 PM.** An aggressive API throttling policy is turned on.
- **1:40 PM.** About 60% of affected volumes have recovered.
- **2:33 PM.** Throttling is reduced considerably.
- **3:10 PM.** The team identifies the root cause and starts freeing the memory held by the collection agent.
- **4:15 PM.** Nearly all affected volumes are restored.
- **6:35 PM.** Almost all affected Single-AZ RDS instances are restored.
- **9:50 PM.** The Elastic IP shortage that held up the last load balancers is fixed.

## What the engineers believed

The data collection system was designed to be the kind of thing you don't worry about. Every EBS storage server runs an agent that reports information used for fleet maintenance to a set of collection servers. AWS describes the data as important, but the collection is [not time-sensitive and "designed to be tolerant of late or missing data"](https://aws.amazon.com/message/680342/).

That design choice is reasonable. It's also why a broken DNS update caused no alarms: storage servers that couldn't reach their collector just produced missing data, and missing data was expected and tolerated. In AWS's words, because the service tolerates missing data, the failed contact [did not cause any immediate issues or set off any alarms](https://aws.amazon.com/message/680342/).

The belief underneath was that a non-critical agent fails in a non-critical way. If the collector is unreachable, the worst case should be a gap in the fleet maintenance data.

## What was actually going on

### The leak was on the failure path

The reporting agent had a latent bug that only ran when it couldn't reach its collection server. Rather than handle the failed connection gracefully, it [kept trying to contact the collection server in a way that slowly consumed system memory](https://aws.amazon.com/message/680342/).

This is a common shape for latent bugs. The happy path, where the collector answers, runs millions of times and gets well tested. The retry path only runs when something is broken, which in a healthy fleet means almost never. A stale DNS answer, pointing at a host that no longer existed, made that rare path the normal one for a fraction of the fleet, every time the agent tried to report.

### Why the memory alarms didn't fire

AWS did monitor memory on its EBS servers, but in aggregate. The postmortem explains why that wasn't enough: EBS servers [make very dynamic use of all of their available memory for managing customer data](https://aws.amazon.com/message/680342/), so it is hard to set accurate alarms on total memory use or free memory. A storage server that normally runs with nearly all its memory in use looks the same whether that memory is customer data cache or a leaking agent. Total memory couldn't show which process was using it.

By Monday morning the leak had grown fast enough that the affected servers [could no longer keep up with normal request handling](https://aws.amazon.com/message/680342/).

### Correlated failure plus failover

EBS replicates volumes and fails over from a degraded server to a healthy one. That works when failures are independent. Here they weren't: the storage servers that had missed the DNS update had all been leaking over the same period, so [many servers became memory-exhausted at the same time](https://aws.amazon.com/message/680342/). The system couldn't find enough healthy servers to fail over to, and more volumes got stuck.

The failover activity itself added load. The team's first effective action at 11:10 was to *reduce* the failover rate, which removed load and let recovery start. The surge in failover and recovery activity also [made it difficult for the team to identify the root cause](https://aws.amazon.com/message/680342/). The memory leak wasn't identified until 3:10 PM; the first volumes had degraded at 10:00 AM.

```diagram
title: from a missed DNS update to stuck volumes
flow: collector replaced -> DNS update partial -> agents retry dead host
flow!: retry path leaks -> servers run out of RAM -> failover has no room
note: the agent could fail quietly; its memory use was never limited
```

### The dependents

Several other services sat on EBS in the same zone.

- **RDS.** Single-AZ databases whose EBS volumes got stuck were stuck too, and could only recover when their volumes did. Almost all Multi-AZ databases failed over, but a [single digit percentage](https://aws.amazon.com/message/680342/) didn't, because of two bugs. One group hit a stuck-I/O condition the failover logic didn't handle. In the other group, the primary had lost its connection to the standby just before its volume stuck. During that window the primary kept committing transactions it couldn't replicate, so the system [blocked automatic failover to the out-of-date standbys](https://aws.amazon.com/message/680342/). That is the correct choice for data safety, but those databases stayed down.
- **ELB.** Load balancer instances stored configuration and monitoring data on EBS. Single-AZ load balancers in the zone were impaired. Recovery workflows replacing them used Elastic IP addresses, and the extra demand [consumed all of the EIPs that were available](https://aws.amazon.com/message/680342/) to ELB, which stalled recovery until 9:50 PM. For multi-zone load balancers, a bug in the traffic-shifting logic mapped a small number of them incorrectly, so they kept sending some traffic to the bad zone until 12:45 PM.

### The self-inflicted part: throttling

Customers running across several zones should have been able to ride this out by launching capacity elsewhere. Many found they couldn't use the APIs. At 12:06 PM the team enabled an aggressive throttling policy to keep the control plane stable during recovery. The team watched the aggregate throttling rate and overall launch activity, and those numbers looked fine. But for a subset of customers the policy was [throttling a higher percentage of API calls than we realized](https://aws.amazon.com/message/680342/). Calls such as `DescribeInstances` and `DescribeImages` were hit especially hard, and management tools and the console depend on those calls.

It's the same blind spot as the memory alarm in a different place: an aggregate metric looked healthy while a subset of customers or processes was in trouble.

## How they fixed it

Reducing the failover rate at 11:10 AM removed load and let EBS start recovering volumes on its own. Once the cause was identified at 3:10 PM, the team freed the memory held by the misbehaving collection agent, after which the system could recover most remaining stuck volumes. Nearly all were back by 4:15 PM. RDS and ELB recovered as their volumes did, with ELB's last stragglers waiting on the Elastic IP fix.

## What changed afterwards

From the [postmortem](https://aws.amazon.com/message/680342/):

- Monitoring that alarms on this specific memory leak, deployed across production EBS servers, and a fix for the leak itself.
- Memory monitoring changed to track and alarm on **each process's** memory consumption, plus **resource limits** so low-priority processes can't consume excess resources on storage hosts.
- Internal DNS configuration changes so updates propagate reliably, and monitoring that surfaces a failed propagation quickly.
- An evaluation of the EBS failover logic that led to the rapid deterioration under correlated failure.
- The aggressive throttling policy dropped from operational procedures, and per-customer throttling monitoring added to the operational dashboard. Customers throttled between 12:06 and 2:33 PM got a credit for [100% of their EC2, EBS and ELB usage for three hours](https://aws.amazon.com/message/680342/).
- Fixes for both RDS Multi-AZ failover bugs. Customers whose Multi-AZ instances took longer than 20 minutes to fail over got a credit [equal to 10 days of charges](https://aws.amazon.com/message/680342/).
- Spare Elastic IP capacity reserved for ELB, and work to reduce ELB's dependence on EBS.

## The rule

"Tolerant of missing data" described the collection *service*. It said nothing about how the *agent* behaved while the data was missing, and that's where the damage came from. Any process that shares a host with the critical workload is part of that workload's failure budget, however unimportant its output is. Cap it with resource limits and watch it per process, because aggregate memory on a busy server can't show a leak.

The incident also shows (interpretation, not from the postmortem) how a quiet failure delays the loud one. The DNS problem existed for days, and nothing complained because nothing was designed to. Retry paths that only run during failures need the same testing as the happy path. A DNS change for a replaced host should be checked from the clients that use it, not only on the authoritative side.

## Sources

- [Amazon Web Services, "Summary of the October 22, 2012 AWS Service Event in the US-East Region"](https://aws.amazon.com/message/680342/): AWS's official postmortem, covering the DNS update, the memory leak, the EBS failover behaviour, the RDS and ELB impact, API throttling, timeline, credits and follow-up actions.
