---
title: "A routine Windows Update reboot wave knocked Skype offline for two days"
dek: "Skype users' PCs around the world restarted within a short window after a routine Windows Update. Skype's peer-to-peer network had always healed itself after those reboots, but this time the login flood arrived during heavy load, and a bug in how the network allocated its resources kept it from recovering on its own."
belief: "Skype's P2P network had always self-healed after Windows Update reboots. This time the reboots hit during high usage load, and the healing algorithm couldn't keep up."
date: 2007-08-16
published: 2026-12-06
company: Skype
kind: outage
topics: [software-bug, capacity, cascading-failure, networking]
stack: [p2p, windows, windows-update]
duration_min: 2880
impact: "Skype was unavailable to the majority of its users for approximately two days, starting 16 August 2007."
rule: "A system that heals itself has only been tested against the failures it has already seen. Test recovery under the worst realistic combination of load and churn at the same moment, not each one alone."
postmortem: https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html
sources: [https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_latest_on_the_skype_signon.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_0400_gmt.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/looking_slightly_better_at_070.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_1100_gmt.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/update_at_midnight_gmt.html, https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_words_weve_all_been_waitin.html]
---

# A routine Windows Update reboot wave knocked Skype offline for two days

On Thursday, 16 August 2007, Skype users opened the client and it would not sign in. It stayed that way for most people for [approximately two days](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html). In Skype's own words the peer-to-peer network ["became unstable and suffered a critical disruption"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html), and Skype was unavailable to the majority of its users.

There was no attack. Skype said it could confirm ["categorically that no malicious activities were attributed"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html) and that users' security was never at risk. The trigger was a routine event that Skype had survived before: Windows computers around the world [rebooting after a routine set of patches through Windows Update](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html).

What made it interesting is that Skype's network was designed to heal itself after exactly that kind of disruption, and that design had always worked. This time it didn't.

## What happened

Skype's status blog, Heartbeat, gives the public timeline. Times are GMT, as Skype posted them.

- **16 August, 14:02 GMT (update time).** Skype posts that some users [may be having problems logging in](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html), that engineers have determined it is a software issue, and that they expect a fix [within 12 to 24 hours](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html). Users are told to leave the client running so it logs in once the problem is resolved. Downloads of Skype are [temporarily disabled](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html).
- **16 August, 22:00 GMT (update time).** Skype says the system ["has not crashed or been victim of a cyber attack"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_latest_on_the_skype_signon.html). The problem is ["a deficiency in an algorithm within Skype networking software"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_latest_on_the_skype_signon.html), the part that controls how a user's client interacts with the rest of the Skype network.
- **17 August, around 04:00 GMT.** Engineers are ["fixing issues in our networking software and monitoring the clients getting online with increased success"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_0400_gmt.html).
- **17 August, 07:00 GMT.** Skype reports [signs of improvement in sign-on performance](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/looking_slightly_better_at_070.html) while it watches Europe wake up.
- **17 August, 11:00 GMT.** ["We're on the road to recovery."](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_1100_gmt.html) Skype also rules out two popular theories: neither a planned maintenance of its web payment services the day before nor any attack [was related](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_1100_gmt.html).
- **18 August, 00:02 GMT.** [Sign-on problems are resolved](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/update_at_midnight_gmt.html); presence and chat may take a few more hours.
- **18 August, 11:00 GMT.** ["Skype is back to normal."](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_words_weve_all_been_waitin.html)

On 20 August Skype published its explanation, and on 21 August a [clarification](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html) after many readers took the first post as blaming Microsoft.

## What the engineers believed

Skype's belief was grounded in history, not hope. Its network was peer-to-peer: users' own machines carried part of the network's work, so machines joining and leaving was normal life. Windows Update reboots were a routine, predictable version of that churn, and Skype had been through them before. As the clarification put it: ["every single time Skype has needed to recover from reboots that naturally accompany a routine Windows Update, there hasn't been a problem."](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html)

There was also nothing unusual about this particular batch of patches. Skype and Microsoft engineers went through the list on a joint call soon after problems were detected and [ruled each one out](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html). They walked through the Windows Update process too, and nothing in it had changed.

So the reasonable belief was: reboot waves are a known, survived event, and the network's self-healing takes care of them. The first public guess at a fix time, [12 to 24 hours](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html), reflects that belief. It took about two days.

## What was actually going on

### Two loads arriving at once

Skype's root-cause statement is short, so it's worth reading closely. The reboots ["affected Skype's network resources"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html). That caused ["a flood of log-in requests, which, combined with the lack of peer-to-peer network resources, prompted a chain reaction"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html).

The clarification names the missing ingredient from previous months. In earlier reboot waves, ["there had not been such a combination of high usage load during supernode rebooting"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html). Skype said its software's P2P network management algorithm ["was not tuned to take into account a combination of high load and supernode rebooting"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html).

*Background, and our interpretation rather than Skype's words:* in Skype's design some well-connected clients acted as supernodes, helping other clients find the network and each other. When those machines reboot, two things happen together. The network loses capacity, because the supernodes are gone for a while. And it gains demand, because every client that was attached to them, plus every rebooted machine, now wants to log in again. A reboot wave at a quiet hour stretches those two curves out. A reboot wave during heavy usage stacks them on top of each other.

### The algorithm that was supposed to heal it

