---
title: "An infinite loop in BATS's IPO auction code sank its own IPO"
dek: "BATS listed its own stock as the first corporate IPO on its exchange. A bug in the new IPO auction software put the matching engine for symbols A to BFZZZ into an infinite loop, stale quotes caused bad Apple trades, and BATS withdrew the IPO the same day."
belief: "BATS believed more than a year of development, months of member certification testing and weeks of production test symbols had shaken out its IPO auction code. The real order flow on day one hit a combination no test had produced."
date: 2012-03-23
published: 2026-12-06
company: BATS Global Markets
kind: bug
topics: [software-bug, deploy, cascading-failure]
stack: [matching-engine, ipo-auction, sip]
impact: "Symbols A through BFZZZ became inaccessible on the BZX Exchange, three erroneous AAPL trades triggered a five-minute circuit-breaker pause in Apple, and BATS withdrew its own IPO."
rule: "Make the first production run of new code something you can afford to lose, not your own company's IPO, and alarm on looping processes so a stuck engine is found in seconds."
postmortem: https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/
sources: [https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/, https://mondovisione.com/media-and-resources/news/bats-bzx-exchange-post-mortem-2012323/, https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf, https://www.sec.gov/comments/4-652/4652-15.pdf]
---

# An infinite loop in BATS's IPO auction code sank its own IPO

On Friday 23 March 2012, BATS Global Markets, operator of the BZX and BYX stock exchanges, was listing its own shares. It was [the first corporate IPO on the BATS Exchange](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf), a showcase for the listings business BATS had just built. Just as the stock was about to start trading, the exchange had what CEO Joe Ratterman called [a serious technical failure](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf).

By 12:50 PM BATS had deployed an emergency patch, and trading had resumed in every affected symbol except its own. Then it decided not to reopen its stock at all, tore up the opening trade and [withdrew the IPO](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf). Along the way, three bad trades briefly halted Apple.

BATS later described the root cause to the SEC as a ["single line of code" programming bug](https://www.sec.gov/comments/4-652/4652-15.pdf).

## What happened

All times Eastern, from BATS's [post-mortem and member alerts](https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/) as archived from its website:

- **10:45:26 AM.** A single matching engine, handling symbols A through BFZZZ, hits a bug in the IPO auction code. Open customer orders in that range become inaccessible. The IPO auction for symbol BATS doesn't print and trading doesn't begin.
- **10:48:41 AM.** BATS notifies members it is investigating problems in symbols A through BFZZZ and asks for BZX quotes in that range to be removed from the consolidated tapes.
- **Around 11 AM.** The BATS trade desk sees its *other* exchange, BYX, still seeing crossed markets from stale BZX quotes.
- **11:07:04 AM.** BYX declares Self Help against BZX and asks the UTP SIP again to pull BZX quotes.
- **11:14:18 AM.** BATS sends the IPO auction print for BATS to the consolidated tape. An 11:53 AM alert tells members the print was [$15.25 for 1,199,652 shares](https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/).
- **11:27:01 AM.** BATS confirms the SIP has pulled the BZX quotes.
- **11:49 AM to 12:34 PM.** Three clearly erroneous AAPL trades caused by the stale quotes are cancelled.
- **Noon.** Trading resumes in the affected range, except BATS.
- **12:40 to 12:50 PM.** BATS cancels all open orders in the range, shuts trading in it down and deploys an emergency patch.
- **Planned 1:15 PM.** A halt auction to reopen BATS stock is scheduled, then delayed at 1:03 PM. At 3:10 PM BATS announces the symbol will not open that day; the opening print is cancelled and the executions broken.

## What the engineers believed

BATS had good reason to trust the code. In its letter to the SEC six months later, it described the testing: the IPO auction software went through [more than a year of development and internal testing](https://www.sec.gov/comments/4-652/4652-15.pdf), months of live testing in a certification environment with a broad set of exchange members, and test symbols run [in our live production environment for several weeks](https://www.sec.gov/comments/4-652/4652-15.pdf) specifically for the BATS IPO. That testing found and fixed bugs.

BATS also had a strong reliability record. Ratterman wrote that over the previous three years the exchange had been ["up" more than 99.9% of the time](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf).

What testing couldn't provide was the real order flow. BATS's own summary: ["the actual combination of orders that triggered the bug at issue on March 23rd had not been encountered in this testing."](https://www.sec.gov/comments/4-652/4652-15.pdf)

## What was actually going on

### One engine, one symbol range, one loop

*Background:* exchanges spread symbols across several matching engines, each owning a contiguous alphabetical range. BATS's affected engine handled A through BFZZZ. That range happened to include both the new listing, BATS, and AAPL.

The bug, in BATS's words, [caused the matching engine for ticker symbols in the range A to BFZZZ to enter into an infinite loop](https://www.sec.gov/comments/4-652/4652-15.pdf), which made those symbols inaccessible on BATS. A version of the post-mortem republished by Mondo Visione says the root of the issue was [related to certain Regular Hours Only (RHO) orders](https://mondovisione.com/media-and-resources/news/bats-bzx-exchange-post-mortem-2012323/); that sentence does not appear in the post-mortem as archived on BATS's own alerts page, so treat it with some caution. BATS hasn't published the line of code or the exact order combination, so the precise logic error isn't public.

(Interpretation:) an engine in an infinite loop can be worse than one that has crashed. A crashed process gets noticed and restarted. A looping one is still running, still holding its orders, and still advertising its last quotes to the rest of the market. It just never responds again.

### Stale quotes spread to Apple

BATS asked for BZX quotes in the affected range to be pulled from the consolidated tapes as soon as it announced the problem. But the frozen engine's last quotes were still visible elsewhere, including to BATS's sister exchange BYX, which kept seeing [crossed markets from stale quotes](https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/) in symbols on BZX.

*Background:* under US rules, an exchange can declare "Self Help" against another trading venue that is malfunctioning and stop routing to it. BATS's SEC letter notes that the industry is [accustomed to declaring self help](https://www.sec.gov/comments/4-652/4652-15.pdf) and rerouting orders.

Those stale quotes caused [three clearly erroneous trades in AAPL](https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/). Ratterman's letter says the erroneous prints set off the single-stock circuit breaker, [halting Apple Inc.'s stock for five minutes](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf). The trades were later broken.

```diagram
title: one loop, two casualties
flow: IPO auction orders -> engine A-BFZZZ loops -> BATS IPO no print
flow!: last quotes stay live -> crossed BYX market -> bad AAPL prints
note: a looping engine stays up and keeps its stale quotes in the market
```

### The rest of the market barely noticed

BATS argued that outside BATS itself, the impact was small. Members [seamlessly redirected their trading](https://www.sec.gov/comments/4-652/4652-15.pdf) to other venues, and Ratterman wrote that overall US equities trading that day was [virtually unaffected](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf), crediting new safeguards such as single-stock circuit breakers. The cost fell on BATS: its first corporate listing was its own, and it didn't survive the day.

## How they fixed it

Trading in the affected range, except BATS, resumed at noon. BATS then announced a 12:40–12:50 PM emergency window [in connection with attempting an orderly reopening](https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/) of its own stock, which it planned to do through a halt auction. It cancelled all open orders in the range, shut trading in it down in an orderly way, and deployed the patch. (The Mondo Visione version adds that the patch was built [to prevent the issue from occurring in a Halt auction](https://mondovisione.com/media-and-resources/news/bats-bzx-exchange-post-mortem-2012323/).)

A halt auction was scheduled for 1:15 PM, but BATS held off and then chose not to reopen. Ratterman explained that the failure and the delay in fixing it [had eroded investor confidence](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf), and the company feared that reopening the stock would be devastating for the new shareholders. Because the offering wasn't due to close until [March 28, 2012](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf), no money or shares had changed hands. The IPO was put on hold.

## What changed afterwards

BATS's September 2012 letter to the SEC says it had enhanced its technology, policies and procedures through multiple internal reviews, and turned the failure into recommendations for the industry ([SEC comment letter](https://www.sec.gov/comments/4-652/4652-15.pdf)):

- **Production test symbols** at every exchange, so firms can exercise new code under real conditions.
- **Staged rollouts** of complex order types and algorithms into live symbols where possible, so problems surface before they cause catastrophic impact.
- **Monitoring for looping processes**, alerting operations staff at the first sign of an unresponsive or ["looping," process](https://www.sec.gov/comments/4-652/4652-15.pdf).
- **Crisis drills**: written procedures for critical situations, practised in mock sessions.
- **Being willing to stay out of the market** when recovering intraday risks more disruption, and asking members to route elsewhere.

## The rule

No amount of testing replaces the first real run, so choose what the first real run is. BATS ran new auction code for the first time on its own IPO, in an engine that also traded Apple. Its own list of lessons, staged rollouts into live symbols and monitoring that catches a looping process immediately, amounts to this: let new code fail somewhere small, and notice fast when it does.

One more observation (interpretation, not BATS's wording): a component that hangs while still advertising state is more dangerous than one that crashes. The stale quotes, not the frozen engine, are what reached Apple. When part of a system stops responding, also withdraw what it has already published.

## Sources

- [BATS system alerts page, archived 24 April 2012 (Wayback Machine)](https://web.archive.org/web/20120424062340/http://www.batstrading.com/alerts/): BATS's own "BATS BZX Exchange Post-Mortem - 03/23/2012" member notice plus the day's timestamped alerts (self-help, 11:53 AM print notice, 12:41 PM halt auction schedule, 1:03 PM delay, 3:10 PM decision not to open).
- ["BATS BZX Exchange Post-Mortem", republished by Mondo Visione, 23 March 2012](https://mondovisione.com/media-and-resources/news/bats-bzx-exchange-post-mortem-2012323/): a fuller version of the post-mortem than the one archived on BATS's site; the only source for the RHO-orders detail and the purpose of the patch.
- [Joe Ratterman, message from the BATS CEO, 25 March 2012](https://cdn.cboe.com/resources/press_releases/Message_From_BATS_CEO_Ratterman_FINAL.pdf): official statement on the cause, the Apple halt, and why BATS withdrew its IPO.
- [BATS Global Markets, letter to the SEC on the Market Technology Roundtable (File No. 4-652), 27 September 2012](https://www.sec.gov/comments/4-652/4652-15.pdf): BATS's description of the infinite loop, its testing history and its recommendations for testing and crisis handling.
