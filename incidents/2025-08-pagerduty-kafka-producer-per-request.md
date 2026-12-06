---
title: "A logging feature created a new Kafka producer for every API request, and PagerDuty's Kafka ran out of heap"
dek: "A new API-usage audit feature at PagerDuty passed Kafka settings to a Scala connector instead of a shared producer, so every request made a fresh producer. Brokers tracked about 4.2 million extra producers an hour, GC-thrashed until their heap ran out, and disrupted event ingestion twice in one day."
belief: "PagerDuty's new API-usage feature was rolled out gradually and only wrote audit messages. It created a new Kafka producer per request, and nobody linked the rollout to the outage until it happened again."
date: 2025-08-28
published: 2026-12-06
company: PagerDuty
kind: outage
topics: [software-bug, capacity, cascading-failure, monitoring]
stack: [kafka, jvm, scala, pekko-connectors-kafka]
impact: "From 03:53 to 10:10 UTC on 28 August 2025, PagerDuty rejected or delayed incoming events for some customers in its US service regions, with about 95% of API events rejected at peak, and notifications, webhooks, chat integrations and the REST API degraded; a second incident from 16:38 UTC was mitigated within about 50 minutes."
detected_by: alert
rule: "Client objects that the server tracks, such as producers, connections and sessions, must be long-lived and shared. A gradual rollout only protects you if someone ties each ramp step to the health of the shared systems it touches."
postmortem: https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/
sources: [https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/]
---

# A logging feature created a new Kafka producer for every API request, and PagerDuty's Kafka ran out of heap

PagerDuty is what many engineering teams rely on to wake them up when their own systems break. At [3:53 UTC on 28 August 2025](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/), a failure in PagerDuty's Kafka message queue started cascading through its platform and disrupted or delayed processing of incoming events for some customers in the US service regions. At peak, about [95%](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) of incoming API events were rejected with 502s. Notifications, webhooks, Slack and Microsoft Teams integrations, and the REST API were degraded.

Services were back to normal by [10:10 UTC](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/). Then, at [16:38 UTC](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/), it happened again. This time responders mitigated customer impact [within approximately 50 minutes](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/), found the cause, and rolled it back. Everything was fully restored by [20:24 UTC](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/).

PagerDuty says [no previously accepted events or data were lost](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/). The cause was how a Scala library was called: passing it settings instead of a shared producer.

## What happened

All times UTC, from PagerDuty's [postmortem](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/).

- **21 August.** A new API-usage feature is enabled for 1% of traffic.
- **27 August.** Raised to 5%, then 25% by the end of the day.
- **28 August, 03:53.** The first incident begins. Alerts point to one failing Kafka broker. Responders suspect hardware, expand the cluster and remove that broker. More brokers then run out of memory.
- **First incident, mitigation.** Responders double the Kafka heap and do a rolling restart. Kafka stabilises; the rest of the incident is spent recovering Kafka-dependent services. The status page isn't updated for [the first two hours](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) because its automation failed.
- **10:10.** All services back to normal. The team plans to investigate the trigger during business hours.
- **28 August, during the day.** The feature team, unaware of any link, raises the rollout from 25% to 75%. The heap fills again [within about two hours](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/).
- **16:38.** The second incident begins. Responders double the heap again and do a rolling restart; customer impact is limited to about 50 minutes.
- **After mitigation.** Responders correlate heap growth with the feature rollout and push a change that stops the feature publishing to Kafka.
- **20:24.** All services fully restored.

## What the engineers believed

The feature was a reasonable piece of product work. PagerDuty wanted to give customers [increased auditability and observability](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) into how their API keys were used. Each API request would emit a message to a new Kafka topic for analytics. The volume was expected to match API usage, [hundreds of millions requests per day](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/).

It was also rolled out carefully: enabled by configuration, starting at 1%, ramped over a week. That's how you're supposed to ship something that touches every request.

