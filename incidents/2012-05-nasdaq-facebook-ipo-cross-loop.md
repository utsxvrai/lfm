---
title: "Order cancellations kept NASDAQ's Facebook IPO cross recalculating in a loop"
dek: "NASDAQ's IPO Cross re-ran its price calculation every time a cancel arrived mid-calculation. On Facebook's opening day the cancels kept coming, the cross fell 19 minutes behind, and the workaround to break the loop left more than 30,000 orders stuck and NASDAQ short more than 3 million shares."
belief: "NASDAQ believed its IPO cross would settle after a few millisecond-long recalculations, and that skipping the validation check would leave it with only a tiny error position. The cross was 19 minutes behind, and NASDAQ ended up short more than 3 million Facebook shares."
date: 2012-05-18
published: 2026-12-06
company: NASDAQ
kind: financial-loss
topics: [software-bug, capacity, cascading-failure, human-error]
stack: [nasdaq-ipo-cross, matching-engine]
impact: "The Facebook IPO cross was delayed, more than 30,000 orders were left out of it and not released or cancelled for over two hours, confirmations were withheld from members, and NASDAQ took a 3-million-share short position; the SEC fined NASDAQ $10 million."
rule: "When you bypass a safety check under pressure, find out why it was failing first. Otherwise the bypass can carry the same failure forward."
postmortem: https://www.sec.gov/litigation/admin/2013/34-69655.pdf
sources: [https://www.sec.gov/litigation/admin/2013/34-69655.pdf]
---

# Order cancellations kept NASDAQ's Facebook IPO cross recalculating in a loop

Facebook went public on NASDAQ on 18 May 2012, in what the SEC calls [one of the largest IPOs in history](https://www.sec.gov/litigation/admin/2013/34-69655.pdf). Secondary trading was supposed to start at 11:00 a.m. Eastern. It started at 11:30. For more than two hours after that, brokers [didn't know whether their opening orders had executed](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), NASDAQ's own market data showed a stale crossed quote, and more than 30,000 orders sat in limbo.

The cause, as laid out in the [SEC's May 2013 order](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), was a design limitation in NASDAQ's IPO Cross system. It could keep chasing late cancellations indefinitely. Each attempt to work around it under time pressure created a new problem. NASDAQ found itself short more than 3 million Facebook shares, a position its rules didn't allow it to hold. It later paid a [$10 million civil penalty](https://www.sec.gov/litigation/admin/2013/34-69655.pdf).

## What happened

All times Eastern, from the [SEC order](https://www.sec.gov/litigation/admin/2013/34-69655.pdf):

- **Week before.** NASDAQ runs test crosses in a dummy symbol, capped at [40,000 orders](https://www.sec.gov/litigation/admin/2013/34-69655.pdf). On the day, members would enter [over 496,000 orders](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) into the Facebook cross.
- **10:45.** The Display Only Period (DOP) starts: members can enter, cancel and replace orders while NASDAQ publishes indicative prices.
- **10:58.** At the underwriter's request, NASDAQ extends the DOP by five minutes.
- **11:05:10.** NASDAQ runs the IPO Cross Application. The validation check fails, the calculation reruns, fails again, and the system loops. No price is printed and trading doesn't open.
- **Minutes later.** A "Code Blue" call of senior executives convenes. Engineers find that the validation check is blocking the cross but not why.
- **About 11:25.** Executives approve completing the cross on a failover copy of the matching engine with the validation check code removed.
- **11:30:09.** The cross completes: [75.7 million shares at $42](https://www.sec.gov/litigation/admin/2013/34-69655.pdf). Continuous trading begins. Confirmations for cross orders aren't delivered.
- **About 11:35.** The Code Blue call decides not to halt trading.
- **12:01.** A large market maker's CEO emails NASDAQ's CEO: ["we are all trading blind."](https://www.sec.gov/litigation/admin/2013/34-69655.pdf)
- **1:49:49 p.m.** Confirmations go out, and NASDAQ releases or cancels more than 30,000 "stuck" orders. Only now does NASDAQ learn those orders were never in the cross.

## What the engineers believed

The IPO Cross had a validation check that compared the orders the price calculation used with the orders in the matching engine. Members could cancel orders [at any time up until the end of the DOP](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), including the brief moment while the cross was being calculated. If a cancel landed during the calculation, the check failed and the calculation reran. The check had been in place for IPO crosses [since December 2010](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), and a similar check had been used in the opening and closing crosses since 2006.

It worked because the calculation was fast. An IPO cross normally takes [about one to two milliseconds](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), so a few cycles would normally catch up with any stray cancels.

Under pressure on the day, the Code Blue participants believed two more things. First, removing the validation check would cost very little: NASDAQ would take the other side of whatever cancels arrived during the calculation, and given its [short duration (less than a second)](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), that error position would be very small. Second, the missing confirmations were a glitch they expected [would be corrected within minutes](https://www.sec.gov/litigation/admin/2013/34-69655.pdf).

## What was actually going on

### A recalculation loop that couldn't catch up

The design detail that mattered: when the check failed, the rerun incorporated [only the first cancellation](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) received during the previous calculation, plus orders that arrived before it. If two cancels had landed, the second run would fail too, and a third run was needed for the second cancel. Each failed cycle took long enough for more cancels to arrive.

With Facebook's order volume, the first calculation and validation took [20 milliseconds](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), significantly longer than the usual one to two milliseconds. The SEC order traces the cycle: one cancel during the first run; two during the second, of which the third run picked up only one; by the time the fourth run included the other, another cancel had arrived; four more came during the run after that. Because the system [was designed to perform a separate recalculation for each](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), it fell further behind on each cycle. It was a queue whose service rate was lower than its arrival rate, and it could never drain.

```diagram
title: why the cross never finished
flow: calculate cross -> cancel arrives -> check fails
flow!: rerun with one cancel -> more cancels arrive -> check fails again
note: the system processed one cancel per run while several arrived per run
```

### The bypass carried the lag forward

The fix executives approved, failing over to a copy of the matching engine with the validation code removed, let the cross complete. But no one knew [the precise cause](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) of the validation failure at the time. While looping from 11:05:10, the IPO Cross Application had fallen [19 minutes behind](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) the orders NASDAQ was receiving. When the cross finally ran at 11:30:09, it used the order book as of 11:11.

So more than 38,000 marketable orders placed between 11:11 and 11:30:09 [were not included in the cross](https://www.sec.gov/litigation/admin/2013/34-69655.pdf). About 8,000 reached the market when trading opened. The rest, more than 30,000, were "stuck": neither in the cross nor released to the market until about 1:50 p.m.

There was a clue right away. The final indicative volume had been about [82 million shares](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), and the print showed 75.7 million. NASDAQ's chief economist noticed the gap of roughly 6.3 million shares, but NASDAQ didn't act on it. The SEC also notes that a real-time status check of the applications would have shown that the cross [did not include any orders entered after 11:11 a.m.](https://www.sec.gov/litigation/admin/2013/34-69655.pdf)

### Why the confirmations didn't go out

Confirmations were controlled by a separate component, the Execution Application. Before sending confirmations, it reconciles the cross's price and volume with its own view of which shares were eligible. The Execution App hadn't been caught in the loop, so its view ran up to 11:30:09. The cross ran on data from 11:11. The two couldn't reconcile, so the Execution App [marked the cross as being in error](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) and held back every confirmation.

Removing one consistency check (the validation) let the inconsistency through to the next component that checked it (the Execution App). That component did its job and refused to proceed. The same error flag kept NASDAQ's proprietary feed showing a stale crossed quote and its quote to the public SIP feed stale and marked non-firm.

### The "very small" error position

The bypass meant NASDAQ itself would take the other side of cancels that the cross ignored. Executives expected that to cover a fraction of a second. It covered 19 minutes. Far more sell shares than buy shares had been cancelled between 11:11 and 11:30:09, so NASDAQ held a short position of [more than 3 million Facebook shares, valued at approximately $129 million](https://www.sec.gov/litigation/admin/2013/34-69655.pdf). NASDAQ's rules at the time didn't let it or its routing broker, NASDAQ Execution Services, take an error position in a listed security. Covering the position ended up profitable, about [$10.8 million](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), because the price had fallen. It also caused a [net capital deficiency of approximately $26.5 million](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) at NES.

The problem spread. NASDAQ used the same IPO Cross Application for halt crosses, so trading in Zynga, which [was halted twice](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) that day for volatility, was also affected.

## How they fixed it

After two failed attempts to force out confirmations by changing Execution App commands, NASDAQ split into two teams: one built manual execution reports to email to members, the other looked for an electronic fix. At about 1:45 p.m. they configured the Execution App to ignore the volume mismatch and deliver confirmations anyway. At 1:49:49 p.m. all confirmations went out, and the stuck orders were released or cancelled.

Releasing about 13,000 of those orders at once added roughly [3 million more shares on the sell side](https://www.sec.gov/litigation/admin/2013/34-69655.pdf), the largest sell imbalance of the day, which coincided with a 93-cent drop in Facebook's price over the next minute.

## What changed afterwards

The SEC censured NASDAQ and NES and fined NASDAQ $10 million. NASDAQ had separately proposed a [$62 million accommodation program](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) for members' losses. NASDAQ's undertakings in the order include:

- **Stop accepting changes once the cross starts.** For IPO and halt crosses, NASDAQ [will close its order ports to new Cross orders and cancels](https://www.sec.gov/litigation/admin/2013/34-69655.pdf) once the calculation is triggered. For opening and closing crosses, bursts of changes are handled in one recalculation instead of one per change.
- Better logging when a cross validation check fails, so engineers can see why.
- A Global Change Management Policy with a Change Approval Board that includes technology, business and legal staff, and a requirement that NASDAQ's Regulatory Group approve all major trading-system software changes before they reach production.
- A dedicated system and performance engineering team and a new quality assurance organization focused on integration testing.

The order also found a randomization delay that NASDAQ's rules had dropped in 2007 but that [had never been removed from NASDAQ's systems](https://www.sec.gov/litigation/admin/2013/34-69655.pdf). It accounts for the odd 11:05:10 and 11:30:09 timestamps.

## The rule

A retry loop is only safe if each pass removes more work than arrives during it. NASDAQ's cross handled one cancel per pass in a market that could produce several per pass, which is fine at normal volume and can't finish at peak. Testing at 40,000 orders couldn't show a failure that appeared at 496,000.

The harder lesson is about the response (interpretation, beyond the SEC's findings). The validation check was failing *for a reason*. Removing it without knowing that reason meant shipping whatever state had caused the failure, here a 19-minute-old order book. The checks downstream then failed in turn. When a safety check blocks you during an incident, first find out what it is seeing.

## Sources

- [U.S. Securities and Exchange Commission, Order Instituting Administrative and Cease-and-Desist Proceedings, In the Matter of The NASDAQ Stock Market, LLC and NASDAQ Execution Services, LLC, Release No. 69655, 29 May 2013](https://www.sec.gov/litigation/admin/2013/34-69655.pdf): the SEC's findings on the IPO Cross design, the May 18 timeline, the failover decision, the stuck orders, the error position, sanctions and undertakings.
