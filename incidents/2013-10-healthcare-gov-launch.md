---
title: "HealthCare.gov launched on its deadline with the known problems still in it"
dek: "The US federal health insurance marketplace went live on 1 October 2013, the start of the first open enrollment period. Its account system couldn't handle the traffic, an independent review a month earlier had flagged 45 critical code errors, and end-to-end testing had never been done. GAO later found CMS was aware of these problems before launch."
belief: "The 1 October 2013 deadline couldn't slip, so untested code and known defects could go live and be fixed later. The site was down an estimated 60% of the time for some weeks in October."
date: 2013-10-01
published: 2026-12-06
company: HealthCare.gov
kind: bug
topics: [capacity, software-bug, deploy, human-error]
stack: [healthcare.gov, identity-management, cloud]
impact: "Consumers trying to enroll hit confusing errors, slow pages and outages; for some weeks in October 2013 the site was down an estimated 60% of the time, and availability was 42.9% before improving to just over 93% during November."
detected_by: customers
rule: "A fixed launch date doesn't change how much testing the system has had. If you can't move the date, cut scope, and never skip end-to-end and load testing to make room."
postmortem: https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf
sources: [https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf, https://web.archive.org/web/20150315052139/http://www.gao.gov/products/GAO-15-238]
---

# HealthCare.gov launched on its deadline with the known problems still in it

On 1 October 2013, the United States opened HealthCare.gov, the federal website where people in states without their own marketplace were supposed to compare and buy health insurance under the Affordable Care Act. People who tried to use it got [confusing error messages, slow load times for forms and pages, and in some cases website outages](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf). Many couldn't create an account, and many who did couldn't log in.

According to an HHS report cited by the Government Accountability Office (GAO), for some weeks in October 2013 the site [was down an estimated 60 percent of the time](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf). HHS's progress report put availability at [42.9 percent](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) before it was raised to just over 93 percent during November.

The failure itself wasn't unusual: big launch, not enough capacity, buggy code. What makes it worth studying is the [GAO's March 2015 report](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), which shows from the project's own documents that most of what went wrong had been written down before launch. In GAO's words, CMS (the Centers for Medicare & Medicaid Services, which ran the project) [was aware of these problems prior to initial launch in October 2013](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) and [proceeded with deployment in order to meet this deadline](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf).

## What happened

From the [GAO report](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf):

- **September 2011.** CMS issues the first statement of work for the Federally Facilitated Marketplace (FFM) system, the back end behind HealthCare.gov.
- **December 2012 and June 2013.** Independent assessments flag weak capacity planning: no hardware capacity requirements for the FFM, no capacity plan for the cloud environment, too few virtual machines and processors.
- **March 2013.** An independent verification and validation (IV&V) team finds problems in coding practices and can't locate any CMS or contractor coding standards. A CMS director raises concerns about FFM code quality in a status meeting.
- **Mid-2013.** Requirements are still being defined.
- **August 2013.** Two months before launch, integration testing with insurers isn't finished (end-to-end testing never happens before launch), and a CMS assessment finds late-stage code causing conflicts between FFM modules.
- **September 2013.** Less than a month before launch, an IV&V assessment finds 45 critical and 324 serious code errors and no evidence they are being addressed.
- **1 October 2013.** Launch. The identity management system is overwhelmed by people trying to create accounts.
- **October to December 2013.** CMS doubles the servers, swaps a virtual database for a physical one, fixes login code, and brings availability above 93% during November.

## What the people involved believed

The belief runs through the record: **the date can't move, so the shortcuts are acceptable.**

The law required the marketplaces to be [operational on or before January 1, 2014](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), and 1 October 2013 was the start of the first annual open enrollment period, which CMS had set. GAO quotes CMS officials explaining shortcut after shortcut by that deadline. On requirements, officials said they [were trying to develop the system in an expedited fashion to meet the October 2013 deadline](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf). On defects, CMS officials [agreed that some defects were not addressed prior to system launch due to the urgency in meeting the October 1, 2013, deadline](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf). On testing, officials and contractors said [there was insufficient time to conduct all the needed testing](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf).

On capacity, the belief was simply a wrong number. CMS officials told GAO they [had incorrectly estimated the number of users](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) who would visit, and the CMS Administrator testified in November 2013 that the agency had underestimated demand.

## What was actually going on

### The front door was the narrowest point

HealthCare.gov was a portal in front of many systems: the FFM's eligibility, plan management and financial modules, a Data Services Hub (DSH) that talked to the Social Security Administration, IRS, Homeland Security, Equifax and insurers, and an Enterprise Identity Management system for accounts. Every user went through identity management first.

That is where launch broke. On 1 October the identity system [was overwhelmed by the number of users attempting to create accounts](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), with nearly half a million in the first two and a half weeks of open enrollment. A slow back end produces slow pages. A failing account system means nobody gets past the first step, and every user who retries adds more load to the part that is already overloaded.

