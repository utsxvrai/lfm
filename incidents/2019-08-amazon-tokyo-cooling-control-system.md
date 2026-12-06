---
title: "A failover bug in AWS Tokyo's cooling control system let servers overheat"
dek: "The software that runs a Tokyo datacenter's cooling hit a bug while failing over between its own hosts and stopped responding. The fail-safe, maximum cooling, didn't engage in part of the building, the manual purge mode failed too, and both turned out to depend on PLCs that had hung."
belief: "AWS believed a cooling control failure would leave cooling at maximum, with a manual purge as backup. Both safety paths ran through PLCs that the same bug had frozen."
date: 2019-08-23
published: 2026-12-06
company: Amazon
kind: outage
topics: [power-cooling, software-bug, dependency]
stack: [aws, ec2, ebs, plc]
impact: "A small percentage of EC2 servers in one Tokyo Availability Zone shut down from overheating, impairing instances and degrading EBS volumes; some instances and volumes on damaged hardware had to be retired, and EC2 launches using idempotency tokens saw errors region-wide for a time."
rule: "A fail-safe must not share a failure path with the thing it protects. If the safe state and the manual override both go through the same controller, you have one safety mechanism, not three."
postmortem: https://aws.amazon.com/message/56489/
sources: [https://aws.amazon.com/message/56489/]
---

# A failover bug in AWS Tokyo's cooling control system let servers overheat

On 23 August 2019, beginning at [12:36 PM JST](https://aws.amazon.com/message/56489/), EC2 servers in part of one Availability Zone in AWS's Tokyo Region started shutting themselves down. They were overheating. Customers saw impaired EC2 instances and degraded EBS volume performance for resources in the affected area.

AWS says [the overheating was due to a control system failure](https://aws.amazon.com/message/56489/). What failed was the software that tells the cooling equipment what to do, and then, one after another, the safety mechanisms meant to keep cooling running when that software fails.

AWS describes the scale as [a small percentage of EC2 servers in a single Availability Zone](https://aws.amazon.com/message/56489/). But some hardware was damaged by the heat and the loss of power, so some instances and volumes took much longer to recover, and some [needed to be retired](https://aws.amazon.com/message/56489/).

## What happened

All times JST on 23 August 2019, from the [AWS summary](https://aws.amazon.com/message/56489/).

- **Just before 12:36 PM.** The datacenter control system is in the process of failing away from one of its control hosts. A bug in third-party control system logic makes it unresponsive.
- In most of the datacenter, cooling goes to maximum as designed. In a small portion, cooling shuts down instead. Operators try to activate "purge" mode in the affected areas. It fails.
- **12:36 PM.** Servers in the affected area start shutting down from overheating.
- **1:21 PM.** EC2 RunInstances calls targeting the affected zone, and calls anywhere in the region that use an idempotency token, start seeing errors. Auto Scaling launches, which rely on the token, fail.
- **2:51 PM.** The idempotency token and Auto Scaling issue is resolved.
- **3:21 PM.** The affected cooling systems are restored after operators manually reset equipment, including unresponsive PLCs. Temperatures start falling.
- **4:05 PM.** The EC2 control plane subsystem for the zone is restored and instance launches there work again.
- **6:30 PM.** The vast majority of affected instances and volumes have recovered.

## What the engineers believed

The cooling design had several layers, each meant to cover the one before it:

1. **A highly available control system.** The software that controls and optimises the cooling [runs on multiple hosts for high availability](https://aws.amazon.com/message/56489/).
2. **A safe default.** If the control system fails, the design says the cooling systems [go into maximum cooling mode until the control system functionality is restored](https://aws.amazon.com/message/56489/). Losing the brain shouldn't stop the cooling, just stop it being optimised.
3. **A manual override.** Operators can [bypass the datacenter control systems](https://aws.amazon.com/message/56489/) and put the cooling into "purge" mode to quickly exhaust hot air.

Three layers: redundant control, fail-to-maximum, and a manual bypass. On paper, cooling should survive the control system dying completely.

## What was actually going on

### The bug was in the failover itself

The control system contains third-party code that talks to devices such as fans, chillers and temperature sensors, either directly or [through embedded Programmable Logic Controllers (PLC)](https://aws.amazon.com/message/56489/), which in turn talk to the actual equipment.

When the control system moves from one host to another, the new host needs an up-to-date picture of the datacenter, so the system [has to exchange information with other control systems and the datacenter equipment it controls](https://aws.amazon.com/message/56489/). A bug in the third-party logic meant this exchange [resulted in excessive interactions between the control system and the devices in the datacenter](https://aws.amazon.com/message/56489/), and the control system became unresponsive.

So the high-availability mechanism, failover between control hosts, was the trigger. *Interpretation, not stated by AWS:* this is a common pattern. Failover paths run rarely, so their bugs survive longer, and a state-sync storm during failover is a classic way for a redundant pair to take itself down.

### The safe default and the override shared a dependency

The fail-to-maximum design worked [in most of the datacenter](https://aws.amazon.com/message/56489/). In a small portion, cooling [did not correctly transition to this safe cooling configuration and instead shut down](https://aws.amazon.com/message/56489/). Then purge, the manual bypass, also failed.

The reason only became clear during recovery. While resetting equipment by hand, operators found [the PLCs controlling some of the air handling units were also unresponsive](https://aws.amazon.com/message/56489/). AWS's conclusion: [it was the failure of these PLC controllers which prevented the default cooling and "purge" mode from correctly working](https://aws.amazon.com/message/56489/).

That is the heart of the incident. The automatic safe state and the manual override looked like independent safety layers, but both reached the air handling units through the same PLCs. The excessive interactions from the control system appear to have left those PLCs hung too (AWS says it was still working with vendors to understand [the bug, and subsequent interactions](https://aws.amazon.com/message/56489/) that made both unresponsive). With the PLCs frozen, no command, automatic or manual, could reach the fans.

```diagram
title: why three cooling safeguards failed together
flow: control system fails -> PLC sets max cooling -> servers stay cool
flow!: failover bug -> control system and PLCs hang -> max cooling and purge fail
note: the safe default and the manual bypass both ran through the PLCs
```

### Blind as well as hot

The control system was also the operators' window into the cooling plant. With it down, the team [had minimum visibility into the health and state of the datacenter cooling systems](https://aws.amazon.com/message/56489/). Recovery meant manually investigating and resetting every affected piece of equipment and setting it to maximum cooling. Cooling in the affected areas was restored at 3:21 PM.

### A control-plane surprise

The EC2 API impact is a smaller, separate lesson. RunInstances calls that used an idempotency token, which lets clients [retry run instance commands without risking multiple resulting instance launches](https://aws.amazon.com/message/56489/), failed across the region, not just in the affected zone, while other launches worked. Auto Scaling depends on the token, so it couldn't launch replacements either, which is exactly when customers needed it. AWS doesn't explain the mechanism in the summary.

AWS also later added that a few customers running across multiple Availability Zones saw [unexpected impact](https://aws.amazon.com/message/56489/), for example some using Application Load Balancer with AWS WAF or sticky sessions saw a higher than expected rate of Internal Server Errors.

## How they fixed it

Operators manually reset the affected equipment and the hung PLCs and put the units into maximum cooling. Once the controllers were reset, cooling returned and temperatures dropped. As temperatures normalised, power was restored to the affected servers. Instances on hardware damaged by heat or power loss took longer, and some were retired.

## What changed afterwards

From the [AWS summary](https://aws.amazon.com/message/56489/):

- **Disabled the trigger.** AWS disabled the control system failover mode that triggered the bug, while working with the third-party vendors to understand it.
- **Trained operators** to identify and fix this situation quickly, and said it was confident it could reset the system before customer impact if it recurred.
- **Purge that bypasses the PLCs.** AWS was changing how it controls the affected air handling units so purge mode [is able to bypass the PLC controllers completely](https://aws.amazon.com/message/56489/), an approach already used in its newest datacenter designs.

## The rule

Count your safety layers by their independent failure paths, not by how many there are. Redundant control hosts, a fail-safe default and a manual override sounded like three layers, but the default and the override both depended on the PLCs, and the redundancy mechanism itself was the trigger. AWS's own fix says it directly: the emergency path should bypass the component that can hang.

The same audit applies to software (interpretation). If your circuit breaker, your fallback and your "break glass" admin tool all depend on the same config service, database or auth provider, they will fail together. And when a failover path is the trigger, as here, exercising it regularly is the only way to find its bugs before an incident does.

## Sources

- [AWS, "Summary of the Amazon EC2 and Amazon EBS Service Event in the Tokyo (AP-NORTHEAST-1) Region", August 2019, updated 28 August 2019](https://aws.amazon.com/message/56489/): Amazon's official post-event summary, covering the control system bug, the PLC failures, timeline, API impact and remediation.
