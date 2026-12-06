---
title: "Google found the load balancer race condition days before it hit, and chose a careful rollout"
dek: "Google found a latent race condition in the pipeline that pushes customer configuration to its global HTTP(S) load balancers, judged it rare, and rolled out two fixes gradually. The race fired in a cluster that hadn't got the fix yet, about 30 minutes before the rollout would have finished, and most global load balancer endpoints returned 404s."
belief: "Google judged a known race condition too rare to justify a rushed emergency patch. It fired in an unpatched cluster 30 minutes before the fix finished rolling out."
date: 2021-11-16
published: 2026-12-06
company: Google
kind: outage
topics: [config-change, software-bug, rollback]
stack: [gclb, load-balancing, cloud-run, app-engine, cloud-functions, apigee, firebase]
duration_min: 113
impact: "Between 09:35 and 10:08 PT most endpoints served by global Google Cloud load balancers returned 404 errors, and customers could not change load balancer configuration for a further 1 hour and 20 minutes."
detected_by: alert
rule: "Input validation only protects you from the corruption you thought of; when you know a pipeline can corrupt config, the receiving side needs a check that the config makes sense as a whole, not just a filter for known bad shapes."
postmortem: https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh
sources: [https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh]
---

# Google found the load balancer race condition days before it hit, and chose a careful rollout

On [Tuesday 16 November 2021 at 09:35 PT](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), websites and APIs behind Google Cloud's global HTTP(S) load balancer started returning Google 404 pages. Not timeouts, not 5xx errors: a clean "not found", as if the sites didn't exist. Between [09:35 and 10:08 PT](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), most endpoints served by global GCLB load balancers returned 404s.

Because the load balancer sits in front of a lot of Google Cloud, the damage spread to services that use it as a front door: Cloud Run, App Engine, App Engine Flex, Cloud Functions, Apigee and Firebase customers all got 404s. Google measured App Engine traffic down [80% in us-central and europe-west1](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh) and Cloud Run down [25% in us-central1](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh). Google put the total duration of impact at [1 hour and 53 minutes](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), counting a period afterwards when customers couldn't change their load balancer config.

What makes this incident unusual is that Google already knew about the bug. It had been found on 12 November, patches were written and verified, and the last one was within 30 minutes of finishing its rollout.

## What happened

From Google's [incident report](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh) (all times US/Pacific):

- **About six months earlier.** A bug is introduced into the configuration pipeline that propagates customer configuration to GCLB. It allows a race condition that, in very rare cases, can push a corrupted configuration file.
- **12 November.** A Google engineer discovers the bug. Google declares an internal high-priority incident because of the latent risk, and freezes part of the configuration system to make the race even less likely.
- **13 November.** Two patches are ready and verified: **patch A** closes the race condition; **patch B** adds input validation to the binary that receives the config, so it rejects bad config even if the race happens.
- **Monday 15 November.** Gradual rollouts of both patches begin. Patch B finishes that evening.
- **Tuesday 16 November, 09:35.** With patch A [within 30 minutes of completing](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), the race condition fires in an unpatched cluster. The corrupted config propagates and endpoints start returning 404s. Patch B, already deployed everywhere, doesn't catch it.
- **09:50.** Automated alerting fires, matching incoming support requests. Engineers start rolling back to the last known good configuration.
- **10:04.** To prevent a recurrence, Google suspends customer-initiated configuration changes to GCLB.
- **10:08.** The rollback completes and the 404s stop.
- **11:28.** After validating the fix and adding monitoring, Google resumes customer configuration pushes.

## What the engineers believed

This wasn't carelessness, and Google's report is unusually frank about the reasoning. The bug had been in the fleet for months without firing. After the freeze, the team believed the risk was even lower. So, ["especially given the proximity to BFCM"](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), Black Friday / Cyber Monday, they judged that the lowest-risk path was ["to roll out fixes in a controlled manner as opposed to a same-day emergency patch."](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh)

That's a defensible call. An emergency patch to a global config system, pushed fast in the run-up to the biggest retail weekend of the year, is itself a classic way to cause an outage. Gradual rollout is how you avoid that.

