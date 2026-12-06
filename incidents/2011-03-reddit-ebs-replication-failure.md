---
title: "EBS disks stalled in one AWS zone and Reddit's Postgres replicas got ahead of their masters"
dek: "Amazon EBS volumes in one Availability Zone slowed to minutes per 512-byte sector. Reddit, which ran most of its Postgres and Cassandra on EBS in that zone, went down twice in a day. The second time, replication broke so that slaves held data their masters didn't."
belief: "Reddit trusted that a slave could never hold data its master hadn't committed. When the master's EBS disks went bad, that rule broke and the slaves had to be rebuilt."
date: 2011-03-17
published: 2026-12-06
company: Reddit
kind: outage
topics: [storage, replication, database, dependency]
stack: [aws, ebs, ec2, postgresql, cassandra, londiste]
duration_min: 360
impact: "Reddit was down for 6 of the 24 hours after EBS volumes in one Availability Zone degraded, across two separate outages."
detected_by: engineers
rule: "If one product in one zone backs most of your databases, its bad day is your outage. Spread storage risk, and don't leave any master on a single unprotected disk."
postmortem: https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html
sources: [https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html]
---

# EBS disks stalled in one AWS zone and Reddit's Postgres replicas got ahead of their masters

On Thursday 17 March 2011, Reddit was down for [6 of the last 24 hours](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html), in two separate outages. That six hours is the total downtime across both outages, not one continuous outage; the post doesn't give each one's exact length. The trigger was outside Reddit's code: Amazon's Elastic Block Store (EBS) in one Availability Zone slowed to a near halt. Reddit's team wrote that it was ["taking minutes to read or write a single 512-byte sector"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html).

Readers asked why Reddit went down when [no other AWS site appeared to be having issues](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). Reddit's postmortem, posted on its own blog the same day, explains why Reddit was hit so hard, and it's mostly about Reddit's choices rather than Amazon's. A [disproportionate amount](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html) of its services relied on that exact product in that exact zone.

The first outage was a slow disk problem. The second was worse: Postgres replication broke in a way that, as the team put it, ["should never, ever happen"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html).

## What happened

