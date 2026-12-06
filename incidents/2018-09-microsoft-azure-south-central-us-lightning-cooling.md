---
title: "Lightning in Texas knocked out Azure's cooling and exposed its global single points"
dek: "Voltage swells from a lightning strike shut down the cooling in one Azure datacenter in South Central US, and the heat damaged storage hardware before it could power off. Microsoft chose slow recovery over failover to avoid data loss, and services outside the region that quietly depended on that one site went down with it."
belief: "Microsoft believed a datacenter failure would stay in its region. A cooling failure in one Texas datacenter degraded global management APIs, sign-in and developer tools."
date: 2018-09-04
published: 2026-12-06
company: Microsoft
kind: outage
topics: [power-cooling, hardware, dependency, replication]
stack: [azure, azure-storage, azure-service-manager, azure-active-directory, vsts]
impact: "Many Azure services in South Central US were impacted from about 09:29 UTC on 4 September, with full mitigation not until about 08:40 UTC on 7 September; ASM, Azure AD and VSTS customers outside the region were also affected."
rule: "A global service with a primary in one region is a regional service with global blast radius. Find those hidden primaries before a storm does, and decide in advance when you'll trade data loss for availability."
postmortem: https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/
sources: [https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/, https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/, https://www.theregister.com/2018/09/17/azure_outage_report/]
---

# Lightning in Texas knocked out Azure's cooling and exposed its global single points

In the early morning of 4 September 2018, [high energy storms hit southern Texas](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/) near Microsoft Azure's South Central US region. Lightning disturbed the power supply, the cooling in one datacenter shut down, and the building got hot enough to damage hardware.

That alone would have been a bad regional outage. The [list of services Microsoft says were impacted](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/) in South Central US runs from Storage and Virtual Machines to SQL Database, Key Vault and Visual Studio Team Services. Most were mitigated by [11:00 UTC on 5 September](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/), and full mitigation took until about [08:40 UTC on 7 September](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/).

The part that made it more than a regional story was this line in Microsoft's preliminary root cause analysis: the issues [caused a cascading impact to services outside of the region](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/). Customers outside Texas saw latencies, timeouts or failures managing classic resources, slow or timing-out sign-ins, and broken developer tools.

## What happened

Times are UTC, from Microsoft's [preliminary RCA](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/) unless noted.

- **Early morning, 4 September.** Multiple Azure datacenters in the region see voltage sags and swells across the utility feeds.
- **08:42.** Lightning causes significant voltage swells. Part of one datacenter transfers from utility to generator power. The swells also shut down the datacenter's mechanical cooling, despite surge suppressors.
- **Next.** The datacenter holds its temperature for a while using a thermal buffer in the cooling system. When that runs out, temperatures exceed safe thresholds and an automated shutdown begins.
- **About 09:29.** Customer impact begins as storage servers shut down because of unsafe temperatures.
- **09:45.** All VSTS scale units in South Central US are down, according to the [VSTS postmortem](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/).
- **11:00.** Azure Active Directory customer impact begins.
- **14:40.** Azure AD impact fully mitigated.
- **01:10, 5 September.** Azure Service Manager impact fully mitigated once the South Central US storage servers are back.
- **11:00, 5 September.** The vast majority of regional services mitigated.
- **00:05, 6 September.** VSTS impact fully mitigated.
- **About 08:40, 7 September.** Full mitigation.

## What the engineers believed

There were two beliefs, at two levels.

**At the facility level:** the datacenter had layers of protection. Surge suppressors on the cooling. Generators. A thermal buffer [designed within the cooling system](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/) to ride through a cooling interruption. And as the last line, an automated shutdown when temperatures got unsafe, a mechanism [intended to preserve infrastructure and data integrity](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/).

**At the service level:** *Interpretation, not a stated belief in the RCA:* Azure is organised into regions, and the common mental model is that a failure in one region stays in that region. The RCA's own words, a [cascading impact to services outside of the region](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/) and [insufficient resiliency](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/) for a global service, show that this expectation didn't hold.

## What was actually going on

### The building got hot faster than it could shut down

The facility's protections fired in order and each one was not quite enough. The surge suppressors didn't stop the swell from shutting down the cooling. The thermal buffer bought time but ran out. And the automated shutdown, the safety net, lost the race: [temperatures increased so quickly in parts of the datacenter that some hardware was damaged before it could shut down](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/). Microsoft reports [a significant number of storage servers were damaged](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/), plus a small number of network devices and power units.

Damaged storage servers are not something you reboot. Recovery meant first restoring the Azure Software Load Balancers for storage scale units, then replacing failed components, migrating customer data from damaged servers to healthy ones, and [validating that none of the recovered data was corrupted](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/).

### Why they didn't just fail over

The obvious question is why Azure didn't fail over to another region. Microsoft's answer: failover [would have resulted in limited data loss due to the asynchronous nature of geo replication](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/). So they chose to recover the data in place.

The VSTS postmortem, by Buck Hodges, explains the same trade-off from a service team's side. VSTS stored data in two regions using Azure SQL point-in-time restore backups and Azure Geo-redundant Storage, but [only Azure Storage can decide to fail over GRS storage accounts](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/). The alternatives were read-only access to the secondary copy, which would make Git and Build unusable, or restoring from backups, which would lose recent data. Synchronous cross-region replication would have avoided the loss, but adds about [70ms for each round trip](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/) between South Central US and its pair region, which Hodges says is too long for some key services.

*Background, standard replication behaviour:* asynchronous replication acknowledges a write before the copy in the other region has it. That's what keeps writes fast, and it's also why there's always a window of acknowledged writes that a failover would throw away. "Fail over or wait" is therefore a choice between losing some data and losing time, and someone has to make it with incomplete information. Hodges writes that ETAs are [notoriously difficult to get right and are almost always too optimistic](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/).

### The global services that weren't

The broader impact came from dependencies that crossed region boundaries in only one direction.

**Azure Service Manager (ASM).** ASM handles management operations for all "classic" Azure resources. It stores metadata in multiple locations, but [the primary site is South Central US](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/), and although ASM is a global service, it [does not support automatic failover](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/). Microsoft calls this the cause of [the widest impact for customers outside of South Central US](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/). Engineers routed traffic to a secondary site for temporary relief, but full mitigation waited for the Texas storage servers.

**Azure Active Directory.** One of AAD's North American sites was in the affected datacenter. AAD is designed with globally distributed sites, and traffic did fail over automatically. Shortly afterwards there was [a significantly increased rate in authentication requests](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/), automatic throttling engaged, and customers saw high latencies and timeouts until routing changes, limited IP blocking and extra capacity restored service at 14:40.

**VSTS.** Some VSTS services in South Central US provided capabilities to other regions. Release Management there [serves as the main host for RM users throughout the US](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/), and the Marketplace is a single-instance service. Even the VSTS status page was out of date, because it used data in South Central US.

```diagram
title: how one building reached other regions
flow: cooling lost -> storage servers damaged -> region down
flow!: ASM primary in SCUS -> no auto failover -> classic mgmt fails everywhere
flow!: AAD site lost -> traffic shifts -> throttling and timeouts
note: global services had regional single points
```

### A circuit breaker scoped too wide

The VSTS postmortem has a precise example of how a partial dependency failure degrades a whole system. Calls to the User service, which holds each user's profile in exactly one of several instances worldwide, were wrapped in a circuit breaker meant to fail fast. But [the breaker wraps calls to all User service instances](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/) because of a difference in URL patterns. Only calls to South Central US were failing, so the overall failure rate stayed too low for the breaker to open, and users elsewhere whose profiles lived in Texas got a very slow web UI. Engineers opened the breakers manually.

## How they fixed it

Onsite teams moved the rest of the datacenter to generators while the storm was still active, stabilising power. Then the slow work: recovering storage load balancers, replacing hardware, migrating and validating data. ASM traffic was shifted to a secondary site; AAD capacity was added elsewhere. The [Azure status page itself](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/) returned intermittent 500 errors from about 12:30 UTC because of incorrect auto-scale settings, mitigated by 23:05 UTC.

## What changed afterwards

From the [preliminary RCA](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/):

- A forensic analysis of the damaged hardware and a review of datacenter recovery procedures.
- A review of every internal service for dependencies on ASM, with migration toward Azure Resource Manager, which Microsoft says stores data in every region.
- An evaluation of storage scale unit hardware design for resilience to environmental factors, plus software changes to speed recovery.

From the [VSTS postmortem](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/): move services into regions with Availability Zones, explore asynchronous cross-region replication, regularly exercise cross-region failover, make internal tooling multi-region, and fix circuit breaker scoping.

## The rule

The physical lesson is that every safety layer in a datacenter is a race against heat or power, and a fast enough event wins them all. The software lesson is more useful for most of us: a "global" service with a primary in one place is a single point of failure with a big blast radius. ASM, the AAD site, VSTS Release Management, the Marketplace and the status page all had that shape.

For backend teams (interpretation): list your services that are "global" and ask where their primary actually lives and how they fail over. Scope circuit breakers per dependency instance, not per hostname pattern. And decide before an outage, ideally with your users, when you'll accept losing the last few seconds of writes to get back online, because nobody makes that call well at 3 AM.

## Sources

- [Microsoft Azure, "South Central US - Preliminary RCA", Azure status history, September 2018 (archived 11 September 2018)](https://web.archive.org/web/20180911143420/https://azure.microsoft.com/en-us/status/history/): Microsoft's official preliminary root cause analysis, with the power and cooling sequence, timeline, cross-region impact and next steps.
- [Buck Hodges, "Postmortem: VSTS 4 September 2018", Azure DevOps blog, 10 September 2018](https://devblogs.microsoft.com/devopsservice/postmortem-vsts-4-september-2018/): the VSTS team's postmortem, explaining why they didn't fail over, the replication trade-offs, and the circuit breaker problem.
- [Richard Speed, "Microsoft reveals train of mistakes that killed Azure in the South Central US 'incident'", The Register, 17 September 2018](https://www.theregister.com/2018/09/17/azure_outage_report/): news coverage of the preliminary RCA.
