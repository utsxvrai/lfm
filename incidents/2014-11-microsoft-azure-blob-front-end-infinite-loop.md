---
title: "A config switch meant for Azure Table storage looped Blob front-ends in multiple regions"
dek: "A performance fix had run safely on part of production for weeks, so an engineer enabled it everywhere at once. The switch was turned on for Blob front-ends, not the Table front-ends it was tested on, and the ones that hit a bug spun in an infinite loop that also stopped them from receiving the rollback."
belief: "The change had already run safely in production for weeks, so turning it on everywhere was low risk. It was switched on for the wrong service, all at once."
date: 2014-11-18
published: 2026-12-06
company: Microsoft
kind: outage
topics: [config-change, deploy, storage, cascading-failure]
stack: [azure, azure-storage, virtual-machines]
impact: "Azure Storage had intermittent connectivity problems in multiple regions, with primary impact from 00:51 to 05:50 UTC on 19 November 2014. Dependent services, mainly Virtual Machines, were hit too, and automated VM recovery finished on 21 November."
detected_by: alert
rule: "If a rollout policy only lives in people's heads, it will eventually be skipped by someone with a good reason. Make the deploy tool enforce staged rollout, and make sure a node can always receive the rollback."
postmortem: https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/
sources: [https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/]
---

# A config switch meant for Azure Table storage looped Blob front-ends in multiple regions

On the evening of 18 November 2014 Pacific time, [00:50 UTC on 19 November](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/), Azure Storage started failing in [multiple regions](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) at once. Customers saw intermittent connectivity to storage, and everything built on storage went with it. The main dependent service was Azure Virtual Machines, which [also experienced secondary impact](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).

Microsoft says the [vast majority of customers](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) saw their impact and recovery between 00:51 and 05:50 UTC. Storage was fully resolved at 10:50 UTC. Some VMs were still broken after that, and the automated repair sweep didn't finish until [11:00 UTC on 21 November](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).

The cause was a configuration switch. It was flipped for the wrong service, across the infrastructure at once, by an engineer who had good reason to think the change was safe. The status page then made things worse.

## What happened

Times are UTC, from Microsoft's [final root cause analysis](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).

- **Weeks before.** Azure ships a code change to reduce the CPU footprint of Azure **Table** storage front-ends. It goes out disabled behind a configuration switch. The switch is turned on for Table front-ends in test, then pre-production, then a production subset, where it runs for several weeks.
- **18 November (PST).** The change has shown notable performance gains and fixed some known Table storage customer issues, so the decision is made to deploy it broadly. The switch is turned on across production in one go, not slice by slice, and on **Blob** storage front-ends.
- **19 Nov 00:50.** Multi-region storage interruption detected. Automated monitoring alerts engineers within minutes.
- **Within 30 minutes of the start.** The change is reverted globally.
- **00:51 to 05:50.** Primary multi-region storage impact. Front-ends that had already entered an infinite loop need to be restarted.
- **05:51 to 11:00.** Storage impact limited to a small subset of customers.
- **10:50.** Storage impact completely resolved. A subset of VMs is still affected.
- **11:00.** Platform automation starts finding and repairing affected VMs.
- **21 Nov 11:00.** Automated recovery completes across Azure.

## What the engineers believed

Azure had a clear, documented process for this, and Microsoft calls it **flighting**. Both code and configuration changes are supposed to go [to an internal test environment, then pre-production, then a small slice of production, then incrementally larger slices](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/). Those slices are chosen to be geographically isolated, so a new problem hits only one region of a paired set such as West Europe and North Europe.

This change had done most of that. It had passed test and pre-production, and then it had run in a production subset [for several weeks](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) with good results. Microsoft states the engineer's reasoning directly: they believed that because the change [had already been flighted on a portion of the production infrastructure for several weeks, enabling this across the infrastructure was low risk](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).

That reasoning sounds solid. Weeks of clean production running is better evidence than most changes ever get. The flaw is that the evidence was about one specific thing, Table front-ends with this switch on, and what was deployed next was something else.

## What was actually going on

### Two errors in one step

The postmortem lists [two operational errors](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) in the broad deployment:

1. **No incremental rollout.** The switch went on across the infrastructure in one step instead of in small, geographically isolated slices.
2. **Wrong target.** Validation had been against Table front-ends, but the switch was [incorrectly enabled for Azure Blob storage Front-Ends](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).

Either error alone would probably have been contained. With staged rollout, a Blob bug would have hit one slice in one region. With the right target, a global rollout would have enabled code that had weeks of production history. Together they ran untested code paths on Blob front-ends across the whole infrastructure.

The postmortem doesn't explain how the switch reached the Blob front-ends: a shared configuration key, a mistyped scope, or something else. It only says it was enabled incorrectly.

