---
title: "A phishing takedown at Cloudflare disabled the whole R2 storage gateway"
dek: "An operator handling a phishing report on R2 used a product-disablement action that hit Cloudflare's own production R2 Gateway instead of the offending bucket. The abuse tooling didn't know internal accounts were off-limits, and the admin tool to undo it ran on R2."
belief: "Abuse takedowns were routine and aimed at customers' content. The tooling didn't recognise Cloudflare's own production account, so one action could switch off R2 for everyone."
date: 2025-02-06
published: 2026-12-06
company: Cloudflare
kind: outage
topics: [human-error, storage, dependency, cascading-failure]
stack: [r2, durable-objects, cloudflare-workers, admin-tooling]
duration_min: 59
impact: "All operations against R2 failed for 59 minutes, and Stream, Images, Cache Reserve, Vectorize, Log Delivery and other R2-dependent services saw significant failures; no stored data was lost or corrupted."
detected_by: alert
rule: "Tools that can switch off a product must know which accounts are your own production, enforced in the system rather than by tagging and training. And the tooling to undo an action must not depend on the thing the action can break."
postmortem: https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/
sources: [https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/]
---

# A phishing takedown at Cloudflare disabled the whole R2 storage gateway

On Thursday 6 February 2025, Cloudflare's R2 object storage stopped working for every customer. For [59 minutes](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/), every operation against R2 failed: uploads, downloads and metadata calls all returned errors. Cloudflare products built on R2, including [Stream, Images, Cache Reserve, Vectorize and Log Delivery](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/), had significant failures too.

The cause was not a deploy or an attack. Cloudflare puts it down to [human error and insufficient validation safeguards](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). Someone had reported a phishing site hosted on R2. An operator processing that report took an action that [led to disabling the production R2 Gateway service](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/), the front door for all of R2's API.

The stored data was safe the whole time. Cloudflare says the incident [did not result in the loss or corruption of any data stored on R2](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/).

## What happened

All times UTC, from Cloudflare's [postmortem](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/).

- **08:12.** The R2 Gateway service is inadvertently disabled while responding to an abuse report.
- **08:14.** Impact begins. The disablement takes [1–2 minutes](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/) to take effect.
- **08:15.** R2 metrics show degradation.
- **08:17.** Critical alerts fire as R2 stops answering health checks.
- **08:18.** R2 on-call engaged.
- **08:23.** Sales engineering escalates that customers see a rapid increase in HTTP 500s from all R2 APIs.
- **08:25.** Internal incident declared.
- **08:33.** On-call can't find the root cause and escalates to the lead on-call.
- **08:42.** Root cause identified by reviewing service deployment history and configuration.
- **08:46.** On-call tries to re-enable the gateway with internal admin tooling. The tooling is unavailable [because it relies on R2](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/).
- **08:49.** Escalation to an operations team with lower-level system access.
- **08:57.** That team starts re-enabling the gateway.
- **09:09.** R2 team triggers a redeployment of the gateway.
- **09:10.** R2 starts recovering as clients reconnect.
- **09:13.** Impact ends. A reconnect surge pushes up Durable Objects errors in North America by [0.09%](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/).
- **09:36.** Durable Objects error rate recovers.
- **10:29.** Incident closed.

## What the engineers believed

Abuse remediation is routine work at a company that hosts other people's content. Someone reports a phishing page, a reviewer confirms it, and the page, bucket or endpoint gets taken down. The tools exist to act on *customer* content.

Cloudflare also used a common pattern for limiting the blast radius of its own work. Teams keep [multiple accounts (dev, staging, prod)](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/), and Cloudflare relied on internal accounts being identified ("tagged"); its remediation is about [not relying on our teams to correctly and reliably tag accounts](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). *Interpretation, since the postmortem doesn't state the belief directly:* the working assumption seems to have been that between tagging, the abuse system's checks and operator judgement, nobody could take a production Cloudflare service down by acting on an abuse report.

## What was actually going on

### Product disablement is a big hammer

The abuse system offered more than "remove this URL". Cloudflare says the complaint resulted in [an advanced product disablement action](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). *Interpretation, since the postmortem doesn't spell out the mechanics:* an action that switches off a product for an account is proportionate against a customer hosting phishing. Against the account that *runs* the product, it switches the product off for everyone.

The postmortem says the action taken on the complaint [inadvertently disabled the R2 Gateway service instead of the specific endpoint/bucket associated with the report](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). Cloudflare calls this a failure of [multiple system level controls (first and foremost) and operator training](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/), listing the system controls first.

