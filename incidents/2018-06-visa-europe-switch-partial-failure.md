---
title: "A half-broken switch blocked Visa Europe's failover and disrupted card payments for ten hours"
dek: "Visa ran two UK data centres, each able to carry all European traffic, and each with a primary and backup core switch. A component in one switch failed partially, so the backup never activated and the sick site kept trying to sync with the healthy one, backing it up with messages."
belief: "Visa believed two active-active data centres with backup switches meant any hardware failure would fail over. A switch that failed only partially stopped the backup and dragged down the healthy site."
date: 2018-06-01
published: 2026-12-06
company: Visa
kind: outage
topics: [hardware, networking, replication, cascading-failure]
stack: [visa-europe, core-switch, active-active]
duration_min: 610
impact: "From 14:35 to 00:45 BST, 5.2 million of 51.2 million Visa transactions sent to Visa's European systems failed to process; in the UK, 2.4 million transactions failed and about 1.7 million cards were affected."
rule: "Design failover for components that are sick, not just dead. A partially failed node that keeps talking can hurt you more than one that stops, so you need a fast, automated way to fence it off."
postmortem: https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf
sources: [https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf, https://www.bankofengland.co.uk/news/2019/march/boe-announces-supervisory-action-over-visa-europes-june-2018-partial-outage-incident]
---

# A half-broken switch blocked Visa Europe's failover and disrupted card payments for ten hours

On Friday 1 June 2018, Visa cards in the UK started failing at tills and card machines. The disruption [began at 14:35 British Summer Time and ended at 00:45](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf). It was never a full outage: most payments went through, but a large, fluctuating share didn't, which in a shop looks a lot like your card being declined.

Over the incident, [51.2 million Visa transactions](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf) were sent to Visa's European systems, and [5.2 million (10%) failed to process correctly](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf). Visa says it understood that [a number of merchants](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf) temporarily stopped accepting cards and went cash only.

Visa Europe's CEO, Charlotte Hogg, explained the cause to the House of Commons Treasury Committee in a letter dated 15 June. Visa said it was [not a cyber-related incident](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf). The cause was [a very rare partial failure](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf) of one component in one switch, in a system where each data centre had [multiple forms of backup in equipment and controls](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf).

## What happened

All times BST, from Visa's [letter to the Treasury Committee](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf).

- **14:35.** Visa's UK data centre operations team becomes aware of a partial degradation in the processing system.
- **14:45.** A Technical Response Team is convened.
- **15:05 to 15:15.** First peak of disruption.
- **15:19.** Assessment call. The CEO learns of the incident at 15:51, and the full Crisis Management Team is mobilised at 15:56.
- **16:05.** Visa's first public statement goes to the media, ninety minutes after the first indication.
- **17:40 to 18:30.** Second, longer peak of disruption.
- **About 19:10.** The system causing the failures at the primary data centre is fully deactivated. The secondary site is by then processing almost all transactions normally.
- **20:15.** Impact largely resolved.
- **00:45, Saturday 2 June.** Both data centres back to normal service levels.

During the two peaks, an average of [35 percent of transactions failed to process](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf) for UK cardholders. Outside the peaks, the failure rate was [closer to 7 percent on average](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf).

## What the engineers believed

On paper, Visa's European processing was very redundant. From the letter:

- Visa ran [two redundant data centres in the UK](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf), and either one could independently handle 100 percent of Visa's European transactions.
- The system ran "active-active": both sites processed transactions continuously and stayed synchronised by exchanging messages about system status, so that either could take over from the other immediately.
- Inside each data centre were two core switches, which the letter describes as hardware that directs transactions for processing: a primary and a secondary. If the primary failed, the backup would take over.

That is two layers of redundancy: switch-level failover inside a site, and site-level failover between sites. The design assumption behind both layers is the usual one: when something fails, the failure is detectable, and the backup takes over.

## What was actually going on

### Failure that isn't quite failure

What actually happened, in Visa's words: [a component within a switch in our primary data centre suffered a very rare partial failure which prevented the backup switch from activating](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf).

The letter doesn't name the component or explain the internals. But the shape is familiar. *Interpretation, not from the letter:* failover between a primary and a backup is triggered by the backup deciding the primary is gone, through a heartbeat, link state, or health checks. A device that has failed completely makes that decision easy. A device that has failed partially can keep answering just enough of those checks to look alive while doing its real job badly. Then the backup politely waits, and nothing takes over.

### The sick site poisoned the healthy one

The second layer should have saved things: the other data centre could carry 100 percent of the load. It didn't, at first, because of the synchronisation that made active-active possible.

Because the primary site couldn't be isolated quickly, [the malfunctioning system at the primary data centre continued to try to synchronise messages with the secondary site](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf). That [created a backlog of messages at the secondary data centre](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf), which slowed down that site's ability to process incoming transactions.

So the healthy site was not just failing to take over. It was being actively slowed by its broken twin. The channel designed to keep the two sites in step became the path the failure travelled along.

```diagram
title: why the backup site couldn't take over
flow: switch dies cleanly -> backup switch activates -> service continues
flow!: partial switch failure -> backup never activates -> sync backlog at site B -> both sites slow
note: the healthy site was dragged down through the sync channel
```

### Why failures looked random

From a shopper's point of view, the impact was [largely random](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf), and decline rates fluctuated with the fault. Visa counts a transaction as failed either when the system [did not respond within required time limits (generally 10-15 seconds)](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf) or when it was wrongly declined by a Visa system error. A slow, backlogged system produces exactly that: some requests make it in time, some don't. Many cardholders retried, and when retries are counted, the failure rate [falls by approximately half](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf).

### Where the time went

The long tail of the incident was not finding the fault but containing it. Visa says [an interconnected series of steps was necessary](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf) to shut off the malfunctioning switch, isolate the primary data centre and stop the backlog, so the secondary site could take over. That meant turning off software applications at the primary site and cleaning up message backlogs at the secondary site [by both manual and automatic means](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf). It took until about 19:10 to fully deactivate the primary system.

## How they fixed it

Once the primary site was isolated and the backlog cleared, the secondary site carried almost all transactions. Visa replaced the faulty switch components with new ones from the manufacturer and began a forensic analysis with them. At the time of the letter, Visa said it [did not yet understand precisely why the switch failed at the time it did](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf).

## What changed afterwards

From the [letter](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf):

- **Automated fencing.** The manufacturer recommended software to continuously monitor key components in the switch and, if the same errors are detected, [automatically take the component or switch out of operation](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf). Visa was also building its own capabilities to isolate a failing component faster.
- **Practised responses.** Incident plans were updated for this scenario, and Visa started reviewing and testing responses to other rare failure scenarios.
- **Move to VisaNet.** Visa's strategic answer was to finish migrating European processing to its global VisaNet system, which it said can [isolate and remove a failing component with one command](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf), in minutes. Visa stressed that the incident was not related to that migration.
- **Independent review.** Visa engaged EY to review the root cause, contributing factors and disaster recovery.

The regulator followed up. In March 2019 the Bank of England said it would use its statutory powers to [direct Visa Europe to fully implement the recommendations of the independent review](https://www.bankofengland.co.uk/news/2019/march/boe-announces-supervisory-action-over-visa-europes-june-2018-partial-outage-incident), and to require Visa to appoint PwC to assess progress. The Bank said this did not imply a breach of a regulatory requirement and was not enforcement action.

## The rule

Redundancy usually assumes components fail cleanly. The hard failures are the partial ones: a device that's broken enough to do harm but alive enough to block its own replacement. Here one half-working switch defeated switch failover inside a site, then used the replication channel to degrade the other site.

For backend engineers (interpretation): the same pattern shows up with a database primary that accepts connections but stalls writes, or a node that passes health checks but times out real requests. Two practical defences follow from Visa's own fixes. Health checks should test the real work, not just liveness. And you need a fast, practised, preferably automatic way to fence off a sick node, including cutting its replication links, because a replica that waits for a sick peer is not a backup.

## Sources

- [Charlotte Hogg, Visa Europe CEO, letter to the Rt Hon. Nicky Morgan MP, Chair of the Treasury Committee, 15 June 2018 (archived PDF)](https://web.archive.org/web/20191220014148/https://www.parliament.uk/documents/commons-committees/treasury/Correspondence/2017-19/visa-response-150618.pdf): Visa's official account of the incident, including architecture, timeline, impact figures and remediation.
- [Bank of England, "Bank of England announces supervisory action over Visa Europe's June 2018 partial outage incident", 8 March 2019](https://www.bankofengland.co.uk/news/2019/march/boe-announces-supervisory-action-over-visa-europes-june-2018-partial-outage-incident): the regulator's response to the independent review.
