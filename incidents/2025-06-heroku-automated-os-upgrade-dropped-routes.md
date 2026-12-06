---
title: "An OS update that should have been disabled restarted Heroku's networking, and the routes never came back"
dek: "An automated operating system upgrade that should have been disabled ran across Heroku's production hosts and restarted the networking service. A legacy script only applied the right routes at first boot, so dynos lost outbound connectivity, and the status page broke with them."
belief: "Automated OS updates were supposed to be disabled on Heroku's production hosts. One ran anyway, restarted networking, and a boot-only script never put the routes back."
date: 2025-06-10
published: 2026-12-06
company: Heroku
kind: outage
topics: [automation, networking, config-change, monitoring]
stack: [heroku, linux, dynos, private-spaces]
impact: "From 06:00 UTC on 10 June 2025, most dynos in Private Spaces could not make outbound requests, logins were intermittent and the Heroku Status Page was impaired, creating up to 24 hours of downtime for many customers; the incident was declared resolved at 05:50 UTC on 11 June."
rule: "If production is meant to be immutable, prove it: find and disable every mechanism that can change a running host, and make sure any service can restart without losing state that only boot-time code sets up."
postmortem: https://www.heroku.com/blog/summary-of-june-10-outage/
sources: [https://www.heroku.com/blog/summary-of-june-10-outage/, https://www.heroku.com/blog/corrective-action-update-june-10-outage/, https://help.heroku.com/6RBHRPNK/remediation-steps-for-heroku-incident-on-june-10-2025]
---

# An OS update that should have been disabled restarted Heroku's networking, and the routes never came back

Beginning at [06:00 UTC on Tuesday 10 June 2025](https://www.heroku.com/blog/summary-of-june-10-outage/), Heroku customers started seeing failures. Logins were intermittent, apps stopped responding, and requests timed out. Heroku later said the disruption created [up to 24 hours of downtime for many customers](https://www.heroku.com/blog/summary-of-june-10-outage/). The incident was not declared resolved until [05:50 on June 11](https://www.heroku.com/blog/summary-of-june-10-outage/).

Customers trying to find out what was happening had a second problem. Heroku's own tools and status page ran on the same affected infrastructure. Heroku says the Status site [appeared as if there were no active incidents](https://www.heroku.com/blog/corrective-action-update-june-10-outage/) while the platform was down.

The cause was not an attack and [no customer data was lost](https://www.heroku.com/blog/summary-of-june-10-outage/). It was [an unintended system update](https://www.heroku.com/blog/summary-of-june-10-outage/) across Heroku's production infrastructure, which Heroku's later update says was [applied to our production infrastructure by our vendor](https://www.heroku.com/blog/corrective-action-update-june-10-outage/), meeting a networking setup that couldn't survive a restart.

## What happened

All times UTC, from Heroku's [summary](https://www.heroku.com/blog/summary-of-june-10-outage/).

**Phase 1: impact and investigation (06:00 to 08:26)**
- **06:00.** Significant degradation begins. Customers report intermittent logins; monitoring detects widespread dyno networking errors. Heroku's own tools and status page are also hit.
- **08:26.** The investigation confirms the core issue: [the majority of dynos in Private Spaces were unable to make outbound HTTP requests](https://www.heroku.com/blog/summary-of-june-10-outage/).

**Phase 2: root cause (08:27 to 13:42)**
- Engineers rule out an upstream provider and compare healthy and unhealthy hosts.
- **11:54.** Missing network routes identified.
- **13:11.** The team learns of an unexpected restart of the network service.
- **13:42.** Trigger pinpointed: an automated upgrade of a system package.

**Phase 3: mitigation and restoration (12:56 to 22:01)**
- **12:56.** Rotating restarts of internal instances give some relief.
- **13:58.** Updates start going out via the @herokustatus account on X as a workaround.
- **17:30 to 19:18.** Heroku has an upstream vendor invalidate the token used for the automated updates, stopping any more hosts being affected.
- **20:59.** Heroku Dashboard fully restored.
- **22:01.** Fleet-wide dyno recycle begins.

**Phase 4: long tail (to 05:50 on 11 June)**
- Delayed status emails get delivered, Heroku Connect syncing catches up, and a release-phase backlog takes hours to clear. Incident declared resolved at 05:50.

## What the engineers believed

Heroku frames its fix as [ensuring immutable infrastructure](https://www.heroku.com/blog/summary-of-june-10-outage/): production hosts should change only through a controlled deployment, never be patched in place. Its post-mortem says the outage happened because [a lack of sufficient immutability controls allowed an automated process to make unplanned changes](https://www.heroku.com/blog/summary-of-june-10-outage/) to production.

Under that model, an automatic OS upgrade service shouldn't be active, and Heroku's description of the control failure is that the automated update ran [when it should have been disabled](https://www.heroku.com/blog/summary-of-june-10-outage/). Heroku doesn't explain how it came to be running. Its commitment that [no system changes will occur outside our controlled deployment process going forward](https://www.heroku.com/blog/summary-of-june-10-outage/) suggests that guarantee wasn't enforced before.

*Interpretation, not stated by Heroku:* a second assumption sat inside the networking setup, that the network service started once, at boot, and stayed running.

## What was actually going on

### Three failures in a chain

Heroku's summary names [three critical issues](https://www.heroku.com/blog/summary-of-june-10-outage/) that combined:

1. **Control.** An automated OS update ran on production infrastructure when it should have been disabled, and it restarted the host's networking services.
2. **Resilience.** The networking service relied on [a legacy script that only applied correct routing rules on initial boot](https://www.heroku.com/blog/summary-of-june-10-outage/). On a restart the routes weren't reapplied, cutting outbound connectivity for every dyno on the host.
3. **Design.** Internal tools and the Status Page ran on the same infrastructure, so Heroku's ability to respond and communicate failed along with customers' apps.

### Boot-time state and a restart

The first two issues combine into a familiar trap. The routing rules dynos needed for outbound traffic were applied by a legacy script only on initial boot. *(Interpretation:)* as long as the service never restarted, nobody could tell the difference.

Package upgrades commonly restart the services they touch. Heroku doesn't name the package. The upgrade restarted the network service, the service came back up without the routes, and nothing put them back.

```diagram
title: why a restart lost the routes
flow: first boot -> script adds routes -> dynos reach out
flow!: auto OS upgrade -> network restarts -> routes not re-added
note: the routes existed only because of a one-time boot script
```

That also explains why diagnosis took hours. Engineers first had to rule out an upstream provider, then compare healthy and broken hosts to find missing routes (11:54), and only then learn that the network service had restarted (13:11) and why (13:42). Heroku later committed to tooling to [run queries across our entire fleet at scale](https://www.heroku.com/blog/summary-of-june-10-outage/) and said it is [investigating the feasibility of monitoring operating system drift](https://www.heroku.com/blog/corrective-action-update-june-10-outage/).

### Why customers could restart their way out

Heroku's help center published a workaround for Private Space apps: [stop each dyno](https://help.heroku.com/6RBHRPNK/remediation-steps-for-heroku-incident-on-june-10-2025) in the app's formation one at a time so it gets replaced. Some requests succeeded and some didn't, [based on which dyno they are routed to](https://help.heroku.com/6RBHRPNK/remediation-steps-for-heroku-incident-on-june-10-2025). *Heroku doesn't spell out why this works, but* it fits the mechanism: a replacement dyno landing on a host with intact routes can reach out again. Heroku's own [fleetwide dyno recycle](https://www.heroku.com/blog/summary-of-june-10-outage/) at 22:01 was described as a step "to stabilize all remaining services".

### Why the status page said all was well

Heroku says its Status site was affected by the outage and that [shortcomings in site design and API latency resulted in timeouts](https://www.heroku.com/blog/corrective-action-update-june-10-outage/), so the page looked as though there were no active incidents. Customers saw failures and a status page showing no active incidents. Heroku fell back to posting on X at 13:58.

## How they fixed it

Stopping the bleeding meant stopping the updater. Heroku [disabled the automated upgrade service during the incident](https://www.heroku.com/blog/summary-of-june-10-outage/) and had its upstream vendor invalidate the token the updates used, which was confirmed at 17:30 and completed at 19:18. Rotating restarts and, at 22:01, a fleet-wide dyno recycle moved workloads onto hosts with working networking. Downstream systems then spent the night catching up.

## What changed afterwards

Heroku's September [corrective action update](https://www.heroku.com/blog/corrective-action-update-june-10-outage/) reports:

- **Immutability.** A [permanent halt on all unattended vendor operating system upgrades](https://www.heroku.com/blog/corrective-action-update-june-10-outage/), an audit of images for other sources of change, and a risk-based strategy for which changes can be automated as attended upgrades.
- **Network resilience.** [Automated startup scripts for our networking services](https://www.heroku.com/blog/corrective-action-update-june-10-outage/).
- **Communication.** CDN caching on the Status site and a fix for the false "no incidents" state, migration to the Salesforce Trust site as the primary channel from [Oct 10th](https://www.heroku.com/blog/corrective-action-update-june-10-outage/), and an update cadence of at least every 30 minutes for Sev-0 incidents.
- **Investigation and recovery.** Automated regression testing for dyno-to-dyno communications, canaries for long-running apps, streamlined break-glass tooling, and planned canaries for dyno network connectivity ([update](https://www.heroku.com/blog/corrective-action-update-june-10-outage/)).

## The rule

"Our infrastructure is immutable" is a claim you have to verify, not a policy you can just declare. Inventory every way a running host can change, including package managers, vendor agents, unattended upgrades and anything holding an update token, and turn off the ones you don't control.

Then make every service safe to restart. If correct behaviour depends on state that only first-boot code sets up, the first unplanned restart will break it. And run the status page, and the tools you'd use to fix things, somewhere the outage can't reach.

## Sources

- [Heroku, "Summary of Heroku June 10 Outage", 15 June 2025](https://www.heroku.com/blog/summary-of-june-10-outage/): Heroku's incident summary, covering the three root issues, the four-phase timeline and planned actions.
- [Heroku, "Corrective Action Update for the Heroku June 10th Outage", September 2025](https://www.heroku.com/blog/corrective-action-update-june-10-outage/): follow-up on the halt of unattended OS upgrades, networking startup scripts and status-page changes.
- [Heroku Help, "Remediation steps for Heroku Incident on June 10, 2025"](https://help.heroku.com/6RBHRPNK/remediation-steps-for-heroku-incident-on-june-10-2025): the customer workaround of replacing Private Space dynos one at a time.
