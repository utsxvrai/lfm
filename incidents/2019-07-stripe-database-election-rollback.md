---
title: "Stripe's API went down twice in one day: once from a database bug, once from the fix"
dek: "A database upgrade three months old hid a failover bug that only fired when several nodes were stalled. A shard lost its primary and couldn't elect a new one, starving the API. That evening, rolling back the election code collided with a recent config change and took the API down again."
belief: "Stripe's new database version had been tested, rolled out in phases and had failed over many times. Then a failover bug and a rollback that clashed with a config change took the API down twice in one day."
date: 2019-07-10
company: Stripe
kind: outage
topics: [database, replication, rollback, cascading-failure]
stack: [database-sharding, leader-election]
impact: "The Stripe API was severely degraded from 16:35 to 17:02 UTC and again from 21:14 to 22:47 UTC on 10 July 2019; a substantial majority of API requests in those windows failed."
detected_by: alert
rule: "A fix applied during an incident is a production change too. Before rolling back in a hurry, check what else has changed since the version you're rolling back to."
postmortem: https://stripe.com/rcas/2019-07-10
sources: [https://stripe.com/rcas/2019-07-10]
published: 2026-12-06
---

# Stripe's API went down twice in one day: once from a database bug, once from the fix

On 10 July 2019, the Stripe API failed twice. The first window ran from [16:35 to 17:02 UTC](https://stripe.com/rcas/2019-07-10); the second, longer one from [21:14 to 22:47 UTC](https://stripe.com/rcas/2019-07-10). During both, [a substantial majority of API requests](https://stripe.com/rcas/2019-07-10) failed. Stripe emailed every user that had [five or more failed POST requests](https://stripe.com/rcas/2019-07-10).

Stripe's CTO David Singleton summarised the cause in one sentence: [two different database bugs and a configuration change interacted in an unforeseen way](https://stripe.com/rcas/2019-07-10), causing a cascading failure across several critical services.

The second outage is the instructive one. It was caused by the remediation for the first. The [root cause analysis](https://stripe.com/rcas/2019-07-10) is short and doesn't name the database product, but it's precise about the mechanism, and it describes a trap most on-call engineers have walked into.

## What happened

All times UTC, from the [RCA](https://stripe.com/rcas/2019-07-10).

**Before the day**

- **Three months earlier.** Stripe upgrades its databases to a new minor version. It contains a subtle, undetected fault in the database's failover system.
- **Four days earlier.** Two nodes become stalled, for reasons Stripe had not yet determined. They stop emitting replication-lag metrics but keep answering active health checks as healthy.

**First degradation**

- **16:35.** The primary node of a database cluster fails.
- **16:36.** Stripe is alerted and begins incident response.
- **16:50.** The team determines the cluster is unable to elect a primary.
- **17:00.** They restart all nodes in the cluster, and an election succeeds.
- **17:02.** The API fully recovers.

**Second degradation**

- **20:13.** Investigating the root cause, the team identifies a code path in the new minor version's election protocol that is likely causing the bug.
- **20:42.** They roll back to the previous minor version of the election protocol and monitor the rollout.
- **21:14.** High CPU usage in the database cluster. The API starts returning errors again.
- **21:26.** They identify that the rolled-back election protocol interacts poorly with a recently introduced configuration setting. Applying the fix is slowed by, among other things, CPU contention.
- **22:34.** The new configuration is rolled out and the cluster's nodes are restarted.
- **22:47.** The API fully recovers.

## What the engineers believed

Stripe had done database upgrades the careful way. The new version went through [thorough testing in our quality assurance environment](https://stripe.com/rcas/2019-07-10) and a phased production rollout, starting with less critical clusters and moving to more critical ones. It then ran for three months, through [many successful failovers](https://stripe.com/rcas/2019-07-10). Stripe also routinely exercises node failover during upgrades, maintenance and real failures.

By any normal standard, that's a proven version. The failover path had been exercised in production again and again. The belief was that **failover works, because we've watched it work.**

The second belief came later in the day and is the more human one. When alerts fired at 21:14 saying shards were unavailable, including the one from the morning, the team [initially assumed that the same issue had reoccurred](https://stripe.com/rcas/2019-07-10). The symptoms looked identical. So they ran the playbook that had worked earlier that day.

## What was actually going on

### How Stripe's data is laid out

Stripe splits data [by kind into different database clusters and by quantity into different shards](https://stripe.com/rcas/2019-07-10). Each cluster has many shards, and each shard has multiple redundant nodes. *Background, standard to primary-replica databases:* one node per shard is the primary and takes writes; the others replicate from it. When the primary dies, the remaining nodes hold an election and promote one of themselves.

### Bug one: a node that looked healthy but wasn't

Four days before the outage, two nodes stalled. The detail that matters is *how* they failed. They stopped emitting replication-lag metrics, but they [continued to respond as healthy to active checks](https://stripe.com/rcas/2019-07-10). *Interpretation:* a health check that asks "are you alive?" got "yes", while nothing asked "are you keeping up?", and the one metric that would have said "no" had simply gone quiet. A missing metric looks like no problem unless something alerts on its absence.

### Bug two: an election that couldn't finish

The new minor version had a fault in failover that [only manifested in the presence of multiple stalled nodes](https://stripe.com/rcas/2019-07-10). That's why three months of successful failovers proved nothing about this case: the fault needed a state none of them had been in.

On 10 July, one shard was in exactly that state. When its primary failed at 16:35, the shard [was unable to elect a new primary](https://stripe.com/rcas/2019-07-10). Without a primary it couldn't accept writes.

### How one shard took down the API

A single shard shouldn't be able to stop a payments API. But this shard was widely used across applications, including the API. Applications that write to it began to time out, and because of that widespread use, the unavailable shard [starved compute resources for the API](https://stripe.com/rcas/2019-07-10). *Interpretation:* this is the classic pattern where request threads or workers pile up waiting on a timed-out dependency until none are left for requests that don't touch it at all. Stripe's own follow-ups (circuit breaking, retry limits) are aimed at exactly that.

Monitoring caught the failed election [within a minute](https://stripe.com/rcas/2019-07-10). The fastest way out was to force a new election, which meant restarting the cluster. After the restart, [27 minutes after the event began](https://stripe.com/rcas/2019-07-10), the API recovered.

### The rollback that caused round two

With the bleeding stopped, the team found a likely culprit in the new election protocol and did the textbook thing: revert to the previous known-stable version for all shards of the affected cluster. They deployed it [within four minutes](https://stripe.com/rcas/2019-07-10), and the cluster was healthy until 21:14.

But Stripe had [recently introduced a configuration change](https://stripe.com/rcas/2019-07-10) to the production shards. The rolled-back election protocol and that configuration [interacted poorly](https://stripe.com/rcas/2019-07-10), causing CPU starvation on all affected shards. *Interpretation:* the RCA doesn't spell it out, but "known stable" evidently meant stable with an earlier configuration, not with the one production was now running.

```diagram
title: two outages, two different causes
flow: two stalled nodes -> no primary -> API starved
flow!: roll back election -> meets new config -> CPU starvation
note: old election code + recent config change = CPU starvation
```

Then the misdiagnosis cost time. Because it looked like the morning's failure, the team followed the same playbook, which didn't address CPU starvation. Only once they [observed the CPU starvation](https://stripe.com/rcas/2019-07-10) did they find the real cause. Applying the change was slowed by several factors, including [CPU resource contention](https://stripe.com/rcas/2019-07-10). Overloaded systems are hard to repair.

## How they fixed it

First outage: restart every node in the cluster to force a successful election.

Second outage: update the production configuration so it worked with the rolled-back election protocol, restart the shards' nodes (done at 22:34), then verify the cluster was healthy and ramp traffic back up gradually, [prioritizing services required for user-initiated API requests](https://stripe.com/rcas/2019-07-10). Full recovery came at 22:47.

## What changed afterwards

From the [RCA](https://stripe.com/rcas/2019-07-10):

- **Alert on silence.** New monitoring fires when nodes stop reporting replication lag, and when a shard enters a state that could trigger the election fault.
- **Upstream fix.** Stripe is working with the database maintainers on a fix for the underlying failover fault.
- **Contain single-shard failures.** More circuit breaking on failed operations to particular clusters, further fault isolation so one failed shard can't consume a large share of API capacity, and limits on resource use by clients retrying failed requests.
- **Safer changes during incidents.** New procedures and tooling to make rapid configuration changes by operators safer while an incident is in progress.

## The rule

Two lessons, one per outage.

The first: a health check that only asks "are you up?" will report a stalled node as healthy. Watch for metrics that *stop arriving*, not just metrics that go bad, and don't treat "failover worked last time" as proof. Failover worked many times here until it was attempted in a state no one had tested.

The second, and the one that applies everywhere: **a rollback is a deploy.** "Revert to the last known good version" assumes the rest of the world is as it was when that version was good. Here it wasn't: the config had moved on. Before rolling back under pressure, ask what else has changed since the target version last ran. When the second alert looks like the first, check that it really is the same failure before reaching for the same fix.

## Sources

- [David Singleton, "Root cause analysis: significantly elevated error rates on 2019-07-10", Stripe, 12 July 2019](https://stripe.com/rcas/2019-07-10): Stripe's official RCA with the full UTC timeline, the shard and failover background, both root causes and the remediations.
