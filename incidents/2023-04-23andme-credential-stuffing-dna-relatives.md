---
title: "23andMe's attacker logged in with reused passwords, and DNA Relatives turned thousands of logins into a mass breach"
dek: "Between April and September 2023 an attacker ran credential stuffing against 23andMe, where usernames were email addresses and MFA was optional. Each account that fell could see hundreds or thousands of relatives' profiles, and warning signs in July and August were missed or closed as a hoax."
belief: "23andMe made MFA optional to keep logins easy, and DNA Relatives showed each user only their own matches. Reused passwords plus that feature let one breached account expose thousands of other people."
date: 2023-04-29
published: 2026-12-06
company: 23andMe
kind: security-breach
topics: [auth, security, data-leak, monitoring]
stack: [credential-stuffing, mfa, passwords, web-app]
impact: "About 14,601 successful attacker logins between May and September 2023 led to scraping of DNA Relatives, Family Tree and ancestry data; the ICO says 155,592 UK residents were affected and fined 23andMe £2.31 million."
detected_by: third-party
rule: "Your blast radius is not one account per stolen password; it is everything one account can see. If a feature lets each user view thousands of others, account takeover is a bulk-data breach, and MFA plus abuse detection are the minimum."
postmortem: https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf
sources: [https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf, https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data]
---

# 23andMe's attacker logged in with reused passwords, and DNA Relatives turned thousands of logins into a mass breach

In October 2023, data about 23andMe customers was being offered for sale on online forums. 23andMe sells DNA tests, and what was on offer included people's names, birth years, locations, ancestry and family trees. 23andMe's systems had not been hacked in the usual sense. Nobody broke into a database. An attacker had simply logged in, again and again, with email addresses and passwords stolen from other websites.

The UK Information Commissioner's Office (ICO), investigating jointly with Canada's privacy commissioner, found that [between April and September 2023](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data) a hacker ran a credential stuffing attack that exposed personal information belonging to [155,592 UK residents](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data). It fined 23andMe [£2.31 million](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data) in June 2025.

The numbers explain the whole incident. According to the ICO's penalty notice, the attacker made about [14,601 successful logins](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) worldwide. In the UK, credential stuffing directly opened the accounts of [611 people](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf), yet the DNA Relatives profiles of [120,031](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) UK people were accessed. Most victims never had their own account touched.

## What happened

Dates from the ICO's [monetary penalty notice](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) (the "notice") unless marked.

