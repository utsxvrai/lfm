---
title: "A blank config tripped a fail-open safety net, and Cloudflare lost 55% of customer logs"
dek: "A config generator handed Cloudflare's log forwarder an empty customer list for under five minutes. An old failsafe responded by sending logs for every customer, the buffering layer tried to create about 40 times its usual number of buffers, and its own overload protection had never been switched on."
belief: "Cloudflare designed its log forwarder to fail open so that a missing config could never lose logs. The fail-open sent logs for every customer, overloaded the buffer layer, and lost 55% of logs for 3.5 hours."
date: 2024-11-14
company: Cloudflare
kind: data-loss
topics: [config-change, cascading-failure, capacity, software-bug]
stack: [go, logpush, buftee, logfwdr]
duration_min: 210
impact: "For roughly 3.5 hours about 55% of the logs Cloudflare normally sends to customers were not sent and were lost, affecting the majority of Cloudflare Logs customers."
rule: "A fail-open path is a load test you have never run. Exercise it at today's scale, and make sure the downstream overload protections are actually configured, not just written."
postmortem: https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/
sources: [https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/]
published: 2026-12-06
---

# A blank config tripped a fail-open safety net, and Cloudflare lost 55% of customer logs

On 14 November 2024, Cloudflare customers who rely on Cloudflare Logs for [compliance, observability, and accounting](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) started getting less data than usual. For [roughly 3.5 hours](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/), [about 55% of the logs](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) Cloudflare normally delivers were never sent, and they are gone for good. The incident hit [the majority of customers using Cloudflare Logs](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/).

The trigger was small and was fixed quickly: a configuration bug that lasted [under five minutes](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). The damage came from two safety mechanisms. One was designed in the feature's early days to stop log loss and, at today's scale, caused it. The other would have contained the blast, but nobody had configured it.

Cloudflare's [postmortem](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) sums it up with a seatbelt analogy, and it's a good one for any team that has written a safeguard and never tested it.

## What happened

The postmortem gives the sequence, not UTC timestamps.

1. Cloudflare made a change to support [an additional dataset for Logpush](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). That meant adding new configuration for Logfwdr, the service that decides which customers' logs to forward.
2. A separate system regenerates that Logfwdr configuration [every few minutes](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). A bug in it produced **a blank configuration**, which effectively told Logfwdr that no customers had Logpush jobs.
3. The team noticed and reverted the change in under five minutes.
4. In that window, Logfwdr's old fail-open failsafe kicked in and started forwarding events **for all customers**, not just those with jobs configured.
5. Downstream, Buftee began creating a buffer for every one of those customers. It reached [40 million buffers globally](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) in the lead-up to impact and became unresponsive.
6. The systems were so overloaded that operators [could not interact with them normally](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). Recovery needed a full reset and restart.

## What the engineers believed

Cloudflare had thought about this exact failure. Config sometimes doesn't arrive: a host might miss it because of [intermittent networking errors](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). The team had to decide what Logfwdr should do then. They chose to fail open: if the config is unavailable, send events for everyone. The cost is [sending more logs than strictly necessary](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/); the benefit is never dropping a customer's logs because of a missing file.

For a logging product that is a defensible choice. Losing logs is the one thing a log pipeline must not do, and extra logs can be filtered downstream. The team also knew a "huge increase in the number of buffers" was a possible failure mode in Buftee, and had built [mechanisms in Buftee to prevent this failure from cascading](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/).

So the belief was layered: a bad config can't lose logs because Logfwdr fails open, and a flood of buffers can't take Buftee down because Buftee has protection. Both layers existed on paper.

## What was actually going on

### The pipeline

Cloudflare describes four Go services. From the [postmortem](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/):

- **Logfwdr** accepts event logs from internal services across Cloudflare's network, decides which ones should be forwarded and where, using configuration, and sends them in batches to Logreceiver.
- **Logreceiver** sorts batches by event type and purpose. For Cloudflare Logs it splits them into per-customer batches and hands them to Buftee. It handles about [45 PB (uncompressed)](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) of customer logs per day.
- **Buftee** is a distributed buffering system with named buffers. For Cloudflare Logs there is one buffer per Logpush job, holding all logs for that zone or account. It typically handles [over 1 million buffers globally](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/).
- **Logpush** reads from Buftee buffers and pushes batches to customer destinations, such as R2. It pushes [over 600 million batches](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) a day.

