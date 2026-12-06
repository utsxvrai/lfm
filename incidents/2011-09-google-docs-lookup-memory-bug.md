---
title: "A collaboration feature exposed a memory bug that took Google Docs down for an hour"
dek: "A change to make the document list more real-time put more load on the service that finds which servers to update when a doc changes. Those lookup machines leaked memory, ran out and restarted, and each restart pushed its load onto the survivors, which then ran out faster."
belief: "Google treated the change as a collaboration improvement. Under heavy load it exposed a memory leak, and every crashing lookup server pushed more load onto the rest."
date: 2011-09-07
published: 2026-12-06
company: Google
kind: outage
topics: [software-bug, cascading-failure, capacity, rollback]
stack: [google-docs]
duration_min: 60
impact: "For about an hour, document lists, documents, drawings and Apps Scripts were inaccessible for the majority of Google Docs users."
detected_by: alert
rule: "When servers in a pool fail from load, their traffic makes the rest fail faster. Ship changes that alter load gradually, and have spare capacity or load shedding so one crash doesn't take down the pool."
postmortem: https://drive.googleblog.com/2011/09/what-happened-wednesday.html
sources: [https://drive.googleblog.com/2011/09/what-happened-wednesday.html, https://cloud.googleblog.com/2011/09/what-happened-to-google-docs-on.html]
---

# A collaboration feature exposed a memory bug that took Google Docs down for an hour

On Wednesday 7 September 2011, Google Docs stopped working for most of its users. For an outage that [lasted one hour](https://drive.googleblog.com/2011/09/what-happened-wednesday.html), document lists, documents, drawings and Apps Scripts were [inaccessible for the majority of our users](https://drive.googleblog.com/2011/09/what-happened-wednesday.html), as Google's engineering director Alan Warren wrote in a [post on 9 September](https://drive.googleblog.com/2011/09/what-happened-wednesday.html).

His postmortem, titled "What Happened Wednesday" and opening with ["Not our best week"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html), is short. But it describes, in a few sentences, one of the most common ways a fleet of servers goes down together: a bug that only shows under load, in a pool where each failure adds load to the survivors.

## What happened

All timings are relative, as given in the [postmortem](https://drive.googleblog.com/2011/09/what-happened-wednesday.html):

- **Before the outage.** Google ships a change designed to improve real-time collaboration within the document list.
- **Under heavy usage.** The change exposes a memory management bug in the lookup machines. They run out of memory and restart. Their load moves to the remaining lookup machines, which run out of memory faster.
- **Failure rate rises sharply.** Automated monitoring notices failing document access and alerts [60 seconds later](https://drive.googleblog.com/2011/09/what-happened-wednesday.html).
- **23 minutes after the first alert.** Engineers have diagnosed the problem, tied it to the feature change, and start [rolling it back](https://drive.googleblog.com/2011/09/what-happened-wednesday.html). In parallel, they double the capacity of the lookup service.
- **24 minutes later.** The rollback completes.
- **5 minutes after that.** The outage is ["effectively over"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html) as the additional capacity restores normal function.

## What the engineers believed

The change was a feature improvement, not an infrastructure change. It was meant to make the document list more live, so that when collaborators changed things, everyone would see it sooner. Changes like that look low-risk because they are about the product, not the platform.

The hidden assumption was that the services underneath could absorb whatever extra work the feature created. The bug it exposed was, in Google's words, ["only evident under heavy usage"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html). That phrase explains why it got through: whatever testing the change had, it didn't reproduce the production load that made the bug matter.

## What was actually going on

### The lookup service

Google explains a piece of Docs' architecture to set this up: ["Every time a Google Doc is modified, a machine looks up the servers that need to be updated."](https://drive.googleblog.com/2011/09/what-happened-wednesday.html) Docs is collaborative, so a change to a document has to reach every session viewing it. The lookup service answers the question "who needs to hear about this change?".

*Interpretation, not stated in the postmortem:* a feature that makes the document list update in real time likely means more modifications need fan-out, or more lookups per modification. Either way, the lookup service handles more work per user action than it did before the change.

### A leak that only matters at volume

Because of the memory management bug, the lookup machines ["didn't recycle their memory properly after each lookup"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html). That's a leak: each lookup leaves a little memory behind. At low volume, a slow leak may never matter, because processes restart for deploys or other reasons before memory runs out. At high volume, the same leak fills memory quickly. The bug was there either way; load decided whether it was harmless.

### The cascade

When a lookup machine ran out of memory, it restarted. That's normal and usually fine: a pool of servers is meant to tolerate one dropping out. But here, Google writes, ["While they restarted, their load was picked up by the remaining lookup machines - making them run out of memory even faster."](https://drive.googleblog.com/2011/09/what-happened-wednesday.html)

That sentence is the whole failure. Each crash increased the per-machine load on the survivors. Higher load meant faster leaking, so they crashed sooner, which increased the load on the rest even more. Eventually the servers [couldn't properly process a large fraction of the requests](https://drive.googleblog.com/2011/09/what-happened-wednesday.html) to access document lists, documents, drawings and scripts.

```diagram
title: why one crash led to the next
flow: more lookups -> memory leaks faster -> server restarts
flow!: load shifts to survivors -> they leak faster -> they restart too
note: the pool's own failover sped up the failure
```

*Interpretation:* this is a positive feedback loop, and it's why "N+1" capacity alone doesn't protect against load-dependent bugs. Spare capacity helps only if the extra load per machine slows the failure down. Here the extra load sped it up.

### Detection was fast; diagnosis took most of the time

Monitoring worked well. It alerted [60 seconds](https://drive.googleblog.com/2011/09/what-happened-wednesday.html) after the failure rate rose sharply. The longer part was the 23 minutes from first alert to starting the rollback: engineers had to diagnose the problem and establish that it was [correlated with the feature change](https://drive.googleblog.com/2011/09/what-happened-wednesday.html) before reverting it. Then the rollback itself took 24 minutes.

## How they fixed it

Google worked two angles at once:

1. **Roll back the change.** This removed the extra load that triggered the bug. It took [24 minutes](https://drive.googleblog.com/2011/09/what-happened-wednesday.html) to complete.
2. **Double the capacity of the lookup service.** Google did this ["to mitigate the impact of the memory management bug"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html). With twice as many machines, each one handles half the load, so it leaks more slowly and the cascade can't sustain itself.

It was the extra capacity, Google says, that ended the outage: five minutes after the rollback completed, ["the additional capacity restored normal function"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html).

## What changed afterwards

The blog post doesn't list specific changes. Warren writes that Google had assembled a list of steps that would ["reduce the chance of a future event, decrease the time required to notice and resolve a problem, and limit the scope which any single problem can affect"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html), and that some ["are not easy"](https://drive.googleblog.com/2011/09/what-happened-wednesday.html). He also promised a full incident report on the Apps Dashboard, which isn't one of the sources here.

The three goals map to the three phases of this outage: a change that triggered a latent bug, 23 minutes of diagnosis, and a failure that spread across the whole lookup pool.

## The rule

A pool of servers handles one failure by spreading its load across the rest. When servers fail **because** of load, that same mechanism spreads the failure. Know which of your failures are load-dependent (memory leaks, queue growth, slow GC), and for those, plan for the cascade rather than the single loss.

Practical takeaways, as interpretation. Roll out changes that alter load patterns gradually, and watch per-machine memory and restart rates, not just error rates, while they ramp. Keep a fast way to add capacity, because Google's doubling of the lookup service ended this outage before the bug was fixed. And make "roll back the last change" the first move, not the conclusion of diagnosis: here the rollback started 23 minutes after the alert, and the change was the cause.

## Sources

- [Alan Warren, "What Happened Wednesday", Google Docs (now Google Drive) blog, 9 September 2011](https://drive.googleblog.com/2011/09/what-happened-wednesday.html): Google's postmortem describing the feature change, the lookup service memory bug, the cascade, detection, rollback and capacity increase.
- [Alan Warren, "What Happened to Google Docs on Wednesday", Official Google Cloud Blog, 9 September 2011](https://cloud.googleblog.com/2011/09/what-happened-to-google-docs-on.html): cross-post of the same postmortem.
