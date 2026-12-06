---
title: "Optus fixed a bug on its main site but, ACMA alleges, not on a forgotten API domain"
dek: "According to Australia's telecoms regulator, a 2018 coding error broke one of the access controls in front of Optus's customer-data APIs. It alleges Optus found and fixed it for www.optus.com.au in 2021, but the same APIs were also reachable through api.www.optus.com.au, a domain unused since 2017, and that in September 2022 an attacker found it by trial and error and pulled records on about 9.5 million people."
belief: "Optus fixed an access-control bug on its main website. ACMA alleges the same bug was still live on an unused API domain nobody had turned off."
date: 2022-09-17
published: 2026-12-06
company: Optus
kind: security-breach
topics: [security, data-leak, auth, software-bug]
stack: [api, access-control, dns]
impact: "Personal information of about 9.5 million current and former customers was accessed, including identity document numbers for 2,470,036 active customers; data on about 10,200 customers was published on the dark web."
rule: "When you fix a security bug, find every path that reaches the same code, and decommission any internet-facing domain or endpoint you are no longer using."
postmortem: https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547
sources: [https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547, https://web.archive.org/web/20260902183609/https://www.oaic.gov.au/news/media-centre/australian-information-commissioner-takes-civil-penalty-action-against-optus, https://web.archive.org/web/20260613030759/https://www.acma.gov.au/acma-statement-2022-optus-data-breach, https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985]
---

# Optus fixed a bug on its main site but, ACMA alleges, not on a forgotten API domain

In September 2022, Optus, [the second largest telecommunications company in Australia](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), announced a cyberattack. [Between 17 and 20 September 2022](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), someone had pulled personal information on about [9.5 million former and current customers](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), which the Australian Communications and Media Authority (ACMA) says is [approximately 36% of the Australian population](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547). All of them had their name, email address, date of birth and phone number accessed. Among active customers, [3,154,171 had their physical address accessed and 2,470,036 had identity information accessed](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547): passport numbers, driver's licence numbers, Medicare card numbers, birth certificate details.

Two regulators later took Optus to the Federal Court. ACMA's filing alleges this wasn't a sophisticated intrusion: its concise statement says the attack ["was not highly sophisticated or one that required advanced skills or proprietary or internal knowledge"](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547) and was ["carried out through a simple process of trial and error."](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547)

What makes it an engineering story is a detail in that filing: ACMA alleges Optus had already found the bug and fixed it, in August 2021, on a different domain.

A note on sourcing: the technical account here comes from ACMA's and the Office of the Australian Information Commissioner's court filings and statements. They are allegations, and at the time of the filings Optus [said it intended to defend](https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985) the ACMA action. Optus has confirmed the core point, that the attack exploited ["a historical coding error"](https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985).

## What happened

From ACMA's [concise statement](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), filed 22 May 2024 and published with redactions under a court order of 19 June 2024:

- **20 April 2017.** The domain `api.www.optus.com.au` (the "Target Domain") becomes internet-facing. It was meant to separate API traffic from static content on `www.optus.com.au`. It had [not been in use since 2017](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), but was never decommissioned.
- **September 2018.** A coding error is made in one of the access controls in front of the customer-data APIs, which made it ineffective for both the main domain and the Target Domain. It is released to production after review and testing.
- **June 2020.** Both domains become internet-facing [with the coding error](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), leaving them vulnerable.
- **August 2021.** Optus detects that the main domain is vulnerable because of the coding error and fixes it there. It doesn't detect or fix the same issue on the Target Domain.
- **17 September 2022.** The cyberattack is first detected.
- **About 8 pm, 19 September.** Following investigation, Optus becomes aware a cyberattack is happening.
- **About 3:45 am, 20 September.** Optus blocks internet traffic to the Target Domain.
- **21 September.** Optus confirms customer data was involved and informs group executives. The Target Domain is decommissioned.
- **22 September.** Optus makes the breach public, the date the [OAIC](https://web.archive.org/web/20260902183609/https://www.oaic.gov.au/news/media-centre/australian-information-commissioner-takes-civil-penalty-action-against-optus) uses.

## What the engineers believed

On ACMA's account, Optus's engineers had found and fixed a real security bug in August 2021: the error that made one access control ineffective was fixed for `www.optus.com.au`.

The belief underneath was that fixing it on the main site fixed it. The bug was in a control in front of a set of APIs, and the main website was where those APIs were used. A security fix on the main production domain feels like a fix to the system.

And the Target Domain didn't feel like part of the system. Nothing used it. It had been set up years earlier for a performance purpose, the intended use was [to segregate API traffic from static content](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), and then traffic had stopped going there. A domain with no legitimate traffic doesn't show up in dashboards, doesn't generate support tickets, and doesn't come up when someone asks "where else does this code path run?"

## What was actually going on

### Two front doors to the same back end

ACMA's description of the architecture is short. Optus kept customers' personal information in a system (named in the filing, redacted in the public version) that customers could retrieve information from in various ways, including [APIs accessible from domains including `www.optus.com.au` and `api.www.optus.com.au`](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547). There were [three APIs](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547) that returned information "after a customer was successfully authenticated."

So the same customer-data APIs were reachable by two hostnames. Access to them was [secured by various access controls](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), and the 2018 coding error made one of those controls ineffective on both.

The public filing doesn't say exactly what the access control was or how the fix for the main domain was applied. But the outcome tells you something about its shape (this is interpretation): the August 2021 fix was applied in a way that covered requests arriving via `www.optus.com.au` and not requests arriving via `api.www.optus.com.au`. That happens when a fix lives at a per-domain layer, such as routing rules, a gateway config or a host-specific handler, rather than in the shared code both paths call.

```diagram
title: one bug, two domains, one fix
flow: www.optus.com.au -> fixed Aug 2021 -> customer APIs
flow!: api.www.optus.com.au -> still broken -> customer APIs
note: the dormant domain still reached the same customer data
```

### Three chances to see it

ACMA alleges three points where Optus could have caught the error for the Target Domain over [the preceding four years](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547):

1. when the coding change was released to production after review and testing in September 2018;
2. when both domains became internet-facing through the production environment in June 2020;
3. when the error was detected for the main domain in August 2021.

The third is the painful one. Optus had the knowledge that this exact control was broken, and the question "what else does this affect?" would have led to the other domain.

### "Dormant" is not "off"

ACMA's sharpest line is about the domain itself: it was ["permitted to sit dormant and vulnerable to attack for two years and was not decommissioned despite the lack of any need for it."](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547)

An unused endpoint is worse than a used one in one way: nobody is watching it. No product team owns it, no traffic baseline exists, and no feature depends on it, so nobody notices when it behaves oddly. The OAIC's guidance after the breach starts with exactly this: [implement procedures that ensure clear ownership and responsibility over internet-facing domains](https://web.archive.org/web/20260902183609/https://www.oaic.gov.au/news/media-centre/australian-information-commissioner-takes-civil-penalty-action-against-optus).

### How the attacker used it

According to ACMA, by exploiting the coding error the attacker was able to [bypass access controls and send requests to the Target APIs which returned customers' personal identifying information](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547), between 17 and 20 September 2022.

Optus's interim CEO gave the company's version to iTnews: the attacker ["probed our defences"](https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985), bypassed authentication and detection controls, and evaded detection by ["mimicking usual customer activity and rotating through tens of thousands of different IP addresses."](https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985) Both accounts agree that the open door was the coding error; they differ on how hard it was to walk through.

The OAIC's second recommendation is the general form of the bug: [ensure that requests for customers' personal information are authorised to access that information](https://web.archive.org/web/20260902183609/https://www.oaic.gov.au/news/media-centre/australian-information-commissioner-takes-civil-penalty-action-against-optus). Its third, [layer security controls to avoid a single point of failure](https://web.archive.org/web/20260902183609/https://www.oaic.gov.au/news/media-centre/australian-information-commissioner-takes-civil-penalty-action-against-optus), is what was missing: one broken control was enough.

## How they fixed it

Once Optus understood an attack was under way, about 8 pm on 19 September, it [blocked internet traffic to the Target Domain at around 3:45am](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547) on 20 September, and decommissioned the domain on 21 September. Optus told iTnews the vulnerability [was closed following the attack](https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985).

The cleanup was much longer than the fix. Data on about [10,200 Singtel Optus customers](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547) was published on the dark web. Optus [reimbursed 20,071](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547) former and current customers for replacement identity documents, offered fraud protections, and reimbursed government agencies for replacing documents.

## What changed afterwards

The changes that have been made public are mostly legal rather than technical:

- **ACMA proceedings.** ACMA [filed in the Federal Court](https://web.archive.org/web/20260613030759/https://www.acma.gov.au/acma-statement-2022-optus-data-breach) alleging Optus failed to protect the confidentiality of customer information as required under the Telecommunications (Interception and Access) Act. It alleges [at least 3.6 million](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547) contraventions, one per active customer, each carrying a maximum penalty of $250,000.
- **OAIC proceedings.** The Information Commissioner separately alleges that [from on or around 17 October 2019 to 20 September 2022](https://web.archive.org/web/20260902183609/https://www.oaic.gov.au/news/media-centre/australian-information-commissioner-takes-civil-penalty-action-against-optus) Optus seriously interfered with the privacy of about 9.5 million Australians, with up to $2.22 million per contravention available. Note the two regulators use different start dates: ACMA says the domains became vulnerable in June 2020, while the OAIC's alleged period starts in October 2019.
- **The regulator's checklist.** Alongside the action, the OAIC listed practices it expects: clear ownership of internet-facing domains, authorisation checks on every request for personal information, layered controls, monitoring that catches vulnerabilities and incidents in time, adequate resourcing including for outsourced providers, and regular review of critical systems.

Optus said it had [reviewed its systems and processes](https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985) and continued to invest in its cyber defences; it hasn't published technical details of what changed.

## The rule

When you fix a security bug, the fix isn't finished until you've found every route to the vulnerable code. List the hostnames, gateways, API versions and internal callers that reach it, and verify the fix on each one, ideally by testing the exploit against each, not by reading config. And turn off what you don't use: an internet-facing domain with no owner and no traffic is still reachable by an attacker, and nobody is watching it.

Two general practices (interpretation, not from the filings): put authorisation checks in the service that owns the data, so they can't be bypassed by arriving through a different front door. And keep an inventory of your external attack surface, since a scanner run against your own DNS would have shown `api.www.optus.com.au` answering requests.

## Sources

- [Federal Court of Australia, ACMA v Optus Mobile Pty Ltd (VID429/2024), orders of 19 June 2024 with the redacted ACMA concise statement annexed (PDF)](https://www.comcourts.gov.au/file/Federal/P/VID429/2024/3981938/event/31836639/document/2300547): the regulator's account of Optus's API domains, the 2018 coding error, the 2021 partial fix, the attack timeline and the impact figures.
- [OAIC, "Australian Information Commissioner takes civil penalty action against Optus" (archived)](https://web.archive.org/web/20260902183609/https://www.oaic.gov.au/news/media-centre/australian-information-commissioner-takes-civil-penalty-action-against-optus): the privacy regulator's allegations, penalty framework and recommended practices.
- [ACMA, "ACMA statement on 2022 Optus data breach" (archived)](https://web.archive.org/web/20260613030759/https://www.acma.gov.au/acma-statement-2022-optus-data-breach): ACMA's short public statement on filing proceedings.
- [iTnews, "Optus breach allegedly enabled by access control coding error", June 2024](https://www.itnews.com.au/news/optus-breach-allegedly-enabled-by-access-control-coding-error-608985): reporting on the concise statement, with Optus's response from its interim CEO.
