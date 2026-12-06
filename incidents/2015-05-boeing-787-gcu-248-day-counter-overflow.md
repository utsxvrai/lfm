---
title: "Leave a Boeing 787 powered on for 248 days and a counter overflow could cut all AC power"
dek: "A software counter inside the 787's generator control units overflowed after 248 days of continuous power, sending the unit into failsafe mode. If all four main units had been powered up together, all four would fail together, in flight or not. The FAA's interim fix: switch the airplane off and on again at least every 120 days."
belief: "The 787 has four main generator control units so that no single failure can cut its AC power. Identical software counters, started at the same power-up, meant all four could overflow and fail at the same moment."
date: 2015-05-01
company: Boeing
kind: bug
topics: [software-bug, time-handling, hardware]
stack: [avionics, embedded, generator-control-unit]
impact: "The FAA found that a Model 787 powered continuously for 248 days could lose all AC electrical power regardless of flight phase, which could result in loss of control; the emergency AD applied to every 787 and an estimated 28 US-registered airplanes."
detected_by: engineers
rule: "Redundancy only protects you from independent failures. Identical software started at the same time is one failure waiting to happen in several places at once, so stagger restarts and test for long uptimes."
postmortem: https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes
sources: [https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes, https://www.federalregister.gov/documents/2017/08/15/2017-16666/airworthiness-directives-the-boeing-company-airplanes, https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes]
published: 2026-12-06
---

# Leave a Boeing 787 powered on for 248 days and a counter overflow could cut all AC power

On 1 May 2015, the US Federal Aviation Administration published an emergency rule for every Boeing 787 in service. Its summary reads like a systems-engineering puzzle: a 787 [that has been powered continuously for 248 days can lose all alternating current (AC) electrical power](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes), because its generator control units can go into failsafe mode simultaneously. The cause was [a software counter internal to the GCUs](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes) that overflows after 248 days.

The issue was [identified during laboratory testing](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes). But the FAA judged the risk serious enough to skip the usual public comment period, stating that loss of all AC power [can result in loss of control of the airplane](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).

The interim fix was the oldest one in computing: turn it off and on again. The real fix, new GCU software, was not made mandatory until the FAA issued a follow-up rule in [October 2018](https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes).

## What happened

From the FAA's Airworthiness Directives (ADs) in the Federal Register:

- **Before April 2015.** Boeing tells the FAA about [an issue identified during laboratory testing](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes): the GCU software counter overflows after 248 days of continuous power.
- **19 and 20 April 2015.** Boeing issues Multi Operator Messages to 787 operators describing [procedures for electrical power deactivation](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).
- **23 April 2015.** The FAA issues AD 2015-09-07, applying to [all The Boeing Company Model 787 airplanes](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).
- **1 May 2015.** The AD is published and takes effect the same day. Operators must power-cycle each airplane by the latest of three deadlines (one of them [7 days after the effective date](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes)) and then [at intervals not to exceed 120 days](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).
- **August 2017.** The FAA proposes to replace the power-cycling rule, since Boeing has [developed new software](https://www.federalregister.gov/documents/2017/08/15/2017-16666/airworthiness-directives-the-boeing-company-airplanes) that addresses the counter overflow.
- **20 November 2018.** The superseding AD [takes effect](https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes), requiring the new GCU software to be installed.

## What the engineers believed

The 787's electrical power system is built around redundancy. Each engine-mounted generator has its own generator control unit. The AD refers to [the four main GCUs](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes), and the later rule refers to [each of the six GCUs](https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes) on the aircraft. The whole point of having several is that one can fail and the others keep the airplane powered.

*Interpretation:* a failsafe mode is itself a safety behaviour, and with several GCUs on board, one unit dropping into it is the kind of single failure the design is meant to absorb.

The implicit belief, common to almost every redundant system, was that **the redundant units fail independently.** The FAA documents don't say what anyone assumed about uptime, or why the counter was sized the way it was.

## What was actually going on

### A counter with an end

The AD says only that a software counter inside the GCUs [will overflow after 248 days of continuous power](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes), causing that GCU to go into failsafe mode. It doesn't say what the counter counts or how wide it is.

*Interpretation, not from the FAA:* the number 248 is suggestive. A signed 32-bit integer tops out at 2,147,483,647. Count hundredths of a second in it, and it reaches that limit after 21,474,836 seconds, which is about 248.55 days. That is consistent with a centisecond tick counter stored as a signed 32-bit value, which would wrap to a large negative number and look like time running backwards. The FAA documents don't confirm this, so treat it as a plausible explanation for the number, not as the documented design.

Whatever the exact representation, this is the classic uptime-counter bug: a counter that starts at power-on grows until it no longer fits. The AD's description of the result is short: the overflow causes [that GCU to go into failsafe mode](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).

### Why redundancy didn't help

Here is the part that turns a nuisance into an airworthiness emergency. The FAA spells it out: [if the four main GCUs (associated with the engine mounted generators) were powered up at the same time](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes), after 248 days all four go into failsafe mode at the same time, resulting in a loss of all AC power [regardless of flight phase](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).

That's the trap. The GCUs are physically separate, but they run the same software, they start counting at the same moment (when the airplane is powered up), and they count at the same rate. Their failures are not independent. They are a single timer, copied four times.

```diagram
title: four redundant units, one shared clock
flow: power on -> 4 GCUs count -> 248 days pass
flow!: counters overflow -> all 4 failsafe -> no AC power
note: separate hardware, same software, same start time
```

Normal redundancy analysis asks "what if one unit fails?" and is satisfied that the others carry on. A time-based software fault ignores that question, because it fires on every unit that shares the same clock and start time.

### Why "nobody leaves it on that long" isn't a defence

The FAA did not treat 248 days as theoretical. It found [the risk to the flying public](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes) justified making the rule effective immediately, without prior notice and comment, because loss of all AC power can result in loss of control of the airplane. It issued the AD at all because it judged the unsafe condition [likely to exist or develop in other products of the same type design](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes). The FAA also did not allow special flight permits under this AD.

## How they fixed it

### Interim: reboot the airplane

The 2015 AD is explicitly an [interim action](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes). It requires a repetitive maintenance task: electrical power deactivation, following Boeing's operator message. Operators had to do it by the latest of: within 120 days of the last deactivation, within 120 days of the airplane's original airworthiness certificate, or [within 7 days after the effective date](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes). After that, again at least every 120 days. The main and APU batteries did not need to be disconnected.

The FAA's cost estimate shows how cheap the workaround was: [1 work-hour](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes) per deactivation, $85 per airplane per cycle, across [28 airplanes of U.S. registry](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).

*Interpretation:* power-cycling restarts the counters, and a 120-day interval stays well inside the 248-day limit.

### Permanent: new GCU software

The FAA said the manufacturer was developing [a GCU software upgrade](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes). In August 2017 it proposed superseding the 2015 AD, because Boeing had developed new GCU software that [addresses the software counter overflow anomaly](https://www.federalregister.gov/documents/2017/08/15/2017-16666/airworthiness-directives-the-boeing-company-airplanes). The final rule, effective [November 20, 2018](https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes), requires installing the new software, which includes loading new operational program software into [each of the six GCUs](https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes), and ends the repetitive power-down requirement once the software is in place. By then the FAA estimated it affected [55 airplanes of U.S. registry](https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes).

## What changed afterwards

The documented change is the software fix and the regulatory sequence above: an emergency workaround in 2015, a proposed software fix in 2017 and a mandatory one in 2018. The FAA documents don't describe changes to Boeing's or the GCU supplier's test practices, so we won't guess at them.

The good news is in the first line of the FAA's discussion: the problem was [identified during laboratory testing](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes).

## The rule

Redundancy protects you only from *independent* failures. Several copies of the same software, started at the same moment and counting at the same rate, are not independent. They are one failure scheduled to happen in several places at once. When you rely on N replicas, ask what they share: code, configuration, certificates, start time, clock. Anything shared can take them all down together.

Two practical habits follow. First, find every counter and timestamp that grows with uptime and test what happens at the moment it overflows, using simulated time if you must. Second, if you depend on restarts to stay healthy, stagger them so replicas never share an expiry date. For the 787, the regulator's interim answer was a scheduled reboot. That's a legitimate fix when the clock is the bug, but only if you know which clock it is.

## Sources

- [FAA, "Airworthiness Directives; The Boeing Company Airplanes", AD 2015-09-07, Federal Register, 1 May 2015](https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes): the emergency rule describing the 248-day GCU counter overflow, the four-GCU common failure, the 120-day power-deactivation requirement and cost estimates.
- [FAA, "Airworthiness Directives; The Boeing Company Airplanes", proposed rule, Federal Register, 15 August 2017](https://www.federalregister.gov/documents/2017/08/15/2017-16666/airworthiness-directives-the-boeing-company-airplanes): proposal to supersede AD 2015-09-07 with installation of new GCU software that addresses the counter overflow.
- [FAA, "Airworthiness Directives; The Boeing Company Airplanes", final rule, Federal Register, 16 October 2018](https://www.federalregister.gov/documents/2018/10/16/2018-22152/airworthiness-directives-the-boeing-company-airplanes): the superseding AD, effective 20 November 2018, requiring the new software on all six GCUs.