### Why nothing stopped it

The policy existed, but nothing enforced it. Microsoft says [the configuration tooling did not have adequate enforcement](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) of incremental deployment. Its summary is blunter: Azure [had clear operating guidelines but there was a gap in the deployment tooling that relied on human decisions and protocol](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).

Configuration switches are often treated as lighter than code deploys. The code is already shipped and tested, and flipping a flag feels like a small, reversible act. But a flag that turns on a code path is effectively a deploy of that code path to everything it targets. Here it was a deploy of untested Blob behaviour, at full scale.

### The loop that blocked the rollback

Turning the change on for Blob front-ends [exposed a bug](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) that sent some of them into an infinite loop, unable to serve requests. The postmortem doesn't describe the bug itself.

Detection and response were fast: alerts within minutes and a global revert within 30 minutes. The revert protected many front-ends that hadn't hit the bug yet. But the front-ends already looping [were unable to accept any configuration changes due to the infinite loop](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/). The same busy process that should have received "switch off" was the one stuck spinning. Each one had to be restarted after the revert, which is why a 30-minute rollback became hours of impact.

```diagram
title: why the rollback didn't reach everyone
flow: revert config -> healthy front-ends -> switch off, protected
flow!: looping front-ends -> can't read config -> need restart
note: the bug disabled the mechanism meant to undo it
```

### The second wave: virtual machines

VMs depend on Azure Storage (the RCA calls it secondary impact from the connectivity loss), so a storage outage became a VM outage too. Azure Compute's automated recovery brought [almost every VM](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) back without help, but a subset needed manual recovery for three different reasons:

- **Disk mount timeouts.** VMs booting while storage was still under high recovery load timed out mounting their disks. For most, a reboot once load was normal was enough.
- **Failed Windows Setup.** Windows VMs provisioned during the interruption couldn't finish setup and had to be recreated. [Linux Virtual Machines were not affected](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).
- **Network programming errors.** A [small percentage](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) of VMs in Virtual Networks couldn't be reached on their public IP endpoints, including RDP and SSH, because the network wasn't re-programmed after the storage interruption. A mitigation fixed them within hours without a reboot.

### The status page shared the failure

Microsoft spends a large part of the postmortem on communication, which it says it [fell short](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) on. The Service Health Dashboard had a primary and secondary deployment for failover. When it failed over because of the storage interruption, [the publishing tools were not able to successfully migrate from the primary to the secondary storage location](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/). The status page depended on the thing it was supposed to report on.

After that was sorted out, a header bug showed ["All Good"](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) while an advisory was active, the per-service grid didn't reflect actual status, and the VM issue was first described as affecting only a small subset of regions. With no accurate status, customers called support, call volume rose well above normal, and some customers waited.

## How they fixed it

The immediate fix was the global configuration revert, followed by restarting the front-ends stuck in the loop. Engineering then ran platform automation to find and repair VMs that hadn't recovered on their own, finishing on 21 November. Microsoft also [halted all configuration changes](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/) to examine gaps in the deployment tooling, and Azure engineers worked directly with customers to help support keep up.

## What changed afterwards

From the [final RCA](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/):

- **The tool enforces flighting.** Microsoft released an update to its deployment tooling to enforce the testing and flighting policies for standard updates, code or configuration. In its words, [the policy is now enforced by the deployment platform itself](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/).
- **VM resilience.** Improve recovery from "slow-boot" scenarios for Windows and Linux VMs, improve detection of and recovery from Windows Setup failures caused by storage incidents, and fix the networking service bug.
- **Status communication.** Fix the dashboard header misconfiguration, make the dashboard and its authoring tools more resilient, and set new social media procedures for incidents.
- **Support.** Make Microsoft Support's automation tooling and infrastructure more resilient.

## The rule

"We've tested this enough" is a claim about a specific configuration on a specific target. When the target or the scope changes, the testing doesn't carry over, and a configuration flag that turns on code is a deployment of that code. Have the tool, not the person, enforce staged rollout for config changes as well as code. Then ask what your rollback depends on. If it needs the failing process to read a new config, it won't reach the nodes that are actually failing, so plan for restarting them.

A smaller point from the same postmortem: a status page that runs on your own infrastructure can go down with that infrastructure, so check that it can still publish during a large outage.

## Sources

- [Jason Zander, "Final Root Cause Analysis and Improvement Areas: Nov 18 Azure Storage Service Interruption", Microsoft Azure blog, 17 December 2014](https://azure.microsoft.com/en-us/blog/final-root-cause-analysis-and-improvement-areas-nov-18-azure-storage-service-interruption/): Microsoft's final RCA, covering the flighting process, the two operational errors, the infinite loop, the VM secondary impact, the UTC timeline, the Service Health Dashboard failures and the improvements.
