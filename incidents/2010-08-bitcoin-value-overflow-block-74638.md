---
title: "An integer overflow let one Bitcoin transaction create 184 billion coins"
dek: "Bitcoin's transaction check rejected negative outputs one at a time, but never checked whether their sum overflowed. A transaction with two huge outputs wrapped around to a small total, looked like it paid a fee, and was mined into block 74638. The fix was a patched client and a deliberate fork to abandon the bad chain."
belief: "Bitcoin's transaction validation checked each output for negative values. Nobody checked that adding two huge positive outputs could wrap around."
date: 2010-08-15
published: 2026-12-06
company: Bitcoin
kind: bug
topics: [software-bug, rollback]
stack: [bitcoin, cpp]
impact: "Block 74638 contained a transaction creating 184,467,440,737.09551616 bitcoins for three addresses; the chain containing it was abandoned after a patched client was released."
detected_by: third-party
rule: "Validate the totals, not just the parts. Any sum of untrusted integers needs an overflow check, and money-like values need an explicit upper bound."
postmortem: https://en.bitcoin.it/wiki/Value_overflow_incident
sources: [https://en.bitcoin.it/wiki/Value_overflow_incident, https://bitcointalk.org/index.php?topic=822.0, https://bitcointalk.org/index.php?topic=823.0, https://bitcointalk.org/index.php?topic=827.0, https://nvd.nist.gov/vuln/detail/CVE-2010-5139]
---

# An integer overflow let one Bitcoin transaction create 184 billion coins

On 15 August 2010, Jeff Garzik posted on the Bitcoin forum that the "value out" in block #74638 was ["quite strange"](https://bitcointalk.org/index.php?topic=822.0). One transaction in it had two outputs of [92233720368.54277039 BTC](https://bitcointalk.org/index.php?topic=822.0) each. The patch that followed would cap any output at [21000000 * COIN](https://bitcointalk.org/index.php?topic=823.0), 21 million bitcoins. This one transaction claimed to create about 184 billion.

The Bitcoin wiki records the total as [184,467,440,737.09551616 bitcoins](https://en.bitcoin.it/wiki/Value_overflow_incident), sent to three different addresses. Two got [92.2 billion bitcoins each](https://en.bitcoin.it/wiki/Value_overflow_incident). The miner who solved the block got an extra 0.01 BTC that hadn't existed before.

It wasn't a breach of cryptography. It was an integer overflow in the code that checks whether a transaction spends more than it has. The response, within hours, was a patched client and a decision that the whole network would abandon the chain containing the bad block.

## What happened

From the [Bitcoin wiki](https://en.bitcoin.it/wiki/Value_overflow_incident) and the forum threads where it unfolded:

- **15 August 2010.** Block 74638 is mined. It includes the overflow transaction, which consumed [0.5 BTC](https://en.bitcoin.it/wiki/Value_overflow_incident) of real input.
- **Same day.** Jeff Garzik posts the block's contents and asks whether 92233720368.54277039 is [UINT64_MAX](https://bitcointalk.org/index.php?topic=822.0). Another user points out it's 2^63/10^8, so it looks like [INT64_MAX](https://bitcointalk.org/index.php?topic=822.0), not the unsigned maximum. A third explains that the two outputs' sum [overflows to a negative](https://bitcointalk.org/index.php?topic=822.0).
- **Same day.** A forum user starts a thread titled ["overflow bug SERIOUS"](https://bitcointalk.org/index.php?topic=823.0). In it, Gavin Andresen posts a quick fix, and Satoshi Nakamoto posts a preliminary patch and asks people to stop generating blocks. The patch lands in [SVN rev 132](https://bitcointalk.org/index.php?topic=823.0).
- **Within five hours of discovery.** A new client version with the fix is published, according to the [wiki](https://en.bitcoin.it/wiki/Value_overflow_incident).
- **Late 15 August.** Satoshi announces [version 0.3.10](https://bitcointalk.org/index.php?topic=827.0), which patches the block 74638 overflow bug. He edits the announcement on 16 August.
- **Block 74691.** The "good" chain, built by patched nodes without the bad block, overtakes the "bad" chain at height [74691](https://en.bitcoin.it/wiki/Value_overflow_incident). From then on all nodes accept the good chain.

## What the engineers believed

Bitcoin's client checked every transaction before accepting it. Two rules mattered here:

1. **No output may be negative.** Each output's value was checked individually.
2. **Outputs may not exceed inputs.** The total of the outputs is compared with the total of the inputs. Anything left over is a fee, which the miner collects.

Together these look like they prevent creating money from nothing: every output is positive and the outputs can't add up to more than went in. The hidden assumption is that adding up positive numbers gives a bigger positive number. In 64-bit signed arithmetic that isn't always true.

## What was actually going on

### How the sum went negative

*Background:* Bitcoin stores amounts as 64-bit signed integers counting units of 10^-8 BTC. The forum worked out that the figure Garzik saw is [2^63/10^8](https://bitcointalk.org/index.php?topic=822.0), the top of that signed range expressed in BTC.

The attacker built a transaction with two outputs, each close to that maximum. Each one, checked alone, is positive, so rule 1 passes. But adding them overflows past the top of the signed range and wraps around into negative numbers. One forum user, who said he was speculating somewhat, explained it this way: the code checked [each transaction output for negative numbers individually](https://bitcointalk.org/index.php?topic=822.0) but didn't check whether the **sum** of the outputs was negative.

Once the total is negative, rule 2 passes easily. A negative total is certainly less than the 0.5 BTC input. And the difference between input and output looks like a voluntary fee. The same user wrote that when the sum was negative, ["the difference from the input looked like a fee. It slipped thru all the checks."](https://bitcointalk.org/index.php?topic=822.0) That's where the miner's extra coins came from: the block's generated output was [50.51 BTC, including a 51 bitcent "fee"](https://bitcointalk.org/index.php?topic=822.0).

The wiki summarises the bug in one line: the checking code ["didn't account for the case of outputs so large that they overflowed when summed"](https://en.bitcoin.it/wiki/Value_overflow_incident). The vulnerability was later catalogued as [CVE-2010-5139](https://nvd.nist.gov/vuln/detail/CVE-2010-5139): an integer overflow in wxBitcoin and bitcoind ["before 0.3.11"](https://nvd.nist.gov/vuln/detail/CVE-2010-5139) that let attackers ["create many bitcoins via a crafted Bitcoin transaction"](https://nvd.nist.gov/vuln/detail/CVE-2010-5139).

```diagram
title: how two positives made a negative
flow: output A > 0 -> output B > 0 -> each check passes
flow!: A + B overflows -> total < 0 -> "less than input" passes
note: the difference looked like a fee, so the miner collected it too
```

### Why a node bug became a ledger problem

In a normal service, an input-validation bug lets bad data into one database, and you fix the data. In Bitcoin, every node validates every block independently, and once a block is buried under later blocks, it's part of the shared history everyone agrees on. Nodes running the old code considered block 74638 valid and kept mining on top of it. Simply deleting the transaction wasn't an option: there was no central database to edit.

## How they fixed it

The fix had two parts: change the rules, then move the network to a chain that obeyed them.

**The code change.** Satoshi's preliminary patch to `CheckTransaction()` added three checks: reject any output [greater than 21000000 * COIN](https://bitcointalk.org/index.php?topic=823.0), keep a running total of outputs, and reject the transaction if that total exceeds 21 million coins. The wiki describes the result as a soft-forking change that rejected [output value overflow transactions](https://en.bitcoin.it/wiki/Value_overflow_incident), as well as any transaction paying more than 21 million bitcoins in one output.

*Interpretation:* bounding each output and the running total at 21 million coins, far below the 64-bit limit, is what makes the sum safe. The business limit doubles as an overflow guard.

**The chain change.** Patched nodes rejected block 74638 and every block built on it. Satoshi asked miners to stop generating on the old software, because ["We will probably need to re-do a branch around the current one, and the less you generate the faster that will be."](https://bitcointalk.org/index.php?topic=823.0) Users were told to upgrade and, at first, to delete or replace their downloaded block files so they'd re-download a clean history. Patched miners built a new chain that skipped the bad block, and once it [overtook the bad chain at height 74691](https://en.bitcoin.it/wiki/Value_overflow_incident), all nodes accepted it, following the normal longest-chain rule.

In the 0.3.10 announcement (as edited on 16 August), Satoshi said it was [no longer necessary to delete blk*.dat](https://bitcointalk.org/index.php?topic=827.0): the good chain had overtaken the bad one, so upgrading would automatically reorganise away the bad blocks.

The result, per the wiki: ["The bad transaction no longer exists for people using the longest chain."](https://en.bitcoin.it/wiki/Value_overflow_incident) The coins it created don't exist either.

## What changed afterwards

The immediate change was the new validation rule. *Interpretation:* the episode also set a precedent: when consensus code has a bug, the fix is a coordinated client release plus a chain reorganisation, not editing a ledger. The wiki notes that unpatched nodes kept building on the bad chain until the good one overtook it.

## The rule

Each input looked fine; only the total was dangerous. Whenever code adds up untrusted integers, whether amounts, lengths, counts or offsets, check the sum for overflow, or bound each term so the sum can't overflow. A domain limit like "no more than 21 million coins" is both a business rule and a safety check, and it belongs in validation from day one.

One more lesson, as interpretation. In a system where every participant runs the same validation code, a validation bug isn't only a bug. It changes what history everyone agrees on. Undoing that takes a coordinated upgrade and agreement to discard work already done, which is why validation code in such systems deserves the most suspicious review of all.

## Sources

- [Bitcoin Wiki, "Value overflow incident"](https://en.bitcoin.it/wiki/Value_overflow_incident): summary of the incident, amounts, cause, the soft-forking fix and the chain reorganisation at block 74691.
- [Bitcoin Forum, "Strange block 74638", from 15 August 2010](https://bitcointalk.org/index.php?topic=822.0): the original discovery thread with the block contents and the community's diagnosis of the overflow.
- [Bitcoin Forum, "overflow bug SERIOUS", from 15 August 2010](https://bitcointalk.org/index.php?topic=823.0): the forum thread where Gavin Andresen and Satoshi Nakamoto posted patches, with the request to stop generating and the SVN commit.
- [Bitcoin Forum, "Version 0.3.10 - block 74638 overflow PATCH!", August 2010](https://bitcointalk.org/index.php?topic=827.0): the 0.3.10 release announcement.
- [NVD, CVE-2010-5139](https://nvd.nist.gov/vuln/detail/CVE-2010-5139): the vulnerability record for the integer overflow.
