---
title: "Slack's 2-22-22 outage: a slow Consul upgrade emptied the caches in front of an expensive query"
dek: "A careful, sequential Consul agent restart kept pulling memcached nodes out of Slack's cache ring, and a fast new control plane kept replacing them with empty ones. Behind the cache sat a query that had to hit every database shard on a miss. At peak traffic the cache hit rate fell past a tipping point, the database couldn't keep up, and the cache couldn't refill."
belief: "Slack restarted Consul agents slowly, one by one, so no single restart would matter. Each restart emptied a cache node, and enough of them overloaded the database."
date: 2022-02-22
published: 2026-12-06
company: Slack
kind: outage
topics: [cache, database, cascading-failure, capacity]
stack: [memcached, mcrouter, consul, vitess, mysql]
impact: "Many Slack users were unable to connect; clients that needed to boot failed or were throttled while the database tier was overloaded."
detected_by: alert
rule: "If a cache miss costs much more than a hit, your database is sized for your hit rate, not your traffic; treat anything that empties cache nodes as a capacity event."
postmortem: https://slack.engineering/slacks-incident-on-2-22-22/
sources: [https://slack.engineering/slacks-incident-on-2-22-22/]
---

# Slack's 2-22-22 outage: a slow Consul upgrade emptied the caches in front of an expensive query

On 22 February 2022, [just after 6 a.m. Pacific Time](https://slack.engineering/slacks-incident-on-2-22-22/), Slack users started having trouble connecting. Tickets came in from users, some of Slack's own staff couldn't use Slack, and several engineering teams were paged at almost the same moment. The incident commander, Laura Nolan, was among those [unable to connect to Slack](https://slack.engineering/slacks-incident-on-2-22-22/), which she notes made the job harder.

Nolan's postmortem calls it ["a textbook example of complex systems failure"](https://slack.engineering/slacks-incident-on-2-22-22/): no single bad deploy, no broken component, but a combination of a routine maintenance rollout, a new and efficient cache control plane, and one expensive query. Together they pushed Slack into what the postmortem, citing a 2021 HotOS paper, calls a metastable state: a bad state that keeps itself going after the trigger is gone.

## What happened

From Slack's [postmortem](https://slack.engineering/slacks-incident-on-2-22-22/):

- **The week before.** Slack is upgrading the Consul agent on its fleet. Each percentage-based rollout step upgrades the binary on 25% of hosts, followed by a slow, sequential restart of the agent. Two 25% steps run the prior week without incident.
- **22 February.** The third 25% step runs. As agents on memcached hosts restart, those cache nodes drop out of service discovery and are replaced with empty ones. The cache hit rate falls, and Slack hits its daily traffic peak.
- **Just after 6 a.m. PT.** User tickets, internal reports and alerts arrive almost together. One Vitess keyspace, holding channel membership sharded by user, is severely overloaded.
- **Early in the response.** The team pauses the Consul restarts, before suspecting they're related. It doesn't help; the system is already in cascading failure.
- **Mitigation.** Slack throttles client boot requests. Users with already-booted clients see more normal service; users who need to boot mostly can't connect. A first attempt to raise the throttle goes too far and overloads the database again, so the team cuts back and raises it in smaller steps.
- **Recovery.** Engineers change the expensive query to read from Vitess only for data missing from the cache, and to read from replicas as well as primaries. Caches refill, database load falls, and the boot rate limit is raised back to normal.

## What the engineers believed

The Consul rollout was designed with care. It upgraded 25% of the fleet at a time, then restarted agents sequentially and ["fairly slow"](https://slack.engineering/slacks-incident-on-2-22-22/), specifically to avoid a coordinated wave of restarts that might destabilise a service. Two identical steps had already gone fine the previous week.

The cache control plane was new and better than what came before. Slack's memcached ring was managed by Mcrib, which watches Consul and, when a memcached instance disappears, promotes a spare to replace it. Mcrib had replaced an older scheme based on Consul locks that had contention problems, and it ["solved that issue very effectively"](https://slack.engineering/slacks-incident-on-2-22-22/).

And the expensive query was safe in practice. Group DM membership is immutable, so it had a long cache TTL and was ["almost always available via the cache"](https://slack.engineering/slacks-incident-on-2-22-22/). An inefficient query that almost never runs is a reasonable thing to leave alone.

Each belief was true on its own. The outage came from what they did together.

## What was actually going on

### How a Consul restart empties a cache node

Slack's cache tier is memcached, fronted by Mcrouter, which uses consistent hashing over an ordered list of healthy hosts. Mcrib generates that list from the Consul service catalog.

When a Consul agent shuts down, it deregisters its node and that node's services from the catalog, and re-registers them when it comes back. On a memcached host, that brief deregistration looks to Mcrib like a dead cache node. Mcrib does what it was built to do: promotes a spare into that slot. The spare is empty. And when the original node returns, Mcrib flushes it before reuse, [to avoid inconsistent data](https://slack.engineering/slacks-incident-on-2-22-22/).

So each agent restart on a memcached host produced, in effect, a cold cache slot. A slow, sequential rollout produced a steady stream of them. On 22 February the stream ran into the daily traffic peak.

### The query behind the cache had to ask every shard

During client boot, Slack fetches the list of users in each of your group DMs. That data was read from a Vitess keyspace holding channel membership **sharded by user**. That layout makes "which channels is this user in?" cheap. "Which users are in this channel?" is the opposite question, and with user as the shard key, the only way to answer it is a [scatter query](https://slack.engineering/slacks-incident-on-2-22-22/) sent to every shard in the keyspace.

Slack did have a keyspace sharded by channel, which would have served this query efficiently, but the user-sharded one had columns the channel-sharded one lacked.

Normally the result was cached per channel, so the scatter query rarely ran. But because one missing channel triggered a query to every shard, a partly empty cache had an outsized effect. In the postmortem's words, with a significant portion of the cache unavailable, ["nearly all users needed to successfully query every shard of the keyspace"](https://slack.engineering/slacks-incident-on-2-22-22/), and database read load [increased superlinearly](https://slack.engineering/slacks-incident-on-2-22-22/) as the miss rate grew.

### The tipping point

Here's what turned a load spike into an outage. Most queries to that keyspace started timing out. A query that times out returns nothing, so nothing gets written back into the cache. So the cache couldn't refill, so the hit rate stayed low, so the load stayed high.

Slack describes the two stable states. When healthy, high hit rates keep database load low, which keeps the cache full. Past the tipping point, [lower cache hit rates result in high database load and problems filling the cache](https://slack.engineering/slacks-incident-on-2-22-22/). And the system tends to stay in whichever state it's in [unless there is an external intervention](https://slack.engineering/slacks-incident-on-2-22-22/). That's why pausing the Consul restarts did nothing: the trigger was gone, but the feedback loop no longer needed it.

```diagram
title: the loop that kept the outage going
flow: Consul restarts -> empty cache slots -> scatter-query misses
flow!: DB overload -> queries time out -> cache can't refill
note: once past the tipping point, removing the trigger doesn't help
```

Client retries added to the load. Slack's clients already use exponential backoff with jitter, and the postmortem notes that automated retries [still contributed](https://slack.engineering/slacks-incident-on-2-22-22/). Slow boot requests also consumed database resources and caused requests from already-booted clients to fail.

### The new component made it worse by being good

The most interesting line in the postmortem is about Mcrib. It contributed ["not by being incorrect or inefficient — quite the opposite."](https://slack.engineering/slacks-incident-on-2-22-22/) Mcrib detected downed memcached instances and repaired the ring faster than the old scheme. That speed meant more churn: every brief deregistration became a promoted spare and a flushed node. (Our reading, not the postmortem's: a slower mechanism might have let a briefly restarting node come back with its contents intact.) A better component made the overall system less safe.

## How they fixed it

Recovery took the external intervention the postmortem describes:

1. **Shed load.** Throttle client boot requests, so already-connected users could work and fewer database queries timed out, which gave the cache a chance to fill. Raising the throttle had to be done in small steps after one too-large increase pushed the database back over.
2. **Make misses cheaper.** Change the query to fetch from Vitess only the data missing from memcached, rather than reading every shard on each miss.
3. **Spread the reads.** Because GDM membership is immutable and tolerates staleness, read from replicas as well as primaries.

As hit rates rose and database load fell, Slack raised the boot limit to normal traffic levels.

## What changed afterwards

From the [postmortem](https://slack.engineering/slacks-incident-on-2-22-22/):

- **Consul rollouts.** The process for Consul upgrades was changed so it shouldn't trigger this failure mode again.
- **Mcrib's control loop.** Slack noted that a brief network partition affecting cache nodes could trigger the same cascade, more abruptly, and was changing that part of Mcrib's control loop.
- **The query.** The scatter query was moved to read from the channel-sharded table.
- **Hunting for siblings.** Slack analysed other cache-fronted queries for high-volume scatter queries posing similar risk, and started longer-term work on cache-tier resilience.

## The rule

When a cache sits in front of an expensive query, your database is provisioned for your hit rate, not your traffic. Anything that empties cache nodes, whether a restart, a flush, a failover or an over-eager control plane, is really a capacity event for the database behind it, and should be scheduled, rate-limited and watched like one. Know which queries get dramatically more expensive on a miss (scatter queries, N+1 patterns, cross-shard joins), and make misses cheap or rare before the day the cache is cold.

Two more general points (interpretation, with the postmortem's support): in a metastable failure, rolling back the trigger isn't enough, so have load-shedding levers like Slack's boot throttle ready in advance. And when you swap in a faster or more aggressive control component, ask what its speed does to everything downstream, not just whether it's correct.

## Sources

- [Laura Nolan, with Glen D. Sanford, Jamie Scheinblum and Chris Sullivan, "Slack's Incident on 2-22-22", Engineering at Slack, 26 April 2022](https://slack.engineering/slacks-incident-on-2-22-22/): Slack's official postmortem covering the cache architecture, the Consul rollout, the scatter query, the cascading failure and follow-up work.
