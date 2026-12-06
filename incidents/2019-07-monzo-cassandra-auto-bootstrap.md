---
title: "Six empty Cassandra nodes started answering reads and Monzo balances went wrong"
dek: "Monzo scaled its single Cassandra cluster by adding six servers, expecting them to sit idle until data was streamed in. A flag set months earlier, auto_bootstrap false, meant they immediately took ownership of data they didn't have, and quorum reads started coming back empty."
belief: "Monzo believed new Cassandra nodes would join inactive and wait for data. With auto_bootstrap off, they owned partitions at once and answered reads with nothing."
date: 2019-07-29
published: 2026-12-06
company: Monzo
kind: outage
topics: [database, config-change, capacity, replication]
stack: [cassandra, microservices]
impact: "From about 13:10 BST, some Monzo customers could not send or receive payments, withdraw cash, see accurate balances and transactions, or contact support; the immediate impact ended at 15:08 and all customers were confirmed back to normal at 23:00."
detected_by: alert
rule: "Know what every non-default database flag does beyond the reason you set it. A flag chosen for one operation (node replacement) can silently change another (scale-up), and a one-node test can't reveal a problem that only appears when quorum members move."
postmortem: https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th
sources: [https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th]
---

# Six empty Cassandra nodes started answering reads and Monzo balances went wrong

On the afternoon of 29 July 2019, Monzo, the UK app-based bank, started misbehaving [from about 13:10 onwards](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th). Some customers couldn't send or receive payments or withdraw money from ATMs. Some saw wrong balances and missing transactions in the app. Some were logged out. Customers who tried to ask what was going on found the in-app chat and phone support weren't working either.

Monzo says that once the issue was resolved it was [able to fully recover the data and correct any issues](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th). But for part of an afternoon, the bank's database was confidently telling services that data which existed didn't.

The cause was a routine capacity change to Monzo's Cassandra cluster, and a single configuration flag whose second meaning nobody on the team knew about.

## What happened

All times BST on 29 July 2019, from Monzo's [postmortem](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th).

- **13:10.** Engineers start scaling Cassandra by adding six new servers. Database and service metrics look normal: no extra errors, no latency change, no change in read and write rates.
- **13:14.** Automated alerts show a small percentage of Mastercard transactions failing. Customer Operations report their support tool isn't working.
- **13:15.** Incident declared.
- **13:24.** The engineer who made the database change joins. The team discusses whether the scale-up could be the cause and discounts it because everything looks healthy. The payments team finds a real code bug in a Mastercard service's error handling and starts a fix.
- **13:29.** The internal edge, which fronts internal tools, starts returning HTTP 404s.
- **13:32.** Customers are being logged out of the apps.
- **13:39.** The Mastercard fix is deployed through a fallback mechanism, because deployment tooling is also failing.
- **13:46 to 13:57.** The internal edge's lookup into the configuration service returns 404 for a key. Metrics show successful reads and writes. Other keys are still there.
- **14:00.** Querying Cassandra directly confirms the key is missing.
- **14:13.** A query is confirmed to be answered by one of the new servers. Something the team thought was impossible has happened.
- **14:18.** Engineers begin decommissioning the new servers one at a time, each taking about 8 to 10 minutes.
- **14:28.** First node removed; 404s drop and support tooling comes back.
- **15:08.** Last node removed. For most customers, Monzo works again.
- **15:08 to 23:00.** Engineers reconcile data written while the six servers were serving traffic, by replaying events stored externally and running consistency checks.
- **23:00.** All customers confirmed back to normal.

## What the engineers believed

Monzo ran [a collection of 21 servers](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th) in one Cassandra cluster, with every piece of data replicated on three of them. All reads and writes used quorum: [at least two out of three servers need to acknowledge the value](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th).

The cluster needed more capacity. The last scale-up had been in [October 2018](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th), projected to last about a year, but growth and more microservices had brought peak load closer to the limits than Monzo liked.

The plan was to add six nodes with a flag set so that, in Monzo's words, [the new servers will start up and join the cluster, but otherwise remain inactive until we stream data to them](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th). Then engineers would stream data to each node one by one.

They had tested this. In test they added one node, not six. In production, to build confidence, they brought one new server online in the "no data" state [for several hours](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th) across two clusters and saw no impact on anything. Then they streamed its data and checked consistency. Everything behaved as expected.

## What was actually going on

### How Cassandra finds your data

Cassandra assigns each row to servers using its partition key. Every node in the cluster can translate a partition key to [the same three servers that actually hold the data](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th), so any node can coordinate any query. When nodes join, the cluster recalculates that mapping, and some partitions move to the new nodes.

