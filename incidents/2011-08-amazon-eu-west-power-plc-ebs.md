---
title: "A failed transformer and one generator controller took down an AWS zone in Dublin"
dek: "When utility power failed, a programmable logic controller never finished bringing a portion of the backup generators online. One Availability Zone in EU West went dark, EBS ran out of spare capacity to re-mirror, and recovery snapshots for potentially inconsistent volumes took days. A separate bug had already deleted blocks from customer snapshots."
belief: "AWS believed backup generators would pick up the load seamlessly when utility power failed. One controller didn't finish the job, and one zone lost almost all its EC2 instances."
date: 2011-08-07
published: 2026-12-06
company: Amazon
kind: outage
topics: [power-cooling, storage, capacity, software-bug]
stack: [aws, ec2, ebs, rds, s3]
impact: "Power was lost to almost all EC2 instances and 58% of EBS volumes in one EU West Availability Zone; by 8:25 PM PDT on 10 August, 98% of recovery snapshots for potentially inconsistent volumes had been delivered."
detected_by: alert
rule: "Redundant power is only as redundant as the controller that switches it in. And a recovery path that copies every byte somewhere else will be slow exactly when you need it most."
postmortem: https://aws.amazon.com/message/2329B7/
sources: [https://aws.amazon.com/message/2329B7/]
---

# A failed transformer and one generator controller took down an AWS zone in Dublin

On Sunday 7 August 2011, [at 10:41 AM PDT](https://aws.amazon.com/message/2329B7/), the utility provider for one of Amazon Web Services' Availability Zones in the EU West (Dublin) region suffered a failure of a [110kV, 10 megawatt transformer](https://aws.amazon.com/message/2329B7/). Every customer on that transformer lost power, including a significant portion of the AWS zone.

Datacenters plan for this. Backup generators are supposed to take the load. Here, one controller in the generator system didn't finish its job, and the zone went dark. AWS lost power to [almost all of the EC2 instances and 58% of the EBS volumes](https://aws.amazon.com/message/2329B7/) in that zone, plus the networking gear connecting it to the Internet and to the other zones.

Getting power back took hours. Getting customers' disks back took days. And while AWS was recovering, it was also cleaning up a second, unrelated problem: a few days earlier, its own snapshot cleanup software had deleted data blocks that customer snapshots still needed.

## What happened

All times are PDT, from the [AWS postmortem](https://aws.amazon.com/message/2329B7/).

- **Friday 5 August.** Unrelated to the power event, an engineer runs the EBS snapshot deletion process in EU West. Blocks still referenced by customer snapshots are deleted. On Friday evening, an error accessing one affected snapshot triggers an investigation.
- **Sunday 7 August, 10:41 AM.** The utility transformer fails. A PLC fails to bring a portion of the backup generators online. UPS batteries drain, and the zone loses power.
- **11:05 AM.** Launch delays and API errors appear in **all** EU West zones, not just the affected one.
- **11:54 AM.** Engineers bring some generators online by manually phase-synchronising the power sources. Many instances and volumes get power, but most networking gear is still down, so they remain unreachable.
- **12:00 PM.** AWS disables EC2 launches in the affected zone and removes the failed management servers from service. API launch times in other zones recover.
- **1:49 PM.** Enough network devices have power to restore connectivity to the zone. Many instances and volumes become reachable.
- **Overnight.** EBS has run out of spare capacity for re-mirroring. Servers are trucked in from another zone in the region.
- **8 August, 4:19 PM.** Recovery snapshots for the separate snapshot-deletion bug are complete and delivered.
- **9 August, 6:04 AM.** About 38% of recovery snapshots for potentially inconsistent volumes are delivered.
- **10 August, 2:37 AM.** 85% delivered.
- **10 August, 8:25 PM.** 98% complete; the remainder need manual attention.

## What the engineers believed

The core belief is stated in the postmortem itself: ["Normally, when utility power fails, electrical load is seamlessly picked up by backup generators."](https://aws.amazon.com/message/2329B7/) There was a UPS to bridge the gap and generators to take over. A utility failure should have been invisible.

*Interpretation, drawn from how the postmortem describes each system:* a few more design assumptions sat behind the slower parts of recovery:

- EBS had a [significant amount of spare capacity](https://aws.amazon.com/message/2329B7/) in the zone for re-mirroring when storage nodes fail. That works for ordinary failures.
- The EC2 management service had servers in every zone, so the control plane would keep working for the zones that were fine.
- RDS Multi-AZ databases would fail over automatically to a synchronously replicated secondary in another zone.
- For the snapshot cleanup, a week-long delay before deletion, a daily cross-check that flags suspicious blocks, and a two-person human review would catch any software mistake before data was deleted.

Each held under normal conditions. Each had a gap that showed up here.

## What was actually going on

### The generator controller

*Background, not from the postmortem:* when a site switches to generators, they can't just be connected to the bus. Each generator's AC output has to be phase-synchronised with the others before they're paralleled, or connecting them can damage equipment. AWS uses [Programmable Logic Controllers (PLCs)](https://aws.amazon.com/message/2329B7/) to ensure phases are synchronised before generator power is brought online.

On 7 August, one PLC [did not complete the connection of a portion of the generators](https://aws.amazon.com/message/2329B7/). AWS's best explanation at the time was that a [large ground fault detected by the PLC caused it to fail to complete its task](https://aws.amazon.com/message/2329B7/). With no utility power and a large share of generators not connected, there wasn't enough power for the whole zone. The UPS batteries, which only provide a short bridge, [quickly drained](https://aws.amazon.com/message/2329B7/).

So the redundancy (many generators) depended on a single piece of automation that decided whether those generators joined the circuit. The fix that worked on the day was doing that job by hand: at 11:54, engineers [manually phase-synchronised](https://aws.amazon.com/message/2329B7/) some generators and brought them online.

### Why one zone's failure slowed the whole region's API

The zone went dark at 10:41, but by 11:05 customers in **every** EU West zone saw launch delays and API errors. AWS names [two factors](https://aws.amazon.com/message/2329B7/):

1. Front-end management servers kept routing requests to management servers in the dead zone. Those requests failed.
2. They kept **accepting** RunInstances requests targeted at the dead zone. Instead of failing them immediately, they queued them and tried to process them. The queue grew, and the front-end servers became overloaded waiting on requests that could never complete.

*Interpretation:* this is a classic pattern: a dependency that times out instead of failing fast eats the capacity of its caller. The cure at noon was blunt. AWS disabled launches in the affected zone and pulled the failed management servers out of service, and API latency in the healthy zones recovered.

### Why EBS took days, not hours

EBS keeps each volume's data on a set of nodes. If a node loses contact with its replica partner, it has to find a new node and copy its data there. AWS calls this re-mirroring, and the volume [blocks writes until a new node is found](https://aws.amazon.com/message/2329B7/), so from the instance's side the volume looks "stuck".

After the power loss, volumes fell into [three states](https://aws.amazon.com/message/2329B7/):

1. **Online:** none of the volume's nodes lost power. Fine.
2. **Re-mirroring:** some of its nodes lost power. Most of these re-mirrored using spare capacity. But so many volumes lost power at once that the spare capacity [wasn't enough](https://aws.amazon.com/message/2329B7/). AWS had to bring more servers online on site and truck in servers from another zone, [at night in Dublin](https://aws.amazon.com/message/2329B7/).
3. **Offline:** all of its nodes lost power, possibly at the same moment as the instance writing to them. AWS cannot confirm every write reached disk in that case, so it [cautiously assumes the volume is inconsistent](https://aws.amazon.com/message/2329B7/), even though in many cases it isn't.

The third group is where the days went. Bringing a possibly-inconsistent volume back silently risks latent corruption that surfaces much later. So AWS built a recovery snapshot for each one, letting customers create a new volume and check it first. That meant copying all the data from each node into S3, converting it into snapshot format, and copying it again into the customer's account, for volumes that can hold [as much as 1 TB](https://aws.amazon.com/message/2329B7/) each. The progress figures show the cost: [about 38% by 9 August 6:04 AM, 85% by 10 August 2:37 AM, 98% by 10 August 8:25 PM](https://aws.amazon.com/message/2329B7/).

```diagram
title: why some volumes took days
flow: node loses power -> partner re-mirrors -> volume back
flow!: all replicas lose power -> assume inconsistent -> copy via S3
note: safe but slow: every byte moved twice before the customer sees it
```

### RDS Multi-AZ and the split-brain guard

RDS Multi-AZ pairs a primary with a synchronously replicated secondary in another zone. Before promoting the secondary, a health check verifies the primary is really gone, to avoid ["split brain"](https://aws.amazon.com/message/2329B7/) where both accept writes.

For some pairs, a DNS connectivity problem caused by the power loss stopped the health check from finding the address it needed. DNS was back [within 4 minutes](https://aws.amazon.com/message/2329B7/), and most Multi-AZ deployments finished failover within [an additional 10 minutes](https://aws.amazon.com/message/2329B7/). But the DNS issue also [triggered a software bug](https://aws.amazon.com/message/2329B7/) that made failover take much longer for a small subset. Where the primary couldn't determine its secondary's status, the system did the cautious thing and paged the RDS team to decide by hand. All affected Multi-AZ databases in EU West [failed over without data loss](https://aws.amazon.com/message/2329B7/).

### The separate snapshot bug

EBS snapshots are incremental: each one stores only blocks changed since the last, and points at shared blocks from earlier ones. When a snapshot is deleted, only blocks no other snapshot or volume references may go. A cleanup process builds lists of referenced blocks, saves a cleanup list, waits [at least one week](https://aws.amazon.com/message/2329B7/), and compares each day's lists against the previous day's to flag anything suspicious. Then an engineer checks the flagged blocks, and another engineer approves the deletion.

In the days before the 5 August run, a hardware failure that the identification software [did not correctly detect and handle](https://aws.amazon.com/message/2329B7/) left the list of snapshot references incomplete. Blocks still in use looked unreferenced. A later run **did** flag them for analysis. But ["The human checks in this process failed to detect the error"](https://aws.amazon.com/message/2329B7/), and the deletion ran. The safety net caught the problem, and the people reading its output missed it.

## How they fixed it

Power came back through manual generator synchronisation, then networking gear was restored by 1:49 PM. EC2's API was stabilised by disabling launches into the affected zone. EBS volumes stuck re-mirroring recovered once extra hardware arrived. Possibly-inconsistent volumes were delivered as recovery snapshots through 10 August. For the snapshot bug, by Sunday morning AWS had found the root cause, prevented recurrence and built a recovery tool. The power event interrupted that work, and recovery snapshots were delivered to customers by [4:19 PM on 8 August](https://aws.amazon.com/message/2329B7/).

## What changed afterwards

From the [postmortem](https://aws.amazon.com/message/2329B7/):

- **PLCs:** more redundancy and isolation, including correcting the isolation of the primary PLC and a cold, environmentally isolated backup PLC.
- **EC2 API:** better load balancing to take failed management hosts out of service quickly, and continued isolation of control-plane components so one zone's trouble doesn't affect others.
- **EBS recovery:** the ability to recover volumes directly on the EBS servers after power returns, without moving the data off. AWS says this also reduces the risk of running out of capacity, however many volumes fail.
- **Snapshot deletion:** an alarm for anything unusual the identification process finds, plus a new holding state where flagged blocks are logically unavailable but still retrievable for a longer period.
- **RDS:** health-check changes for DNS connectivity problems, a fix for the failover-time bug, and automatic retries so an engineer may not be needed when one side of a pair is down.
- **Communication:** faster support staffing and API tools to let customers see whether their instances and volumes are impaired.

Customers with resources in the affected zone got a [10 day credit](https://aws.amazon.com/message/2329B7/) for EBS, EC2 and RDS usage there. Customers hit by the snapshot bug got a [30 day credit](https://aws.amazon.com/message/2329B7/) for their EU West EBS usage.

## The rule

The generators were there; the automation that switched them in failed. When you count redundancy, count the single controllers, switches and scripts that decide whether the redundant parts actually join in.

Two broader lessons, as interpretation. First, a recovery path that has to copy every byte to another system, convert it and copy it back is fine for one volume and slow for thousands. Size it for a whole zone failing at once, because that is the only time it matters. Second, AWS's snapshot cleanup had the right safeguards and they worked: the process flagged the bad blocks. The weak step was asking a human to notice that a usually empty list was not empty. If a check almost never fires, make it an alarm that stops the process, not a list someone reads.

## Sources

- [Amazon Web Services, "Summary of the Amazon EC2, Amazon EBS, and Amazon RDS Service Event in the EU West Region", August 2011](https://aws.amazon.com/message/2329B7/): AWS's official postmortem covering the power failure, EC2 API impact, EBS and RDS recovery, the separate snapshot deletion bug, follow-up actions and customer credits.
