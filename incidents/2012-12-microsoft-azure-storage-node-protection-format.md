---
title: "A routine controller failover quick-formatted about 10% of an Azure storage cluster's nodes"
dek: "Storage nodes returning from repair should have had node protection switched back on. About 10% of one US South stamp didn't, an alarm meant to catch that was broken, and when the stamp's Fabric Controller changed primaries, a bug ran 'prepare' on the unprotected nodes and formatted their drives."
belief: "Azure believed three copies across three fault domains made a stamp survive any two node failures. The formatted nodes were spread across all three fault domains."
date: 2012-12-28
published: 2026-12-06
company: Microsoft
kind: outage
topics: [human-error, monitoring, software-bug, storage]
stack: [windows-azure-storage, fabric-controller, ntfs]
impact: "1.8% of Windows Azure Storage accounts, all in one US South storage stamp, were unavailable from 28 December until 9:32 PM PST on 30 December 2012; all data was recovered."
rule: "A safety interlock that operators switch off and on by hand needs an alarm that is tested as carefully as the interlock itself, because a missed re-enable is invisible until something destructive runs."
postmortem: https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/
sources: [https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/]
---

# A routine controller failover quick-formatted about 10% of an Azure storage cluster's nodes

On 28 December 2012, [1.8% of Windows Azure Storage accounts](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/) went unavailable. All of them lived in a single storage stamp, a storage cluster, in the US South region. They stayed down for most of three days, until the stamp came back at [9:32 PM PST on 30 December](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/).

Azure's primary status dashboard went down too, from 7:30 to about 9:00 AM PST, because it [relied on data in the affected storage stamp](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/).

The cause: about a tenth of the stamp's storage nodes had their drives quick-formatted by Azure's own management layer. A protection flag that should have prevented it was off on those nodes, and nobody knew. The recovery is also worth reading: Microsoft rebuilt the volumes in place from the remains of the NTFS metadata and says no data was lost.

## What happened

From Microsoft's [postmortem](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/) (times PST):

- **Over time, before the incident.** Storage nodes come back into the stamp after repair. Because of human error in the configuration process, some return without node protection turned on. About 10% of the stamp's storage nodes end up unprotected. A monitoring system meant to catch this kind of configuration error has a defect, and no alarm fires.
- **28 December, 7:09 AM.** A routine transition to a new primary node starts for the stamp's Fabric Controller. While loading cluster state, the new primary hits a bug that triggers a "prepare" action on the unprotected storage nodes. Prepare includes a quick format of their drives.
- **7:30 AM to about 9:00 AM.** The primary Service Health Dashboard is unavailable. An update attempt at 8:45 AM fails. The dashboard failover site is activated at 8:45 and works at 9:01 AM.
- **About 32 hours in.** Engineers confirm in a test environment that they can fully recover a node's volumes.
- **30 December, 2:00 PM.** Tools and processes verified, full recovery starts in production.
- **30 December, 9:32 PM.** The stamp is live and serving traffic again.

## What the engineers believed

Two layers of protection made formatting live storage nodes look impossible.

The first was **node protection**. The Fabric Controller manages hardware for each storage stamp. It provisions nodes, deploys services, monitors health, and is able to reformat disks. To stop it doing so by mistake, it has a line of defence called node protection, and the storage service [uses it to protect all its nodes](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/). Protection is turned off only in legitimate cases, mainly when a node returns from repair and is being prepared to rejoin, and then turned back on.

The second was **replication**. Within a stamp, Azure kept [3 copies of data spread across 3 separate fault domains](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/), with separate power, networking and racks. Normally that survives two nodes holding the same data failing at once.

There was also a separate Fabric Controller per stamp, specifically so that [certain classes of errors](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/) couldn't affect more than one stamp. Microsoft says that design helped contain this incident.

## What was actually going on

### Three issues that had to combine

Microsoft lists [three issues that when combined led to the disruption](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/):

1. **A manual step was missed, repeatedly.** Nodes brought back from repair over a period of time didn't get protection re-enabled. This was human error in the configuration process, and it left about 10% of the stamp's nodes unprotected.
2. **The alarm meant to catch that was broken.** The monitoring system for configuration errors on returning nodes had a defect that caused [failure of alarm and escalation](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/).
3. **A bug made the controller act on those nodes.** Changing Fabric Controller primaries is [a normal occurrence that happens often](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/). This time, loading the existing cluster state hit a bug that wrongly triggered prepare on the unprotected nodes.

