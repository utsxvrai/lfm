---
title: "A datacenter lost power and App Engine's on-call found two failover runbooks"
dek: "A power failure took out about a quarter of the machines in App Engine's primary datacenter. The failover procedure existed, but on-call staff hadn't drilled it, the docs disagreed with each other, and a wrong call to move traffic back stretched the outage to two hours and twenty minutes."
belief: "Google had a procedure for failing App Engine over to another datacenter. On the day, nobody on call had practised it and the documentation described two different versions."
date: 2010-02-24
published: 2026-12-06
company: Google
kind: outage
topics: [power-cooling, human-error, database, replication]
stack: [app-engine, bigtable, gfs]
duration_min: 140
impact: "All Google App Engine applications were in varying degraded states for two hours and twenty minutes, from 7:48 AM to 10:09 AM PT."
detected_by: alert
rule: "A failover procedure nobody has drilled is not a procedure. Rehearse rare recoveries, keep one current runbook, and decide in advance who may pull the trigger."
postmortem: https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8
sources: [https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8]
---

# A datacenter lost power and App Engine's on-call found two failover runbooks

On 24 February 2010, every application on Google App Engine went into what Google called ["varying degraded states of operation"](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8) for [two hours and twenty minutes, from 7:48 AM to 10:09 AM PT](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8). Developers saw their apps return errors, then go read-only, then come back.

