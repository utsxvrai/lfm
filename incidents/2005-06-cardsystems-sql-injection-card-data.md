---
title: "SQL injection on a card processor's website reached 30 days of stored magnetic-stripe data"
dek: "CardSystems kept full magnetic-stripe data from card authorisations for up to 30 days, data it had no need to keep. A SQL injection attack on its public web application let a hacker install programs that shipped that data out every four days, and counterfeit cards made from it passed as genuine."
belief: "CardSystems kept card data briefly and behind its web application. A SQL injection attack reached the stored stripe data, and counterfeit cards followed."
date: 2005-06
published: 2026-12-06
company: CardSystems Solutions
kind: security-breach
topics: [security, data-leak, database]
stack: [sql, web-application, payment-cards]
impact: "Magnetic-stripe data for tens of millions of credit and debit cards was exposed; banks found several million dollars in fraudulent purchases made with counterfeit cards and reissued thousands of cards."
rule: "Data you don't store can't be stolen. Delete sensitive data as soon as the job is done, and never let a public-facing application share a network path with the stores that hold it."
postmortem: https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf
sources: [https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf, http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges, https://www.technologyreview.com/2005/06/18/39723/mastercard-reports-40-million-cards-may-be-compromised/]
---

# SQL injection on a card processor's website reached 30 days of stored magnetic-stripe data

In June 2005, MasterCard announced that [40 million customer cards may have been exposed to fraud](https://www.technologyreview.com/2005/06/18/39723/mastercard-reports-40-million-cards-may-be-compromised/) after hostile software was found on the systems of CardSystems Solutions, a company that processed card transactions. The processor said it was [blindsided](https://www.technologyreview.com/2005/06/18/39723/mastercard-reports-40-million-cards-may-be-compromised/) by MasterCard going public.

Most consumers had never heard of CardSystems. It sat in the middle of the payment chain, between merchants and card networks, handling authorisations for [more than 119,000 small and mid-size merchants](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges) and [about 210 million card purchases, totaling more than $15 billion](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges) in the year before, according to the FTC's February 2006 announcement.

When the US Federal Trade Commission settled with the company in February 2006, it called the breach [the largest known compromise of financial data to date](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges). Its complaint explains how a single web vulnerability reached that much data: the data shouldn't have been there.

## What happened

From the FTC's [complaint](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf):

- **Since 1998.** CardSystems stores authorization responses, including magnetic-stripe data, [for up to thirty (30) days](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf) in databases on its network. On any day these hold ["as many as several million authorization responses."](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf)
- **September 2004.** A hacker uses [an SQL injection attack on CardSystems' web application and website](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf) to install common hacking programs on computers on its network.
- **From November 2004.** Those programs collect stored magnetic-stripe data and send it to computers outside the network [every four days](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf).
- **Early 2005.** Issuing banks start finding [several million dollars in fraudulent credit and debit card purchases](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf) made with counterfeit cards. The stripe data on the fakes matches data CardSystems stored.
- **May 2005.** Per contemporary reporting, the breach is [detected when hostile software is found](https://www.technologyreview.com/2005/06/18/39723/mastercard-reports-40-million-cards-may-be-compromised/) on a CardSystems computer.
- **June 2005.** MasterCard goes public.
- **February 2006.** FTC settlement announced.

## What the engineers believed

The FTC's documents describe practices, not intentions, so this is our reading of the beliefs those practices imply.

**Keeping the data a while is harmless, maybe useful.** Storing authorization responses for 30 days is the kind of retention that accumulates for ordinary reasons: answering merchant queries, investigating disputes, debugging. CardSystems' public web application existed precisely to [provide information to client merchants about authorizations](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf) that had been performed for them. If the data is internal, keeping it seems low-risk.

**The website is a separate thing from the card systems.** The web application served merchants and prospective merchants. It's easy to think of it as a front end, not as an entry point to the network where authorisations live.

The FTC chairman summed up the problem in one sentence: ["CardSystems kept information it had no reason to keep and then stored it in a way that put consumers' financial information at risk."](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges)

## What was actually going on

### What a card authorisation carries

*Background, from the FTC's description:* to approve a card purchase, a merchant reads the card's magnetic stripe, including [the customer name, card number, expiration date and a security code used to verify electronically that the card is genuine](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf). The request goes to CardSystems, then to a card network such as Visa or MasterCard, then to the issuing bank. The bank's response, which [includes the personal information from the request](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf), comes back the same way.

That security code is the dangerous part. It's what lets a terminal tell a real card from a fake. Store it, and anyone who steals it can make cards that pass. That's exactly what happened: the counterfeit cards ["contained complete and accurate magnetic stripe data, including the security code"](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf), and so ["appeared genuine in the authorization process."](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf)

Once the authorisation was approved, CardSystems had no use for that code. The FTC's first charge is that it ["created unnecessary risks to the information by storing it in a vulnerable format for up to 30 days"](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf).

### SQL injection as a way onto the network

*Background, our explanation:* SQL injection happens when an application builds a database query by pasting user input into the query text. Input crafted to include SQL syntax changes what the query does. Depending on the database and its permissions, that can mean reading other tables, or running commands on the database server, which is a foothold on the internal network.

The FTC doesn't give the technical details of this attack, only the outcome: the hacker used SQL injection on the web application ["to install common hacking programs on computers on respondent's computer network."](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf) From a public website to the internal network in one step.

The FTC lists the gaps that made that possible. CardSystems:

- did not adequately assess its web application and network for ["commonly known or reasonably foreseeable attacks"](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf), including SQL injection;
- did not implement ["simple, low-cost, and readily available defenses"](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf) to such attacks;
- did not use strong passwords to stop a hacker taking control of computers on its network;
- did not limit access between computers on its network, and between them and the internet;
- did not have sufficient measures to detect unauthorized access or conduct security investigations.

```diagram
title: from merchant website to stripe data
flow: merchant website -> SQL injection -> hacking tools on network
flow!: 30 days of stripe data -> sent out every four days -> counterfeit cards
note: the data had no business purpose after authorisation
```

### Months of quiet exfiltration

The detection gap is striking. The programs sent data out every four days from November 2004, and banks were seeing fraud in early 2005, but contemporary reporting says the hostile software wasn't found until [May 2005](https://www.technologyreview.com/2005/06/18/39723/mastercard-reports-40-million-cards-may-be-compromised/). A regular outbound transfer to computers outside the network, on a fixed schedule, is the kind of thing egress monitoring exists to catch. The FTC's last charge is about exactly that.

## How they fixed it

Neither the FTC complaint nor its press release describes CardSystems' technical remediation. What the FTC records is that after the fraud was discovered, banks [cancelled and re-issued thousands of credit cards](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges), and that Pay By Touch [acquired CardSystems' assets in December 2005](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges) and went on processing for the same merchants.

## What changed afterwards

Under the [settlement](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges), CardSystems and its successor had to implement a comprehensive information security programme and get an independent audit [every other year for 20 years](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges). It was the FTC's [ninth case](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges) over security practices that compromised consumers' financial information, and its first against a card processor.

The same pattern, with a different entry point, shows up at TJX, where an intrusion that began in July 2005 was disclosed in January 2007: see [An intruder got into TJX's card network over store wireless in 2005 and wasn't found until December 2006](/incidents/2007-01-tjx-wireless-intrusion-card-data).

## The rule

The cheapest security control is deletion. CardSystems' attacker found a database of full stripe data because it had been kept for up to 30 days after the only moment it was needed. Decide what each piece of sensitive data is for, delete it as soon as that's done, and never store the parts (like card security codes) whose only use is proving a card is real.

Then assume your public web application will be broken into, and make sure that doesn't put the attacker next to your crown jewels. Parameterise every query, run the application with the least database privilege it needs, segment it from the systems that hold sensitive data, and watch outbound traffic for things like a scheduled transfer every four days.

## Sources

- [Federal Trade Commission, Complaint, In the Matter of CardSystems Solutions, Inc., FTC File No. 052 3148, 2006 (archived PDF)](https://web.archive.org/web/20210210064723/https://www.ftc.gov/sites/default/files/documents/cases/2006/02/0523148complaint.pdf): the regulator's account of CardSystems' business, data retention, the SQL injection attack, exfiltration schedule and counterfeit-card fraud.
- [Federal Trade Commission, "CardSystems Solutions Settles FTC Charges", press release, 23 February 2006 (archived)](http://web.archive.org/web/20260710193530/https://www.ftc.gov/news-events/news/press-releases/2006/02/cardsystems-solutions-settles-ftc-charges): summary of charges, scale of CardSystems' processing, the chairman's quote and settlement terms.
- [Simson Garfinkel, "MasterCard Reports 40 Million Cards May be Compromised", MIT Technology Review, 18 June 2005](https://www.technologyreview.com/2005/06/18/39723/mastercard-reports-40-million-cards-may-be-compromised/): contemporary report of MasterCard's announcement and the May 2005 detection.
