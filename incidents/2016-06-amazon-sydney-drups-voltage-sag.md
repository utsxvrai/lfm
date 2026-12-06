---
title: "A long voltage sag drained AWS Sydney's flywheel backup into the grid"
dek: "Every EC2 instance in the facility had two independent power line-ups with UPS and generators. A storm produced a slow voltage sag instead of a clean outage, the isolation breakers opened too late, and the flywheels' stored energy flowed out to the failing grid before the generators could take the load."
belief: "AWS believed two independent power line-ups with flywheel UPS and generators would carry any utility failure. A slow voltage sag drained both before the generators could connect."
date: 2016-06-04
published: 2026-12-06
company: Amazon
kind: outage
topics: [power-cooling, hardware, storage]
stack: [aws, ec2, ebs, drups]
impact: "A significant number of EC2 instances and their EBS volumes in one Sydney Availability Zone lost power. Most were back within hours, but a small number of EBS volumes could not be recovered automatically."
rule: "A redundant power path is only as good as its switching logic under the failure you actually get. Test transfer against sags and brownouts, not just clean outages, and test recovery on old hosts, not fresh ones."
postmortem: https://aws.amazon.com/message/4372T8/
sources: [https://aws.amazon.com/message/4372T8/]
---

# A long voltage sag drained AWS Sydney's flywheel backup into the grid

On the night of 4 June 2016, Pacific time, a storm in the Sydney area took out a regional utility substation. That cut [utility power to multiple AWS facilities](https://aws.amazon.com/message/4372T8/). In one of them, AWS says, [its power redundancy "didn't work as designed"](https://aws.amazon.com/message/4372T8/), and a significant number of EC2 instances in that Availability Zone lost power.

The disruption [primarily affected EC2 instances and their associated EBS volumes running in a single Availability Zone](https://aws.amazon.com/message/4372T8/) of the Sydney Region. Early in the event, customers also hit errors launching new instances, and a small set of EBS volumes did not come back on their own.

Data centres with two independent power paths are not supposed to go dark because of one storm. What makes this incident worth studying is that both paths failed for the same reason, and that reason was the *shape* of the power failure, not its size.

## What happened

All times are PDT, from the [AWS summary](https://aws.amazon.com/message/4372T8/).

- **10:25 PM, 4 June.** The utility provider loses power at a regional substation because of severe weather. Several AWS facilities lose utility power.
- In one facility, several power delivery line-ups fail to move their load onto generators. Instances served by those line-ups lose both primary and secondary power.
- **11:42 PM.** After the team manually fails away from degraded services in the affected zone, customers can launch instances in the unaffected Availability Zones again.
- **11:46 PM.** On-site technicians determine it is safe to manually re-engage the power line-ups, and power is restored.
- **1:00 AM, 5 June.** [Over 80% of the impacted customer instances and volumes](https://aws.amazon.com/message/4372T8/) are back online.
- **2:49 AM.** Internal DNS errors in the zone, caused by DNS hosts handling the recovery load, have recovered.
- **8:00 AM.** [Nearly all instances have been recovered](https://aws.amazon.com/message/4372T8/), many of them by hand because of a latent bug in instance management software.

## What the engineers believed

The design was the textbook answer to "what if the grid fails". AWS describes it this way: [every instance is served by two independent power delivery line-ups](https://aws.amazon.com/message/4372T8/), each with access to utility power, uninterruptible power supplies and generator backup. If either line-up provides power, the instance stays up.

The line-ups in this facility used a diesel rotary uninterruptible power supply, or DRUPS. A DRUPS combines a diesel generator with a mechanical UPS. In normal operation, utility power spins a flywheel that stores energy. When utility power is interrupted, the flywheel's stored energy keeps the data centre running while the diesel engine starts, and the generator then carries the load until utility power returns.

AWS says it had [experienced excellent operational performance from the power configuration used in this facility](https://aws.amazon.com/message/4372T8/). The belief was reasonable: two independent line-ups, each with a flywheel to bridge the gap and a generator behind it, would ride through a utility failure.

## What was actually going on

### A sag is not an outage

The storm did not produce a clean cut. AWS says the failure had [an unusually long voltage sag (rather than a complete outage)](https://aws.amazon.com/message/4372T8/). That difference turned out to matter more than anything else.

*Background, interpretation and not from the AWS summary:* when utility power disappears completely, there is nothing on the other side of the breaker to push current into, and a UPS sees an unambiguous signal to take over. A sag is different. The grid is still connected and still at a voltage, just a lower one. Any energy source on the data centre side that sits at a higher voltage than the sagging grid will push current outward into it, toward every other load on the degraded network. Protective equipment has to decide that the grid is bad enough to disconnect from, and a sag is exactly the kind of ambiguous signal that makes that decision slow.

### The breakers opened too late

Each DRUPS line-up had a set of breakers whose job was to isolate the DRUPS from utility power at the moment of failure. Normally, AWS says, these breakers assure that [the DRUPS reserve power is used to support the datacenter load during the transition to generator power](https://aws.amazon.com/message/4372T8/).

Because of the unexpected sag, those breakers [failed to open quickly enough](https://aws.amazon.com/message/4372T8/). Instead, in AWS's words, [the DRUPS system's energy reserve quickly drained into the degraded power grid](https://aws.amazon.com/message/4372T8/).

### No reserve, no generator

A flywheel's reserve is meant to cover the transition to generator power. With that energy flowing out to the grid, the DRUPS lost power quickly and unexpectedly and shut down. The consequence AWS describes is the key detail: the generators [which had started up could not be engaged and connected to the datacenter racks](https://aws.amazon.com/message/4372T8/).

So the generators had started. But the component that had to stay alive to connect them to the load had already emptied itself.

```diagram
title: why both power paths failed together
flow: utility fails -> breakers isolate -> flywheel bridges gap -> generator takes load
flow!: long voltage sag -> breakers open late -> flywheel drains to grid -> generator can't connect
note: several DRUPS line-ups failed the same way
```

### Why "two independent line-ups" did not help

The two line-ups were independent in the sense that matters for most faults: a failed UPS, a failed generator, a tripped breaker on one side. *Interpretation, not spelled out by AWS:* they were not independent with respect to this fault. The summary says [several of our power delivery line-ups failed to transfer load to their generators](https://aws.amazon.com/message/4372T8/), all hit by the same degraded grid, and those line-ups used the same DRUPS design and isolation breakers. AWS calls the result a [correlated power delivery line-up failure](https://aws.amazon.com/message/4372T8/): the instances that went down [lost access to both their primary and secondary power](https://aws.amazon.com/message/4372T8/).

That is the general shape of redundancy failures. Two copies of a component protect you against independent faults. A common-mode trigger, here an unusual electrical signature, defeats both copies at once.

The DRUPS shutting down in this way was itself unusual, and AWS says it [required some inspection](https://aws.amazon.com/message/4372T8/) before technicians could safely re-engage the line-ups by hand.

## How they fixed it

Power came back at 11:46 PM once technicians decided it was safe. Recovery after that was where the second and third lessons showed up.

**Instances.** Automated systems began bringing instances and EBS volumes back as power returned. Most were back by 1:00 AM. The rest were slowed by [a latent bug in our instance management software](https://aws.amazon.com/message/4372T8/), so engineers recovered them manually over the next several hours.

**Internal DNS.** As the zone's internal DNS hosts came back and absorbed the recovery load, some instances saw DNS resolution failures, which recovered by 2:49 AM.

**EBS volumes.** EBS volumes are replicated to multiple storage servers in the same Availability Zone, which AWS says allows a [0.1%-0.2% annualized failure rate](https://aws.amazon.com/message/4372T8/). Replication within one zone protects against most hardware failures, but not against several servers failing at once. During the power event, some storage servers suffered failed hard drives. Where both replicas of a volume lived on failed servers, it could not be restored automatically. That affected [less than 0.01% of the volumes in the Availability Zone](https://aws.amazon.com/message/4372T8/). The EBS team then worked on manually recovering as many damaged storage servers as possible, which is why some volumes took much longer to return.

**APIs.** Early in the event, customers saw errors launching instances or scaling auto-scaling groups. The team had to manually fail away from degraded services in the affected zone. After the APIs recovered, state changes were slow to propagate to describe calls, so some customers couldn't see new resources and some existing instances appeared stuck in pending or shutting down. These delays also slowed adding new instances to ELB load balancers.

## What changed afterwards

From the [AWS summary](https://aws.amazon.com/message/4372T8/):

- **More breakers, faster isolation.** AWS said it was adding breakers so it could more quickly break connections to degraded utility power, letting the generators activate before the UPS systems are depleted.
- **Fix the recovery bug.** The latent issue in instance recovery was being fixed, with the fix already in testing.
- **Test recovery continuously.** AWS started a program to regularly test recovery processes on unoccupied, long-running hosts, so that no latent issue or configuration could slow recovery when it is needed.
- **More resilient launch APIs.** Changes to make the instance launch APIs more resilient were planned for the Sydney Region in July.

AWS also restated the architectural advice: customers [running their applications across multiple Availability Zones in the Region were able to maintain availability throughout the event](https://aws.amazon.com/message/4372T8/).

## The rule

A redundant system is only redundant against the faults its two halves fail at independently. Two power line-ups with identical switching logic share a weakness to any input that confuses that logic, and a slow sag is a far more confusing input than a clean blackout. When you design or review a failover, ask what *shape* of failure the trigger is tuned for, and test the shapes it is not: sags, flapping, partial failures.

The recovery half of this incident carries a second, more software-flavoured lesson (interpretation, though AWS's own fix points at it). Recovery code that only runs during disasters rots quietly. AWS's answer, exercising recovery on long-running hosts as a routine, applies just as well to restore scripts, failover runbooks and backup restores in any backend.

## Sources

- [AWS, "Summary of the AWS Service Event in the Sydney Region", June 2016](https://aws.amazon.com/message/4372T8/): Amazon's official post-event summary, covering the DRUPS design, the breaker failure, the recovery timeline, EBS volume loss and remediation.