The trigger was physical: a [power failure in App Engine's primary datacenter](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8). But the postmortem Google published on the App Engine discussion group is notable for where it puts the blame. App Engine, it says, was designed to recover quickly from failures like this. What stretched the outage was ["internal procedural issues"](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8): an on-call team that hadn't trained on the recovery, documentation that described two different procedures, and no agreed rule for when to take a drastic step.

Google's own estimate makes the point. With the procedures it introduced afterwards, it believed this outage [would have shrunk from about 2 hours of total unavailability to about 10 to 20 minutes of partial unavailability](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

## What happened

All times are Pacific, from the [postmortem's timeline](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

- **7:48 AM.** Internal monitoring shows elevated errors from the primary datacenter. Users start posting about problems on the discussion group around the same time.
- **7:53 AM.** Google SREs email a broad audience that the primary datacenter has had a power outage. Backup generators exist, but about 25% of machines did not get backup power in time and crashed. App Engine on-call is paged.
- **8:01 AM.** The primary on-call engineer determines App Engine is down and, per procedure, pages product managers and engineering leads to handle communication.
- **8:22 AM.** Power is back, but many machines are missing. The GFS and Bigtable clusters have lost too many machines to function, so the Datastore is unusable in the primary datacenter. The on-call team agrees to run the unexpected-failover procedure for an unplanned datacenter outage.
- **8:40 AM.** The on-call engineer discovers **two conflicting sets of procedures**. Operations had changed after a recent Datastore migration. Consensus isn't reached, and people try to reach the engineers who made the procedure change.
- **8:44 AM.** While that's sorted out, the on-call engineer tries to move all traffic into a read-only state in the alternate datacenter. Traffic moves, but an unexpected configuration problem stops read-only serving from working.
- **9:08 AM.** The on-call engineer sees data suggesting the primary datacenter has recovered. Without a rubric to judge that, and unaware that historically the primary is unlikely to be usable this soon, they move traffic **back** to the primary.
- **9:18 AM.** The primary hasn't recovered and can't serve. Traffic is failed back to the alternate, and the on-call commits to the unplanned failover procedure.
- **9:35 AM.** An engineer familiar with the unplanned failover procedure is reached and starts guiding the failover. Traffic goes to the alternate in read-only mode.
- **9:48 AM.** App Engine serves externally in read-only mode from the alternate datacenter.
- **9:53 AM.** The correct procedure document is confirmed. The full read-write failover begins.
- **10:09 AM.** Failover completes without problems. App Engine is up.

## What the engineers believed

The team believed it was prepared, and on paper it was. Google writes that ["the team had planned for this sort of failure"](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8), that procedures were ready, and that significant work over the previous year had gone into handling exactly this kind of outage. A recent Datastore migration for better multihoming had [changed and improved the failure procedure significantly](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

There were two quieter assumptions too. One was that a datacenter power failure is all-or-nothing: either the building is dark or it isn't. The other was that having a procedure is the same as being able to run it.

Both turned out to be wrong. The postmortem says the on-call staff ["was unfamiliar with them and had not trained sufficiently"](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8) on this specific recovery. And Google admits it [failed to plan for a power outage that hits some, but not all, of the machines in a datacenter](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8), about 25% in this case.

## What was actually going on

### A partial power failure is worse to reason about than a total one

Backup generators were present. The problem was that [around 25% of machines did not receive backup power in time and crashed](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8). When power came back, the building looked alive. But App Engine's Datastore was built on Bigtable, which sits on GFS, and both are clusters that need enough healthy members to work. Lose too many and the cluster is down, even though most machines are fine. At 8:22 the team found that [GFS and Bigtable were not functioning because they had lost too many machines](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

That in-between state is what misled the on-call at 9:08. Power was on, most hosts were up, and some data looked like recovery. A team that had only planned for "datacenter gone" had no model for "datacenter mostly here but storage layer broken", and Google says this gap led to [incorrect analysis of the serving state of the failed datacenter and when it might recover](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

### The trade-off baked into the Datastore

The postmortem is open about a design choice that made failover hard in the first place. At the time App Engine had a single Datastore configuration that offered [low write latency combined with strong consistency, in exchange for lower availability during unexpected failure of a serving datacenter](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

*Background, not from the postmortem:* if writes are acknowledged once one datacenter has them, writes are fast, but a second datacenter can be behind at any moment. Failing over during an unplanned outage then means deciding what to do about writes that may not have reached the alternate yet. That is why an unplanned failover is a special, delicate procedure rather than a DNS flip, and why serving read-only from the alternate was a sensible first step.

The cost showed up afterwards. A small number of Datastore entity groups, belonging to [approximately 25 applications](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8), were left in an inconsistent state by the failover. Google says this was [considerably less than 0.00002% of data stored in the Datastore](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

### Three process failures stacked on top

The postmortem's "What did we do wrong?" section lists them plainly:

1. **Untrained on-call.** Procedures existed, but the on-call staff hadn't trained on this specific recovery. An engineer familiar with it wasn't reached until 9:35.
2. **Two runbooks.** Documentation for supporting the Datastore during failover [incorrectly referred to the old configuration](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8) from before the migration. At 8:40 the on-call found both versions and couldn't tell which was right. It took until 9:53 to confirm the correct one.
3. **No decision policy.** The team had [not agreed on a policy for when on-call should take aggressive user-facing actions such as an unscheduled failover](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8). Google says this led to ["a bad call of returning to a partially working datacenter"](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

```diagram
title: why the failover took two hours
flow: power fails -> 25% of hosts crash -> GFS/Bigtable down
flow!: two runbooks -> traffic sent back -> wait for the expert
note: the platform could fail over; the people had no rehearsed path
```

None of these is a software bug. The failover itself, once started with the right document, [completed without any problems](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8), starting at 9:53 and finishing at 10:09.

## How they fixed it

On the day, the fix was the failover itself. After the false start at 9:08, the team failed back to the alternate at 9:18, served read-only from 9:48, confirmed the correct procedure, and ran the full read-write failover from 9:53. At 10:09 App Engine was [considered up](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8), and a follow-up post went to the downtime-notify group at 10:19.

## What changed afterwards

The postmortem lists three procedure changes:

- **Drills for everyone on call.** Regular drills of all production procedures. Google wrote that ["this will include the rare and complicated procedures"](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8), and every team member must complete them before joining the on-call rotation.
- **Doc audits.** A [bi-monthly audit of operations docs](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8) so the needed procedures can be found and out-of-date ones are marked "Deprecated."
- **A decision framework.** A clear policy so on-call staff can make intrusive, user-facing decisions during failures quickly and without delay.

Google also announced an infrastructure change: two Datastore configurations instead of one. Customers could keep the existing low-latency, strongly consistent option with lower availability during unexpected failures, or choose [a new option for higher availability using synchronous replication for reads and writes, at the cost of significantly higher latency](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8). That is, Google stopped making the latency-versus-availability choice for everyone and handed it to developers.

## The rule

The software could fail over. What failed was people trying, under pressure, to run a rare procedure they hadn't practised, from documents that contradicted each other, with no agreed rule for when to commit. Google's own numbers say practice and clarity would have cut the outage from about two hours to [10 to 20 minutes of partial unavailability](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8).

Some practical takeaways, as interpretation rather than quotes from the postmortem. When you change a system, delete or mark the old runbook in the same change, so there is never more than one live version. Write down ahead of time when on-call may fail over, so nobody has to decide that during an incident. Plan for partial failures as well as total ones, because a building that is mostly back up can tempt you to move traffic home too early. And treat a recovery procedure nobody has run recently as something that probably won't work until someone proves otherwise.

## Sources

- [App Engine Team, "Post-mortem for February 24th, 2010 outage", google-appengine discussion group, March 2010](https://groups.google.com/g/google-appengine/c/p2QKJ0OSLc8): Google's official postmortem with the full timeline, the list of what went wrong, procedural fixes and the new Datastore configuration options.
