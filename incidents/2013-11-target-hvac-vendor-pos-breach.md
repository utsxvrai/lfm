---
title: "Target's attackers reportedly came in through an HVAC vendor, and the security tools raised alarms nobody acted on"
dek: "Attackers reportedly stole a refrigeration contractor's login to a Target vendor system, moved from there to the checkout terminals, and scraped card numbers from memory during the 2013 holiday season. Target had a PCI-DSS certification and an intrusion detection system that, according to a Bloomberg Businessweek report cited by Senate staff, alerted on the attackers' malware, but the alerts weren't acted on."
belief: "Target had firewalls, intrusion detection and a fresh PCI-DSS certification, so its card network was protected. A contractor's billing login reportedly led to the tills, and the alerts went unanswered."
date: 2013-11-27
published: 2026-12-06
company: Target
kind: security-breach
topics: [security, data-leak, auth, monitoring]
stack: [pos, windows, fireeye, ftp, pci-dss]
impact: "Target said about 40 million credit and debit card accounts used in US stores between 27 November and 15 December 2013 may have been affected; it later said personal information for up to 70 million customers was also stolen."
detected_by: third-party
rule: "A vendor login is part of your attack surface, and an alert that nobody acts on doesn't protect anything. Segment third-party access away from sensitive systems and make sure high-severity alerts reach someone who will respond."
postmortem: http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf
sources: [http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf, https://corporate.target.com/press/release/2013/12/target-confirms-unauthorized-access-to-payment-card-data-in-u-s-stores]
---

# Target's attackers reportedly came in through an HVAC vendor, and the security tools raised alarms nobody acted on

On 19 December 2013, Target confirmed that [approximately 40 million credit and debit card accounts may have been impacted between Nov. 27 and Dec. 15, 2013](https://corporate.target.com/press/release/2013/12/target-confirms-unauthorized-access-to-payment-card-data-in-u-s-stores). These were cards swiped at checkout in US Target stores during the busiest shopping weeks of the year. On 10 January 2014 Target added that names, addresses, phone numbers and email addresses for [up to 70 million customers](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) had also been stolen. In total, the US Senate Commerce Committee counted [as many as 110 million](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) affected customers.

Target didn't find the breach itself. Its officials testified that they [were not aware of the breach until contacted by the Department of Justice on December 12](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), and the story was public on 18 December through security journalist Brian Krebs, a day before Target's announcement.

**A note on sources.** Target never published a technical postmortem. The most complete official account is a March 2014 [majority staff report of the Senate Commerce Committee](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), which reconstructs the attack from public reporting, congressional testimony and vendor analyses (KrebsOnSecurity, Bloomberg Businessweek, Dell SecureWorks). It says the complete story [may not be known until Target completes its forensic examination](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). Much of what follows is "reportedly", and this post keeps that hedging. The dates also differ slightly: Target's release says cards used through 15 December, while the Senate report, citing Target's CFO, says [November 27 and December 18](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf).

## What happened

The timeline as reconstructed in the [Senate report](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf):

- **At least two months before the breach.** Attackers reportedly steal Fazio Mechanical Services' credentials for Target's network through malware-laden emails. Fazio, a refrigeration contractor in Pennsylvania, has remote access for electronic billing, contract submission and project management.
- **September 2013.** Target is certified compliant with PCI-DSS, the card industry's security standard.
- **12 November.** Attackers first get into Target's internal network (per The New York Times).
- **15–28 November.** Attackers test malware on a small number of point-of-sale (POS) terminals.
- **Around 28 November.** Target's Symantec antivirus reportedly flags malicious behaviour on a server.
- **30 November.** Most of Target's POS system is infected. Attackers install data exfiltration malware on a Target server, and FireEye alerts reportedly fire.
- **2 December.** Upgraded exfiltration malware is installed, more FireEye alerts fire, and data starts leaving for an outside FTP server.
- **12 December.** The Department of Justice notifies Target.
- **15 December.** Target confirms the breach and removes most of the malware.
- **19 December.** Public announcement of the 40 million card accounts.

## What Target believed

Target's position was that it had the standard defences in depth. Its CFO testified that the company [had in place multiple layers of protection, including firewalls, malware detection software, intrusion detection and prevention capabilities and data loss prevention tools](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). It had also been certified PCI-DSS compliant in September 2013, two months before the attack. Its 10-K said an independent assessor had found the payment card part of its network [to be compliant with applicable data security standards](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf).

The implicit belief was that having those controls in place and certified meant the card network was protected. The Senate report's one-line verdict: [These steps were obviously not sufficient](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf).

## What was actually going on

The report organises the attack using Lockheed Martin's "intrusion kill chain", a model in which an attacker must complete every step while the defender only has to break one. The interesting part is how many steps Target could have broken and didn't.

### Step 1: the way in was a vendor portal

Fazio had remote access to Target's network for billing and project work, likely through Target's [Ariba external billing system](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), according to a former Target security team member. Investigators said Fazio protected its machines with the [free version of Malwarebytes Anti-Malware](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), which doesn't do real-time protection and is meant for consumers. The report says the attacker sent [infected emails to Fazio](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) in a phishing attack and, while reports are unconfirmed, malware on Fazio's systems may have recorded the password to the Ariba system.

A password was enough because, according to a former Target vendor manager, Target [rarely required two-factor authentication from its low-level contractors](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). The report notes PCI-DSS required two-factor for remote access to payment networks, although [the Ariba system is not technically related to Target's POS system](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), so it's not clear that requirement covered it.

### Step 2: from billing to the tills

This is the step that turned a vendor compromise into a card breach, and it is the least documented. The report says that public reports [do not make clear how the attackers gained access to Target's POS terminals](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) from the vendor foothold. According to the same former security team member, it is likely [the outside portal was not fully isolated from the rest of Target's network](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). Krebs and Dell SecureWorks suggested the attackers may have used [a default account name](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) from a BMC Software IT management product to move around, and they disguised their exfiltration malware as a BMC product.

Whatever the exact path, attackers who got in with a vendor credential appear to have reached the systems processing card swipes, which the report says suggests Target [failed to properly isolate its most sensitive network assets](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf).

### Step 3: reading cards from memory

Card data in transit is commonly encrypted, but the POS terminal has to handle it in the clear at least briefly. The attackers used ["RAM scraping"](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) malware, which collected unencrypted card data as it passed through the terminal's memory before going to the payment processor. Krebs reported it was a tailored version of "BlackPOS", sold on crime forums for [between $1,800 and $2,300](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf).

This wasn't a new technique. The report notes that the FBI had seen RAM-scraping malware [since 2011](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), and Visa had published two warnings about it, in April and August 2013.

### Step 4: the alarms that went off

Here, according to the report (citing Bloomberg Businessweek), Target's defences did work. Its FireEye intrusion detection system [triggered urgent alerts with each installation of the data exfiltration malware](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) on 30 November and 2 December. Target's security team [neither reacted to the alarms nor allowed the FireEye software to automatically delete the malware](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). Symantec antivirus had also flagged the same server around 28 November.

The alerts reportedly carried the generic label ["malware.binary"](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), and the report suggests staff [could have viewed this alert as a false positive if the system was frequently alarming](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). Anyone who has been on call knows that pattern: a noisy alert stream teaches people to ignore it, and then a real alert gets ignored with the rest.

```diagram
title: where the chain could have broken
flow: vendor phished -> billing portal -> internal network
flow!: POS malware -> FireEye alerts ignored -> FTP to Russia
note: the Senate report lists a missed chance at almost every step
```

### Step 5: leaving by FTP

Stolen card data was staged on compromised internal servers, then sent out to an external FTP server starting [December 2, 2013](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). Over two weeks, according to Seculert, the attackers collected [11 GB of stolen information](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) using a Russia-based server. Dell SecureWorks found the exfiltration ran between [10:00 a.m. and 6:00 p.m. Central Standard Time](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf), presumably to hide in busy-hours traffic. The data went [in plain text via FTP](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf). The report suggests that a white list of approved FTP servers [could have dismissed connections](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) between Target's network and Russia-based servers.

## How it ended

Target learned of the breach from the Department of Justice on 12 December, confirmed it and [removed most malware](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) on 15 December, and announced it on 19 December, saying it had engaged [a leading third-party forensics firm](https://corporate.target.com/press/release/2013/12/target-confirms-unauthorized-access-to-payment-card-data-in-u-s-stores). By then the cards were for sale. The report describes card shops listing Target batches, with one seller even offering a [money-back guarantee](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) for cards that were cancelled immediately.

## What it shows

The Senate report's [key findings](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf) are four missed opportunities: vendor access granted to a company with weak security; automated warnings about malware installation not acted on; attackers moving from less sensitive areas to card data, which suggests Target failed to properly isolate its most sensitive assets; and warnings about the exfiltration routes not acted on.

Its recommendations for each step are mostly unglamorous: limit publicly available vendor information, require two-factor for vendors, remove default accounts, use application allow-listing on POS terminals, flag credentials used in unusual parts of the network, and allow-list outbound FTP destinations.

The broader lesson concerns compliance. Target passed a PCI-DSS assessment two months before the breach. A certification checks that controls exist on a given date; it doesn't check that anyone acts on what they report.

## The rule

Every credential you give a third party is one of your own credentials, protected by their security. Keep vendor access in a segment that can't reach your sensitive systems, and require a second factor for it. Then check your alerts the way an attacker would benefit from: if a high-severity alert can fire, twice, and nobody acts on it, the tool isn't protecting you. Tune noisy alerts until people trust them, or turn on automatic blocking, but don't leave a detection system running that nobody responds to.

## Sources

- [US Senate Committee on Commerce, Science, and Transportation, "A 'Kill Chain' Analysis of the 2013 Target Data Breach", majority staff report for Chairman Rockefeller, 26 March 2014 (PDF, archived)](http://web.archive.org/web/20190419022549/https://www.commerce.senate.gov/public/_cache/files/24d3c229-4f2f-405d-b8db-a3a67f183883/23E30AA955B5C00FE57CFD709621592C.2014-0325-target-kill-chain-analysis.pdf): congressional staff reconstruction of the attack from testimony and published investigations, with timeline and missed opportunities.
- [Target, "Target Confirms Unauthorized Access to Payment Card Data in U.S. Stores", 19 December 2013](https://corporate.target.com/press/release/2013/12/target-confirms-unauthorized-access-to-payment-card-data-in-u-s-stores): Target's original disclosure of about 40 million affected card accounts.