A P2P network like this rebalances itself: clients get reassigned, new supernodes take over, and the network gets back to a stable shape. Skype calls this its ["inbuilt ability to self-heal"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html).

On 16 August the day's traffic and the large number of reboots exposed ["a previously unseen fault in the P2P network resource allocation algorithm"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html). The result was not that self-healing stopped completely. It ["didn't work quickly enough"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html). Skype's summary: its P2P core ["was not properly tuned to cope with the load and core size changes that occurred on August 16."](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html)

That distinction matters. A recovery mechanism that is slower than the rate at which load arrives is, in practice, not a recovery mechanism. Every client that fails to log in retries, the retries add to the flood, and the network that is trying to rebuild itself is also being asked to absorb more demand than before. (Skype doesn't describe client retry behaviour in detail; the reasoning here is ours. But "a flood of log-in requests" and "chain reaction" are its words.)

```diagram
title: why this reboot wave was different
flow: update reboots -> normal load -> network self-heals
flow!: reboots + high load -> login flood -> healing too slow
note: the trigger was routine; the combination was not
```

### Why it needed humans

The clarification says the combination of factors ["created a situation where the self-healing needed outside intervention and assistance by our engineers."](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html) In our reading, that is the part that turned a bad few hours into two days. With a central service you can add servers, shed load or roll back. With a network made of users' computers, the operator controls the software and its parameters, not the machines. The fix had to be in the algorithm, and it had to be rolled out to a network that was itself unstable.

Note what Skype told users to do on day one: [leave the client running](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html) and it would log in once things were fixed. Users weren't asked to retry or reinstall. The fix was on Skype's side, and the clients would follow.

## How they fixed it

Skype's posts describe the shape of the fix rather than the code. Once engineers found ["the algorithmic fix to ensure continued operation in the face of high numbers of client reboots"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html), the work shifted to stabilising the P2P core. Early on 17 August they were [fixing the networking software and watching clients come online](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_0400_gmt.html) with increasing success. Recovery was gradual: sign-on first, with presence and chat [taking a few more hours](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/update_at_midnight_gmt.html) after that.

Skype also [temporarily disabled downloads](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html) on day one. The posts don't say why. One plausible reason (our interpretation) is that new installs would only add more clients trying to join a network that couldn't absorb the ones it already had.

## What changed afterwards

According to Skype, ["the bug has been squashed"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html). The P2P network's parameters were tuned to handle similar situations better, so that the core ["can cope with simultaneous P2P network load and core size changes similar to those that occurred on August 16."](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html) Skype also said it had already introduced [a number of improvements to its software](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html).

Skype was careful to take the blame. ["We don't blame anyone but ourselves,"](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html) it wrote, calling the Microsoft patches a catalyst rather than the root cause.

The same family of risk came back three years later. In December 2010, a client bug took down enough supernodes that the rest collapsed under the extra load; see [Skype went down for 24 hours when slow server replies crashed the users' PCs that ran its network](/incidents/2010-12-skype-supernode-collapse). Different trigger, same lesson about networks whose capacity is made of the users themselves.

## The rule

Self-healing is a feature that has only been tested against the failures it has already met. Skype's network had recovered from every earlier reboot wave, so "it recovers from reboot waves" became a belief. What had never happened was a reboot wave arriving during high usage load, when capacity drops and demand spikes at the same time.

When you design for churn, test the worst plausible overlap: the most capacity lost at once while the most demand arrives at once. If recovery is slower than the rate at which demand arrives, it isn't recovery. Know how long your healing takes under those conditions, and have a way for humans to step in that doesn't depend on the network being healthy first.

## Sources

- [Villu Arak, "What happened on August 16", Skype Heartbeat blog, 20 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html): Skype's official explanation of the trigger, the login flood and the resource-allocation bug.
- [Villu Arak, "The Microsoft connection clarified", Skype Heartbeat, 21 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_microsoft_connection_explained.html): follow-up explaining why previous update reboots were fine, the high-load-plus-supernode-reboot combination, and the fix.
- [Joosep, "[RESOLVED] Problems with Skype login", Skype Heartbeat, 16 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/problems_with_skype_login.html): first status post, the 12–24 hour estimate and the download pause.
- [Villu Arak, "The latest on the Skype sign-on issue", Skype Heartbeat, 16 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_latest_on_the_skype_signon.html): first statement that an algorithm in the networking software was at fault.
- [Sten, "Where we are at 0400 GMT", Skype Heartbeat, 17 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_0400_gmt.html): overnight status update.
- [Sten, "Looking slightly better at 0700 GMT", Skype Heartbeat, 17 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/looking_slightly_better_at_070.html): first signs of recovery.
- [Villu Arak, "Where we are at 1100 GMT", Skype Heartbeat, 17 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/where_we_are_at_1100_gmt.html): recovery status and ruling out maintenance or an attack.
- [Villu Arak, "Update at midnight GMT", Skype Heartbeat, 18 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/update_at_midnight_gmt.html): sign-on resolved, presence and chat still recovering.
- [Villu Arak, "The words we've all been waiting for", Skype Heartbeat, 18 August 2007 (archived)](https://web.archive.org/web/2007/http://heartbeat.skype.com/2007/08/the_words_weve_all_been_waitin.html): Skype back to normal.
