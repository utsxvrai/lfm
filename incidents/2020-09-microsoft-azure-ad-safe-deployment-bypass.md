---
title: "Azure AD's safe deployment system sent a test-ring update to every ring at once"
dek: "Azure AD ships backend changes through five rings over several days, starting with a validation ring holding no customer data. A latent bug in the deployment system misread the metadata and targeted all rings at once, the update crashed the service on startup, and the same corrupted metadata broke automated rollback."
belief: "Azure AD's deployment system was supposed to start every change in a test ring with no customer data. A bug sent this one to every ring at once."
date: 2020-09-28
published: 2026-12-06
company: Microsoft
kind: outage
topics: [deploy, auth, rollback, automation]
stack: [azure-ad, safe-deployment, azure-ad-b2c]
impact: "Between about 21:25 UTC on 28 September and 00:23 UTC on 29 September 2020, sign-ins to Microsoft and third-party apps relying on Azure AD failed widely; success rates fell to 17% in the Americas."
detected_by: alert
rule: "The system that enforces staged rollout is itself production infrastructure; if it can misread a target, it can skip every stage at once, so test it, and keep a rollback path that doesn't depend on its metadata."
postmortem: https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/
sources: [https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/]
---

# Azure AD's safe deployment system sent a test-ring update to every ring at once

On 28 September 2020, sign-ins started failing across Microsoft's cloud. Starting at [approximately 21:25 UTC](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/), customers could hit errors on any authentication to any Microsoft or third-party application that depends on Azure Active Directory, including Microsoft's own services. Azure AD B2C, the consumer-identity variant, was hit too.

Microsoft's root-cause analysis gives success rates by region, averaged across customers and workloads, for the duration of the incident: [Europe 81%, Americas 17%](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/) (improving to 37% just before mitigation), [Australia 37%](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/). Asia was at 72% for the first 120 minutes and, as its business-hours peak traffic started, [dropped to 32% at its lowest](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/). Most customers were back to normal by [00:23 UTC on 29 September](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/), with infrequent failures continuing until 02:25 UTC.

The cause wasn't a bad change sneaking past review. It was the system built to make bad changes harmless, failing in a way that removed its own protection.

## What happened

From Microsoft's [RCA, tracking ID SM79-F88](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/):

- **21:25 UTC.** A service update intended for an internal validation test ring is deployed. Because of a latent defect in Azure AD's Safe Deployment Process (SDP) system, it goes to all rings concurrently, including production. The update causes Azure AD backend services to crash on startup.
- **Within 5 minutes.** Monitoring detects an unhealthy condition and engineering is engaged.
- **Next 30 minutes.** While troubleshooting, the team scales out some Azure AD services ahead of the load expected once mitigation lands, and fails some workloads over to a backup Azure AD authentication system.
- **22:02.** Root cause established; automated rollback initiated.
- **Automated rollback fails.** The SDP defect had also corrupted the deployment metadata the rollback relied on.
- **22:47.** Engineers begin manually updating the service configuration, bypassing the SDP system. The operation completes at 23:59.
- **00:23, 29 September.** Enough backend instances are healthy for normal service.
- **02:25.** All instances with residual impact recovered.

## What the engineers believed

Azure AD's deployment model is a textbook staged rollout. Changes first target a [validation ring that contains no customer data](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/), then an inner ring containing only Microsoft users, then production, across [five rings over several days](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/). A change that crashes the service on startup is exactly the kind of bug this is designed to catch: it would have crashed the validation ring, nobody outside Microsoft would have noticed, and the change would have gone no further.

The service architecture added more protection. Azure AD is ["geo-distributed"](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/) and active-active, with multiple partitions across many data centres and isolation boundaries between them. A failure in one partition or region shouldn't take down the others.

And if something did get through, there was automated rollback, which ["would normally have limited the duration and severity of impact"](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/).