Times are PDT, from [Reddit's postmortem](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html), which also quotes AWS's status messages.

- **About 1 AM.** Load shoots up at once on many of Reddit's Postgres and Cassandra servers. Within ten minutes the team finds that I/O has essentially stopped on nearly every server using EBS in one Availability Zone. With replication badly degraded everywhere, they take the site down.
- **Next hours.** Reddit sends AWS data, with one engineer pasting data to AWS every 30 seconds.
- **2:45 AM.** AWS status: investigating increased latencies for a subset of EBS volumes in a single Availability Zone.
- **3:36 AM.** AWS says a small subset of EBS volumes in US-EAST-1 have had increased latencies since 1:00 AM. AWS engineers are repairing disks manually and ask which are most critical. Reddit's answer: ["all of them"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html).
- **4:33 AM.** AWS still working on the remaining volumes.
- **About 5 AM.** Most of Reddit's disks are repaired and the site comes back up. The team cleans up some corrupted listings and goes to sleep.
- **About 10 AM.** EBS problems return on Reddit's volumes. AWS works on them again. No status post, because it affects only a few volumes, Reddit's.
- **Shortly after.** Postgres replication goes wrong: data committed on slaves has not been committed on masters. Key conflicts appear on some slaves. The site goes down again.
- **About 1:30 PM.** Amazon finishes migrating the master's data to better hardware and Reddit finishes rebuilding its slaves, ["coincidentally just 10 minutes apart"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). The site comes back.

## What the engineers believed

Two beliefs carried the risk.

The first is the replication contract. In normal master-slave replication, the master commits data and only then tells the slave it's safe to commit the same data. So a slave is always at or behind its master, never ahead. Reddit's write-up states it directly: ["In a normal replication scenario, this should never, ever happen."](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html) Everything about recovering from a master failure, such as promoting a slave or resyncing, depends on that ordering.

The second is that EBS, while imperfect, was good enough with some protection. Reddit already knew EBS disks degraded; the postmortem says random disks were degrading [multiple times a week](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html) even before this incident. Its mitigation was striping across several EBS volumes with RAID-0, so one slow disk's latency is spread out. That works when a few disks are slow. It does not work when most of the disks in a zone are slow at once.

## What was actually going on

### Concentration in one product and one zone

Reddit's answer to "why were you hit when others weren't" is a list of concentrations:

- It used EBS [more heavily than sites similar to it](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html), for most disks on most of its Postgres and Cassandra servers.
- Most of those were in the one affected zone. Reddit's code had been written [with the assumption that there would be one data center](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). It had been working on that [since it moved two years earlier](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html), and progress had been slow.
- Some of its older master databases, the ones holding links, accounts and comments, sat on [a single EBS disk](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html), not a RAID set. The team called this a mistake from its early days on EC2, before there were best practices. The failure ["hit one of the few servers where we don't use a RAID"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html).

AWS's own status message called the affected set "a small subset" of EBS volumes. Reddit's point was that when you're the size of Amazon, [a small subset can mean a lot of things](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). For Reddit it meant the majority of its database disks. A provider's small incident becomes a customer's total outage when the customer has put most of its eggs in exactly the affected basket.

### Replication that ran backwards

Reddit ran several Postgres master-slave clusters replicated with [londiste](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). When the EBS problems returned that morning, replication ["took a severe turn for the worse"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). Data committed on the slaves was not committed on the masters.

The postmortem is careful about cause. The team didn't know why replication failed, only that it broke when the masters' EBS disks started having problems. They floated a theory, that the disks may have lost writes when Postgres flushed commits, and said plainly they had no proof.

*Interpretation, not from the postmortem:* if a disk acknowledges a write and then loses it, the master believes a transaction is durable, ships it to the slave, and the slave applies it. If the master later reads its own disk, the transaction isn't there. The slave is now "ahead". That is consistent with what Reddit saw, but it's a hypothesis.

Whatever the cause, the effect was [key conflicts](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html) on slaves, meaning rows that collided on unique keys. A cluster where replicas disagree with the master isn't safe to serve from, so Reddit took the site down to stop the inconsistency spreading.

```diagram
title: how the second outage happened
flow: master commits -> slave applies -> slave never ahead
flow!: master EBS degrades -> slave has rows master lacks -> key conflicts
note: once replicas disagree with the master, the only safe move is to stop and rebuild
```

## How they fixed it

The first outage ended when AWS repaired most of Reddit's EBS disks around 5 AM.

The second had no quick fix. There was ["no easy way to untangle the mess"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). Reddit partially rebuilt its slaves by dropping the affected tables and re-replicating them from the masters. It did this while Amazon migrated the master's data to better hardware, since the site was already down. That data move took [several grueling hours](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html). Both finished around 1:30 PM and the site came back.

## What changed afterwards

Reddit's [list](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html):

- **Cassandra off EBS.** It had already been moving Cassandra onto local instance storage and planned to finish within the month. Its reasoning: local storage does less than EBS, but ["the reliability of local storage outweighs the benefits of EBS"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html).
- **Postgres next.** After this outage, it would investigate the same move for Postgres.
- **No more single-disk masters.** Moving the old master databases off single EBS disks jumped to the top of the list, though it would need a scheduled outage.
- **Multi-zone.** Reddit was hiring, and expected new engineers to help it get away from the single-datacenter assumption.

The team also didn't pretend it was all Amazon's fault. ["We'll certainly admit that more could be done from our side,"](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html) they wrote, while adding that Amazon had some fault too.

## The rule

Your exposure to a provider's failure is set by how much of your system depends on the exact thing that failed. By Reddit's own account, it wasn't just that EBS had a bad night; other AWS sites appeared fine. Reddit was hit hard because most of its database disks were EBS volumes in that zone, and some of its key masters sat on one unprotected disk each.

Some general lessons, as interpretation. Replication assumes the master's storage is honest. When storage lies about durability, replicas can end up ahead of their master, and every failover tool built on "the slave is a subset of the master" stops being safe. Plan for that: have a fast way to rebuild replicas from scratch, and treat signs of disk trouble on a master as a reason to stop writes, not just a latency problem. And if a dependency degrades several times a week, it is telling you how it will fail at scale.

## Sources

- [Reddit admins, "Why reddit was down for 6 of the last 24 hours", blog.reddit, 17 March 2011 (Internet Archive copy)](https://web.archive.org/web/20120104024408/http://blog.reddit.com/2011/03/why-reddit-was-down-for-6-of-last-24.html): Reddit's postmortem with the timeline, the quoted AWS status messages, the replication failure and the planned changes.
