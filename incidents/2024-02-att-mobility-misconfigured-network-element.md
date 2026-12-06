---
title: "One unreviewed network element put AT&T's wireless network into protect mode, and re-registration kept it down"
dek: "At 2:42 AM an AT&T employee added a misconfigured network element during a maintenance window. Three minutes later the network's protection mode disconnected every device in the country. Rolling back took about two hours; getting 125 million devices to re-register took the rest of the day."
belief: "AT&T's procedures required peer review of new network elements, and a protection mode would stop a bad element from spreading. Nobody did the review, and the protection mode disconnected every device."
date: 2024-02-22
published: 2026-12-06
company: AT&T
kind: outage
topics: [config-change, human-error, capacity, cascading-failure]
stack: [mobile-core, volte, 5g, firstnet]
duration_min: 720
impact: "All AT&T Mobility voice and 5G data service failed nationwide for about 12 hours, affecting more than 125 million registered devices, blocking more than 92 million voice calls and more than 25,000 calls to 911."
rule: "A change process that relies on people choosing to follow it is not a control. Make the system refuse unreviewed changes, and size the recovery path, such as re-registration, for everyone reconnecting at once."
postmortem: https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf
sources: [https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf]
---

# One unreviewed network element put AT&T's wireless network into protect mode, and re-registration kept it down

At [2:45 AM Central Standard Time](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) on Thursday 22 February 2024, AT&T's mobile network in the United States disconnected every device registered to it. Voice calls, including calls to 911, stopped working, and so did 5G data. The outage reached [all 50 states as well as Washington, D.C., Puerto Rico, and the U.S. Virgin Islands](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf), and it hit everyone on AT&T's network: AT&T and Cricket subscribers, the FirstNet public-safety network, and smaller carriers that resell AT&T service.

The Federal Communications Commission's Public Safety and Homeland Security Bureau investigated. Its report says the outage affected [more than 125 million registered devices](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf), blocked [more than 92 million voice calls](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) and prevented [more than 25,000 calls](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) to 911 call centres. Full service took [over 12 hours](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) to return.

The trigger was a single configuration error, three minutes before the outage began. Most of the outage, though, came after the error had already been rolled back.

## What happened

Times are Central Standard Time, as given in the [FCC report](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf).

- **2:42 AM.** During a routine night maintenance window, an AT&T Mobility employee places a new network element into the production network to expand functionality and capacity. It is misconfigured.
- **2:45 AM.** The error propagates through downstream network elements and triggers an automated protective response. Every AT&T Mobility device is disconnected from voice and 5G data. The nationwide outage begins.
- **Roughly two hours later.** AT&T's Network Operations rolls back the change, removing the misconfigured element. The FCC says it took [close to two hours](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf).
- **5:00 AM.** FirstNet infrastructure, prioritized for restoration, is back.
- **5:53 AM.** AT&T starts notifying FirstNet customers, [more than three hours after the outage began](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf).
- **7:05 AM.** First public statement to AT&T Mobility customers, suggesting Wi-Fi calling.
- **Through the morning.** Mass re-registration congestion. Some devices fall back to SOS mode. Engineers turn off access to congested systems and reboot elements.
- **12:30 PM.** AT&T determines registrations have normalized, [nearly ten hours after the outage began](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf). Call failures continue, including some 911 calls through the afternoon.
- **Several hours later.** Performance indicators return to normal; full service restored, [over 12 hours after the incident began](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf).

## What the engineers believed

AT&T had two safeguards on paper.

The first was process. AT&T's [established network element design and installment procedures](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) required peer review. A second engineer checking the configuration is meant to catch exactly this kind of error before it reaches production.

The second was the network's own defence. AT&T's network was built to enter what the FCC calls **Protection Mode** when bad traffic threatened to spread, so that a fault in one element couldn't cascade into other systems. It's a sound design principle: contain the damage automatically, without waiting for a human.

So the belief was layered and reasonable: review stops bad changes, and if one slips through, the network contains it.

## What was actually going on

### The review didn't happen, and nothing noticed

The FCC is blunt about the direct cause: an employee [misconfigured a single network element](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf), and the peer review that should have stopped it [did not take place](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf).

