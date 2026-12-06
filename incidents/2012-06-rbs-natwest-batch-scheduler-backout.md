---
title: "Rolling back a batch scheduler upgrade disrupted banking for 6.5 million RBS, NatWest and Ulster Bank customers"
dek: "RBS's IT team rolled back a troubled batch scheduler upgrade at NatWest and Ulster Bank. They had tested rolling back the version they planned, not the patched version they had actually installed, and the two weren't compatible. Overnight batches broke, backlogs grew, and Ulster Bank took until 10 July to recover."
belief: "Technology Services had tested backing the upgrade out and did not know anything was different about the build it had installed. The test covered Version 2, but production was running a patched Version 2A that was not compatible with Version 1."
date: 2012-06-19
published: 2026-12-06
company: RBS
kind: outage
topics: [rollback, deploy, software-bug, cascading-failure]
stack: [mainframe, batch-scheduler]
impact: "At least 6.5 million UK customers of RBS, NatWest and Ulster Bank couldn't reliably access accounts, make payments or see correct balances; most Ulster Bank systems were disrupted until 10 July 2012, and the FCA fined the banks £42 million."
detected_by: engineers
rule: "A rollback is a deployment. Test it with the exact build that is in production and with production-sized data."
postmortem: https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf
sources: [https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf]
---

# Rolling back a batch scheduler upgrade disrupted banking for 6.5 million RBS, NatWest and Ulster Bank customers

On Wednesday 20 June 2012, customers of RBS, NatWest and Ulster Bank found they [could not use all of the Banks' online banking facilities](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf) or get accurate balances from ATMs. Over the next days it got worse. Loans couldn't be drawn down, payments to creditors didn't go out, standing orders were late, interest was applied wrongly, and statements showed duplicate entries. Customers abroad had card purchases declined. Some business customers couldn't meet payroll commitments.

The UK regulator, the Financial Conduct Authority, put the scale at [at least 6.5 million customers in the UK](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf), which it noted was 10% of the population. Most RBS and NatWest systems were disrupted until 26 June. Most Ulster Bank systems were disrupted [until 10 July 2012](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf). In November 2014 the FCA fined the three banks [£42,000,000](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf).

The trigger was not the software upgrade itself but the decision to undo it.

## What happened

From the FCA's [Final Notice](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf):

- **Sunday 17 June.** Technology Services, the RBS Group's central IT function, upgrades the batch scheduler that processes account updates for NatWest and Ulster Bank, because the old software could no longer be sufficiently supported. They move from Version 1 to Version 2A, which is Version 2 plus a patch. (RBS's own accounts use a separate scheduler.)
- **Monday 18 June, evening.** The first full batch run on the new version. The mainframe uses more processing capacity than normal, slows down, and several batch jobs fail. Experts re-run the failed batches by entering commands manually, and the night's batch completes.
- **Tuesday 19 June.** Technology Services backs out the upgrade. Many jobs fail to appear in the batch queues, and unprocessed jobs start to pile up.
- **Wednesday 20 June, morning.** NatWest's batch for the 19th is largely done. Ulster Bank's isn't, so the next working day starts with a significant backlog.
- **21 June.** Ulster Bank batch processing is more than a day behind. The next day's batches start before the current day's finish, and they interfere with each other.
- **25 June.** RBS and NatWest batch processing is stable, though records still need manual fixes through the week. Effort shifts to Ulster Bank.
- **10 July.** The Ulster Bank batch scheduler is fully functional again.

## What the engineers believed

The upgrade's first night had gone badly. The FCA doesn't record the reasoning behind the back-out, but undoing a change that is causing trouble is the standard safe move, and Technology Services had tested backing out the upgrade.

The FCA explains what that test covered: the team [had only tested backing out the unmodified version of the upgrade (Version 2)](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf). Going from Version 2 back to Version 1 worked. But production wasn't running Version 2. It was running Version 2A, with an extra patch. The team [was not aware](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf) that 2A couldn't be backed out to Version 1 cleanly.

So the belief was that a tested rollback was waiting. The test had been run on a different build from the one in production.

## What was actually going on

### What a batch scheduler does in a bank

The FCA's notice includes a short explainer. Banks generally post each day's transactions in the evening using a batch scheduler, which [coordinates the order in which data underlying the updates is processed](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf): withdrawals and deposits, interbank clearing, money market transactions, payroll, standing order and address changes. Each step is a "job". The scheduler puts jobs into queues and makes sure each runs in the right order. The day's processing is finished when all balances are final.

A scheduler like this is effectively the bank's ledger update. If jobs don't run, or run out of order, balances are wrong, and everything that reads balances is wrong too: ATMs, card authorisations, online banking, payments.

### Why the rollback broke the queues