And there was a second line of defence. Patch B, deployed fleet-wide by Monday evening, added validation on the receiving side. Even if the race fired somewhere unpatched, the belief was that the load balancer would reject the corrupt file instead of loading it.

## What was actually going on

### Validation in the pipeline, corruption at the end of it

The GCLB update pipeline has ["extensive validation checks to prevent corrupt configurations"](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh). But this race condition could corrupt the file ["near the end of the pipeline"](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), after those checks had passed.

*Background:* a config pipeline typically takes customer intent, compiles it, validates it, and then distributes the result to a fleet of proxies. Validation is cheapest and most thorough early, where you still have the structured source. But anything that happens after validation, serialising, merging, copying, publishing, is trusted. A race in that last stretch, such as two writers interleaving or a reader picking up a half-written file, produces output that no earlier check has seen.

Google doesn't describe the race in more detail than that. What it produced was a configuration that the load balancers accepted and that caused them to answer 404 for most endpoints.

### Patch B checked for the wrong corruption

Patch B existed exactly for this case. But, Google writes, while it protected against the kind of input errors observed during testing, ["the actual race condition produced a different form of error in the configuration"](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), which patch B did not stop from being accepted.

That's the core lesson. Patch B guarded against the errors Google had observed in testing. The real race, in production, corrupted the file in a different way, and patch B's validation let it through. (Google doesn't describe either form of error.)

```diagram
title: why the safety patch didn't catch it
flow: pipeline checks -> race near the end -> corrupt config
flow!: patch B check -> looks for tested errors -> accepts different error
note: patch A would have closed the race; that cluster was ~30 min from getting it
```

### Why a config error looks like a 404

Google doesn't explain why corrupt config produced 404s specifically, so this is our reading: a load balancer that loses its routing rules for a host doesn't fail closed with a 5xx; it does what it's told for a request that matches no rules, which is answer "not found". That's why users saw Google 404 pages rather than errors. It also made the incident confusing from the outside: a 404 looks like the customer deleted something, not like the platform failed.

### The rollout timing

The race had existed for six months without firing. It fired in the last half hour of the rollout that would have closed it. That's partly bad luck, but it also tells you something about risk estimates for latent bugs: "it hasn't happened yet" is evidence of rarity, not of safety, and a freeze that reduces the probability doesn't reduce the impact.

## How they fixed it

Google [rolled back to the last known good configuration](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh), which ended the 404s at 10:08. It then froze customer-initiated config changes from 10:04 to 11:28 so no new push could re-trigger the problem while it finished and verified the fix and added ["additional proctoring and monitoring"](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh). That freeze was itself customer impact: for an extra [1 hour and 20 minutes](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh) customers couldn't change their load balancing.

## What changed afterwards

From the [report](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh):

- **Fixed the bug.** The underlying race condition is fixed.
- **Faster alerting.** Added alerting that will notify Google of similar issues "significantly faster". (Impact began at 09:35; automated alerting fired at 09:50.)
- **Stronger correctness checks.** Safeguards providing "strengthened automated correctness-checking" of configurations before they are applied.
- **Architecture.** Accelerating planned architectural changes to improve how such issues are isolated and resolved.

## The rule

Validation that looks for the failures you've seen will miss the ones you haven't. When a pipeline can corrupt config in ways you don't fully understand, the receiving side needs a semantic check: does this config, as a whole, make sense compared to the last one? Google doesn't describe what the corrupt config looked like, but if it did drop most routes (our guess from the 404s), "this config removes most of my routes" is a check you can write without knowing how the corruption happened.

Two broader points (interpretation): a known latent bug changes the risk calculation, because you now know the impact even if the probability is low, so ask "what happens if it fires during the rollout?" and have the rollback ready. And roll out the fix that closes the hole (patch A) ahead of the fix that guards it (patch B), or treat the guard as unproven until it's been tested against the real failure.

## Sources

- [Google Cloud Service Health, incident 6PM5mNd43NbMqjCZ5REh, "Global: Experiencing Issue with Cloud networking", 16 November 2021](https://status.cloud.google.com/incidents/6PM5mNd43NbMqjCZ5REh): Google's official incident report, including the preliminary statement, status updates and the full analysis of root cause, timeline, impact and remediation.
