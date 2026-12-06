---
title: "Software filters left over from testing helped jam Heathrow Terminal 5's baggage system on opening day"
dek: "Heathrow's new Terminal 5 had a baggage system tested with 400,000 bags. On opening day a filter added during testing was still blocking real transfer-bag messages, other configuration errors piled up, unrecognised bags filled the system, and its software froze under the re-routing load. 23,205 bags ended up sorted by hand."
belief: "BAA and British Airways believed 400,000 test bags had proven T5's baggage system. Leftover test settings and real-world volumes jammed it on day one."
date: 2008-03-27
published: 2026-12-06
company: BAA
kind: outage
topics: [config-change, deploy, capacity, cascading-failure]
stack: [baggage-handling-system, baggage-reconciliation-system, wireless-lan]
impact: "In the first 10 days British Airways cancelled 497 flights from Terminal 5, suspended acceptance of checked baggage at 17:00 on opening day, and 23,205 bags required manual sorting before being returned to passengers."
rule: "Going live is a configuration change too. Inventory every filter, stub and test setting added for testing, remove them as an explicit cutover step, and test with traffic as messy as production."
postmortem: https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm
sources: [https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm, https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54304.htm, https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54305.htm, https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54306.htm, https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm, https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm, https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm]
---

# Software filters left over from testing helped jam Heathrow Terminal 5's baggage system on opening day

Heathrow's Terminal 5 opened on 27 March 2008 [after six years of construction at a cost of £4.3bn, on time and within budget](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm). Passengers had been promised a "calmer, smoother, simpler airport experience". On the first day alone, the House of Commons Transport Committee later reported, [36,584 passengers were frustrated](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm) by the "Heathrow hassle" the terminal was supposed to end.

The baggage system was the centre of it. Bags piled up until they were [trucked off-site to be sorted](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm). British Airways, the terminal's only airline, said [23,205 bags required manual sorting](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm) before they got back to their owners, and it cancelled [497 flights](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm) over the first 10 days. BAA, the airport operator, counted [636 of 4,095 scheduled flights cancelled](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm) in the first 11 days. (The two companies' figures cover slightly different periods.)

This was not one bug. The Committee's report found [a combination of insufficient communication between owner and operator, and poor staff training and system testing](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm). But inside British Airways' written evidence is a list of software and configuration faults that any engineer who has run a go-live will recognise, including one that sounds almost too familiar: test settings that were never turned off.

## What happened

The physical move went well. BA moved aircraft and thousands of pieces of equipment overnight on 26/27 March [successfully and ahead of schedule](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm). Then the day started:

- **From 04:30.** The main staff car park fills and staff aren't redirected to the overflow early enough. At **05:20** BA realises its customer service, loading and baggage staff are [being delayed at staff security search](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm).
- **Early morning.** Some loading staff can't sign on to the Baggage Reconciliation System, which must match bags to checked-in passengers before a flight can depart. BAA said [41 users were locked out](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm), and later traced part of this to [a batch of 48 accounts incorrectly set up the day before opening](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm). Departures fall back to a manual process.
- **Through the day.** Transfer bags arriving from other airlines aren't recognised and are diverted to storage for manual sorting. Unrecognised and missed bags build up.
- **17:00.** BA [suspends acceptance of checked baggage](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm). Passengers already checked in are told their bags won't travel with them.
- **27–31 March.** Unrecognised and missed bags are pulled out of the automated system daily. Bags are sorted off-site [in Gatwick, Glasgow and Manchester](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm), and 4,274 bags go to a handling company in Milan.
- **Saturday 5 April.** A different configuration error stops the data feed between two baggage systems, leaving [no Baggage Reconciliation System capability for a full operating day](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm).
- **From 8 April.** BA operates its planned schedule from T5. The next phase of the move is postponed to June.

## What the engineers believed

Everyone knew the baggage system was the big risk, which is why it had been tested so much. BAA told the Committee that lessons from other airports had identified baggage as [the most significant risk to the successful opening](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm). So the system was finished early to allow more testing than the rest of the building. [400,000 bags of different size, shape and weight](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm) went through it before opening, including [6,000 and 12,000 bag throughput tests in concentrated two-hour periods](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm). Critical elements were duplicated so there was ["no single point of failure"](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm), and no unproven technology was used.

A fortnight before opening, BAA's strategy director was quoted saying: ["We have a world-class baggage system that is going to work perfectly on day one"](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm).

The belief: a system that has handled 400,000 test bags and peak-rate drills is ready for real ones.

## What was actually going on

### The test filter that stayed in