So the reasonable belief was: a crashing build can't reach customers, because the first ring will catch it; and if it somehow did, rollback would undo it in minutes.

## What was actually going on

### One bug defeated every ring at once

Rings protect you by putting time and observation between a change and most of your users. That only works if the system deciding which ring a change targets is right. Here, the SDP system [failed to correctly target the validation test ring](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/) because of a latent defect in its ability to interpret deployment metadata. ["Consequently, all rings were targeted concurrently."](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/)

All the isolation in the service architecture, the partitions, the regions, the boundaries, protects against failures that start in one place. A deployment that lands everywhere at once goes straight past them. Every region got the same crashing build at the same time.

```diagram
title: what the rings were supposed to do
flow: validation ring -> inner ring -> production rings
flow!: SDP misreads metadata -> all rings at once -> crash on startup
note: the bug was in the system that enforced the order
```

The regional numbers also show something about load (this is interpretation): the Americas saw the worst success rate, and Asia's availability dropped from 72% to 32% as its business day started. Users who were already signed in were [less likely to experience issues](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/), so the harm grew with the number of new sign-ins.

### The same bug broke the way back

The team found the root cause at 22:02 and triggered automated rollback. It failed. The latent defect in the SDP system had [corrupted the deployment metadata](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/), and the rollback depended on that metadata. So Microsoft [had to resort to manual rollback processes](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/), which it says significantly extended the time to mitigate.

This is a common-mode failure: the forward path and the backward path shared one component, and that component was the thing that broke. Rollback is usually described as the safety net under deployment. Here it was hanging from the same hook.

### What held up

Not everything failed. The RCA notes that resilience measures protected Managed Identities for VMs, VM Scale Sets and AKS, with [average availability of 99.8%](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/) through the incident. And during the response, the team failed some workloads over to a [backup Azure AD Authentication system](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/). Expanding that backup system became one of the main follow-ups.

## How they fixed it

With automated rollback unavailable, engineers began at 22:47 to [manually update the service configuration](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/), bypassing the SDP system entirely. That finished at 23:59. Recovery then depended on backend instances coming back healthy, which brought service to normal for most customers by 00:23, with stragglers recovered by 02:25. The earlier scale-out was meant to handle the surge of sign-ins once things came back.

## What changed afterwards

From the [RCA](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/). Completed:

- Fixed the latent code defect in the Azure AD backend SDP system.
- Fixed the rollback system so it can **restore the last known-good metadata**, protecting against corruption.
- Expanded the scope and frequency of **rollback drills**.

Remaining:

- Additional protections in the SDP system to prevent this class of issue.
- Expedite rollout of the **Azure AD backup authentication system** to all key services, as a top priority.
- Onboard Azure AD scenarios to the automated pipeline that posts initial customer communication within 15 minutes of impact.

In March 2021, Azure AD had another major sign-in outage, [caused by key-cleanup automation](/incidents/2021-03-microsoft-azure-ad-signing-key-removal), a different mechanism but the same lesson about automation that operates on the whole fleet.

## The rule

A staged rollout is only as safe as the code that decides which stage a change goes to. That deployment system touches every service at once, so it deserves at least the same testing, staging and paranoia as the services it deploys, and a single bug in it can skip every ring. Build your rollback so it doesn't depend on the same metadata or tooling as the deploy, and drill it: "we'll just roll back" isn't a plan until you've rolled back without the tool that just broke.

A narrower practice (interpretation): make the deployment system check its own targeting. A change marked "validation ring" that resolves to every production ring is a mismatch a simple guard could refuse.

## Sources

- [Microsoft Azure status history, "RCA - Authentication errors across multiple Microsoft services and Azure Active Directory integrated applications (Tracking ID SM79-F88)", archived 15 October 2020](https://web.archive.org/web/20201015125110/https://status.azure.com/en-us/status/history/): Microsoft's official root-cause analysis with impact by region, root cause, mitigation timeline and follow-up actions.
