---
title: "Amazon S3 watched total request volume, not the mix, and an authentication surge took a location offline"
dek: "S3's request volume stayed normal while a few customers sharply raised the share of signed, cryptographic requests. Those cost more per call, the authentication service ran out of capacity, and because it also validated every S3 request, one of three S3 locations stopped serving entirely."
belief: "Amazon watched S3's total request volume and it looked normal. The mix had shifted to expensive authenticated calls, and the auth service fell over."
date: 2008-02-15
published: 2026-12-06
company: Amazon
kind: outage
topics: [capacity, auth, monitoring, dependency]
stack: [s3, aws, authentication]
impact: "One of S3's three geographic locations could not process any requests from 4:31am PST until 6:48am PST, with some customers seeing intermittent issues and elevated errors afterwards."
rule: "Capacity-plan and alert on cost, not just count. When requests differ wildly in what they cost, a stable request rate can hide a shift in the mix that exhausts the expensive path."
postmortem: https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0
sources: [https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0, https://web.archive.org/web/2008/http://developer.amazonwebservices.com/connect/message.jspa?messageID=79978, https://www.datacenterknowledge.com/outages/encrypted-traffic-cited-in-amazon-s3-outage]
---

# Amazon S3 watched total request volume, not the mix, and an authentication surge took a location offline

On Friday, 15 February 2008, one of Amazon S3's three geographic locations [was unreachable beginning at 4:31 a.m. PST](https://web.archive.org/web/2008/http://developer.amazonwebservices.com/connect/message.jspa?messageID=79978) and was back to near-normal performance at 6:48 a.m. PST. Many sites that used S3 to serve images or widgets [were affected](https://www.datacenterknowledge.com/outages/encrypted-traffic-cited-in-amazon-s3-outage). Developers piled into an AWS forum thread titled ["Massive (500) Internal Server Error.outage started 35 minutes ago"](https://web.archive.org/web/2008/http://developer.amazonwebservices.com/connect/message.jspa?messageID=79978).

AWS's explanation names no hardware failure or bad deploy. By its account, total traffic was within normal ranges. What changed was what kind of traffic it was: a rising share of authenticated requests, which are much more expensive to serve, and nobody was watching that share.

That evening AWS posted an explanation in the same forum thread. It is short, but it describes a failure pattern that still catches teams today.

## What happened

From AWS's [post-incident explanation](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0), all times PST:

- **3:30am.** AWS starts seeing elevated levels of authenticated requests from multiple users in one of its locations.
- **Shortly before 4:00am.** Several other users significantly increase their volume of authenticated calls. The last of these pushes the authentication service over its maximum capacity before AWS can finish putting new capacity in place.
- **4:31am.** S3 in that location can no longer process any requests.
- **6:48am.** Enough capacity is online to resolve the issue.

Later in the morning AWS posted that the system was recovering but that some customers were still seeing [slightly elevated error rates](https://web.archive.org/web/2008/http://developer.amazonwebservices.com/connect/message.jspa?messageID=79978). One customer in the thread posted an S3 error saying [their account was "not signed up for the S3 service"](https://web.archive.org/web/2008/http://developer.amazonwebservices.com/connect/message.jspa?messageID=79978), for some objects but not others. That's an account-validation answer, coming back wrong; it fits AWS's later explanation, though AWS didn't comment on that specific error.

Customers also noticed that the problem reached past S3. One asked AWS to make sure that ["something which affects the services we rely on will not affect our ability to contact you"](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0), since the forums had been affected too.

## What the engineers believed

The belief is in AWS's own sentence: ["While we carefully monitor our overall request volumes and these remained within normal ranges, we had not been monitoring the proportion of authenticated requests."](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0)

That's a sensible-looking way to run a service. Request volume is the obvious capacity signal. If it's within normal range, you have headroom. The trouble is that "a request" is not a fixed unit of work. AWS said so directly: ["these cryptographic requests consume more resources per call than other request types."](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0)

So the dashboards answered "how many?" and stayed green, while the question that mattered was "how many of the expensive kind?"

## What was actually going on

### Not all requests cost the same

*Background, our explanation rather than AWS's:* S3 requests come in two broad kinds. Anonymous requests read public objects with no proof of identity. Authenticated requests carry a signature computed from the caller's secret key; to accept one, S3 has to look up the account, recompute the signature over the request and compare. That's real cryptographic work on every call, and it happens on top of serving the object.

If the authenticated share of your traffic rises while total volume stays flat, total load has gone up even though the request graph hasn't moved. A fleet sized for the old mix will run out of headroom with no visible change in the number everyone watches.

### The authentication service sat in front of everything

The surge alone would have meant slow or failing authenticated requests. What turned it into "the location is down" is the second detail in AWS's explanation: ["In addition to processing authenticated requests, the authentication service also performs account validation on every request Amazon S3 handles."](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0)

So the same service did two jobs:

1. Verify signatures on authenticated requests (expensive, and suddenly much more common).
2. Validate the account behind every single request, signed or not (cheap, but on the critical path for all traffic).

When job 1 saturated the service, job 2 couldn't get done either. Every S3 request in that location depended on it, so S3 there was ["unable to process any requests"](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0).

```diagram
title: how a mix shift took a location down
flow: total requests -> within normal range -> dashboards green
flow!: share of signed calls up -> auth service saturated -> every request blocked
note: the auth service also validated accounts for all S3 traffic
```

That's the general shape: an expensive path and a cheap path sharing one bottleneck, with no isolation between them. Overload on the expensive work starves the cheap work, and the cheap work is what everything else needs.

### Not an attack, but it could have been

Press coverage at the time noted that AWS's explanation [deflated theories of a DDoS](https://www.datacenterknowledge.com/outages/encrypted-traffic-cited-in-amazon-s3-outage). AWS said the extra load came from users, in its words ["several other users significantly increase[d] their volume of authenticated calls"](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0). The same article quoted a University of Washington security blog pointing out that [a competing service could deliberately send large numbers of authenticated calls](https://www.datacenterknowledge.com/outages/encrypted-traffic-cited-in-amazon-s3-outage) to overload S3. In effect, ordinary customer traffic had done by accident what the blog warned an attacker could do on purpose.

### A note on how it was reported

Data Center Knowledge framed the cause as [a surge in encrypted SSL/TLS traffic](https://www.datacenterknowledge.com/outages/encrypted-traffic-cited-in-amazon-s3-outage) and the cost of the TLS handshake. AWS's own text doesn't say that. It talks about "authenticated requests" and "cryptographic requests" and names the authentication service as the component that ran out of capacity. We follow AWS's wording.

## How they fixed it

AWS was already adding authentication capacity when the service tipped over. In its words, the last surge arrived ["before we could complete putting new capacity in place"](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0). The fix was to finish that job: by 6:48am, AWS had ["moved enough capacity online to resolve the issue"](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0).

AWS doesn't describe shedding or rate-limiting the heavy callers during the incident, and we won't guess.

## What changed afterwards

AWS listed three immediate actions in its [explanation](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0):

- **(a)** improve monitoring of the proportion of authenticated requests;
- **(b)** further increase authentication service capacity;
- **(c)** add ["additional defensive measures around the authenticated calls"](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0).

It also said it had begun work on [a service health dashboard](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0). During the outage, status came through AWS staff posting into a forum thread, and many customers [criticised the lack of communication](https://www.datacenterknowledge.com/outages/encrypted-traffic-cited-in-amazon-s3-outage).

The three actions map neatly onto the three failures: nobody was measuring the mix (a), there wasn't enough headroom for the expensive path (b), and there was no protection against a few callers consuming that path (c).

## The rule

Measure load in the unit that actually costs you. If some requests are many times more expensive than others, request count is not a capacity metric. Track the share of each expensive class, alert when the mix moves, and size for the mix you might get, not the one you usually see.

Then look at what your expensive path shares with your cheap one. A shared dependency on the critical path of every request, here account validation, turns "the expensive feature is overloaded" into "nothing works". Isolate the two, or give the cheap path a reserved slice of capacity, so that a surge of expensive work degrades one class of traffic rather than all of it.

## Sources

- [AWS Team (Kathrin@AWS), "Here's some additional detail about the problem we experienced earlier today", AWS Developer Forums S3 thread, 15 February 2008, 8:56 PM PST (archived page 6 of the thread)](https://web.archive.org/web/20090224043204/http://developer.amazonwebservices.com/connect/thread.jspa?threadID=19714&start=75&tstart=0): AWS's official explanation, timeline and follow-up actions. Also contains the customer request to isolate the forums.
- [AWS Developer Forums thread "Massive (500) Internal Server Error.outage started 35 minutes ago", 15 February 2008 (archived)](https://web.archive.org/web/2008/http://developer.amazonwebservices.com/connect/message.jspa?messageID=79978): AWS's 12:35 PM status update (one of three locations unreachable 4:31–6:48 a.m. PST), the later elevated-error note, and customer error reports.
- [Data Center Knowledge, "Encrypted Traffic Cited in Amazon S3 Outage", February 2008](https://www.datacenterknowledge.com/outages/encrypted-traffic-cited-in-amazon-s3-outage): contemporary coverage quoting AWS's report, the DDoS speculation and the University of Washington security blog's comment.