### The guardrail that should have said no

The key gap was account identification. The abuse processing systems [were not explicitly configured to identify these accounts and block disablement actions against them](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). The system therefore allowed the operator to disable the R2 Gateway service.

The information to stop it partly existed. Cloudflare was moving internal accounts into its new Organizations model, and [the R2 production account was a member of this organization](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). But the abuse remediation engine [did not have the necessary protections to prevent acting against accounts within this organization](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/).

```diagram
title: one click, wrong target
flow: phishing report -> disable bucket -> bad content gone
flow!: phishing report -> hit R2 prod account -> R2 gateway off
note: the tooling didn't know the R2 prod account was Cloudflare's own
```

### Why only the front door broke

R2 is built in layers ([Cloudflare](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/)): the **Gateway**, which authenticates and serves requests to R2's S3-compatible and REST APIs; a **metadata store** built on Durable Objects; intermediate caches; and the distributed storage subsystem that holds objects durably. Only the Gateway was disabled. Everything behind it kept running.

That separation is why no data was harmed. A write goes through the Gateway, which validates auth, writes the new data to [a new immutable key](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/) and then updates the metadata to point at it. When the Gateway stopped, in-flight requests failed, but anything that had already received a 200 had fully completed. There was no half-written state to clean up.

### The undo button ran on R2

Cloudflare found the cause at 08:42 and tried to reverse it at 08:46. The internal admin tooling for re-enabling the service was unavailable [because it relies on R2](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). The team had to escalate to an operations team with lower-level access, and the Gateway then needed a full redeploy to [rebuild its routing pipeline across our edge network](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/). Cloudflare names this directly: recovery was slowed by the lack of direct controls to revert the disablement.

### How R2 failures spread

The impact table shows how much of Cloudflare sits on R2 ([postmortem](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/)):

- **Stream and Images:** 100% of uploads and downloads of managed assets failed. Image delivery dipped only to a 97% success rate, because it fetches from customers' own backends.
- **Vectorize:** 75% of queries failed (the rest came from cache) and all writes failed.
- **Log Delivery:** delays of up to an hour, with up to [13.6% data loss](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/) for jobs delivering to R2 and up to 4.5% for other jobs. R2-bound jobs consumed every available resource trying to buffer, starving other jobs until a kill switch stopped R2 delivery.
- **Cache Reserve:** requests fell back to customer origins, affecting less than 0.049% of cacheable requests.
- **Cache Purge:** 1.8% more 5xx errors and a 10x increase in p90 latency.
- **Workers and Pages:** 0.002% of deployments failed, limited to projects with R2 bindings.

The Log Delivery entry is a smaller version of the same lesson: one failing destination took shared buffers away from every healthy one.

## How they fixed it

The operations team re-enabled the R2 Gateway, the R2 team forced a redeployment at 09:09, and clients reconnected from 09:10. The reconnect surge caused a [secondary window](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/) from 09:13 to 09:36, with slightly elevated errors on R2's Durable Objects-based metadata layer, before everything settled.

## What changed afterwards

From the [postmortem](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/):

**Done immediately**
- Guardrails in the Admin API to prevent product disablement of services running in internal accounts.
- Product disablement actions in the abuse review UI turned off while stronger safeguards are added.

**In flight at publication**
- Change how all internal accounts are created so they are always provisioned into the right organization, with no standalone accounts.
- Restrict product disablement beyond the system's recommended remediations to a smaller group of senior operators.
- Require two-party approval for ad-hoc product disablement.
- Extend existing checks that stop accidental blocking of internal hostnames to cover any product associated with an internal account.
- Move internal accounts into the Organizations model.

The theme, in Cloudflare's words, is [removing the need to rely on training or process](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/) and building guardrails into the systems instead.

## The rule

Any tool that can switch off a product must know, by itself, which accounts are your own production, and must refuse to act on them. Tagging accounts by hand and training operators to be careful will eventually fail, because someone will eventually click the wrong thing. The guardrail has to live in the system.

And check what your undo path depends on. The tool to reverse a disablement used the service the disablement had just turned off. Break-glass paths should rely on as little of your own product as possible, and you should test them before you need them.

## Sources

- [Cloudflare, "Cloudflare incident on February 6, 2025"](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/): Cloudflare's official postmortem, covering the abuse-remediation action, the timeline, R2's architecture, impact on dependent services, root cause and remediation work-streams.