The most instructive fault is this one, from [British Airways' memorandum](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm):

> Software filters that were put in place for testing prior to opening to prevent specimen transfer bag messages generated during testing of the system being delivered into the "live" system elsewhere at the airport were not removed prior to the start of live operations.

During testing, T5's system generated fake transfer-bag messages. To stop those leaking into the rest of Heathrow's live systems, someone added filters. Sensible. But the filters were still there on opening day, so messages about real bags transferring to BA from other carriers [weren't received by the Terminal 5 system](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm). The bags physically arrived, the system had no message telling it where they were going, and so they were ["automatically sent to the system's storage facility for manual sorting"](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm).

BAA's evidence describes the same symptom from its side: an ["unpredictable software issue"](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm) meant the system had trouble recognising data from other airports, affecting about 2,900 transfer bags until lunchtime on Monday 31 March. The two companies describe the cause differently; BA's account is the more specific.

### Every fault added bags the system didn't understand

BA's list of other faults reads like a go-live checklist that wasn't run ([source](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm)):

- **A table set-up error** blocked some sign-ons to the Baggage Reconciliation System.
- **Wireless LAN was not working on seven stands**, so handheld scanners there couldn't reach the reconciliation system and bags processed there weren't reconciled.
- **First/last bag identification** in the reclaim hall didn't work due to software interface issues.
- **An incorrectly set configuration** stopped the data feed from the Baggage Handling System to the Baggage Reconciliation System (this caused the 5 April day without reconciliation). Data mismatches between the two meant a disproportionate number of bags were flagged as not screened to the required level, couldn't be loaded, and were recycled through the system.
- **An error in transmitting BA flight data** between BAA and its contractor SITA meant bags for some flights from Terminals 1 and 4 weren't recognised and were held for manual recoding.

Each of these produces the same thing: bags the automated system can't route, which go to manual handling or round again.

### How the system froze

BA's memo describes the cascade. The faults led to ["the progressive build up in the system of non-recognised bags, bags that had missed their flights and re-flighted bags"](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm). The system reached its physical capacity, and the Baggage Handling System software became [unable to process the volume of messages generated by the automated re-flighting process](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm) and froze. Automated re-flighting had to be switched off and replaced with a slower manual process.

BAA puts the weight elsewhere. It says the system ["performed as it should have done within its design specification"](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm). Bags entered far faster than BA's staff loaded them onto aircraft, and because the system is designed not to deliver bags onto a roller bed until the previous ones are removed, it [became full and effectively gridlocked](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm). The sources disagree on emphasis, and the Committee didn't settle it. Both accounts describe the same feedback loop: anything that slows bags leaving the system, whether people or software, fills it up.

```diagram
title: how unrecognised bags jammed T5
flow: bag enters -> message received -> routed to aircraft
flow!: test filter drops message -> bag unrecognised -> storage or recirculate
flow!: system fills -> re-flight messages flood -> software freezes
note: staff delays slowed unloading at the same time
```

### Why 400,000 test bags didn't find it

The testing assumed the rest of the operation would work. BAA's later memo admits the test programme [assumed BA would move full containers to the aircraft and load them](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm), so it ["did not adequately prove the operational capacity of British Airways"](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm). BAA's chief executive told MPs that ["It may have been that the baggage we were testing was too uniform"](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54304.htm).

And a test-only filter is, by definition, a difference between the test system and the live one. Testing can't find a bug that only exists once you stop testing. (That point is our interpretation, not the Committee's.)

Testing was also cut short. Building delays meant less time for testing and training; end-to-end integration testing of key BA IT systems was [delayed until 31 October](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm), and several planned trials were cancelled. BA's chief executive Willie Walsh told the Committee that compromising on the testing programme [was "a calculated risk and a risk that I agreed to take"](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54304.htm).

## How they fixed it

The immediate response was manual: switch off automated re-flighting, stop accepting checked bags at 17:00 on day one, pull unrecognised bags out daily and sort them by hand. Faults were found and fixed over several days; some were [identified on the first day, others took several days](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm). BA reduced its flying programme to run a more reliable service, and from 8 April it was operating its planned schedule from T5.

The second phase of the move, BA's long-haul flights from Terminal 4, was postponed from 30 April to June. The Committee noted [the second batch of moves on 5 June was successful](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54305.htm).

## What changed afterwards

BAA listed its practical lessons ([source](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54306.htm)):

- refine the parameters for live monitoring of baggage performance;
- over-provide staff search and control posts on opening day;
- set up a joint BA/BAA crisis management team at terminal level;
- link the BAA and BA baggage teams directly, with early-warning indicators and decision protocols for critical baggage scenarios.

BAA and BA also started [a daily joint T5 operations meeting and weekly joint baggage reviews](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm). BAA admitted there had been [no contingency plan](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm) to protect the baggage system if BA's baggage operation failed. BA said, in hindsight, that it [should have delayed the move](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm) to finish testing and familiarisation.

## The rule

Going live is a configuration change, and often the biggest one. Anything you add to make testing safe (filters, stubs, mock endpoints, fake accounts, test flags) is a difference between what you tested and what you ship. Keep a written inventory of them and make removing them an explicit cutover step that someone signs off.

Then test with traffic that looks like production: messy inputs, transfers from systems you don't control, slow humans downstream. And design for the case where items can't be processed. A system that diverts unrecognised work to a side channel needs to know how big that channel is, and an alarm long before it fills.

## Sources

- [House of Commons Transport Committee, "The opening of Heathrow Terminal 5", Twelfth Report of Session 2007-08, HC 543, ch. 1 Introduction, 3 November 2008 (archived)](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54303.htm): opening-day impact, 23,205 bags, the Committee's two main causes and the "work perfectly on day one" quote.
- [Same report, ch. 2 Training and testing (archived)](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54304.htm): Walsh's "calculated risk" evidence and the "too uniform" test-bag quote.
- [Same report, ch. 3 Communication (archived)](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54305.htm): BAA/BA joint working and the successful 5 June move.
- [Same report, ch. 4 Lessons learned (archived)](https://web.archive.org/web/20101014173504/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/54306.htm): BAA's lessons.
- [Memorandum from British Airways plc (T5 12), written evidence, May 2008 (archived)](https://web.archive.org/web/20101015164127/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we11.htm): the detailed list of baggage software and configuration faults, including the test filters, the cascade, and flight and bag figures.
- [Memorandum from BAA (T5 09), written evidence, 2008 (archived)](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we07.htm): BAA's account of the baggage system, testing, transfer-bag issue and gridlock.
- [Supplementary memorandum from BAA Limited (T5 09A), July 2008 (archived)](https://web.archive.org/web/20101015164126/https://publications.parliament.uk/pa/cm200708/cmselect/cmtran/543/543we08.htm): BAA's later root-cause assessment, test-programme assumptions, the 48 mis-set accounts and missing contingency plans.