The report breaks the error into [two steps](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf): one employee configured the element incorrectly, and **another** employee loaded the change onto the network. The fact that an unreviewed change could be loaded at all is, in the FCC's words, evidence that AT&T had [insufficient oversight and controls in place to ensure that approval had occurred prior to loading](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf). Review was something people were supposed to do, not something the tooling enforced.

Testing didn't catch it either. The FCC found [lab testing](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) didn't discover the misconfiguration or its potential impact, and that any post-installation testing failed to spot incorrect behaviour that began three minutes after the change.

### Protection Mode contained the fault by disconnecting everyone

The second safeguard worked as designed, and that was the problem. The downstream network element [lacked controls specific to mitigating this error](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf), so it passed the bad traffic further in. That triggered Protection Mode, which [shut down all network connections](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) to stop the traffic propagating. The shutdown isolated all voice and 5G data processing elements from the towers and switching elements.

Protection Mode was there [to prevent significant failures from cascading into other systems](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf). It did that job by disconnecting every customer. The FCC's finding: had the downstream element been configured with proper controls beforehand, [the outage would have been prevented](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf).

```diagram
title: three layers, each one gave way
flow: bad config -> no peer review -> loaded anyway
flow!: no downstream guard -> protection mode -> all devices dropped
note: the safeguard contained the fault by disconnecting the whole network
```

### Why the rollback didn't end the outage

Rolling back the change took close to two hours. The outage lasted more than twelve. The gap was registration.

When a phone is dropped from a mobile network, it has to re-register before it gets service again. The FCC explains: once Protection Mode lifted, [all user devices automatically tried to simultaneously re-register](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf). The flood [far exceeded what AT&T Mobility's network management systems could handle](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf). Registrations were delayed, some devices dropped back to SOS mode, and engineers spent hours shedding load and rebooting.

*Interpretation:* this is a thundering herd. A system sized for the normal trickle of devices attaching and detaching met more than 125 million registered devices trying to do it at once. Every device behaved correctly on its own. All of them together overwhelmed the registration system. The FCC put it as a design gap: AT&T built Protection Mode to drop everyone but [failed to prepare for the registration congestion](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) that recovering from it would cause.

### Why 911 failed too

The FCC notes that a phone in SOS mode can [in most instances](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) still reach 911. Here, if an AT&T device in SOS mode attached to a **non-AT&T** tower, its 911 call went through. If it attached to an **AT&T** tower, [it could not](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf), because all voice service on AT&T's network was down. Some 911 calls failed [throughout the afternoon](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) due to registration congestion, after most of the network had recovered.

## How they fixed it

The immediate fix was the rollback: remove the misconfigured element and let the network leave Protection Mode. AT&T then prioritized FirstNet, whose infrastructure was back [by 5:00 AM](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf), before commercial and residential users. For the rest of the morning, engineers fought congestion by turning off access to congested systems and rebooting, until registrations normalized at 12:30 PM and call failures tapered off over the following hours.

## What changed afterwards

According to the [FCC report](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf), AT&T:

- **Within 48 hours** added technical controls and scanned the network for any element lacking the controls that would have prevented the outage, adding them where missing.
- **Added peer-review steps** and adopted procedures to ensure maintenance work [cannot take place without confirmation](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf) that required peer reviews are complete.
- **Continued forensic work** and other resilience enhancements.

The FCC's own conclusion goes further than "follow the procedure". It says only approved changes developed under internal procedures and best practices should be loaded onto production, and that [it should not be possible to load changes that fail to meet those criteria](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf). It referred the matter to its Enforcement Bureau for potential rule violations.

## The rule

A review step that a person can skip is a suggestion, not a control. If a change must be reviewed, the deploy system should refuse to load it without a recorded approval, and then the question of whether someone remembered never comes up.

Then plan for the recovery as seriously as for the failure. Any safety mechanism that disconnects clients creates a reconnect storm when it lifts. If the system that admits clients back can't handle all of them at once, with backoff, admission control or enough capacity, the recovery becomes the outage. At AT&T, a two-hour rollback turned into a twelve-hour outage.

## Sources

- [FCC Public Safety and Homeland Security Bureau, "February 22, 2024 AT&T Mobility Network Outage: Report and Findings", 22 July 2024 (PDF)](https://docs.fcc.gov/public/attachments/DOC-404150A1.pdf): the regulator's investigation, covering the misconfigured element, Protection Mode, registration congestion, impact on 911 and FirstNet, findings, AT&T's corrective actions and the FCC's recommendations.