Version 2A was incompatible with Version 1 because it contained the "A" patch, and the FCA calls the untested back-out of 2A [the underlying cause of the IT Incident](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf). After the back-out, a significant number of jobs [failed to appear in the batch queues](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf). The FCA names the incompatibility, together with the resulting release of incomplete batches into NatWest and Ulster Bank systems, as the actual cause.

The notice doesn't describe the patch's internals, so it isn't public exactly what the "A" patch changed that Version 1 couldn't read. The general pattern is familiar (interpretation): a newer version writes state, here queue and job definitions, in a form the older version doesn't fully understand. Rolling back the code doesn't roll back the state.

The FCA lists a second testing gap: the back-out tests [did not use representative data in the queues](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf). It says they should have used a volume of data representative of business-as-usual batch volumes; a rollback rehearsed without that says little about one done with a full night's banking in flight.

```diagram
title: the rollback nobody had rehearsed
flow: test plan -> back out V2 to V1 -> works
flow!: production -> back out V2A to V1 -> jobs vanish from queues
note: the tested build and the installed build differed by one patch
```

### How a one-night failure became three weeks

Batch processing only works if each night's run finishes before the next one starts. Staff fixed the missing jobs by [manually re-loading jobs into the batch queues](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf). That's slow. NatWest's batch nearly caught up by the next morning. Ulster Bank's didn't, and by 21 June it was more than a day behind. Then multiple days' files and jobs were in the system at once, and they [interfered with each other](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf), causing more recovery problems and more backlog.

### Shared infrastructure spread it

NatWest and Ulster Bank shared one batch scheduler. The FCA notes this [concentrated the risk of harm](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf): one software problem hit both banks. RBS had its own scheduler but was still affected, because its updates depended on timely, accurate data from NatWest and Ulster Bank, including inter-bank payments between customers. In total the incident potentially affected [635 systems](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf) in the group, 75 of them payment-related.

The FCA gives recovery dates per system. Examples:

- **ATMs** gave out-of-date balances. Some customers couldn't withdraw cash and others risked going overdrawn. Not fully functional until 27 June (RBS), 28 June (NatWest) and 8 July (Ulster Bank NI).
- **Card authorisations** were checked against wrong balances. The banks set a [£200 "stand-in" limit](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf) on debit cards so customers could still buy goods up to that amount.
- **Online and telephone banking** for NatWest weren't fully functional until 1 July, and Ulster Bank NI's until 8–9 July.

## The control failures behind the bug

The FCA fined the banks for weak IT risk management, not for the bug. Its findings include:

- Technology Services [did not sufficiently identify, understand or mitigate](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf) the risk of a batch scheduler failure, despite how central the scheduler was.
- Group Internal Audit had audited the mainframe batch processes, including back-out procedures for this scheduler, in [August 2010](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf), and identified the potential for a batch failure. Its working papers said the controls couldn't be fully tested for lack of documented evidence from previous back-outs, but this wasn't raised in the final report.
- The group's IT continuity policy focused on recovering from incidents rather than designing systems to withstand them.

## How they fixed it

The FCA judged the response itself [satisfactory](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf): Technology Services brought in extra staff and resources and used innovative approaches to speed up batch processing. Recovery meant re-loading jobs by hand, stabilising RBS and NatWest by 25 June, then working through Ulster Bank's backlog until 10 July.

## What changed afterwards

The banks ran a redress programme, paying about [£70.3 million](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf) to UK customers and £460,000 to people and firms who weren't customers. Customers filed almost 70,000 complaints. The FCA's penalty would have been [£60,000,000](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf) without a 30% discount for early settlement.

The notice also lists what Technology Services could have done to limit the damage: fewer jobs per batch scheduler, fewer dependencies between the RBS scheduler and the NatWest/Ulster Bank one, and separate schedulers for NatWest and Ulster Bank.

## The rule

A rollback plan is code that runs against production state, so it needs the same testing as a forward deployment. Test it with the exact artifact that is deployed, including hotfixes and patches, and with data that looks like a real night's load. "We tested rolling back Version 2" said nothing about Version 2A.

A second lesson (interpretation): batch systems that must finish before the next run starts have little room for delay. Once one night overran, each later night started behind, and the overlapping days made recovery harder. Plan for the case where a batch doesn't finish in its window, before it happens.

## Sources

- [Financial Conduct Authority, Final Notice to Royal Bank of Scotland Plc, National Westminster Bank Plc and Ulster Bank Ltd, 19 November 2014](https://www.fca.org.uk/publication/final-notices/rbs-natwest-ulster-final-notice.pdf): the regulator's findings on the batch scheduler upgrade and back-out, the timeline, affected systems and customers, control failures, redress and the £42 million penalty.