For scale: on a typical day Cloudflare sends about [4.5 trillion individual event logs](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) to customers. That is less than 10% of the more than 50 trillion customer event logs it processes.

That ratio is the whole incident. Logfwdr's config is the filter that selects the small pushed slice from the huge total. Remove the filter and the slice becomes everything.

### Per-customer buffers are a feature, until they're not

Buftee keeps a buffer per job on purpose. One customer's broken destination [will not affect progress on another customer's job](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/), which avoids head-of-line blocking and lets Cloudflare encrypt and delete each customer's data separately.

The cost is that each buffer [requires resources as well as the bookkeeping](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). Buftee's load scales with the number of *distinct customers* sending logs, not only with bytes. When Logfwdr began forwarding for every customer, Buftee created buffers as logs arrived for customers it had never buffered before, roughly [40 times more buffers](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/), which Cloudflare had not provisioned the Buftee clusters to handle.

### A failsafe that aged

The fail-open was introduced [in the early days of this feature, when traffic was much lower](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/), when the potential list of customers was smaller. Back then, "send everyone's logs" was a modest overshoot. By 2024 it meant a massive spike in the number of customers whose logs were sent. In the postmortem's words, the team had [neglected to regularly test that the broader system was capable of handling a fail open event](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/).

### The protection that was never turned on

Even with the overload, Cloudflare says its systems [would have continued to send logs](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) if not for one more problem. Buftee had mechanisms to stop a buffer explosion from cascading. In the postmortem's words: [our failure in this case was that we had not configured these mechanisms](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). Had they been configured, Buftee would not have been overwhelmed.

Cloudflare calls this [the bigger failure](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/), bigger than the config bug, because Buftee's purpose is to absorb exactly this kind of mistake upstream.

```diagram
title: how a five-minute bug became a 3.5-hour loss
flow: config generator -> blank config -> Logfwdr fails open
flow!: logs for everyone -> ~40x buffers -> Buftee unresponsive
note: Buftee's overload guards existed but were never configured
```

### Why five minutes cost hours

This is the part worth remembering. The bad config was reverted quickly, but by then Buftee was so overloaded that operators [could not interact with them normally](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/). Fixing the input doesn't fix a system that has already fallen over and can't take commands. That's why recovery needed a full reset and restart, and why a [short temporary misconfiguration lasting just five minutes](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) took several hours to recover from.

The postmortem doesn't explain exactly why logs were *lost* rather than delayed. The likely reading (interpretation) is that while Buftee was unresponsive and then reset, logs that should have been buffered had nowhere to go.

## How they fixed it

The trigger was handled within minutes by reverting the change. The cascade was handled by [a full reset and restart](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/) of the overloaded systems. The postmortem gives no more detail on the recovery steps.

## What changed afterwards

From the [postmortem](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/):

- **Alerts** so that these particular misconfigurations are "impossible to miss".
- **Fixing the specific bug** in the Logfwdr configuration system and the tests that should have caught it.
- **Overload tests.** Cloudflare already runs regular "cut tests" that simulate losing a data centre or a network. It will add regular overload tests that simulate cascades like this one, so production systems are proven to handle them gracefully.

The framing behind those actions is the postmortem's own: [mistakes and misconfigurations are inevitable](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/), so the goal is systems that respond to them predictably.

## The rule

Every fallback path has a cost, and that cost grows with the system while the code stays the same. A fail-open that once meant "send a few extra logs" came to mean "multiply downstream load many times over". If you have a fail-open, fail-safe or "send to everyone" path, run it on purpose, at current scale, in a test that includes the downstream systems. And audit your safety mechanisms for the difference between *built* and *enabled*. In Cloudflare's words, [it's like having a seatbelt in a car, yet not fastening it](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/).

One more general point (interpretation): when a resource is created per tenant, put a hard cap on how many can appear per unit of time. Then an upstream bug that says "everyone is a tenant now" hits a limit instead of an outage.

## Sources

- [Jamie Herre, Tom Walwyn, Christian Endres, Gabriele Viglianisi, Mik Kocikowski and Rian van der Merwe, "Cloudflare incident on November 14, 2024, resulting in lost logs", Cloudflare blog, 26 November 2024](https://blog.cloudflare.com/cloudflare-incident-on-november-14-2024-resulting-in-lost-logs/): Cloudflare's official postmortem, covering the Logfwdr/Logreceiver/Buftee/Logpush architecture, the blank-config bug, the fail-open behaviour, the unconfigured Buftee safeguards and follow-up actions.
