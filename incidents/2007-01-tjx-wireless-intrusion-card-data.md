---
title: "An intruder got into TJX's card network over store wireless in 2005 and wasn't found until December 2006"
dek: "TJX had started masking and encrypting stored card data, but card authorisation requests still crossed its networks in clear text. An intruder who got in through in-store wireless first stole stored files, then went back and captured the data in transit, where encryption at rest didn't reach."
belief: "TJX believed masking and encrypting stored card data protected it. The intruder read authorisation requests in transit, where they were never encrypted."
date: 2007-01-17
published: 2026-12-06
company: TJX
kind: security-breach
topics: [security, data-leak, networking, monitoring]
stack: [wireless, payment-cards, pos, encryption]
impact: "Tens of millions of payment cards in the US and Canada were compromised, along with personal information of about 455,000 consumers who made returns without receipts; banks claimed tens of millions of dollars in fraudulent charges."
rule: "Encrypting data at rest is not enough if the same data moves in clear text on your internal network. Protect data along its whole path, segment the systems that handle it, and treat every wireless network as the internet."
postmortem: https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf
sources: [https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf, https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm, https://www.sec.gov/Archives/edgar/data/109198/000095013507000226/b63779txe8vk.htm, http://web.archive.org/web/20260514003713/https://www.ftc.gov/news-events/news/press-releases/2008/03/agency-announces-settlement-separate-actions-against-retailer-tjx-data-brokers-reed-elsevier-seisint]
---

# An intruder got into TJX's card network over store wireless in 2005 and wasn't found until December 2006

On 17 January 2007, TJX, the company behind T.J. Maxx, Marshalls, HomeGoods and other discount chains, announced that it had suffered [an unauthorized intrusion into its computer systems that process and store information related to customer transactions](https://www.sec.gov/Archives/edgar/data/109198/000095013507000226/b63779txe8vk.htm). A month later it said the intrusion had started earlier than it first thought.

By the time the US Federal Trade Commission settled with TJX in March 2008, the scale was clear. The breach [compromised tens of millions of unique payment cards](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf) used in the US and Canada, plus the personal information of approximately 455,000 consumers who had returned goods without receipts. Issuing banks claimed tens of millions of dollars in fraudulent charges and cancelled and reissued millions of cards.

TJX's own filings say the intruder [first got in in July 2005](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm). It was found in December 2006.

## What happened

From TJX's [annual report (Form 10-K)](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm) and the FTC's [complaint](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf):

- **July 2005.** An intruder first accesses TJX's systems. Between July and November 2005, per the FTC, the intruder [connected to TJX's networks without authorization, installed hacker tools, found personal information stored in clear text, and downloaded it](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf) over the internet. TJX believes data were stolen in [September and November 2005](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm).
- **Mid-May 2006 to mid-January 2007.** The intruder is back. Between May and December 2006 they [periodically intercepted payment card authorization requests in transit](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf) from store networks to the central corporate network, saved them to files on TJX's own network, and sent the files out.
- **18 December 2006.** TJX learns of [suspicious software on its computer systems](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm). The next day it engages General Dynamics and IBM.
- **21 December 2006.** The investigators conclude there is strong reason to believe the systems were intruded upon and that an intruder [remained on them](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm).
- **22 December 2006.** TJX tells law enforcement. The US Secret Service asks it to keep the intrusion confidential so as not to impede the criminal investigation.
- **27 December 2006.** TJX first determines that customer information has apparently been stolen.
- **17 January 2007.** Public announcement.
- **18 February 2007.** TJX finds evidence the intrusion [may have begun earlier than previously reported](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm), and announces that on 21 February.

TJX believes [no customer data were stolen after 18 December 2006](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm).

## What the engineers believed

TJX had not ignored card security. Its 10-K describes a programme of improvements over several years on the main system in Framingham, Massachusetts:

- After [2 September 2003](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm), it generally stopped storing the magnetic-stripe "track 2" security data, which was masked (deleted and replaced with asterisks).
- After [7 April 2004](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm), it generally began encrypting all payment card and check transaction information it stored.
- By [3 April 2006](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm), it also generally masked PINs and other parts of card transaction data.

The belief those steps encode is reasonable and common: the risk is the database of stored card numbers, so mask what you don't need and encrypt the rest. Older stored data was also being deleted in the ordinary course of business.

That model treats card data as something that sits in one place. On TJX's network, it also moved.

## What was actually going on

### The way in: store wireless

TJX's stores had their own networks linked to corporate headquarters. They [provided wireless access](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf) for devices such as price-markdown guns. The FTC charged that TJX [did not use readily available security measures to limit wireless access](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf), ["thereby allowing an intruder to connect wirelessly to in-store networks without authorization."](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf)

The FTC's documents don't say what wireless security TJX used, and we won't guess. The structural point stands on its own: a radio network in a store is reachable by anyone nearby, and it connected to the network that carried card transactions.

### Nothing stopped movement from store to card systems

From the store networks the intruder could reach the systems that mattered. The FTC lists three more gaps:

- TJX [did not require strong passwords, or different passwords](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf) for different programs, computers and networks, for administrators and other users.
- It didn't use measures such as a firewall [to isolate the card authorization computers](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf) from other computers and the internet.
- It failed to detect and prevent unauthorized access, including by [patching or updating anti-virus software or following up on security warnings and intrusion alerts](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf).

Our reading, not the FTC's wording: that last gap helps explain how the intruder could stay so long, and download data over the internet more than once, without being stopped.

### Encryption at rest, clear text in transit

Here is the core of it. Per the FTC, until December 2006 TJX stored authorization requests and some other personal information [in clear text on its in-store and corporate networks](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf). And ["At all relevant times, respondent transmitted authorization requests and responses in clear text between and within its in-store and corporate networks."](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf)

*Background:* to approve a card purchase, a store sends an authorization request with the card details to TJX's card-authorization computers, which forward it to the bank that issued the card. That message has to contain the card data, and TJX's 10-K says that during this approval process the data, [including the track 2 data](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm), is transmitted without encryption.

So in 2006, per the FTC, the intruder also captured authorization requests as they passed, wrote them into files on TJX's network, and shipped those out. (TJX's 10-K says the 2006 files could also have included older stored data.) TJX said the technology used in 2006 ["could have enabled the Intruder to steal payment card data from our Framingham system during the payment card issuer's approval process"](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm), and that it identified approximately 100 files the intruder stole in that period, most of which it believes the intruder created.

