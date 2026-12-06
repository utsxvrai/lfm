---
title: "A new telemetry service overloaded OpenAI's Kubernetes control planes, and DNS caching hid it until every cluster had it"
dek: "OpenAI rolled out a monitoring service that made every node call the Kubernetes API with a cost that grew with cluster size. The largest clusters' API servers fell over, service discovery went with them once DNS caches expired, and the fix needed the very API that was down."
belief: "A telemetry service tested in staging looked like a safe, observe-only change. On the largest clusters it overloaded the Kubernetes API, and DNS caches hid the damage until the rollout was everywhere."
date: 2024-12-11
published: 2026-12-06
company: OpenAI
kind: outage
topics: [deploy, dns, cascading-failure, capacity]
stack: [kubernetes, dns, telemetry]
impact: "Between 3:16 PM and 7:38 PM PST on 11 December 2024, all OpenAI services, including ChatGPT, the API and Sora, were significantly degraded or completely unavailable."
detected_by: alert
rule: "Anything deployed to every node is a load test of your control plane at full fleet size. Roll it out cluster by cluster, watch the control plane as well as the workloads, and keep a way into the control plane that the data plane can't saturate."
postmortem: https://status.openai.com/incidents/ctrsv3lwd797
sources: [https://status.openai.com/incidents/ctrsv3lwd797]
---

# A new telemetry service overloaded OpenAI's Kubernetes control planes, and DNS caching hid it until every cluster had it

On the afternoon of 11 December 2024, every OpenAI product went down together. ChatGPT, the API and Sora were all affected. OpenAI's postmortem says that [between 3:16 PM PST and 7:38 PM PST](https://status.openai.com/incidents/ctrsv3lwd797), all OpenAI services experienced significant degradation or complete unavailability.

OpenAI was explicit that this was [not caused by a security incident or a recent launch](https://status.openai.com/incidents/ctrsv3lwd797). It came from an internal change meant to improve reliability: a new telemetry service to give engineers better visibility into the state of their Kubernetes clusters.

Recovery was staggered. The API saw substantial recovery at [5:36 PM](https://status.openai.com/incidents/ctrsv3lwd797), ChatGPT at [5:45 PM](https://status.openai.com/incidents/ctrsv3lwd797). ChatGPT and Sora were fully back at [7:01 PM](https://status.openai.com/incidents/ctrsv3lwd797), and the API across all models at 7:38 PM.

## What happened

All times PST, from OpenAI's [postmortem](https://status.openai.com/incidents/ctrsv3lwd797).

- **10 December.** The new telemetry service is deployed to a staging cluster and verified to be working as expected.
- **11 December, 2:23 PM.** The change is merged and the deployment pipeline is triggered.
- **2:51 to 3:20 PM.** The change is applied to all clusters.
- **3:13 PM.** Alerts fire.
- **3:16 PM.** Minor customer impact begins. Root cause identified.
- **3:27 PM.** Engineers start moving traffic away from impacted clusters.
- **3:40 PM.** Maximum customer impact.
- **4:36 PM.** First cluster recovered.
- **7:38 PM.** All clusters recovered.

Note the order: alerts at 3:13, root cause identified at 3:16, yet the first cluster did not recover until 4:36. The team knew what was wrong within minutes. Fixing it took hours.

## What the engineers believed

The change was observability. A telemetry service collects metrics. It doesn't serve user traffic, touch model inference or change application behaviour, and it was part of [a push to improve reliability](https://status.openai.com/incidents/ctrsv3lwd797).

OpenAI says its [main reliability concern prior to deployment was resource consumption](https://status.openai.com/incidents/ctrsv3lwd797) of the new service itself. It checked CPU and memory in all clusters and tuned resource requests per cluster, but "no precautions were taken to assess Kubernetes API server load", and the rollout [monitored service health but lacked sufficient cluster health monitoring](https://status.openai.com/incidents/ctrsv3lwd797).

It was also tested. The service ran in a staging cluster the day before, and [no issues were observed](https://status.openai.com/incidents/ctrsv3lwd797). OpenAI had tools to detect and roll back bad deployments, and those tools worked: the postmortem says the issue was detected [a few minutes before customers started seeing impact](https://status.openai.com/incidents/ctrsv3lwd797).

The deeper assumption was architectural. In Kubernetes, the **control plane** (the API servers and the state behind them) manages the cluster, and the **data plane** (the nodes running pods) serves workloads. OpenAI notes the data plane [can operate largely independently of the control plane](https://status.openai.com/incidents/ctrsv3lwd797). The expectation was that a struggling control plane would make cluster management painful but leave inference running.

## What was actually going on

### Load that scaled with cluster size

OpenAI runs [hundreds of Kubernetes clusters globally](https://status.openai.com/incidents/ctrsv3lwd797). The new service was deployed to every node, and its configuration [caused every node in each cluster to execute resource-intensive Kubernetes API operations whose cost scaled with the size of the cluster](https://status.openai.com/incidents/ctrsv3lwd797).

Work that grows with cluster size, issued by every node, means total load on the API servers grows roughly with the square of cluster size. *(That's interpretation from the postmortem's description, not a figure OpenAI gave.)* A small staging cluster barely notices. A cluster with thousands of nodes takes thousands of expensive calls, each more expensive than in staging. With [thousands of nodes performing these operations simultaneously](https://status.openai.com/incidents/ctrsv3lwd797), the API servers were overwhelmed and the control plane went down in most of OpenAI's large clusters.

That is why staging didn't catch it. OpenAI says the problem [was most pronounced in our largest clusters](https://status.openai.com/incidents/ctrsv3lwd797), so its testing missed it.

### DNS made a control-plane problem a data-plane problem

The data plane can run without the control plane, except for one thing. In OpenAI's setup, [DNS relies on the control plane](https://status.openai.com/incidents/ctrsv3lwd797): services find each other through Kubernetes DNS, and without the control plane, services don't know how to contact one another.

So the control plane wasn't just for management. Every service-to-service call depended on it, through DNS.

### The cache that hid the problem

Each node had a DNS cache. When the control plane fell over, cached records kept answering, [stale but functional](https://status.openai.com/incidents/ctrsv3lwd797). Services kept working, so the rollout pipeline saw no reason to stop. The impact was delayed long enough [for the rollout to continue](https://status.openai.com/incidents/ctrsv3lwd797) across the fleet.

Then the cached records expired [over the following 20 minutes](https://status.openai.com/incidents/ctrsv3lwd797). Services that needed fresh DNS answers started failing. And once caches were empty, every lookup went to the DNS servers, [multiplying the load](https://status.openai.com/incidents/ctrsv3lwd797), which added further load to the already overwhelmed control plane.

```diagram
title: why the rollout didn't stop itself
flow: telemetry per node -> API servers down -> DNS cache answers
flow!: caches expire -> discovery fails -> more control load
note: the cache hid the failure until the change was on every cluster
```

### Locked out of the fix

Rolling back a bad deploy is usually easy. Here, the fix was to remove the telemetry service, and removing anything from a Kubernetes cluster goes through the Kubernetes API, the one component that was down. OpenAI describes it plainly: they [needed to access the Kubernetes control plane – which we could not do](https://status.openai.com/incidents/ctrsv3lwd797) because of the load on the API servers. The postmortem calls this "the locked out effect".

## How they fixed it

OpenAI ran three workstreams in parallel to get back into the clusters ([postmortem](https://status.openai.com/incidents/ctrsv3lwd797)):

1. **Scale clusters down** to reduce aggregate Kubernetes API load.
2. **Block network access to the Kubernetes admin APIs** so no new expensive requests arrived and the API servers could recover.
3. **Scale up the API servers** to give them resources to work through pending requests.

Together these gave back enough control to remove the offending service. As control planes came back, recovery was immediate in those clusters, and traffic was shifted to healthy clusters where possible. Some clusters stayed degraded because many services [tried to download resources simultaneously](https://status.openai.com/incidents/ctrsv3lwd797) on restart, saturating limits and needing manual intervention.

## What changed afterwards

From the [postmortem](https://status.openai.com/incidents/ctrsv3lwd797):

1. **Robust phased rollouts.** All infrastructure configuration changes will follow a phased rollout with continuous monitoring of both workloads and clusters, *including the Kubernetes control plane*.
2. **Fault injection testing.** The data plane should survive longer without the control plane, and OpenAI will test that explicitly, including deliberately rolling out bad changes to check detection and rollback.
3. **Emergency control-plane access.** OpenAI said it did not yet have a way to guarantee API server access when the data plane overloads the control plane, and committed to break-glass mechanisms.
4. **Decouple data plane and control plane.** Reduce the dependency on Kubernetes DNS for service discovery so the control plane is not load-bearing for serving products.
5. **Faster recovery.** Better caching and dynamic rate limiting for resources needed at cluster startup, and regular exercises replacing an entire cluster quickly.

## The rule

A DaemonSet-style rollout, anything that runs on every node, is a load test of your control plane at full scale. If each instance's cost grows with cluster size, total cost grows faster than the cluster, and a small staging cluster will tell you nothing. Roll such changes out a cluster at a time, starting with the largest you can afford to lose, and include control-plane health in the rollout's stop conditions.

Two more (OpenAI names both): caches that keep things working during a failure also hide the failure from your rollout gates, so gate on the health of the thing behind the cache. And the path you use to fix the system must not depend on the system you're fixing. If removing a bad workload requires the API server that the bad workload is saturating, you need a way in that the workload can't block.

## Sources

- [OpenAI status, "API, ChatGPT & Sora Facing Issues", incident ctrsv3lwd797](https://status.openai.com/incidents/ctrsv3lwd797): OpenAI's incident page with status updates and the published postmortem, covering the telemetry service, Kubernetes API load, DNS caching, the timeline, remediation and prevention measures.