The fixes show what the bottleneck was. CMS [doubled the number of servers](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), added virtual machines for identity management and the FFM, and [replaced a virtual database with a high-capacity physical database](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) for identity management. Monthly capacity went from [25 to 400 Terabytes](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf).

### Known defects went to production

The code problems weren't discovered after launch. In September 2013 the IV&V assessment counted [45 critical and 324 serious code errors](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) across the FFM modules, with eligibility and enrollment, the part every user touched, having the most. The assessors also reported [no evidence that software coding errors were being addressed](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf).

In August 2013 CMS's own assessment found that late-stage coding didn't follow expected standards, causing [code conflicts between FFM system modules](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), and that changes were being made [on an ad-hoc basis to resolve production issues](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) rather than coordinated across teams. The contractor blamed some errors on the urgency of shipping fixes quickly. In November it told CMS it couldn't ensure each release fixed all defects because [there was not sufficient time to fix the code and retest it](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf).

Pressure caused rushed code, rushed code caused defects, and the fixes for those defects were rushed as well. HHS's own assessment concluded that [hundreds of errors in software code](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) contributed to the October downtime.

### Nobody had run the whole system together

CMS's testing framework, written in May 2011, required integration and end-to-end testing: checking that the systems [interoperate correctly, pass data and control correctly to one another, and store data correctly](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), front to back. For a site that chained a portal, an identity system, a marketplace back end, a data hub and outside agencies, that was arguably the test that mattered most.

It never happened. GAO found that [end-to-end testing of Healthcare.gov and its supporting systems did not occur prior to system launch as required](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), and integration testing with insurers wasn't finished two months before launch. The reason given was upstream: requirements were [still being defined in mid-2013](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), so software was late to reach testing, and testing had to absorb the delay.

```diagram
title: how a fixed date squeezed testing
flow: requirements late -> code late -> testing squeezed
flow!: fixed launch date -> skip end-to-end -> users find bugs
note: GAO: end-to-end testing did not occur before launch
```

### The checkpoints weren't held

GAO also found the requirements and review processes weren't followed. Of 37 eligibility and enrollment functional requirements it sampled, [20 were never approved by CMS](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf). Of 67 Data Services Hub functional requirements, none were approved by a CMS official. Several life-cycle gate reviews, including the implementation readiness review meant to confirm integration testing was finished, either weren't held or couldn't be shown to have been held. CMS officials said gate reviews were [compromised due to slippages in scheduled deliverables](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf). The checks that should have stopped the launch had been skipped for lack of time.

### The launch was also missing features

The system that went live was also incomplete. Consumers couldn't ["window shop"](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) plans without first giving personal information, small businesses couldn't buy coverage, and the financial module couldn't pay insurers, so payments needed a manual process.

## How they fixed it

From October 2013, CMS added capacity (more servers, more VMs, a physical database for identity), directed contractors to make system interactions more efficient, and fixed login bugs. By December, HHS reported the site could handle [more than 1.8 million visits a day](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), FFM response time went from [8 seconds in late October 2013 to less than 1 second by December 2013](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf), and the error rate dropped [from a 6 percent error rate to under 1 percent](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf). In January 2014 CMS also [awarded a new contract](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) to finish FFM development.

## What changed afterwards

CMS added peer reviews and quality assurance reviews, a requirements management process with traceability, a tool linking development and testing, and more formal milestone reviews. GAO found that [weaknesses remain](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) more than a year later. In July 2014 the IV&V team still found [over 11,000 critical code violations](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) in the eligibility and enrollment module, and CMS had not yet documented its new testing process. GAO recommended that CMS take [seven actions](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf) on requirements management, testing and project oversight, and that HHS improve its own oversight. HHS concurred with all of the recommendations.

## The rule

A deadline you can't move is a reason to cut scope, not a reason to skip tests. HealthCare.gov did launch with less than planned, without window shopping, small-business purchasing and insurer payments (GAO describes these as incomplete, not as deliberate cuts), but end-to-end testing didn't happen and capacity planning was weak, and those are what tell you whether the system will hold up. When every warning in a project's history ends with "but the date", nothing is left to stop the launch. Decide in advance which checks a release cannot skip, such as end-to-end tests, load tests against a realistic estimate, and open critical defects, and treat them as fixed even when the date is fixed too.

## Sources

- [US Government Accountability Office, "Healthcare.gov: CMS Has Taken Steps to Address Problems, but Needs to Further Implement Systems Development Best Practices", GAO-15-238, 4 March 2015 (PDF, archived)](https://web.archive.org/web/20150315052139/http://www.gao.gov/assets/670/668834.pdf): the full GAO report, covering capacity, code errors, testing, requirements, oversight and recovery figures.
- [GAO-15-238 product page, archived](https://web.archive.org/web/20150315052139/http://www.gao.gov/products/GAO-15-238): GAO's summary and recommendations.