Issues 1 and 2 built up silently over time. Issue 3 was the trigger, and its blast radius was exactly the set of nodes where protection had been left off. The postmortem describes only the unprotected nodes being formatted, which is what node protection is for. It just wasn't on where it mattered.

### Why three-way replication didn't help

Three replicas in three fault domains protects against *correlated physical* failures: a rack losing power, a switch dying. It assumes the failures that matter follow physical boundaries.

The unprotected nodes didn't follow those boundaries. They were simply whichever nodes had come back from repair at various times, so they were [spread across all fault domains](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/). When the controller formatted them, some data had all three copies on formatted nodes. A software action that selects nodes by a configuration flag cuts across fault domains, which are drawn around power and racks.

```diagram
title: why three copies weren't enough
flow: rack fails -> one copy lost -> two copies serve
flow!: flag missed on 10% -> prepare formats them all -> all 3 copies hit
note: fault domains follow power and racks; the bug followed a config flag
```

### Recovering a quick-formatted volume

Microsoft had two options. **Plan A** was to recover the data in place in US South with no data loss. **Plan B** was to fail the whole stamp over to its geo-replicated pair in US North. Geo-replication was asynchronous and failover worked per stamp, so Plan B would have lost recent updates (Microsoft estimates [8GBs of recent data updates](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/) across the stamp), all Queue data (Queues weren't geo-replicated then), and all data for customers who had chosen Locally Redundant Storage. Microsoft chose Plan A, with Plan B as a fallback.

A quick format doesn't erase data blocks. It writes fresh filesystem metadata, a new Master File Table. Microsoft recovered the old MFT except for [a few initial records](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/), which held the root of the volume's directory tree. Running `chkdsk /f` then rebuilt the volume, but files whose parent directory was lost ended up in a "found" directory.

What made full recovery possible was a naming decision made long before. Each orphaned file was an extent of customer data, and Azure's naming convention for extents [includes a checksum which contains the full path of the original file](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/). So engineers could rebuild the directory structure from the file names alone. Journal drives, which hold recently acknowledged writes before they reach their final disk, needed a purpose-built tool to find journal file signatures on the raw volume.

Running this in production raised two more problems with the management layer. Recovery needed volumes locked, and the Fabric Controller treats a locked volume as a bad node and reboots it, so the nodes had to be put in a protected state outside Fabric Controller management. Nodes back from repair might also have bad disks, which the controller normally refuses, so a stamp-specific hotfix let them rejoin.

Microsoft says it always had the full list of extents in the stamp, recovered all of them, and validated every checksum, confirming [all data was recovered without any data loss](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/).

## What changed afterwards

From the [postmortem](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/):

- **Detection:** the monitoring for configuration errors on nodes returning from repair was fixed.
- **Prevention:** the Fabric Controller bug that drove nodes into prepare was fixed, and operational processes and training were reviewed.
- **Choice between durability and availability:** planned geo-replication for Queues, read-only access to the secondary location, and an API so customers can trigger failover of their own storage accounts.
- **Communication:** better multi-level failover for the service dashboard.
- **Credit:** a [100% service credit](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/) on storage capacity and transaction charges for the affected billing period.

## The rule

Node protection is an interlock that people switch off and back on by hand. Every manual "remember to turn it back on" step will eventually be missed. The real safeguard is the check that catches the miss, and that check was broken here. Interlocks on destructive actions should default to *on*, need an explicit and expiring exception to be turned off, and come with an alarm that is itself tested.

Two more lessons (interpretation). Redundancy only protects against failures that follow the boundaries it was designed around, and software and configuration mistakes ignore physical fault domains. And recoverability is often decided long before the incident: an extent naming scheme that embedded the original path is what turned a reformatted cluster into an outage of under three days instead of permanent data loss.

## Sources

- [Mike Neil, "Details of the December 28th, 2012 Windows Azure Storage Disruption in US South", Windows Azure blog, 16 January 2013 (archived)](https://web.archive.org/web/20221225175527/https://azure.microsoft.com/en-us/blog/details-of-the-december-28th-2012-windows-azure-storage-disruption-in-us-south/): Microsoft's official postmortem, covering node protection, the root causes, the in-place recovery, the geo-failover decision, the dashboard failure, credits and follow-up actions.
