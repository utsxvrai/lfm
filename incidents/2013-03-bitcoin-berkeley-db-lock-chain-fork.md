---
title: "A database lock limit became a hidden Bitcoin consensus rule and split the chain"
dek: "Bitcoin 0.8 swapped Berkeley DB for LevelDB. When a miner produced a large but valid block, 0.8 nodes accepted it and older nodes ran out of database locks and rejected it. Without anyone deciding it, a storage-engine setting had become part of the rules of what counts as a valid block."
belief: "Switching Bitcoin's block index from Berkeley DB to LevelDB was a storage change, not a rule change. Old nodes ran out of database locks on a big block that new nodes accepted, and the chain forked."
date: 2013-03-11
company: Bitcoin
kind: bug
topics: [database, software-bug, capacity, rollback]
stack: [bitcoin, berkeley-db, leveldb, c++]
impact: "The Bitcoin block chain split in two at block 225,430, with the 0.8 chain holding around 60% of mining hash power, until big pools downgraded to restore a single chain; at least one large double spend succeeded during the split."
rule: "In a system where every node must agree, any resource limit that can make one node reject what another accepts is part of the protocol, whether you wrote it down or not. Test a new implementation against the old one on pathological inputs, not just maximum-size ones."
postmortem: https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki
sources: [https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki, https://bitcoin.org/en/alert/2013-03-11-chain-fork]
published: 2026-12-06
---

# A database lock limit became a hidden Bitcoin consensus rule and split the chain

On 11 March 2013, the Bitcoin network quietly became two networks. A miner running the new version 0.8.0 produced a large block [at height 225,430](https://bitcoin.org/en/alert/2013-03-11-chain-fork). Nodes running 0.8 accepted it and kept building on it. Some nodes running older versions rejected it and kept building their own chain without it. Two chains, both claiming to be Bitcoin, each growing.

For a currency whose whole value rests on everyone agreeing on one ledger, this is the worst kind of failure. A payment confirmed on one chain might not exist on the other. During the split there was [at least one large double spend](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), though the postmortem says it was done by someone experimenting and was not intended to be malicious.

The cause was not a cryptography bug, not an attack and not a change to Bitcoin's rules. It was a database configuration setting in the old software, a limit on Berkeley DB locks, that nobody had realised was effectively part of the rules. Gavin Andresen's post-mortem, published as [BIP 50](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), is one of the clearest write-ups anywhere of how an implementation detail turns into a protocol.

## What happened

BIP 50 gives the sequence, not a minute-by-minute timeline.

- **The week before.** Version 0.7 had made the miners' target block size configurable, and miners had been [encouraged to increase this target](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki) in the week before the incident.
- **11 March 2013.** A block with [a larger number of total transaction inputs than previously seen](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki) is mined and broadcast. Bitcoin 0.8 nodes handle it; some pre-0.8 nodes reject it.
- **The fork.** The chain that accepted the block had [around 60% of the mining hash power](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), so it was growing faster. Under Bitcoin's rules the longest valid chain wins, but old nodes considered that chain invalid and would never switch to it. The split did not resolve itself.
- **The response.** The split was [detected very quickly](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), and the right people were online on IRC. Large pools running 0.8 were asked to [switch back to version 0.7](https://bitcoin.org/en/alert/2013-03-11-chain-fork). BTCGuild and Slush downgraded, which moved the majority of hash power to the chain without the big block. Major exchanges and BitPay suspended deposits and payments, then resumed them.
- **Resolution.** With most hash power now behind it, the pre-0.8 chain overtook the other, and 0.8 nodes [reorganised to the pre-0.8 chain](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki).

The pools paid for the fix. BIP 50 notes Marek Palatinus (Slush) and Michael Marsee (Eleuthria of BTCGuild) downgraded [despite the fact that this caused them to sacrifice significant amounts of money](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki). BIP 50 doesn't break the cost down; the obvious reading (interpretation) is that blocks they had mined on the 0.8 chain were orphaned.

## What the engineers believed

One of Bitcoin 0.8's changes was internal. It [did not use Berkeley DB](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki); it switched to LevelDB. That's the kind of change any backend team makes: swap the storage engine, keep the behaviour. Nothing about the rules for which blocks are valid was supposed to change.

And there was evidence the old software could handle big blocks. [Max-sized blocks had been successfully processed on the testnet](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki). So, as BIP 50 puts it, it [did not occur to anyone](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki) that a block could be smaller than the maximum and still need more locks than were available.

The belief was: **block size is the stress dimension, and we've tested the maximum.** Size was the wrong axis.

## What was actually going on

### Berkeley DB locks are something you size yourself

Berkeley DB, which pre-0.8 Bitcoin used for its block index (`blkindex.dat`), uses locks to coordinate access to database pages. The number of locks is not automatic. It [has to be manually configured](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki) by the application, depending on expected load. The BDB manual's advice, quoted in BIP 50, is to run the application under stress, read the lock statistics, and [double these values for safety](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki).

Pre-0.8 Bitcoin configured [an insufficient number of Berkeley DB locks](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki) to process large but otherwise valid blocks. BIP 50 doesn't walk through the code path, but the shape is clear from what it does say (interpretation): the trigger was a block with an unusually large number of transaction inputs, processing it took more locks than the configured ceiling, and an old node that hit the ceiling could not process the block, so it rejected it.

### Why that made a consensus rule

In an ordinary application, a resource limit produces an error, and someone retries or raises the limit. In Bitcoin, "this node could not process this block" means "this node rejects this block". Every node independently decides which chain is valid, so anything that changes that decision is part of the consensus rules.

BIP 50 states it directly: with the low lock configuration, it [implicitly had become a network consensus rule determining block validity](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), albeit an inconsistent and unsafe one. LevelDB [did not implement the same locking limits](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), so 0.8 had silently dropped a rule the old software was still enforcing. Nobody wrote "reject blocks with too many inputs" into Bitcoin. A storage engine's lock table did it for them.

```diagram
title: one block, two verdicts
flow: big-input block -> 0.8 (LevelDB) -> accepted
flow!: big-input block -> 0.7 (BerkeleyDB) -> no locks: reject
note: ~60% of hash power built on the block, so the fork didn't heal on its own
```

### Why size-based testing missed it

Two things had kept the problem hidden. First, testing focused on block *size*, and the maximum-size tests passed, but lock use depends on the *shape* of the block (how many inputs and which index pages they touch), not its byte count. Second, before 0.7, unmodified miners [self-imposed a maximum block size of 500,000 bytes](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), which kept real blocks well away from the edge. When miners raised their targets the week before, real blocks finally reached the territory where the lock limit bit.

### It was worse than a version mismatch

The most unsettling paragraph in BIP 50 says this was not only a 0.7-versus-0.8 problem. The number of locks needed depends on [the exact arrangement of the blkindex.dat on disk](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), because locks are taken per page, and that layout differs from node to node. So even a network running only 0.7.2 could, in theory, produce a block that some 0.7.2 nodes accept and others reject. The same applied to chain reorganisations, which also need locks. The hidden rule wasn't even consistent across copies of the same version.

## How they fixed it

The immediate fix was social and economic, not technical. Developers asked pools to downgrade to 0.7, and the two largest 0.8 pools did, putting majority hash power back on the chain that every version would accept. Merchants and exchanges paused deposits until the fork resolved. Ordinary users were told to do nothing: their software [would switch to the correct chain automatically](https://bitcoin.org/en/alert/2013-03-11-chain-fork).

The developers then released version 0.8.1, forked from 0.8.0, which for the next two months would, per [BIP 50](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki):

1. Reject blocks that would probably cause more than 10,000 locks to be taken.
2. Limit the maximum block size it created to 500,000 bytes.

In other words, they made the new software deliberately emulate the old software's accidental rule, so 0.8 miners wouldn't create blocks old nodes would choke on. A patch for older versions applied the same rules and raised their lock limit to 537,000. A bitcoin.org page urged users to upgrade, and alerts were sent to older versions over the following two months.

BIP 50's last entry: on [16 August 2013](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), block 252,451 was accepted by the main network, forking unpatched nodes off the network.

## What changed afterwards

BIP 50's action items, beyond 0.8.1:

- **The alert system.** Review who held the alert keys, make sure they could reach each other, and get better time-zone coverage. A new `-alertnotify` option let services run a command when an alert arrived. [52 test alerts](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki) were pre-generated and broadcast weekly on testnet so alert scripts could be tested realistically.
- **Safe mode.** Possibly trigger an alert when a long side chain appears even if it isn't the main chain, so pools could pause payouts automatically.
- **Randomised testing.** Run testnet bots that generate large numbers of random transactions that split and recombine coins. BIP 50 says this kind of testing [might have revealed the pathological block type earlier](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki).
- **Mempool sync.** The double spend most likely worked because downgraded pool nodes [cleared their memory pools](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki), forgetting transactions they had already seen. Nodes syncing mempools at startup would help, but needs an expiry policy first.
- An idea from Michael Gronager: merchants and exchanges could run new code behind a node running the network-majority version.

## The rule

In any system where independent nodes must reach the same verdict on the same input (blockchains, replicated state machines, distributed databases, even two services validating the same request), every way a node can fail to process something is part of the rules. That includes memory limits, timeouts, lock tables and recursion depth. If one implementation can say "no" where another says "yes", you have a consensus bug, even if the code paths are labelled "storage".

So when you replace an engine underneath such a system, test the old and new versions side by side on adversarial and pathological inputs, not just the largest ones. The axis you think stresses the system (block size) may not be the one that actually does (number of inputs and their on-disk layout).

## Sources

- [Gavin Andresen, "BIP 50: March 2013 Chain Fork Post-Mortem"](https://github.com/bitcoin/bips/blob/master/bip-0050.mediawiki): the official post-mortem from the Bitcoin developers, covering what went wrong and right, the Berkeley DB lock root cause, the 0.8.1 rules and the action items.
- ["11/12 March 2013 Chain Fork Information", bitcoin.org network alert](https://bitcoin.org/en/alert/2013-03-11-chain-fork): the public alert giving the date and the fork height (225,430) and the guidance to miners and users.
