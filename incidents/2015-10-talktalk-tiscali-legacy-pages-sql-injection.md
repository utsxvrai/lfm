---
title: "TalkTalk didn't know it still ran Tiscali's old web pages, and SQL injection found them"
dek: "Six years after buying Tiscali's UK business, TalkTalk still had three of Tiscali's web pages live on the Internet, wired to a customer database on an unpatched MySQL. An attacker used SQLmap to pull out 156,959 customers' details. The same hole had been exploited twice that year already."
belief: "TalkTalk treated Tiscali's UK infrastructure as absorbed after the 2009 acquisition. Three forgotten Tiscali web pages were still online and open to SQL injection against a live customer database."
date: 2015-10-21
company: TalkTalk
kind: security-breach
topics: [security, data-leak, database, migration]
stack: [mysql, sqlmap, sql]
impact: "The attacker accessed the personal data of 156,959 customers, including bank account numbers and sort codes for 15,656; the ICO fined TalkTalk a then-record £400,000."
detected_by: engineers
rule: "You can't secure what you don't know you own. After an acquisition, inventory every internet-facing endpoint and every database behind it, and either secure or switch off each one."
postmortem: https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf
sources: [https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf, https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded]
published: 2026-12-06
---

# TalkTalk didn't know it still ran Tiscali's old web pages, and SQL injection found them

On 21 October 2015, TalkTalk, a UK TV, broadband, mobile and phone provider, had [internal reports of its network operating more slowly than normal](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded). Shortly after midday it identified a SQL injection attack, and about an hour later it replaced its websites with a holding page. By then, an attacker had spent [between 15 and 21 October 2015](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) pulling data out of a customer database.

The haul was the personal data of [156,959 customers](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf): names, addresses, dates of birth, phone numbers, email addresses and financial information. For [15,656](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) of them, it included bank account numbers and sort codes. The breach became a national story, the subject of an Urgent Question in the House of Commons and [a parliamentary committee inquiry](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded).

The technique was ordinary and the tool was off-the-shelf. What makes this a lesson for engineers is *where* the hole was: in web pages TalkTalk [was not aware](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) it was still running. The UK Information Commissioner's Office (ICO) set out the findings in its [monetary penalty notice](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf), which fined TalkTalk £400,000.

## What happened

From the ICO's [penalty notice](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) and its [investigation timeline](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded):

- **2009.** TalkTalk acquires the UK operations of Tiscali. Tiscali's infrastructure includes web pages connected to an underlying database known as "Tiscali Master".
- **17 July 2015.** A successful SQL injection attack exploits the same vulnerability in those pages.
- **2–3 September 2015.** A second attack exploits it again.
- **15–21 October 2015.** An attacker probes three of the pages, performs SQL injection using **SQLmap**, and exfiltrates data from the database.
- **21 October 2015.** TalkTalk notices the network slowing, identifies the SQL injection shortly after midday and puts up a holding page about an hour later. The ICO notes this was when TalkTalk [took remedial action](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf).
- **22 October 2015.** TalkTalk reports a potential breach to the ICO and starts notifying the public.
- **10 June 2016.** The ICO issues a Notice of Intent with its preliminary view.
- **30 September 2016.** The ICO's monetary penalty notice is dated: £400,000, reduced by 20% to £320,000 if paid by 1 November 2016.

## What the engineers believed

The ICO's first finding of fact is the whole story in one sentence: TalkTalk [was not aware that Tiscali's infrastructure included webpages](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) that were still reachable from the Internet in 2015, with access to the underlying database.

The notice doesn't describe TalkTalk's internal thinking, so this is interpretation. The usual belief after an acquisition is that the acquired systems have been absorbed: customers moved over, brands retired, old infrastructure either migrated or switched off. Nobody owns the pages from the old company, because as far as the new owner's records show, there are none. Six years is plenty of time for everyone who knew about them to move on.

That makes the most damning detail make sense. There had been [two previous SQL injection attacks](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded), in July and September 2015, and the ICO's timeline says TalkTalk did not take any action [due to a lack of monitoring of the webpages](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded). You don't monitor what you don't know exists.

## What was actually going on

### Three pages, one database

The way in was three legacy Tiscali pages that took user input and passed it to the Tiscali Master database. The ICO lists two weaknesses on the web side: user input [was not validated](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf), and the pages [used outdated software libraries](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf).

