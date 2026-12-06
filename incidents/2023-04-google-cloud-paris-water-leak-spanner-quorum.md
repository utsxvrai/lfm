---
title: "A water leak in Paris took out one building, and a misplaced Spanner quorum took out the region"
dek: "Google Cloud's europe-west9 region had three buildings so it could lose one. When a water leak and a battery-room fire forced one building dark, the regional Spanner database behind IAM and the control planes went with it, because two of its three replicas were in that building."
belief: "europe-west9 had three independent buildings, so losing one should only cost a zone. Two of the region's three Spanner replicas were in the building that went dark."
date: 2023-04-25
published: 2026-12-06
company: Google
kind: outage
topics: [power-cooling, database, replication, cascading-failure]
stack: [google-cloud, spanner, iam, compute-engine, persistent-disk]
impact: "Water and fire forced a full shutdown of one europe-west9 building; regional Spanner lost quorum, interrupting control planes and IAM across the Paris region, some global Cloud Console operations failed, and 58% of VMs in europe-west9-a stayed offline after the rest of the region recovered."
detected_by: alert
rule: "A failure domain only exists if every quorum-based dependency is actually spread across it. Audit replica placement against physical buildings, not against what the config intended."
postmortem: https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY
sources: [https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY]
---

# A water leak in Paris took out one building, and a misplaced Spanner quorum took out the region

On the evening of 25 April 2023, Pacific time, [a cooling-system water pipe leaked](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) in one of the data centers behind Google Cloud's Paris region, europe-west9. The water came from a non-Google part of the facility, got into an uninterruptible power supply (UPS) room, and [led to a fire](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). The fire department evacuated the facility and ordered the entire building powered down.

A physical disaster in one building is what multi-zone regions are designed for. Google says europe-west9 [contains three buildings with independent cooling, power, and networking](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). Losing one should have cost customers one zone's worth of capacity. Instead, when that building went dark, the control plane for most services in the whole region went down with it, and some Cloud Console pages failed worldwide.

Google's incident record gives the event as running [from 16:46 on 25 April to 20:00 on 26 April, US/Pacific](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). Part of zone europe-west9-a was out for much longer than that, and one cluster never came back into service.

## What happened

All times US/Pacific, from Google's [incident report](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY).

**Tuesday 25 April**
- **16:46.** Water starts leaking on Level 2, above zone europe-west9-a.
- **17:31.** Engineers are proactively alerted to a potential critical impact to one cluster in europe-west9-a because of water in its data center room.
- **18:30.** Google starts gradually bringing down VMs and Persistent Disk volumes in that cluster.
- **18:37.** As a precaution, engineers decide to power down all equipment for that cluster.
- **19:14.** Smoke is detected in the building.
- **19:42.** Power-down of the flooded cluster completes. That takes [58% of Compute Engine instances and 55% of PD volumes](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) in europe-west9-a out of service.
- **19:45.** The fire department is called. It arrives at 20:00 and takes command.
- **20:08.** Google learns a battery room has flooded and caught fire.
- **22:45.** The building's fire suppression system runs out of water.
- **22:51.** The fire department orders building power shut down.
- **23:04.** Emergency shutdown of one of the region's three buildings begins. Regional Spanner loses quorum. Regional impact begins, and so does a global outage for some "fanout" APIs and Cloud Console operations.

**Wednesday 26 April**
- **03:38.** Engineers remove europe-west9 from Compute Engine's list of available regions, restoring the Console globally.
- **04:11.** The battery-room fire is reported extinguished.
- **12:47.** Regional Spanner quorum restored.
- **14:42.** Regional IAM restored.
- **15:14 to 18:40.** Cloud Storage, Pub/Sub, BigQuery and Dataflow come back.
- **19:00.** Compute Engine control plane restored across all zones. The region is primarily recovered, except for the flooded cluster.

The report is not fully consistent on the shutdown time. The timeline says the emergency shutdown commenced at 23:04; the narrative section says engineers [started migrating workloads at 22:59 and completely powered the building down at 23:29](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). Both come from the same report.

## What the engineers believed

The design of a Google Cloud region is the belief. Three buildings, independent cooling, power and networking in each, zones mapped onto them. Any service that needs to stay up through a building loss spreads its state across all three buildings and uses quorum, so two of three is enough.

The team's early actions fit that design. When water appeared, they [preemptively powered down](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) the affected cluster as a preventative measure. When the fire marshal said a full building shutdown was imminent, they [proactively started to migrate the workloads](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) out of the building. The report doesn't spell out what they expected next, but those are the moves of a team planning to lose a building, not a region.

That expectation was right for most of the stack. Regional Persistent Disk, for example, had [no volume with both replicas in the same building](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). It was wrong for the one dependency everything else sat on.

## What was actually going on

### Regional Spanner is the region's memory

Google runs an internal version of regional Spanner as the back-end database for [IAM and various control planes that manage infrastructure and services for a region](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). Spanner replicates with a quorum: with three replicas, any two can make progress.

The intended layout was simple: [one replica in each of the three buildings](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). The actual layout was different. Regional Spanner [had two of its three replicas in two different clusters in the building that was powered down](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). Google calls this a misconfiguration.