*Background, standard Cassandra behaviour:* the mapping is the cluster's belief about where data lives. Nothing in a quorum read checks that the owners actually have the data. If two of the three owners say "no such row", that is the answer.

### One flag, two jobs

The flag was `auto_bootstrap`. Monzo explains that it controls whether data is automatically streamed from existing servers to a new one. Crucially, [it also controls the querying pattern to continue serving read requests to the older servers until the newer servers have streamed all the data](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th).

The recommended default is `true`: new servers join, are assigned their share of data, and stay out of reads until streaming finishes.

Monzo had set it to `false` after the October 2018 scale-up, for a good reason: if a server died and had to be replaced, they wanted to [restore the data from backups](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th), which would be faster and put less load on the cluster than rebuilding from peers. For node replacement, "don't stream automatically" was exactly right.

For a scale-up, the other half of the flag's meaning applied. With it off, once the six new servers [had agreed on the partitions of data they were responsible for, they assumed full responsibility without having any of the underlying data, and began serving queries](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th).

### Why one node was harmless and six weren't

This is why the careful production test didn't catch it. With one new empty node, any partition it took over still had two old replicas holding real data. A quorum read needs two of three, so the two old nodes outvoted the empty one. The test showed no impact because the bug was masked by quorum.

With six new nodes, the remapping gave some partitions [two or three members reallocated to the new nodes](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th). Now a quorum could be formed entirely from empty servers, and the "correct" answer by quorum was: no data.

```diagram
title: why the one-node test passed
flow: 1 empty owner -> 2 real replicas -> quorum returns data
flow!: 2-3 empty owners -> quorum of empties -> row not found
note: quorum hid the bug until enough owners moved at once
```

### Why it looked like everything but Cassandra

The symptoms didn't point at the database. Cassandra wasn't throwing errors, and read and write rates looked normal, because reads were succeeding. They were just returning "not found". So the effects surfaced in whatever depended on the missing rows:

- The configuration service, a key-value store on Cassandra, returned 404 for some keys. The internal edge needed one of those keys to recognise internal traffic, so internal tools, support chat and deploy tooling broke.
- Transactions that existed couldn't be found, so [account balances appeared incorrectly](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th).
- A genuine Mastercard code bug was found at the same time and drew attention, and card payments [still weren't fully healthy](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th) after its fix was deployed.

Monzo says it took [almost an hour from the first alert](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th) to put together a coherent picture with Cassandra at fault, and names the missing metrics as a key delay.

### Writes went to the wrong place too

Reads were not the only problem. While the six nodes owned partitions, they also accepted writes. That's why recovery didn't end at 15:08: engineers had to work through [all the data that had been written while the six new servers were actively serving reads and writes](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th), replaying events stored outside Cassandra and running reconciliation.

## How they fixed it

Once they knew, the fix was to undo the scale-up: decommission the new nodes one by one so that ownership returned to the original servers that held the data. Each removal took about 8 to 10 minutes. The first removal visibly reduced errors; the last, at 15:08, ended the immediate impact. Data reconciliation ran until 23:00.

## What changed afterwards

From the [postmortem](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th):

- **Fixed `auto_bootstrap` usage**, and reviewed and documented the reasoning behind every other Cassandra setting, with fuller runbooks for less common operations like scale-ups.
- **Better metrics**, including possible alerting on strong shifts in metrics like "row not found".
- **Split the cluster.** Monzo ran one Cassandra cluster for all services, which made a single change far-reaching and made the failure hard to localise. It planned to split it into multiple smaller clusters.

## The rule

Configuration flags often do more than their name suggests, and the reason you set one is rarely the only thing it changes. `auto_bootstrap=false` was correct for node replacement and wrong for scale-up, and nobody had a written record of both effects.

Two more lessons (interpretation). First, quorum systems hide single-node bugs by design, so a test with one bad node proves little about many. Test operations at the scale you'll run them, or reason explicitly about how many replicas of one partition can be affected at once. Second, the most dangerous database failure is not errors but wrong successful answers. Alert on changes in "not found" rates, not just error rates, because a database that quietly returns nothing looks healthy on most dashboards.

## Sources

- [Monzo, "We had issues with Monzo on 29th July. Here's what happened, and what we did to fix it.", 9 August 2019](https://monzo.com/blog/2019/09/08/why-monzo-wasnt-working-on-july-29th): Monzo's official technical postmortem, covering the Cassandra topology, timeline, the auto_bootstrap misunderstanding and follow-up changes.
