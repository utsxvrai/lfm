---
title: "A global restart to relieve one overloaded datacenter took App Engine's routers down everywhere"
dek: "Load was building on App Engine's traffic routers in one datacenter, so Google restarted the routers globally. Restarting routers plus the rising load dropped the healthy count below the minimum, the survivors overloaded, and the failure spread to every datacenter until a full restart with gradual ramp-up."
belief: "Google treated a global restart of the traffic routers as a safe fix for overload in one datacenter. The restart reduced healthy capacity enough to spread the overload to every App Engine datacenter."
date: 2012-10-26
published: 2026-12-06
company: Google
kind: outage
topics: [capacity, cascading-failure, networking]
stack: [google-app-engine, traffic-routers]
duration_min: 240
impact: "From about 7:30 to 11:30 AM US/Pacific, about 50% of requests to App Engine applications failed; paid apps received a credit of 10% of their October usage."
detected_by: alert
rule: "Never take capacity out of a fleet that is already overloaded. Restart in small batches with a floor on healthy instances, and recover a cascading failure with admission control and a gradual ramp-up."
postmortem: https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html
sources: [https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html]
---

# A global restart to relieve one overloaded datacenter took App Engine's routers down everywhere

On Friday 26 October 2012, Google App Engine, Google's platform-as-a-service for web applications, failed for half its traffic for about four hours. From [approximately 7:30 to 11:30 AM US/Pacific, about 50% of requests](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html) to App Engine applications failed, and applications saw [increased latencies and time-out errors](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html).

The post-incident note from Peter S. Magnusson, App Engine's engineering director, was blunt: ["App Engine is not supposed to go down."](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html) Google pointed out that App Engine hadn't had a widespread system outage since the High Replication Datastore launched in [January 2011](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html).

The widespread outage didn't start with the overload in one datacenter. It started with the fix for that overload: a global restart of the traffic routers, meant to relieve one datacenter, took enough capacity out of a stressed fleet to tip all of it over.

## What happened

All times US/Pacific, from Google's [summary](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html):

- **4:00 AM.** Load starts rising on the traffic routers in one App Engine datacenter.
- **6:10 AM.** Load on those routers passes the paging threshold.
- **6:30 AM.** Google starts a global restart of the traffic routers to deal with the load in the affected datacenter.
- **7:30 AM.** The global restart plus the extra load unexpectedly drops the number of healthy traffic routers below the minimum needed for reliable operation. The remaining routers overload, the failure spreads to all App Engine datacenters, and applications see consistently elevated errors and latency.
- **8:28 AM.** The google-appengine-downtime-notify list is updated to say Google is aware and working on it.
- **11:10 AM.** Google determines the traffic routers are trapped in a cascading failure, and the only option is a full restart with gradual traffic ramp-up.
- **11:45 AM.** Ramp-up completes and App Engine is back to normal.

## What the engineers believed

The page at 6:10 AM was about one datacenter. The response, a global restart of the traffic routers, assumed a restart would relieve the pressure: overloaded processes in a bad state come back clean, and whatever had built up gets cleared.

That assumption is often right. Restarts do clear leaks, stuck connections and pathological internal state. Google doesn't say how the restart was sequenced, but the usual expectation (interpretation) is that each router is out of service only briefly, so total capacity barely drops. Google's own word for what happened next is ["unexpectedly"](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html): nobody planning the restart expected it to push the healthy router count below the safe minimum.

## What was actually going on

### Restarting removes capacity, and the fleet had none to spare

Every router being restarted serves no traffic until it's back and warm. In a fleet with headroom, that's fine. In a fleet already overloaded, each restarted router moves its share of traffic onto routers that are already struggling.

Google's summary gives the mechanism in one line: the global restart [plus additional load](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html) reduced the count of healthy routers below the minimum required for reliable operation. Two things were happening at once: there was additional load (it had been building in one datacenter since 4:00 AM; the note doesn't say how it evolved after that), and capacity was falling because of the restart. The gap between them closed from both sides.

### How overload cascades through a router fleet

The post doesn't detail the routers' internals, so the following is the standard mechanism (background, not from Google's note). When a server is pushed past its capacity, it doesn't just slow down a little. Queues grow, requests time out, and clients retry. Health checks can fail because the server is too busy to answer them, so the load balancer removes it, and its traffic moves to the remaining servers. Those servers then cross the same line. Each removal makes the next one more likely, and that feedback loop is what Google means by routers [trapped in a cascading failure](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html).

Here it also crossed datacenter boundaries. The overload in the remaining routers [spread to all App Engine datacenters](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html). The incident began as a problem in one place and was spread fleet-wide by an action applied fleet-wide.

```diagram
title: how a fix for one datacenter broke all of them
flow: load rises in one DC -> page fires -> global router restart
flow!: restart removes capacity -> healthy routers below minimum -> overload spreads to all DCs
note: load went up while capacity went down
```

### Why it couldn't recover on its own

Google doesn't explain this part, so this is interpretation: a fleet stuck in a cascading failure usually can't heal while traffic keeps arriving at full rate. Any router that recovers immediately receives more traffic than it can handle and falls over again. That fits Google's 11:10 AM conclusion that there was [no option other than to perform a full restart with gradual traffic ramp-up](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html): bring every router up together and let traffic in slowly, so no router is overloaded while it warms up.

## How they fixed it

At 11:10 AM, with routers stuck in the cascade, Google restarted the whole traffic router fleet and ramped traffic back up gradually. Ramp-up finished at 11:45 AM.

Google said [no application data was lost](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html), application behaviour came back without developers having to do anything, and no code or configuration changes were needed.

## What changed afterwards

From Google's [note](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html):

- **More routing capacity.** Google increased App Engine's traffic routing capacity.
- **Configuration changes** to reduce the chance of another cascading failure.
- **Router scaling work.** Several projects already under way to let the traffic routers scale further, reducing the likelihood of cascading failures.
- **Credits.** Paid applications automatically received a credit of [ten percent of their usage for the month of October](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html), on their November bills.

Google's note is brief and doesn't say what drove the load increase that started at 4:00 AM.

## The rule

A restart is a capacity change. In a healthy fleet it costs almost nothing, but in an overloaded fleet it takes capacity away exactly when it's needed. Before restarting anything under load, work out how much capacity is left at the worst point of the restart, and enforce a floor on healthy instances that the restart can't go below.

And once a fleet is in a cascade, letting it recover under full load usually fails (interpretation, consistent with Google's chosen fix). Recovery means shedding or gating load, bringing capacity back together, and ramping traffic in gradually, so each server has time to become healthy before it gets its full share.

## Sources

- [Peter S. Magnusson, "About today's App Engine outage", Google App Engine blog, 26 October 2012](https://googleappengine.blogspot.com/2012/10/about-todays-app-engine-outage.html): Google's official incident summary with the timeline, the traffic router cascade, recovery, credits and follow-up actions.
