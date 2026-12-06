---
title: "A malformed request from another GFS client crashed the storage layer under Google App Engine"
dek: "A MapReduce process in App Engine's datacenter was sending the GFS master a malformed filehandle that reliably crashed it, so the master kept restarting and failing. App Engine's failover plan assumed its data would still be readable during a failover, and with GFS gone for hours it wasn't."
belief: "Google designed App Engine's failover for partial or brief GFS outages. GFS was fully down for about three hours, so failover meant inconsistent data."
date: 2009-07-02
published: 2026-12-06
company: Google
kind: outage
topics: [storage, software-bug, dependency, replication]
stack: [app-engine, gfs, bigtable, mapreduce]
impact: "From 6:45 AM to 12:35 PM PDT, App Engine had an outage ranging from partial to complete; Datastore writes failed at 100% from 8:35 AM, and the System Status site was only intermittently available."
detected_by: engineers
rule: "Servers must validate every input from every client, including internal ones. And a failover plan that needs the failed system to be readable is not a plan for that system being down."
postmortem: https://groups.google.com/g/google-appengine/c/6SN_x7CqffU
sources: [https://groups.google.com/g/google-appengine/c/6SN_x7CqffU]
---

# A malformed request from another GFS client crashed the storage layer under Google App Engine

On Thursday, 2 July 2009, from [6:45 AM PDT until 12:35 PM PDT](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU), Google App Engine had an outage that ranged from partial to complete. Applications saw rising latency, then failed Datastore writes, then failed reads and serving errors. App Engine's System Status site, the page customers would check to find out what was going on, was [only intermittently available](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU) as well.

The cause was nothing App Engine did. Another user of GFS, Google's distributed file system, in the same datacenter was sending the GFS master a request that [reliably caused a crash](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU). The master kept restarting and crashing, and everything built on GFS went with it.

Google's postmortem, posted to the App Engine developer group a week later, is unusually candid about both parts of the story: the bug that crashed the storage layer, and the failover plan that turned out to depend on that storage layer being up.

## What happened

From the [postmortem](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU), all times PDT:

- **6:44 AM.** A GFS Site Reliability Engineer reports that the GFS master in App Engine's primary datacenter is failing and continuously restarting. Dependent services can't talk to GFS reliably.
- **7:00 AM.** App Engine's monitoring pages the on-call engineer: latency has spiked across many applications. Datastore reads are within tolerance; [between 5% and 20% of Datastore writes are failing](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU).
- **8:00 AM.** The cause is still unknown. A similar-looking issue in another datacenter the week before had been fixed by upgrading GFS, and that upgrade was already planned here later in the week. The GFS SRE starts it immediately.
- **8:07 AM.** The on-call engineer tries to update the System Status site and finds it failing. Its "isolated" servers are running in the same datacenter as App Engine and depend on the same GFS instance.
- **8:35 AM.** Datastore write failures reach 100%. Replication to the alternate datacenter is [30 minutes behind](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU); usual lag is 1 to 5 minutes. The team decides not to fail over until replication catches up.
- **9:00 AM.** The GFS upgrade finishes. The master is still failing. GFS SRE escalates to the GFS engineering team, who start live debugging.
- **10:00 AM.** Cause found: a ["query-of-death"](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU). SRE identifies the MapReduce process sending it and disables it. The master stops crashing; chunkservers start coming back by 10:30.
- **10:40 AM.** Datastore error rate is still 30% and rising. Replication delay is now [2 hours and 45 minutes](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU).
- **11:47 AM.** Datastore servers start properly; reads and writes succeed. Replication quickly catches up to zero.
- **12:00 PM.** The GFS master needs one more restart later to pick up configuration missed in the emergency upgrade. To avoid that risk, App Engine fails over to the backup datacenter.
- **12:14 PM.** Writes re-enabled in the backup datacenter. Failover complete.
- **12:35 PM.** All functionality reported restored.

## What the engineers believed

Two beliefs, both reasonable, both wrong on this day.

**Belief one: our datacenter failover will get us out of a storage problem.** App Engine had a procedure to serve from an alternate datacenter. The postmortem is explicit about its assumption: it ["relied on stored data being available for reading during the time we wanted to fail over."](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU) It was built to cope with ["partial unavailability of GFS for extended periods, and full unavailability for short periods"](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU). Full unavailability for more than three hours wasn't in the design. Google wrote: ["Frankly, we did not expect the whole persistence layer to be unavailable for nearly this long for any reason."](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU)

**Belief two: the status site is isolated.** The System Status site was hosted separately from App Engine applications and [not typically affected](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU) by their availability problems. But a configuration error in the failover procedure had left its servers in the same datacenter as the primary App Engine cluster, on the same GFS.

## What was actually going on

### The layers under App Engine

GFS is Google's low-level storage system. In Google's words, [GFS underlies Bigtable, which underlies App Engine's Datastore](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU), and GFS also stored data for App Engine's application-serving infrastructure. So a GFS problem is not a Datastore problem; it's a problem for everything at once.

*Background on GFS's design (from Google's published GFS architecture, not this postmortem):* a GFS cluster has a single master that holds file-system metadata and many chunkservers that hold the data. Clients ask the master where data lives, then talk to chunkservers directly. If the master is down, clients can't find their data, even though the chunkservers are fine.

### A query of death

The root cause: another client in the datacenter sent the master ["an improperly formed filehandle which had not been safely sanitized on the server side, and thus caused a stack overflow on the Master when processed."](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU)

The pattern is called a query of death because retrying makes it worse, not better. The master restarts, the client sends the same request again, and the master dies again. (The postmortem says the request "reliably" caused a crash and the master was "continuously restarting"; that a batch job keeps re-sending work it hasn't finished is our reading of why.) Restarting the server, or even upgrading it, doesn't help while the poison input keeps arriving. That is exactly what the timeline shows: the 8:00 AM upgrade, which fixed a similar-looking issue elsewhere, changed nothing. The crashing stopped only when the MapReduce process was found and turned off at 10:00 AM.

The bug wasn't new. Google said it had been [live for at least a year](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU). It needed a client to send that exact malformed input.

```diagram
title: why restarting didn't help
flow: master restarts -> MapReduce resends handle -> stack overflow
flow!: crash -> all GFS clients blind -> Datastore and serving fail
note: only disabling the sender stopped the loop
```

### Why they didn't just fail over

This is the part of the postmortem worth reading twice. At 8:35 AM, with writes at 100% failure, the obvious move is to send traffic to the other datacenter. But replication was 30 minutes behind, so moving traffic would have left [a random set of application data unavailable](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU), and enabling writes there would mean writing on top of stale or incomplete data.

Google's choice: ["We decided that inconsistency was not acceptable"](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU), even after an hour and a half of serving problems. They prepared to fail over once replication caught up.

But replication works by reading data from the primary and sending it to the backup; Google's delay estimates were [based on how quickly data can be read and sent to the remote datacenter](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU). The primary's data was on GFS, so with GFS down, replication couldn't make progress. By 10:40 AM the delay had grown to 2 hours and 45 minutes. The escape hatch needed the thing that was broken.

Google also noted, after the fact, that the 30-minute window was the real decision point. It said it was possible, though unlikely, that if writes had been disabled before 8 AM, replication might have caught up before GFS fully failed, and the outage might have been [a partial outage of around 30 minutes](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU). But between 7 and 8 AM there was no evidence GFS would fail for the whole cluster, so Google judged leaving writes on a reasonable decision with the information available.

### The status page on the same disk

The Status Site failure is a small version of the same lesson. A site meant to report on App Engine's health shared App Engine's storage, so it went dark exactly when it was needed. Google called communication the area where it was ["clear we could have done better"](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU); its process assumed updates could be posted to the Status Site.

## How they fixed it

Recovery came in three steps: find and disable the MapReduce sending the malformed filehandle (10:00 AM), wait for GFS chunkservers and then Datastore servers to come back (11:47 AM), and then fail over to the backup datacenter anyway (12:14 PM), because the primary's GFS master still needed one more restart and replication was finally at zero.

Google was blunt about the slow middle step: it was ["surprised by the amount of time it took for us to begin serving normally once the GFS query-of-death was identified and disabled, and this delay is unacceptable to us."](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU)

Every billed application got a [credit for all paid resource usage from the entire day of the outage](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU).

## What changed afterwards

From the [postmortem](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU):

1. **Fix the GFS bug everywhere.** Already fixed, to be pushed to all datacenters; SREs knew how to handle a recurrence in the meantime.
2. **Ship the new clustering system sooner.** An effort under way for about 10 months to make App Engine less dependent on any single GFS instance, expected in production within two months.
3. **Plan for long persistence-layer outages,** including how to get serving faster when a GFS instance is unexpectedly gone for a long time.
4. **Fix status communications.** A backup plan for when the Status Site is down; a failover-script check that the Status Site and App Engine run in different datacenters (and moves it if not); and an automated alert to on-call whenever they share one.

## The rule

Two rules, one per belief.

First: validate every input at the server, including from trusted internal clients. "Internal" is not the same as "well-formed", and on shared infrastructure the client that crashes you can belong to a completely different team. A crash that a client can trigger repeatedly needs a way to find and block that client fast.

Second: write down what your failover depends on, and test the case where that dependency is the thing that failed. App Engine's failover needed GFS to be readable; its status page needed to be somewhere else and wasn't. Both escape hatches quietly ran through the component that broke.

## Sources

- [Chris Beckmann (App Engine PM) and the Google App Engine Team, "Information regarding 2 July 2009 outage", google-appengine Google Group, 3 July 2009 and full post-mortem posted 9 July 2009](https://groups.google.com/g/google-appengine/c/6SN_x7CqffU): Google's official summary and detailed postmortem, including the timeline, root cause, failover decision, mistakes and follow-up actions.