Masking track 2 data in storage did nothing for track 2 data on the wire. And for the data that was encrypted at rest, TJX wrote: ["we believe that the Intruder had access to the decryption tool for the encryption software utilized by TJX."](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm)

```diagram
title: where the protection stopped
flow: card stored -> masked and encrypted -> safe at rest
flow!: wireless way in -> store to HQ request -> clear text captured
note: the intruder also reportedly had the decryption tool
```

### Not knowing what was taken

TJX could only partly reconstruct the loss. Many of the files it believes were stolen had already been [deleted in the ordinary course of business](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm) before the intrusion was discovered, and the technology the intruder used made it ["impossible for us to determine the contents of most of the files we believe were stolen in 2006."](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm) It said it may never identify much of what was taken.

The numbers for return-without-receipt victims differ slightly: TJX's 10-K identified [approximately 451,000 individuals](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm) from 2003 data (and notified about 3,600 more from 2006 files), while the FTC says [approximately 455,000 consumers](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf).

## How they fixed it

TJX's 10-K describes the immediate response in general terms: with its investigators it [designed and implemented a plan to monitor and contain the ongoing intrusion](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm), protect customer data and strengthen its systems. It notified card companies and banks on 26 and 27 December 2006, with law enforcement's agreement, and regulators in the US, Canada and the UK. The FTC says TJX stopped storing the data in clear text in December 2006.

## What changed afterwards

The [FTC settlement](http://web.archive.org/web/20260514003713/https://www.ftc.gov/news-events/news/press-releases/2008/03/agency-announces-settlement-separate-actions-against-retailer-tjx-data-brokers-reed-elsevier-seisint) of March 2008 required TJX to establish and maintain a comprehensive security programme, and to get an independent third-party audit every other year for 20 years. The FTC coordinated its investigation with 39 state Attorneys General.

## The rule

Draw your sensitive data's whole path, not just where it rests. TJX masked and encrypted stored card data, and the intruder simply read the same data on the internal network, where it travelled in clear text. Encrypt in transit inside your own network too, especially between segments of different trust.

And assume any wireless network is the internet. Put the systems that handle card or other high-value data behind their own boundary, with their own credentials and monitoring, so that a foothold in a store's back office doesn't reach them. When intrusion alerts fire, someone has to follow them up; the FTC lists not doing so as one of the failures here.

## Sources

- [Federal Trade Commission, Complaint, In the Matter of The TJX Companies, Inc., FTC File No. 072-3055, 2008 (archived PDF)](https://web.archive.org/web/20210210065521/https://www.ftc.gov/sites/default/files/documents/cases/2008/03/080327complaint_0.pdf): the regulator's account of TJX's networks, the wireless entry, clear-text storage and transmission, the 2005 and 2006 intrusions, and the harm.
- [The TJX Companies, Inc., Form 10-K for fiscal year ended 27 January 2007, "Computer Intrusion" section, SEC EDGAR](https://www.sec.gov/Archives/edgar/data/0000109198/000095013507001906/b64407tje10vk.htm): TJX's own timeline, masking and encryption history, what it believes was stolen, the unencrypted approval path and the decryption-tool statement.
- [The TJX Companies, Inc., Form 8-K, 17 January 2007, SEC EDGAR](https://www.sec.gov/Archives/edgar/data/109198/000095013507000226/b63779txe8vk.htm): the initial disclosure of the intrusion.
- [Federal Trade Commission, press release on settlements with TJX and with Reed Elsevier/Seisint, 27 March 2008 (archived)](http://web.archive.org/web/20260514003713/https://www.ftc.gov/news-events/news/press-releases/2008/03/agency-announces-settlement-separate-actions-against-retailer-tjx-data-brokers-reed-elsevier-seisint): summary of charges and settlement terms.