- **29 April to 6 May 2023.** The attacker's first activity: logins to [six accounts](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) the ICO says were likely the attacker's own.
- **1 to 16 May.** The first intense wave: [183,380 failed and 9,974 successful login attempts](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf), with scraping of DNA Relatives, ancestry and health data from accounts that opened.
- **11 to 16 June.** More scraping of DNA Relatives profiles through the compromised accounts.
- **6 July.** The platform is temporarily made inoperable by [over one million successful logins](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf), mostly to a single account, in a failed attempt to transfer profile data to other accounts.
- **28 to 30 July.** Failed attempts to transfer the profile data of [approximately 400 customers](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf). 23andMe disables profile transfers, locks suspect accounts, forces password resets and investigates. It concludes data in [19 US-based customers' accounts](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) was accessed.
- **10 and 11 August.** Someone calling themselves "Anna" messages 23andMe claiming to hold data on over 10 million customers. On 11 August data is offered for sale on another marketplace for [US$50 million](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf).
- **18 August.** 23andMe's incident ticket is closed: it ["looks to have been a hoax."](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf)
- **Late August and September.** More scraping: DNA Relatives on 27 and 28 August, Family Tree on 29 August, then more between 28 August and 3 September and on 20 September.
- **1 October.** 23andMe's security team spots a post on the unofficial 23andMe subreddit offering customer data for sale, with a sample.
- **4 and 17 October.** A user called "Golem" offers data for sale on BreachForums, including a dataset said to cover [4 million customers](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) from Great Britain.
- **2 November.** The raw genetic data download feature is disabled.
- **9 November.** MFA becomes [mandatory for all new and existing accounts](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf).

## What the engineers believed

There were two beliefs, and both trade security for convenience in ways that look defensible one at a time.

**Optional MFA is enough.** 23andMe had offered MFA as an optional feature [from 2019 onwards](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf). It told the ICO its customer base "tends to be older and less likely to possess even basic digital skills", so it made MFA optional [to ensure that customers could easily access their accounts](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf). Usernames were email addresses, the norm on the consumer web.

**Each account only shows its owner's relatives.** DNA Relatives is opt-in. Matches see a limited set of each other's details. No single customer can browse the whole database. On paper, compromising one account exposes one person's data and a list of their matches.

The second belief is the one that failed hardest. It was true per account. It was not true of a few thousand accounts taken together.

## What was actually going on

### Credential stuffing, mechanically

The ICO's notice defines it: credential stuffing is [the automated injection of stolen credentials](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) into login forms. People reuse passwords. When another site leaks email-and-password pairs, an attacker replays them against every site that uses email as the username. Most fail. Some work. Across the full campaign, 23andMe counted roughly [14,601 successful and 273,465 unsuccessful logins](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) by the attacker between 1 May and 18 September.

The ICO lists the defences it expected to see, and what 23andMe had:

- **MFA**, which the notice calls [the primary means of defending against credential stuffing](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf), was optional.
- **Unpredictable usernames.** Using email addresses as usernames meant every leaked email-and-password list was ready to use. The ICO, quoting NCSC guidance, notes that many credential lists [only include email addresses](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf).
- **Password requirements.** The minimum length was [eight characters](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) with no complexity requirements. Passwords were checked against a list of [only 20,000](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) breached passwords from Have I Been Pwned.

### DNA Relatives multiplied every login

Here is where 14,601 logins became a mass breach. DNA Relatives lets an opted-in customer see either [1,500 or 5,000 relatives](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) depending on their subscription, with display names, predicted relationships and, depending on what each relative shared, location, birth year, ancestry reports, family names and photos. Family Tree adds relationship labels and percentage of shared DNA.

So each compromised account was a window onto hundreds or thousands of other people who had never reused a password. The attacker scraped those windows. The UK figures in the notice show the ratio: [611](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) accounts opened by credential stuffing, [120,031](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) DNA Relatives profiles and [35,561](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) Family Tree profiles accessed.

```diagram
title: how a few logins became a mass breach
flow: reused password -> one account open -> sees its relatives
flow!: thousands of logins -> scrape match lists -> mass breach
note: most victims' own accounts were never logged into
```

The UK totals vary slightly between ICO documents. The press release says 155,592 UK residents; 23andMe's June 2024 breach report to the ICO said [156,204](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) could have been affected. Both are from the ICO.

### Signals that didn't connect

The ICO's sharpest criticism was about detection. The July login spike was large enough to make the platform temporarily inoperable. The July profile transfers were caught and investigated, but the notice says the login spike, the transfer attempt and the August messages were all [dealt with as isolated incidents](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf). Comments on the incident ticket opened for the August claims said a Reddit screenshot did not differ from [the "legit DNAR pages"](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf), which the ICO reads as the team believing the sample was genuine DNA Relatives data. The ticket was still closed as a hoax on 18 August. The ICO says 23andMe did not start a full investigation [until October 2023](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data), when an employee saw the data advertised on Reddit.

The ICO also found 23andMe had no additional verification before customers could [access and download their raw genetic data](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data). The notice says the attacker reached the raw genetic data of [two](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) UK customers.

## How they fixed it

From the notice: after the October posts, 23andMe confirmed the breach. It disabled raw genetic data downloads on [2 November 2023](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) and restored them in February 2024 with a date-of-birth check and a 48-hour delay before the download email is sent. It mandated MFA for every account on 9 November 2023 and offered Google and Apple sign-in. It raised the minimum password length to [12 characters](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf) and added checks against repeated characters and sequences.

## What changed afterwards

The ICO concluded that 23andMe's improvements [by the end of 2024](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data) were enough to end the infringements it had identified, and imposed the £2.31 million fine. Its findings list what was missing during the attack: mandatory MFA, secure password protocols, unpredictable usernames, controls on raw genetic data, and [effective systems in place to monitor, detect, or respond to cyber threats](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data).

## The rule

Measure account-takeover risk by what one account can see, not by how many accounts there are. A feature that lets each user view thousands of others turns every reused password into a bulk export. For a system like that, mandatory MFA, rate limits and anomaly detection on logins and on the data-heavy endpoints are basic requirements, not optional extras.

And (interpretation): when someone claims to hold your data and the sample looks genuine, assume it is until proven otherwise. 23andMe had a platform-breaking login spike, a caught transfer attempt and a credible sample within six weeks of each other, and, per the ICO, dealt with each as an isolated incident.

## Sources

- [ICO, Monetary Penalty Notice to 23andMe, Inc. (PDF)](https://ico.org.uk/media2/kclbljpo/23andme-penalty-notice.pdf): the regulator's full findings, including the attack timeline, login counts, DNA Relatives and Family Tree mechanics, authentication controls and the penalty.
- [ICO, "23andMe fined £2.31 million for failing to protect UK users' genetic data", 17 June 2025](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/06/23andme-fined-for-failing-to-protect-uk-users-genetic-data): the ICO's announcement summarising the breach, the contraventions and the fine.