The belief the incident broke was that a gradual rollout protects you. It only protects you if someone links each step of the ramp to its effect. The feature team [hadn't realized](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) its rollout correlated with the outage, and after the first incident they saw a stable system and kept ramping.

## What was actually going on

### What a Kafka producer costs the broker

A producer is a client that publishes messages. PagerDuty explains that [each producer is identified by a unique producer ID](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/), and brokers keep metadata and state for each active producer to provide delivery guarantees and idempotency. That state lives in broker memory. *(Background, not from the postmortem:)* normally an application creates one producer at startup and reuses it for many messages, so the broker tracks only a few per service. PagerDuty's own words for the intended design are [using a single Kafka producer](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/).

### One producer per request

Because of [a logical error](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) in the feature, a new producer was created for every API request. The specific mistake was in using the `pekko-connectors-kafka` Scala library: [passing Kafka settings instead of a pre-created producer instance](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) made the connector build a new producer each time `send()` was called. There was no explicit `new` in the code to hint that an object was being allocated, which PagerDuty calls a visual blind spot. The library was [infrequently used](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) at PagerDuty.

Since traffic to the topic mirrored API traffic, Kafka ended up tracking [nearly 4.2 million extra producers per hour](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) at peak, 84 times the normal rate of new producers.

```diagram
title: one setting, millions of producers
flow: shared producer -> one producer ID -> small broker state
flow!: settings to send() -> producer per request -> broker heap fills
note: each producer's metadata lives in broker memory until it expires
```

### From heap pressure to a cluster-wide failure

All that per-producer metadata [led to a slow but steady increase in heap memory usage](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) on the brokers. The JVM came under pressure, started to [GC thrash](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/), spending its time collecting garbage instead of serving requests, and then exhausted the heap. It began on one broker and spread to the whole cluster.

PagerDuty notes that tuning the settings that control how long Kafka keeps producer metadata, `transaction.max.timeout.ms` and `producer.id.expiration.ms`, [would not have mitigated the issue](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) at that rate of creation.

Because Kafka is [the backbone](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) of PagerDuty's asynchronous architecture, everything downstream felt it. Services lost the ability to talk to Kafka at all, setting off chains of errors in dependent services that made recovery slow even after Kafka itself was stable.

### Why nothing was lost

Users could still act on incidents during the outage, but those changes couldn't be published to Kafka for downstream services. PagerDuty uses the [Transactional Outbox pattern](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/): *(background, not from the postmortem)* the message is written to the service's own database in the same transaction as the change, and a separate process publishes it to Kafka later. So the messages waited and were published once Kafka recovered. That design is why the outage showed up as delays rather than lost updates, and it also explains the long tail as downstream services worked through the backlog.

### Why diagnosis took two incidents

PagerDuty lists several contributing factors ([postmortem](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/)):

- **It looked like hardware.** The first alert was one broker failing, so the first response was to replace it.
- **Missing signals.** There was an observability gap on tracked producers and JVM heap in Kafka, and on producer and consumer telemetry generally.
- **A config flag, not a deploy.** The feature was ramped by configuration rather than a distinct deployment. That's meant as a safety measure, but it [made it harder to immediately connect](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) the outage to the change.
- **Alert noise.** [18 of 19 high-urgency pages](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) during the incident were webhook-related, burying the signals about core API errors.

## How they fixed it

Both times the immediate mitigation was to double the brokers' heap and do a rolling restart, which bought time. The second time, responders identified the correlation between the feature's rollout and heap growth and pushed a change that [stopped it from publishing any Kafka messages](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/). Deeper analysis afterwards found the producer-per-request bug.

Several applications [required manual intervention](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/) to recover. Runbooks for ksqlDB stream management lacked verification steps, which led to data loss in those streams that had to be backfilled with scripts that hadn't been tested recently.

## What changed afterwards

From the [postmortem](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/):

- Expanded JVM and Kafka monitoring: heap, garbage collection, producer and consumer health.
- Better service dependency mapping so cascades are easier to trace.
- Stricter change management: readiness checklists and slower ramp-ups for major rollouts, especially after a major incident.
- Better recovery mechanisms in streaming systems.
- Status page fixes: the dependency that blocked automated updates was removed, the manual runbook simplified, and regular drills added.
- Monthly chaos exercises for major-incident workflows, and clearer severity levels and roles including a dedicated comms liaison.

## The rule

Anything the server keeps state for on your behalf, such as producers, connections, sessions or prepared statements, should be created once and reused. Creating one per request turns your request rate into the server's memory growth rate. When a library hides whether it creates or reuses, read the source or measure it before it touches production traffic.

And gradual rollouts need a feedback loop (interpretation, building on PagerDuty's own findings): if a shared system degrades while a feature is ramping, the ramp should pause automatically until someone rules the feature out. Here the team ramped from 25% to 75% hours after an outage their feature had caused, because nothing connected the two.

## Sources

- [PagerDuty Engineering, "August 28 Kafka Outages – What Happened and How We're Improving"](https://www.pagerduty.com/eng/august-28-kafka-outages-what-happened-and-how-were-improving/): PagerDuty's official postmortem, covering the timeline, the producer-per-request bug in pekko-connectors-kafka, Kafka heap exhaustion, per-product impact, contributing factors and remediation.
