---
title: "Heroku's smart router turned random as it scaled out, and nobody updated the docs or the metrics"
dek: "Heroku's Bamboo router queued requests so each single-threaded Rails dyno got one at a time. As Heroku added router nodes, each node's view of which dynos were busy got worse, until routing was effectively random. Docs and queue-time metrics kept describing the old behaviour for about two years."
belief: "Heroku's docs said its router sent each dyno one request at a time. As the router cluster grew, routing became effectively random, while the docs and metrics kept describing the old design."
date: 2013-02
company: Heroku
kind: bug
topics: [networking, capacity, monitoring]
stack: [heroku, ruby-on-rails, thin, new-relic, load-balancing]
impact: "Since early 2011, high-volume Rails apps on Heroku using single-threaded web servers sometimes saw severe tail latencies and poor dyno utilisation, while queue-time metrics shown to customers were wrong."
detected_by: customers
rule: "A routing guarantee that depends on each node having a global view stops being true as you add nodes. When you scale out a component, re-check every promise in your docs and every metric derived from its internal state."
postmortem: https://www.heroku.com/blog/routing_performance_update/
sources: [https://www.heroku.com/blog/routing_performance_update/, https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/]
published: 2026-12-06
---

# Heroku's smart router turned random as it scaled out, and nobody updated the docs or the metrics

In February 2013, Heroku published a blog post that began with an admission: for a couple of years customers had [occasionally reported unexplained latency](https://www.heroku.com/blog/routing_performance_update/), and until that week Heroku had [failed to see a common thread](https://www.heroku.com/blog/routing_performance_update/). The common thread was the HTTP router itself.

This wasn't a single-day outage. It was a slow drift. Since [early 2011](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/), high-volume Rails apps on Heroku running single-threaded web servers sometimes saw severe tail latencies and poor use of their dynos. They couldn't see why, because the queue-time numbers Heroku fed to monitoring tools were wrong too.

What forced it into the open was a public post by one customer. Heroku's later FAQ addresses it directly: [Why didn't Heroku take action on this until Rap Genius went public?](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/) Its answer: Heroku [didn't understand the magnitude](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/) of the confusion, and the huge response to the Rap Genius post showed it had touched a nerve.

The mechanism is a lesson in what happens to a coordination guarantee when you scale out the coordinator.

## What happened

From Heroku's [routing update](https://www.heroku.com/blog/routing_performance_update/) (16 February 2013) and its [FAQ](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/) (3 April 2013):

- **2009.** Heroku launches the **Bamboo** stack: Ruby (MRI 1.8), Rails 2.x and the Thin web server. Bamboo does not support concurrency, so one dyno process handles one request at a time. The router queues requests itself and hands each dyno one at a time.
- **May 2011.** Heroku launches the **Cedar** stack in beta. Its router drops the queuing logic and uses **random assignment**, designed for concurrent back-ends.
- **Early 2011 onward.** As traffic grows, Heroku adds nodes to the Bamboo routing cluster. Bamboo routing gradually becomes effectively random. Docs, the "How It Works" page and the queue-time metric keep describing the old behaviour.
- **June 2011.** Heroku rewrites its homepage, which drops the description of tracking long requests. The Bamboo docs are not updated.
- **February 2013.** With New Relic, Heroku fixes the queue-time metric. The Bamboo docs are corrected. Heroku publishes its routing update.
- **April 2013.** Heroku publishes the FAQ, with migration help and new tooling.

## What the engineers believed

The Bamboo router was designed for a world of single-threaded app processes, and in that world it was smart. If a dyno can do only one thing at a time, the best thing a router can do is hold requests in a queue and give each dyno a new one only when it finishes the last. That way a slow request ties up one dyno, and fast requests flow around it to idle ones.

Heroku's docs said exactly that. Until February 2013 they described the Bamboo router [only sending one connection at a time to any given web dyno](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/). The website described the router as [tracking which dynos were tied up by long HTTP requests](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/). Customers made architecture and capacity decisions based on those descriptions, which were [accurate when written](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/).

Heroku's own belief was about migration. Random routing was meant for Cedar, and customers were supposed to get the new routing [only when they deployed applications to Cedar](https://www.heroku.com/blog/routing_performance_update/). Bamboo apps would keep the old behaviour until their owners chose to move.

## What was actually going on

### The router was never one queue

The detail that unravels everything: the Bamboo router [never used a global per-application request queue](https://www.heroku.com/blog/routing_performance_update/). It was a cluster, and each node kept **its own** per-application queue. Each node knew which dynos *it* had sent work to, not what the other nodes had sent. Heroku calls this [a reasonable compromise as long as the cluster is small](https://www.heroku.com/blog/routing_performance_update/). (Heroku's two posts disagree on this point: the April FAQ says the older router [was designed with a per-app global request queue](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/) that then degraded. This post follows the February update's more detailed account.)

Heroku's own example makes it concrete. Three router nodes, two dynos. Most requests take 50 ms; a rare one takes [5000ms](https://www.heroku.com/blog/routing_performance_update/). Router 1 sends the slow request to Dyno 1 and won't send Dyno 1 anything more until it finishes. But Routers 2 and 3 don't know Dyno 1 is busy, so each may queue a request for it. Those fast requests now wait behind a five-second one, while Dyno 2 might be idle.

```diagram
title: why more routers meant worse routing
flow: one router -> sees all busy dynos -> slow req isolated
flow!: many routers -> partial view each -> queue behind slow
note: with enough nodes, per-node queues behave like random assignment
```

### Scaling out erased the guarantee

*Interpretation, following Heroku's example:* with one router, the per-node view *is* the global view. With two, each node sees about half the picture. With many, each node knows almost nothing about what the others have done, so its choice of dyno is barely better than a coin toss. In Heroku's words, as it added nodes the per-node queues became [less and less efficient, until Bamboo was effectively performing random load balancing](https://www.heroku.com/blog/routing_performance_update/).

No one changed the Bamboo routing code. This was [a pure side-effect of the expansion of the routing cluster](https://www.heroku.com/blog/routing_performance_update/). The routing cluster had stayed small [for most of Bamboo's history](https://www.heroku.com/blog/routing_performance_update/), which masked the inefficiency until growth exposed it.

### Why random routing hurts single-threaded apps so much

Random routing is fine when back-ends can handle many requests at once: a slow request occupies one slot, and others proceed. It's bad when each back-end can handle exactly one. Every time a request lands on a dyno already busy with a slow one, it waits the full duration. The more variable the request times, the worse the tail. Heroku's FAQ names the most-affected profile: [Rails apps running on Thin, with six or more dynos, and serving 1k reqs/min or more](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/), with impact growing with more dynos, more traffic or bigger variance in request times.

Cedar had the same problem from a different direction. Its router deliberately did no queuing, which is right for concurrent servers. But Heroku's docs recommended Thin, and Rails [does not yet reliably support concurrent request handling](https://www.heroku.com/blog/routing_performance_update/). A single-process Rails app on Cedar with Thin therefore got random routing to a back-end that could serve one request at a time, and requests queued at the dyno.

### The metric that went blind

The worst part was that customers couldn't see any of this. The router reported queue time and queue depth to apps through HTTP headers, which New Relic displayed. That figure came from **one router node's** queue. As the cluster grew, a single node's queue said less and less about how long a request had actually waited. Heroku's summary: [the code didn't change, but scaling out the router nodes caused the data to become increasingly inaccurate and eventually useless](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/).

So the tool customers used to decide "do I need more dynos?" was showing them a number unrelated to their real queueing. Even Heroku's own support team found the latencies [very difficult](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/) to diagnose.

### Why the docs went stale

Heroku was candid about this too. Asked why it didn't update the Bamboo docs in 2011, it said its whole product and engineering team [was focused on our new product, Cedar](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/), and that it [slipped on stewardship of our existing product](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/).

## How they fixed it

Heroku did not go back to a global queue. In the FAQ it argues that per-app global request queues come with trade-offs for availability and performance, and that it had [yet to find either a theoretical model or a practical implementation](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/) that beats random routing to back-ends that can handle multiple concurrent connections.

The fix was on the other side of the router: make each dyno able to manage its own queue. Heroku's advice was to switch to a concurrent web server such as [Unicorn or Puma on JRuby](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/), which requires Cedar. It emailed every customer with apps running Thin on more than six dynos with migration instructions, and offered hands-on migration help.

On visibility, it fixed the queue-time metric with New Relic in February 2013 [by calculating queue time using a different method](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/), and corrected the Bamboo documentation.

## What changed afterwards

From the [routing update](https://www.heroku.com/blog/routing_performance_update/) and the [FAQ](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/):

- **Documentation** rewritten to reflect how routing actually works on both Bamboo and Cedar.
- **Removing incorrect metrics** reported by Heroku or partners such as New Relic, and adding metrics that show customers how queuing affects response times.
- **2X dynos** fast-tracked, with double the memory, to allow more Unicorn concurrency for large Rails apps.
- **Visibility tools** such as the log2viz dashboard, CPU and memory logging, and HTTP request IDs.
- **Experiments with backpressure routing**, where a dyno could tell the router it was overloaded.
- A rule of thumb for customers: average queue times [above 40ms](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/) are usually a sign of a problem.

## The rule

A guarantee like "each back-end gets one request at a time" needs someone with a global view to enforce it. If you implement it with per-node state and then scale out the nodes, it degrades with every node you add, gradually and with no deploy to blame. The same is true of every metric derived from one node's local view.

So when you scale a component horizontally, treat it as a design change, not just a capacity change. Re-read what your docs promise, re-check what each metric is actually measuring, and ask which properties assumed "there's only one of us". And when customer complaints keep arriving without an obvious pattern, the pattern may be in the platform.

## Sources

- [Jesper Joergensen, "Updated Network Routing for Improved Performance" (routing performance update), Heroku blog, 16 February 2013](https://www.heroku.com/blog/routing_performance_update/): Heroku's technical explanation of the Bamboo per-node queues, the drift to random routing, Cedar's design, and the planned fixes.
- [Adam Wiggins, "Routing and Web Performance on Heroku: a FAQ", Heroku blog, 3 April 2013](https://www.heroku.com/blog/routing_and_web_performance_on_heroku_a_faq/): Heroku's follow-up FAQ covering affected apps, the stale docs and metrics, the Rap Genius post, the recommended fix and new tooling.