Two replicas in different clusters looks like diversity, and at the cluster level it is. But both clusters were in the same building, so a building-level event removed both at once. With one replica left out of three, Spanner had no quorum. Everything that needed Spanner to read or write stopped.

```diagram
title: one building, two of three replicas
flow: intended -> 1 replica/building -> lose 1, keep 2
flow!: actual -> 2 replicas in X -> lose X, keep 1
note: quorum needs 2 of 3, so the region's control plane stopped
```

### What depended on Spanner

The report traces the dependency chain ([Google](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY)):

- **IAM.** Regional IAM needs regional Spanner to serve. No Spanner, no authorization decisions in the region.
- **Control planes.** The regional control planes for most Google Cloud services in europe-west9 were interrupted.
- **Regional Persistent Disk.** RePD replicates volumes across zones and keeps a lease for each volume in regional Spanner to ensure quorum. [79% of RePD volumes](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) had one replica in the affected building. With Spanner down they couldn't establish quorum, so they went read-only as a failsafe. Google notes that if Spanner had stayed up, those volumes would have kept working from their surviving replica.

That last point shows how one misplaced dependency undid good design elsewhere. RePD was laid out correctly. It still failed, because its lease store wasn't.

### How one region broke global pages

The Compute Engine control plane has [a small number of methods](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) that collect information from every region or zone by calling each regional control plane, which Google calls fanout requests. Cloud Console relies on them for its global views. When europe-west9's control plane disappeared, some of these methods [failed to operate correctly … rather than returning partial data](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY).

So a regional failure became a global Console failure: in effect (our reading, not Google's wording), the aggregation treated "one region didn't answer" as "the whole request fails". Internal DNS had a similar property: customers using the global namespace [could not create VMs](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) if their project had VMs in europe-west9, because global names need coordination with every zone where the project has resources. Customers using zonal DNS namespaces were unaffected.

## How they fixed it

**Stop the global bleeding first.** At 03:38, engineers [removed the europe-west9 control plane](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) from the set of visible regions, which restored the Console globally. BigQuery did the equivalent for its global dataset and job listing at 10:00.

**Wait for the building.** Recovery of the region depended on the fire. Google says it [took nearly 16 hours to extinguish the fire in the battery room](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY), and the fire posed a threat of re-igniting until 11:00 on 26 April.

**Spanner, then IAM, carefully.** Spanner quorum came back at 12:47. IAM did not come straight back. Its policies in the region [had received no updates for 13 hours](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY), so serving immediately would have meant enforcing stale permissions; a user removed from a critical role elsewhere would still have had it in Paris. Google kept regional IAM offline until it had fully synchronized, and it began serving at 14:42.

**Undo the mitigation.** Bringing europe-west9 back into Compute Engine took two sequential configuration changes, each rolled out incrementally: [14:53 to 15:33, then 15:46 to 19:00](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY). Persistent Disk startup was slowed by a health-check verifier reporting errors that turned out to be [false positives](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) caused by starting so many disks at once.

**The flooded cluster.** The cluster with water intrusion also had smoke damage. Its racks [had to be taken apart, thoroughly cleaned, and re-assembled](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY) before they could be powered on long enough to recover zonal data, and the cluster was then decommissioned. Google says customers [experienced no data loss](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY).

## What changed afterwards

From the [incident report](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY):

- **Spanner placement audit.** A per-region audit of internal regional Spanner allocations to confirm every region meets Google's expectations for fault isolation.
- **Failure-domain testing.** Automated verification that critical services allocate resources correctly across physical failure domains, with tests to catch regressions.
- **Faster IAM resync.** Changes so stale policies after an outage are synchronized in [less than 15 minutes](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY).
- **Graceful fanout.** API methods that need all regions should degrade gracefully when one is unavailable, and the Console should keep working, plus an audit for similar fanout methods across services.
- **Faster PD and control-plane recovery.** Eliminate the false-positive health errors, parallelize disk startup, and test removing and restoring a control plane.
- **Physical.** Water-intrusion risk analysis for all data centers that host Google Cloud, evaluating drip trays under floors with water above, and an updated fire and flood playbook.

## The rule

A region that "survives the loss of a building" only does if every quorum-based dependency, especially the ones underneath the control plane, has its replicas spread across buildings. Being spread across clusters, racks or hosts doesn't count if they share a building. This has to be checked against what is actually deployed, which is what Google's post-incident audit and failure-domain tests are for. The report doesn't say how the Spanner replicas ended up misplaced.

The fanout lesson is the other half: any request that aggregates across failure domains has to decide what to do when one domain is missing. Returning partial data with a warning keeps a regional failure regional. Failing the whole request spreads it everywhere.

## Sources

- [Google Cloud Service Health, "Multiple Google Cloud services in the europe-west9-a zone are impacted"](https://status.cloud.google.com/incidents/dS9ps52MUnxQfyDGPfkY): Google's incident page, including the full incident report published 23 June 2023 with the timeline, the regional Spanner misconfiguration, IAM, Persistent Disk and fanout analysis, and remediation items.