*Background:* SQL injection happens when an application builds a database query by pasting user input into SQL text. If the input contains SQL syntax, the database runs it as part of the query. A page meant to look up one record can be made to return every row in the table, or other tables entirely. The standard defence is parameterised queries, which keep input as data and never as code. The ICO's line is blunt: although common, SQL injection [is well-understood and known defences exist](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf).

### An automated tool did the work

The attacker used [an automated tool known as SQLmap](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf). *Background:* SQLmap is an open-source tool that probes parameters for injection, works out the database type, and then extracts schemas and data. It requires little skill to run. That matters because it means "nobody would find these old pages" was never a defence: anything reachable will eventually be scanned.

### A database bug, patched in 2012

The injection got the attacker talking to the database. A second problem let them go further. The database was [an outdated version of MySQL](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) with a bug that let the attacker [bypass access restrictions that were in place](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf). The fix had been available since 2012, [over three and a half years](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) before the attack. The notice doesn't name the bug.

So there were two layers of defence: the access restrictions inside the database, and the patching that should have kept them intact. Both failed for the same reason: a forgotten system gets no updates.

```diagram
title: how forgotten pages reached customer data
flow: old Tiscali pages -> SQL injection -> Tiscali Master
flow!: unpatched MySQL -> access bypassed -> 156,959 records
note: same hole used in July and September 2015, unnoticed
```

### Data that shouldn't have been there

One more finding sits near the end of the notice. The ICO says TalkTalk also breached the fifth data protection principle, because [data was kept for longer than was necessary](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) for its purposes. The notice doesn't elaborate (parts are redacted), but the general point holds: records that no longer serve a purpose are pure liability.

### Two warnings, unheard

The July attack [exploited the same vulnerability](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf), and the ICO's timeline describes both earlier attacks as hitting [the same vulnerable page](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded). The ICO relies on them to show TalkTalk ought to have known the risk, and lists among its failings that TalkTalk [failed to undertake appropriate proactive monitoring activities to discover vulnerabilities](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf). In October, what finally drew attention was not a security alert but a network slower than normal.

## How they fixed it

On 21 October, TalkTalk took its websites offline behind a holding page about an hour after identifying the attack, and the ICO treats that day as the end of the contravention. It reported to the ICO the next day, notified all its customers and [offered 12 months of free credit monitoring](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf). The ICO records that TalkTalk [has now taken substantial remedial action](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf), without listing it.

## What changed afterwards

The ICO's notice lists what "reasonable steps" would have looked like, which works as a checklist: being aware of the pages [either in 2009 or in the intervening period](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf); removing them or securing them; adequate testing and monitoring; and either applying the 2012 database fix or upgrading to a supported version. It concluded there was [no good reason](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) for the failure.

The penalty was [£400,000](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf), close to the [£500,000](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf) maximum the law then allowed, and the ICO called it [its biggest ever fine](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded). Information Commissioner Elizabeth Denham's framing was aimed at executives, not engineers: [cyber security is not an IT issue, it is a boardroom issue](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded). The ICO's timeline records the fine as settled on 1 November 2016.

## The rule

Your attack surface is everything reachable, not everything you remember. Acquisitions, migrations and rebrands leave behind endpoints whose owners have gone. Those endpoints are unpatched, unmonitored and still connected to real data. They're also exactly what automated scanners find.

So keep an inventory driven by what is actually reachable (DNS records, IP ranges, listening ports, database connections), not by what the org chart says you run. Give every endpoint an owner or switch it off. And treat a successful attack you didn't notice as worse than one you did: if the first warning you get is "the network is slow", the warnings you missed came earlier.

## Sources

- [Information Commissioner's Office, Monetary Penalty Notice to TalkTalk Telecom Group PLC, dated 30 September 2016 (archived copy)](https://web.archive.org/web/20161026072945/https://ico.org.uk/media/action-weve-taken/mpns/1625131/mpn-talk-talk-group-plc.pdf): the regulator's findings of fact on the Tiscali pages, SQLmap, the outdated MySQL, the earlier attacks, the contravention and the £400,000 penalty.
- [ICO, "TalkTalk cyber attack: how the ICO's investigation unfolded"](https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded): the ICO's timeline of detection, reporting, parliamentary scrutiny and the fine, with the Information Commissioner's statement.
