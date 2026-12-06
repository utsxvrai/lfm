---
title: "Collecting debug data from a switch froze GitHub's network and split its fileservers"
dek: "During a vendor-recommended switch upgrade, a diagnostic step on the idle switch of an MLAG pair made its peer fail over the disruptive way. The 90-second network freeze set off STONITH across GitHub's fileserver pairs and left a number of them with both nodes stopped."
belief: "GitHub believed collecting diagnostics from the switch with its access links disabled could not affect traffic. Its MLAG peer read the silence as an inconsistent switch, and the network froze for about 90 seconds."
date: 2012-12-22
published: 2026-12-06
company: GitHub
kind: outage
topics: [networking, cascading-failure, storage, deploy]
stack: [mlag, spanning-tree, pacemaker, heartbeat, drbd]
impact: "GitHub.com was kept in maintenance mode for over five hours while every fileserver pair was recovered; GitHub called it one of the worst outages in its history."
rule: "Put automated failover into maintenance mode before touching the network it relies on, and never let cluster heartbeats ride on the same infrastructure you are changing."
postmortem: https://github.blog/2012-12-26-downtime-last-saturday/
sources: [https://github.blog/2012-12-26-downtime-last-saturday/]
---

# Collecting debug data from a switch froze GitHub's network and split its fileservers

On Saturday 22 December 2012, GitHub.com went into maintenance mode and stayed there for hours. GitHub's postmortem calls it [one of the worst outages in the history of GitHub](https://github.blog/2012-12-26-downtime-last-saturday/). The site came back at [20:23 PST](https://github.blog/2012-12-26-downtime-last-saturday/).

The network was disrupted for only about a minute and a half. That short freeze landed on a fleet of high-availability fileserver pairs. Many fileservers decided their partner was gone and tried to shut it down. When the network came back, [a number of pairs](https://github.blog/2012-12-26-downtime-last-saturday/) had both nodes stopped.

The step that triggered it was a vendor engineer collecting diagnostic data from a switch that everyone believed was safely out of the traffic path.

## What happened

From GitHub's [postmortem](https://github.blog/2012-12-26-downtime-last-saturday/):

- **Saturday morning.** A scheduled maintenance window to upgrade software on GitHub's aggregation switches. The update was recommended by the network vendor to fix problems from an earlier outage, had been tested on similar devices, and vendor support was on the phone.
- **After the upgrade.** Unexpected problems cause [20-30 minutes of instability](https://github.blog/2012-12-26-downtime-last-saturday/). The team disables the links between half of the aggregation switches and the access switches. That stabilises things at the cost of redundancy and half the uplink capacity. Saturday traffic is low enough to cope.
- **1100 PST.** GitHub decides to revert the update and go back to a redundant state at 1300 PST unless it has a fix by then.
- **1215 PST.** The vendor starts gathering final forensic data: logs, hardware status, and, last of all, the state of one agent process on a switch. Collecting that state means terminating the process so it writes its state out.
- **Then.** The peer switch fails over in its most disruptive mode. Spanning tree reconverges and traffic between access switches is blocked for [roughly a minute and a half](https://github.blog/2012-12-26-downtime-last-saturday/).
- **Fileservers.** Many fileserver pairs exceed their heartbeat timeouts and issue STONITH commands, some of which are lost. When the network returns, nodes in some pairs race to kill each other, and a number of pairs end with both nodes stopped.
- **Response.** GitHub.com goes into maintenance mode. The whole ops team is paged. Both aggregation switches are downgraded. The network is watched for [roughly thirty minutes](https://github.blog/2012-12-26-downtime-last-saturday/) before recovery starts.
- **Recovery.** The site stays in maintenance mode until every fileserver pair is recovered, which takes [over five hours](https://github.blog/2012-12-26-downtime-last-saturday/).
- **20:23 PST.** The site is back in service.

## What the engineers believed

There were two layers of belief, and both had a track record.

The first was about the network. GitHub's access switches each connected to a *pair* of aggregation switches running MLAG, which makes two physical switches appear as [a single switch to the access switches](https://github.blog/2012-12-26-downtime-last-saturday/) for link aggregation, spanning tree and other layer 2 protocols. The point of MLAG is that you can do maintenance on one switch without affecting its partner. GitHub had [used this feature successfully many times](https://github.blog/2012-12-26-downtime-last-saturday/).

On the day itself, the diagnostic step looked even safer than routine maintenance. It ran on the switch whose links to the access switches were already disabled, so the vendor [didn't expect there to be any impact](https://github.blog/2012-12-26-downtime-last-saturday/). GitHub notes it had done this kind of action, very similar to rebooting one switch in the pair, many times before.

The second belief was about storage. Fileserver pairs had automatic failover and STONITH fencing, which exist to keep data safe and available through exactly this kind of trouble.

## What was actually going on

### Two ways an MLAG peer can decide its partner is gone

An MLAG pair watches its partner two ways: heartbeat messages from the partner's control software, and the physical state of the links between them. GitHub's postmortem explains how the two combine:

- **Heartbeats stop *and* the peer links go down.** The switch waits [2 seconds](https://github.blog/2012-12-26-downtime-last-saturday/) for the links to come back. If they don't, it assumes the peer has died and performs a *stateful takeover* of the shared MLAG resources. That takeover [does not trigger any layer two changes](https://github.blog/2012-12-26-downtime-last-saturday/).
- **Heartbeats stop but the links stay up.** After a [5 second timeout](https://github.blog/2012-12-26-downtime-last-saturday/), the switch concludes its peer is still running but in an inconsistent state. It can't safely take over shared resources, so it falls back to acting as a *standalone* switch for link aggregation and spanning tree.

The second path is the disruptive one. A switch that suddenly stops presenting itself as half of one logical switch forces every aggregated link to be re-established, a new spanning-tree leader election, and a reconvergence across the network.

### Killing the agent produced the bad combination

The agent the vendor terminated was the process that told the switching hardware what to do. With it gone, nothing could tell the hardware to reset the peer links, so the links [did not go down](https://github.blog/2012-12-26-downtime-last-saturday/). They'd only reset once the agent restarted. The agent also had to take extra time to write out its state for analysis.

So the peer saw no heartbeats and links that were still up for longer than 5 seconds. It took the "inconsistent peer" path. GitHub compares the action to rebooting a switch; the postmortem doesn't spell out the contrast, but a dead peer is normally detected by its links going down, which leads to the clean takeover. Killing only the control process left the links up, so the peer chose the disruptive path, even though the switch's links to the access switches were disabled.

```diagram
title: why a debug step froze the network
flow: switch reboots -> links drop -> clean takeover
flow!: agent killed -> links stay up -> standalone mode
flow!: standalone mode -> spanning tree reconverges -> ~90 s freeze
note: same intent, different signal to the peer
```

### What 90 seconds does to an HA fileserver pair

GitHub's fileservers were active/passive pairs managed by Pacemaker and Heartbeat, with DRBD copying every disk change from the active node to the standby. DRBD keeps the standby's copy read-only, and before a standby takes over it uses STONITH ("Shoot The Other Node In The Head") to cut power to the active node. The goal is to avoid split-brain, where both nodes write and the data [could be unrecoverably corrupted](https://github.blog/2012-12-26-downtime-last-saturday/).

The pairs were deliberately spread across racks for redundancy, so the network sat between the two nodes of each pair. When it froze, many fileservers hit their heartbeat timeouts, decided their partners were gone, sent STONITH commands, and tried to take over. Some of those commands [were not delivered due to the compromised network](https://github.blog/2012-12-26-downtime-last-saturday/).

When the network came back, many pairs had two nodes that each believed it should be active. Each fenced the other. GitHub describes the result as [a race where the nodes terminated one another](https://github.blog/2012-12-26-downtime-last-saturday/), leaving both nodes stopped in a number of pairs. The postmortem doesn't frame it this way, but the fencing did what it was built to do; both nodes ended up stopped because the network that carried the cluster messaging and the STONITH commands was the one that had failed.

## How they fixed it

With fileservers down across the fleet, GitHub put the site into maintenance mode, paged the whole operations team, downgraded both aggregation switches to the previous software, and watched the network for about thirty minutes before starting.

Recovering a pair with both nodes stopped needs one decision: which node was active before the failure? That node has the most recent view of the filesystem, so it has to come back as active. Most of the time GitHub could tell from its centralised logs. Where the logs were inconclusive, engineers booted one node *without* starting the fileserver resources, read its local logs, and decided by hand.

GitHub chose to keep the whole site in maintenance mode until every pair was recovered rather than bring it back piecemeal. Restarting [a large percentage of the entire GitHub file storage infrastructure](https://github.blog/2012-12-26-downtime-last-saturday/), checking it, and confirming each pair was replicating again took over five hours. The site came back at 20:23 PST.

## What changed afterwards

From the [postmortem](https://github.blog/2012-12-26-downtime-last-saturday/):

- **Vendor timeouts.** MLAG behaved as designed, but the vendor planned to revisit the timeouts so link failure has more time to be detected before the disruptive path is taken.
- **No aggregation upgrades without a real staging copy.** Upgrades to the aggregation network were postponed until GitHub had a functional duplicate of production in staging. Meanwhile it kept monitoring for the MAC address learning problem from the earlier outage.
- **HA into maintenance mode first.** Before any network change at the switching level, [no matter how minor](https://github.blog/2012-12-26-downtime-last-saturday/), the fileservers' HA software goes into maintenance mode. The servers keep running but take no automated failover actions.
- **Cluster messaging off the shared network.** GitHub called it a long-known problem that fileserver cluster communication relied on network infrastructure at all, and was working with its hosting provider on it.
- **A review of all HA configurations** to check that failover behaviour is appropriate.

## The rule

Automatic failover is a bet that the failure detector sees the real world correctly. During network maintenance you are deliberately making the network unreliable, so every heartbeat-driven system on top of it can now be fooled. Before changing the network, tell those systems to hold still.

Two broader points (interpretation, not from the postmortem). "Safe because it's on the idle node" assumes the redundancy protocol sees the action the way you do. Here, killing a control process and rebooting the switch looked alike to the operators but sent the peer opposite signals. And fencing only prevents split-brain when the fencing path is more reliable than the heartbeat path. If both share one network, the same freeze that triggers failover can also break the fencing.

## Sources

- [Mark Imbriaco, "Downtime last Saturday", GitHub blog, 26 December 2012](https://github.blog/2012-12-26-downtime-last-saturday/): GitHub's official postmortem, covering the MLAG upgrade, the failover timeouts, the fileserver split-brain, recovery and follow-up actions.
