---
title: "One of four Azure name servers was pointed at an empty zone and said nothing existed"
dek: "A planned change to one name server for the zones behind Azure Storage and SQL Database delegated it, by an automation parameter mistake, to a server holding a leftover empty copy of the zones. It answered NXDOMAIN for everything, so about one in four lookups failed, and resolvers kept caching the failure after the fix."
belief: "Microsoft believed changing one of four redundant name servers at a time was low risk. The one bad server answered authoritatively that every name didn't exist, and resolvers believed it."
date: 2019-05-02
published: 2026-12-06
company: Microsoft
kind: outage
topics: [dns, config-change, automation, cache]
stack: [azure, azure-dns, azure-storage, azure-sql-database]
duration_min: 186
impact: "Between 19:29 and 22:35 UTC, customers may have had connectivity issues with Microsoft cloud services including Azure, Microsoft 365, Dynamics 365 and Azure DevOps; about 25% of queries for domains such as database.windows.net got incorrect results."
rule: "Redundant DNS servers are only redundant if a wrong one fails loudly. A server that answers NXDOMAIN with authority is believed and cached, so check what every name server actually answers before and after a delegation change."
postmortem: https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/
sources: [https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/, https://www.rfc-editor.org/rfc/rfc2308]
---

# One of four Azure name servers was pointed at an empty zone and said nothing existed

On 2 May 2019, [between 19:29 and 22:35 UTC](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/), customers may have had trouble reaching Microsoft cloud services, including Azure, Microsoft 365, Dynamics 365 and Azure DevOps. Most services recovered by [21:40 UTC](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/).

The cause was DNS. About [25% of the queries](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/) for the domain names of core services such as Azure Storage and Azure SQL Database, names like `database.windows.net`, got the wrong answer. Microsoft says [multiple other Azure and Microsoft services that depend upon these core services were also impacted to varying degrees](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/).

It's a short incident with a tidy mechanism, and two DNS behaviours that every backend engineer runs into eventually: an authoritative "no such name" is trusted, and it is cached.

## What happened

From Microsoft's [root cause analysis](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/).

- **Planned maintenance.** Engineers run a configuration change to update one name server for several Microsoft DNS zones, including those used by Azure Storage and Azure SQL Database. Each zone has four name servers, and only one is being changed.
- **19:29 UTC.** Impact begins. Because of a misconfigured parameter in the change automation, the delegation for the name server under maintenance points to a server that holds an empty copy of the zones. It answers negatively for every name.
- Roughly one query in four for the affected zones gets an incorrect negative answer. Services that depend on Storage and SQL Database start failing in turn.
- **Mitigation.** Engineers revert the name server value to the previous setting. Resolvers begin returning correct results within [5 minutes](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/) of the fix.
- **21:40 UTC.** Most services recovered.
- **22:35 UTC.** The remaining services recovered.

## What the engineers believed

Changing one name server out of four is about as cautious as a DNS change gets. The other three keep answering correctly, so even if the change goes wrong, most queries still work, and you fix the one server.

The leftover empty zone files weren't seen as a risk either. Microsoft says they were [an artifact of automation from prior maintenance](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/), sitting on servers that weren't serving those zones, which [by itself was not a problem](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/).

Microsoft is explicit that it took both: the incident [resulted from the coincidence of two separate errors](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/), and either alone would have been non-impacting.

## What was actually going on

### How delegation and redundancy work

*Background, standard DNS:* a zone like `windows.net` is served by a set of authoritative name servers, listed in NS records in the parent zone (the "delegation"). A recursive resolver looking up `database.windows.net` picks one of those name servers, often by measured speed or at random, and trusts its answer. Having four name servers is about availability: if one is down or unreachable, resolvers time out and try another.

That redundancy assumes a broken server looks broken: it doesn't respond, or returns a server failure. Then the resolver moves on and the client never notices.

### A wrong server that sounds right

What actually happened was worse than a server being down. The delegation for one name server pointed to a machine holding [an empty copy of the zones](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/). That server believed it was authoritative for the zones, and the zones it had contained no names. So it [replied with negative (nxdomain) answers to all queries in the zones](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/).

NXDOMAIN from an authoritative server is not an error from the resolver's point of view. It's a definitive answer: this name does not exist. The resolver has no reason to try another name server, and it passes the answer to the client. Since resolvers spread queries across the four servers, and one of four was wrong, [approximately one in four queries](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/) for the affected zones got a false "doesn't exist".

```diagram
title: why one bad server out of four still hurt
flow: resolver -> healthy NS -> correct IP
flow!: resolver -> NS with empty zone -> NXDOMAIN -> cached as fact
note: a confident wrong answer is never retried elsewhere
```

*Interpretation:* a 25% DNS failure rate is far more damaging than it sounds. A service that makes several dependent calls per request, to Storage, SQL Database and others, needs every lookup to succeed. And services that depend on those services multiply the effect. That is consistent with the RCA's note that dependent services were hit to varying degrees.

### Negative caching kept it going

Fixing the delegation didn't end it. Microsoft notes that [DNS resolvers may cache negative responses for some period of time (negative caching)](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/), so customers kept seeing failures for varying lengths of time after the fix.

Negative caching is standard behaviour, defined in RFC 2308. A resolver that receives "no such name" remembers it for a time taken from the zone's SOA record: the TTL of the negative answer is set from [the minimum of the MINIMUM field of the SOA record and the TTL of the SOA itself](https://www.rfc-editor.org/rfc/rfc2308). It exists for good reasons: it stops resolvers hammering authoritative servers for names that really don't exist. But it also means a false NXDOMAIN outlives the mistake that produced it. Applications that cache DNS results on their own, Microsoft adds, [may have experienced longer restoration times](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/).

*Interpretation:* the RCA doesn't break down the gap between its two end times, but negative caching is the likely reason the tail ran from 21:40, when most services were back, to 22:35.

### How the automation picked the wrong target

The RCA doesn't go deep on the automation, but the outline is clear. The change was made by tooling, and [a misconfiguration in the parameters of the automation being used to make the change resulted in an incorrect delegation](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/). *Interpretation:* the RCA doesn't describe what validation the change had, but its first two next steps, extra checks in the name server update code and pre-execution modelling of the outcome, suggest nothing caught the bad target before it went live.

## How they fixed it

Engineers reverted the name server value to its previous setting, verified that all responses were correct, and waited for caches to expire. Resolvers started returning correct results within five minutes of the revert.

## What changed afterwards

From the [RCA](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/), all marked in progress at the time:

1. Additional checks in the code that performs name server updates, to prevent unintended changes.
2. Pre-execution modelling to predict the outcome of a change and catch problems before running it.
3. Better per-zone, per-name-server monitoring to immediately detect one name server drifting from the others.
4. A DNS namespace design that allows staged rollouts of changes with lower incremental impact.

## The rule

Redundancy protects you from components that fail loudly. It does not protect you from a component that is confidently wrong, because clients have no reason to ask anyone else. In DNS, an authoritative NXDOMAIN is the confidently wrong answer, and negative caching makes it stick after you've fixed it.

For backend teams (interpretation): before and after any delegation or name server change, query each authoritative server directly (`dig @ns1 name`, `@ns2`, and so on) and compare the answers. Clean up leftover zone data so a misdirected change has nothing plausible to serve. Keep SOA negative TTLs modest on critical zones. And remember your own application's DNS cache when you estimate how long a DNS mistake will last.

## Sources

- [Microsoft Azure, "RCA - Network Connectivity - DNS Resolution", Azure status history, 2 May 2019 (archived 7 May 2019)](https://web.archive.org/web/20190507073147/https://azure.microsoft.com/en-us/status/history/): Microsoft's official root cause analysis, covering the delegation change, the empty zone files, negative caching, mitigation and next steps.
- [M. Andrews, RFC 2308, "Negative Caching of DNS Queries (DNS NCACHE)", IETF, March 1998](https://www.rfc-editor.org/rfc/rfc2308): the standard defining how resolvers cache NXDOMAIN answers and how long they keep them.
