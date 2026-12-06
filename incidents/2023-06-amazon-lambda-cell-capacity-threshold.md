---
title: "A Lambda cell grew past a size it had never reached and woke a latent bug"
dek: "On an ordinary traffic day, AWS Lambda's frontend fleet in one us-east-1 cell scaled past a capacity threshold no cell had ever crossed. A latent defect made it allocate execution environments it never used, and STS, the console, EventBridge and Connect saw errors and latency with it."
belief: "Lambda's cells were meant to contain any failure, and scaling the frontend was routine. The bug was waiting at a cell size nobody had ever run."
date: 2023-06-13
published: 2026-12-06
company: Amazon
kind: outage
topics: [capacity, software-bug, cascading-failure, dependency]
stack: [aws-lambda, aws, sts, eventbridge, eks]
impact: "Lambda invocations in us-east-1 saw elevated errors and latency from 11:49 AM to 1:45 PM PDT; STS, AWS Sign-in, the Management Console, EKS, EventBridge, Amazon Connect and Support Center were degraded, with full recovery at 3:37 PM PDT."
rule: "A cell boundary only contains failures if the cell's size is also bounded and tested. Capacity a system has never run at is untested code, however normal the traffic that pushed it there."
postmortem: https://aws.amazon.com/message/061323/
sources: [https://aws.amazon.com/message/061323/]
---

# A Lambda cell grew past a size it had never reached and woke a latent bug

On 13 June 2023, [starting at 11:49 AM PDT](https://aws.amazon.com/message/061323/), AWS Lambda invocations in the Northern Virginia (us-east-1) region began failing and slowing down. Lambda was not the only thing affected. AWS lists [Amazon STS, the AWS Management Console, Amazon EKS, Amazon Connect and Amazon EventBridge](https://aws.amazon.com/message/061323/) as also seeing elevated errors and latency, because each of them depends on Lambda somewhere in its own request path.

Synchronous invocations [recovered by 1:45 PM PDT](https://aws.amazon.com/message/061323/). Working through the queued asynchronous events took longer, and [all affected services had fully recovered by 3:37 PM PDT](https://aws.amazon.com/message/061323/).

AWS's summary doesn't point to a deploy or a config change. The trigger it names is ordinary daily traffic growth, which pushed one Lambda cell somewhere it had never been.

## What happened

All times are PDT, from the [AWS summary](https://aws.amazon.com/message/061323/).

- **10:01 AM.** The Lambda Frontend fleet in us-east-1 starts scaling up in response to traffic growth that AWS describes as ["within the normal daily traffic patterns"](https://aws.amazon.com/message/061323/).
- **11:48 AM.** The us-east-1 Management Console starts returning errors ([AWS gives 11:48 for the console](https://aws.amazon.com/message/061323/), one minute before the Lambda start time).
- **11:49 AM.** While adding capacity, the frontend fleet in one cell [crosses a capacity threshold "that had previously never been reached within a single cell"](https://aws.amazon.com/message/061323/). A latent software defect fires. Invocation errors and latency climb in that cell.
- **12:00 PM.** AWS Support restores access to support cases after [the first eleven minutes of impact](https://aws.amazon.com/message/061323/), though call and chat support stay impaired.
- **12:26 PM.** Engineers [identify the latent defect](https://aws.amazon.com/message/061323/) and how it is affecting provisioning.
- **After 12:26 PM.** Engineers confirm traffic has subsided and [scale the frontend fleet back down](https://aws.amazon.com/message/061323/) to a size that no longer triggers the defect.
- **1:30 PM.** New invocations [begin to recover](https://aws.amazon.com/message/061323/).
- **1:45 PM.** Synchronous invocations fully recovered. Most dependent services recover with them.
- **1:45 to 3:37 PM.** Lambda drains the [backlog of asynchronous events](https://aws.amazon.com/message/061323/), following each event source's retry policy.
- **3:37 PM.** Lambda and every dependent service are back to normal.

## What the engineers believed

Lambda is built on a cellular architecture. AWS describes it in the summary: [each cell consists of multiple subsystems](https://aws.amazon.com/message/061323/) that together serve invocations for customer code. The point of cells is blast-radius control. If something goes wrong in one cell, the other cells don't notice. That part held: AWS notes that [invocations in other Lambda cells were not affected](https://aws.amazon.com/message/061323/).

The deeper belief was that scaling a cell's frontend fleet up is a safe, routine action. Traffic that morning was, per AWS, [within the normal daily traffic patterns](https://aws.amazon.com/message/061323/). The summary doesn't describe how the scaling is triggered, but adding frontend capacity in response to normal traffic is about as routine as cloud operations get.

The summary doesn't say whether anyone treated "this cell is now bigger than any cell has ever been" as a risk. AWS's own wording is that the event [uncovered a gap in the cellular architecture for the scaling of the Lambda Frontend](https://aws.amazon.com/message/061323/).

## What was actually going on

### Two subsystems, one handshake

The summary names the two parts of a cell that matter here ([AWS](https://aws.amazon.com/message/061323/)):

1. The **Lambda Frontend** receives invocation requests and routes them.
2. The **Lambda Invocation Manager** manages the underlying compute capacity, in the form of **Lambda Execution Environments**, scaled per function and per account according to invocation traffic.

A request comes in, the frontend asks for an execution environment, the invocation manager allocates one, and the frontend uses it to run the customer's code.

### The defect: allocated, never used

Past the threshold, the defect broke that handshake in a specific way. Execution environments were [successfully allocated for incoming requests, but never fully utilized by the Lambda Frontend](https://aws.amazon.com/message/061323/). From the invocation manager's side, capacity was being handed out. From the frontend's side, that capacity never turned into running invocations.

The result, in AWS's words: [Lambda was not able to provision new execution environments](https://aws.amazon.com/message/061323/) for incoming requests. Invocations in the cell got errors and latency. Callers using asynchronous or streaming event sources [saw their event backlog grow](https://aws.amazon.com/message/061323/) because events weren't being processed.

The summary does not say what the threshold was, what the defect was in code terms, or why the cell size mattered. What it does say is enough to see the shape: a code path whose behaviour depended on fleet size, which had only ever been exercised below some size, ran above it for the first time in production.

*Interpretation, not from the summary:* this is a classic class of latent bug. Anything with a fixed-size table, a hash ring, a fan-out limit, a membership list or a timeout that scales with fleet size can work perfectly for years and then fail at N+1. The traffic that crosses the line is ordinary. The line itself is invisible until you cross it.

```diagram
title: why a normal day crossed the line
flow: normal traffic -> frontend scales -> cell grows
flow!: never-seen size -> latent defect -> envs go unused
note: no deploy and no config change; the scaling itself was the trigger
```

### Why it spread beyond Lambda

Lambda sits inside other AWS services. The summary walks through the knock-on effects ([AWS](https://aws.amazon.com/message/061323/)):

- **STS** saw elevated error rates [between 11:49 AM and 2:10 PM with three distinct periods of impact](https://aws.amazon.com/message/061323/).
- **AWS Sign-in** SAML federation in us-east-1 had elevated errors [between 1:13 PM and 2:11 PM](https://aws.amazon.com/message/061323/), when throttles were put in place within STS. Existing IAM sessions kept working; new SAML federation was degraded.
- **EventBridge**, which routes events to Lambda, had [delivery latencies of up to 801 seconds](https://aws.amazon.com/message/061323/) between 11:49 AM and 1:45 PM.
- **EKS** had elevated errors provisioning new clusters; existing clusters were fine.
- **The us-east-1 Management Console** showed either "AWS Management Console is currently unavailable" or a 504 [from 11:48 AM to 2:02 PM](https://aws.amazon.com/message/061323/). Consoles in other regions were unaffected.
- **Amazon Connect**, which uses Lambda to process contacts and agent events, had degraded contact handling [between 11:49 AM and 1:40 PM](https://aws.amazon.com/message/061323/): calls failed to connect, chats and tasks failed to start, and agents had trouble logging in.
- **AWS Support Center** was degraded [from 11:49 AM to 2:38 PM](https://aws.amazon.com/message/061323/), with call and chat support unavailable for most of that time.

So the cell boundary did its job for Lambda's own customers in other cells, but the services that depended on the failing cell still failed. The postmortem doesn't say how those services are mapped to Lambda cells. What it shows is that a single cell's failure was enough to degrade identity (STS and SAML sign-in), the console customers would use to investigate, and AWS's own support channels at the same time.

## How they fixed it

The mitigation was the inverse of the trigger. Once engineers had found the defect at 12:26 PM, they [confirmed that traffic levels had subsided](https://aws.amazon.com/message/061323/) and scaled the frontend fleet back down to a size that no longer triggered the bug. (Our reading, not AWS's: shrinking the fleet was only safe because demand had dropped. Cut capacity at peak and you swap one outage for another.)

From there it was recovery: new invocations started succeeding at 1:30 PM, synchronous invocations were fully healthy at 1:45 PM, and asynchronous backlogs drained by 3:37 PM.

## What changed afterwards

From the [summary](https://aws.amazon.com/message/061323/):

- **Scaling turned off.** AWS immediately disabled the frontend scaling activities that triggered the event while it worked on the bug.
- **Bug fixed everywhere.** The latent defect was fixed and deployed to all regions.
- **Cells bounded to a tested size.** AWS completed several action items on cellular scaling and said it was on track for a larger effort to ensure [all cells are bounded to a well-tested size](https://aws.amazon.com/message/061323/) to avoid unexpected scaling issues.

That last item is the real fix. Fixing the bug repairs this failure. Bounding cells to a tested size removes the whole category: if no cell can grow beyond what has been tested, there is no untested territory for the next latent bug to sit in. The summary doesn't describe the new design, but the natural consequence is that a region needing more capacity gets more cells, not bigger ones.

## The rule

Cells limit blast radius only if they also limit size. A cell that can grow without bound will eventually run at a scale nobody has tested, and every size-dependent code path in it becomes a latent bug that ordinary traffic can trigger. Decide the maximum size of a unit of scale, test at that size, and scale out by adding units rather than by growing them.

Two broader points (interpretation, not from AWS): the most dangerous operations are the ones automation does daily, because they get the least scrutiny. And when a shared building block like Lambda sits under identity, consoles and support tooling, a failure in it hits the systems you would use to diagnose it.

## Sources

- [AWS, "Summary of the AWS Lambda Service Event in Northern Virginia (US-EAST-1) Region"](https://aws.amazon.com/message/061323/): AWS's official post-event summary, covering Lambda's cell architecture, the timeline, the latent defect, the impact on dependent services and the follow-up actions.
