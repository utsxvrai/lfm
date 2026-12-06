---
title: "Dropbox's OS upgrade script reinstalled live database servers"
dek: "A maintenance script was supposed to check that a machine held no active data before wiping it and installing a new OS. A subtle bug let it reinstall a handful of production database machines, including machines in some master-replica pairs, and restoring large MySQL databases from backup took until Sunday afternoon."
belief: "The upgrade script checked remotely that each machine was idle before reinstalling it. A bug in that check wiped live master-replica pairs, and the backups were slow to restore."
date: 2014-01-10
published: 2026-12-06
company: Dropbox
kind: outage
topics: [automation, database, backup, software-bug]
stack: [mysql, linux]
impact: "Dropbox went down during scheduled maintenance on a Friday evening; most functionality was back in about three hours, and core service was fully restored by 4:40 PM PT on Sunday. File data was never at risk."
detected_by: engineers
rule: "A destructive automation should get confirmation from the machine it is about to destroy, not only from a remote inventory. And time your restores at real data sizes, because replicas don't help when your own automation hits them too."
postmortem: https://dropbox.tech/infrastructure/outage-post-mortem
sources: [https://dropbox.tech/infrastructure/outage-post-mortem]
---

# Dropbox's OS upgrade script reinstalled live database servers

On a Friday evening in January 2014, Dropbox [went down during scheduled maintenance](https://dropbox.tech/infrastructure/outage-post-mortem). The service was back up about three hours later, but some features stayed degraded for the whole weekend, with core service [fully restored by 4:40 PM PT on Sunday](https://dropbox.tech/infrastructure/outage-post-mortem). Dropbox's postmortem, by Akhil Gupta, is dated [Jan 12, 2014](https://dropbox.tech/infrastructure/outage-post-mortem), a Sunday, and says core service returned at [4:40 PM PT today](https://dropbox.tech/infrastructure/outage-post-mortem), which puts the Friday at 10 January.

Users' files were not the problem. Dropbox says [your files were never at risk](https://dropbox.tech/infrastructure/outage-post-mortem), because the affected databases held no file data. They powered features like [photo album sharing, camera uploads, and some API features](https://dropbox.tech/infrastructure/outage-post-mortem).

The outage came from Dropbox's own maintenance automation. A script designed to wipe and reinstall idle machines wiped some that weren't idle.

## What happened

From the [postmortem](https://dropbox.tech/infrastructure/outage-post-mortem):

- **Friday, 5:30 PM PT.** A planned maintenance begins to upgrade the OS on some machines.
- The upgrade script is supposed to check that a machine has no active data before installing the new OS. A subtle bug causes it to reinstall [a small number of active machines](https://dropbox.tech/infrastructure/outage-post-mortem).
- [Some master-replica pairs were impacted](https://dropbox.tech/infrastructure/outage-post-mortem), and the site goes down.
- Dropbox restores from backups. Most functionality is back [within 3 hours](https://dropbox.tech/infrastructure/outage-post-mortem).
- The largest databases take much longer to restore.
- **Sunday, 4:40 PM PT.** Core service is fully restored.

## What the engineers believed

Dropbox had two layers of protection, and both were reasonable.

**Layer one: the script checks first.** Dropbox [routinely upgrade[s] and repurpose[s]](https://dropbox.tech/infrastructure/outage-post-mortem) machines, and when it does, it runs scripts that [remotely verify the production state of each machine](https://dropbox.tech/infrastructure/outage-post-mortem). Only machines confirmed to be out of service get reinstalled.

**Layer two: redundancy.** Dropbox ran [thousands of databases](https://dropbox.tech/infrastructure/outage-post-mortem), each with [one master and two replica machines](https://dropbox.tech/infrastructure/outage-post-mortem), plus full and incremental backups stored in a separate environment. Losing one machine, or even two, should be routine.

The postmortem doesn't spell out the reasoning, but the implied belief is that a mistake would need to get past both: the check would have to fail, and it would have to hit enough machines in one replica set to matter. Each seemed unlikely. That reasoning treats them as independent, and they weren't.

## What was actually going on

### The check ran in the wrong place

The script decided remotely whether a machine was safe to wipe. Dropbox doesn't publish the bug, only that it was [subtle](https://dropbox.tech/infrastructure/outage-post-mortem) and caused the upgrade [to run on a handful of machines serving production traffic](https://dropbox.tech/infrastructure/outage-post-mortem).

Our reading, not Dropbox's words: the remote design is the weak point regardless of what the bug was. A remote check asks some other source, such as an inventory, a service registry, or a query run from a management host, what a machine is doing. That answer can be stale, mis-parsed, or about the wrong host, and the machine being wiped has no say. The fix Dropbox chose shows it saw the problem the same way (see below).

### Why redundancy didn't help

*Our interpretation, since the postmortem gives no detail here:* replication protects against *independent* failures: a disk dies on one machine, a host loses power. Here the failure was a script applying one decision across a list of machines. Whatever made the check wrong for one machine could make it wrong for others with the same profile, and machines in one replica set usually share a profile: same role, same software, often the same hardware generation, often upgraded together.

So the bug could hit a master and its replica in the same run. Dropbox says [some master-replica pairs were impacted](https://dropbox.tech/infrastructure/outage-post-mortem) and that it recovered from backups; it doesn't say whether any replica survived. In Dropbox's general words: [should those replicas fail, the only option is to restore from backup](https://dropbox.tech/infrastructure/outage-post-mortem).

```diagram
title: why replicas didn't save it
flow: one disk fails -> promote replica -> no outage
flow!: script bug -> hits master-replica pairs -> restore from backup
note: replicas protect against independent failures, not a shared bug
```

### Why restoring took two days

The backups existed and worked, and that recovered most of the site in about three hours. The long tail was size. The postmortem says [the large size of some of our databases slowed recovery](https://dropbox.tech/infrastructure/outage-post-mortem), and that [the standard tool used to recover MySQL data from backups is slow when dealing with large data sets](https://dropbox.tech/infrastructure/outage-post-mortem).

*Background on MySQL backups, not from the postmortem:* a point-in-time restore typically has two phases. First you load the most recent full backup. Then you replay the binary log, the ordered record of every change since that backup, to bring the database up to the moment before failure. Binlog replay is traditionally single-threaded: changes are applied one at a time, in order, to preserve correctness. On a busy database, a day's worth of changes can take hours to replay, and the larger and busier the database, the longer it takes. Dropbox's fix targeted exactly this step.

## How they fixed it

Dropbox restored the affected databases from backups, bringing most functionality back within about three hours, then worked [around the clock](https://dropbox.tech/infrastructure/outage-post-mortem) through the weekend on the large ones.

## What changed afterwards

From the [postmortem](https://dropbox.tech/infrastructure/outage-post-mortem):

- **Machines can refuse.** Dropbox added [an additional layer of checks that require machines to locally verify their state before executing incoming commands](https://dropbox.tech/infrastructure/outage-post-mortem). A machine that knows it is running critical processes can now [refuse potentially destructive operations](https://dropbox.tech/infrastructure/outage-post-mortem). The remote check still runs, but the target gets a veto.
- **Faster restores.** Dropbox built a tool that [parallelizes the replay of binary logs](https://dropbox.tech/infrastructure/outage-post-mortem) to make recovery from large MySQL backups much faster, and said it planned to open source it.

The postmortem doesn't describe how the local check is built. A common way to build this kind of guard (our illustration, not Dropbox's design) is a small agent or wrapper on each host that runs before any reimage or reinstall command. It looks at local evidence: whether a database process is running, whether it has open client connections, whether it currently holds the master role, whether it received writes in the last few minutes. If any of those is true, it refuses and reports why. The important property is that the guard fails closed: if it can't tell whether the host is busy, it treats it as busy. With a check that fails open, a bug in it can lead to a machine being wiped. With a guard that fails closed, the same bug just stalls a maintenance job.

The first change is the important one. It turns "is this machine safe to wipe?" from a question answered by a central script into one the machine answers about itself, from what it can actually see: is MySQL running, are clients connected, is it a master. A remote check and a local check can still both be wrong, but they would have to be wrong for different reasons.

## The rule

Automation that destroys things should require confirmation from the thing being destroyed. A remote inventory says what a machine is supposed to be doing, and only the machine knows what it is actually doing. Separately, don't plan around replication when the failure in question is your own automation: a bug in a script, deploy or config push can hit every replica the same way. For those failures, backups are what you rely on, so time your restores at production size and fix whichever step makes them take days.

## Sources

- [Akhil Gupta, "Outage post-mortem", Dropbox Tech blog, 12 January 2014](https://dropbox.tech/infrastructure/outage-post-mortem): Dropbox's official postmortem, covering the database topology, the upgrade script bug, the recovery and the two follow-up changes.
