---
title: "Four lightning strikes and a battery backup that wasn't quite enough cost Google Compute Engine disk data"
dek: "Lightning hit the grid feeding Google's Belgian datacenter four times in a row. Backup power came on and the storage had batteries, but some recently written data sat on hardware that couldn't hold it through repeated battery drain, and a tiny fraction of Persistent Disk data was lost for good."
belief: "Storage with battery backup and automatic auxiliary power shouldn't lose writes in a brief outage. Four strikes in a row drained it, and some recent writes were gone."
date: 2015-08-13
published: 2026-12-06
company: Google
kind: data-loss
topics: [power-cooling, storage, hardware]
stack: [google-compute-engine, persistent-disk]
impact: "About 5% of Standard Persistent Disks in europe-west1-b saw at least one I/O failure between 13 and 17 August 2015, and less than 0.000001% of the zone's Persistent Disk space was permanently lost."
rule: "Battery backup and fast generator switchover protect against one blip, not a series of them. Treat a single zone as one failure domain and keep copies of what you can't lose somewhere else."
postmortem: https://status.cloud.google.com/incident/compute/15056
sources: [https://status.cloud.google.com/incident/compute/15056]
---

# Four lightning strikes and a battery backup that wasn't quite enough cost Google Compute Engine disk data

At [09:19 PDT on Thursday 13 August 2015](https://status.cloud.google.com/incident/compute/15056), [four successive lightning strikes](https://status.cloud.google.com/incident/compute/15056) hit the local utility grid that powers Google's European datacenter. The storage systems behind the `europe-west1-b` zone of Google Compute Engine (GCE) briefly lost power.

Virtual machines in the zone began getting sporadic I/O errors from their Standard Persistent Disks. Over the incident, [approximately 5% of the Standard Persistent Disks in the zone](https://status.cloud.google.com/incident/compute/15056) had at least one failed read or write, and operations such as snapshot creation failed on affected disks too. Engineers spent four days recovering data. For [less than 0.000001% of PD space in europe-west1-b](https://status.cloud.google.com/incident/compute/15056), recovery was not possible, and that data was gone.

The lost fraction is tiny, but this is a data-loss incident at a major cloud provider caused by weather, and Google took responsibility for it: [This outage is wholly Google's responsibility](https://status.cloud.google.com/incident/compute/15056), its report says.

## What happened

All times US/Pacific, from Google's [incident page](https://status.cloud.google.com/incident/compute/15056).

- **13 Aug, 09:19.** Four lightning strikes on the local grid cause a brief power loss to storage systems serving `europe-west1-b`. Some Standard Persistent Disks start returning I/O errors.
- **11:14.** First public update: an issue with Persistent Disks in `europe-west1-b` beginning at 09:25, and customers may see read errors.
- **13:00.** Google says less than 1% of PDs in the zone are susceptible to degraded performance, the service is partially recovered, and affected customers can restore from snapshots as a workaround.
- **14 Aug, 13:52.** Less than 0.1% of PDs in the zone are seeing read failures on some blocks; current data suggests no more than 1% could be affected going forward.
- **14 Aug, 16:53.** Read failures are down to less than 0.05% of PDs. Updates slow down, and Cloud Support will contact affected customers within 3 business days.
- **16 Aug, 09:35.** Final status update: still less than 0.05%. Google promises a detailed analysis after its internal investigation.
- **17 Aug.** By this point [only a very small number of disks](https://status.cloud.google.com/incident/compute/15056) remain affected, and for these full recovery is not possible.
- **18 Aug, 02:18.** Google posts the incident report with root cause and remediation.

Note the two start times. The status page header and early updates say [09:25](https://status.cloud.google.com/incident/compute/15056); the final report says the strikes and the first errors came at [09:19 PDT](https://status.cloud.google.com/incident/compute/15056). The report doesn't explain the gap; it is probably the difference between the physical event and when the incident was declared, but that is our reading.

## What the engineers believed

The design assumption was the standard one for datacenter storage: **a short power interruption doesn't lose acknowledged writes.**

Google's report lists two layers of protection that were in place. [Automatic auxiliary systems restored power quickly](https://status.cloud.google.com/incident/compute/15056), and [the storage systems are designed with battery backup](https://status.cloud.google.com/incident/compute/15056). A grid failure was a known scenario, and both layers did their job. In [almost all cases](https://status.cloud.google.com/incident/compute/15056), Google says, the data made it to stable storage.

What the design didn't account for was the shape of this event: not one interruption but four in a row.

## What was actually going on

### Where recent writes live

Google's explanation is short. Some recently written data was on storage systems [more susceptible to power failure from extended or repeated battery drain](https://status.cloud.google.com/incident/compute/15056). Its remediation list adds that it is upgrading hardware to [improve cache data retention during transient power loss](https://status.cloud.google.com/incident/compute/15056).

Google doesn't describe its storage hardware, so here is the general mechanism those phrases point to (background, not from the report). Storage systems usually acknowledge a write once it is in a fast cache, before it reaches the slow, durable medium, because waiting for the durable write on every request would make disks far slower. That is only safe if the cache survives a power loss long enough to be flushed. Batteries or capacitors are what make that true: lose mains power and the battery holds the cache up while it is written out.

The weak point is the energy budget. A battery sized to carry a cache through one outage and one flush may not have enough left if power drops, comes back briefly, and drops again before it has recharged. Each strike is another drain. Google's remediation wording ("cache data retention") suggests that on the hardware it called more susceptible, the cache was what failed, though the report doesn't say so outright.

```diagram
title: why four strikes hurt more than one
flow: one power blip -> battery holds cache -> data flushed
flow!: repeated blips -> battery drained -> cached writes lost
note: the data at risk was the most recently written
```

### Why only some disks, and only old ones

The scope in the report matches that mechanism. Only **Standard** Persistent Disks were affected. [SSD Persistent Disks, disk snapshots, and Local SSDs were not affected](https://status.cloud.google.com/incident/compute/15056), which suggests the problem lived in the specific hardware behind standard PD. Only disks that already existed at 09:19 were affected; [there was no effect on Standard Persistent Disks created after 09:19](https://status.cloud.google.com/incident/compute/15056). And the data at risk was "recently written" data, the writes in flight when the power went.

Google also says that [most Persistent Disk storage](https://status.cloud.google.com/incident/compute/15056) was already running on newer hardware that is less susceptible to this failure mode, as part of an ongoing upgrade. Presumably the exposure was in the part of the fleet that hadn't been upgraded yet; the report doesn't say so directly.

### Why recovery took days

Even when the data was intact, [manual intervention was required](https://status.cloud.google.com/incident/compute/15056) to bring the storage systems back to normal serving. Google's updates show the count of affected disks [progressively declined](https://status.cloud.google.com/incident/compute/15056) as engineers carried out data recovery operations, from less than 1% at risk on the first afternoon to less than 0.05% a day later, and then to the small set that could not be saved.

## How they fixed it

Recovery was manual, disk by disk. Customers had a workaround throughout: it was [possible at all times to recreate new Persistent Disks from existing snapshots](https://status.cloud.google.com/incident/compute/15056), and Google told affected customers to restore from a snapshot and carry on. Customers with a recent snapshot could get back to full service quickly. Customers without one waited for recovery, or lost the unrecoverable blocks.

Google said its Cloud Support team would [reach out to affected customers within 3 business days](https://status.cloud.google.com/incident/compute/15056).

## What changed afterwards

Google's [remediation list](https://status.cloud.google.com/incident/compute/15056), after a review across the stack ["from electrical distribution systems through computing hardware to the software controlling the GCE persistent disk layer"](https://status.cloud.google.com/incident/compute/15056):

- **Finish the hardware upgrade** to storage less susceptible to this power failure mode, and improve cache data retention during transient power loss.
- **Add durability layers.** Implement [multiple orthogonal schemes](https://status.cloud.google.com/incident/compute/15056) to increase Persistent Disk durability, meaning independent protections so one failure mode can't beat them all.
- **Improve response procedures** for engineers in future incidents.

Google also gave customers a direct reminder: GCE instances and Persistent Disks in a zone [exist in a single Google datacenter and are therefore unavoidably vulnerable to datacenter-scale disasters](https://status.cloud.google.com/incident/compute/15056). Its advice was to be ready to move to another zone for availability, and to use snapshots and Cloud Storage, which are geographically replicated, for durability.

## The rule

Power protection is designed around a scenario, and a scenario has a size: one outage of a certain length. Repeated short failures can drain a backup that would easily survive one long one. If you design storage, test the "flapping" case as well as the clean cut, and make sure the newest writes, the ones still in cache, are the best protected. If you use cloud storage, take the provider's hint: a zonal disk is one building, and the only copy you can count on surviving that building is one stored somewhere else. Here, the customers who had snapshots were the ones who could restore and carry on.

## Sources

- [Google Cloud Status Dashboard, "Google Compute Engine Incident #15056: Google Compute Engine Persistent Disk issue in europe-west1-b", updates 13–16 August 2015 and incident report 18 August 2015](https://status.cloud.google.com/incident/compute/15056): Google's official incident page, with the live updates, impact figures, root cause and remediation plan.
