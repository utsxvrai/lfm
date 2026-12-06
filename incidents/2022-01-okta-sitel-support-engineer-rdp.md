---
title: "Okta caught the attacker in January and learned what happened from LAPSUS$ screenshots in March"
dek: "Okta's alerting blocked an attacker from taking over a contractor support engineer's account within hours. But the attacker already had remote control of that engineer's laptop, owned by the contractor Sitel, and Okta had no view of it. Two months later, LAPSUS$ posted screenshots, and Okta had to scope the blast radius from scratch."
belief: "Okta saw a blocked login attempt on a contractor's account and treated it as contained. The attacker already had remote control of the contractor's laptop."
date: 2022-01-21
published: 2026-12-06
company: Okta
kind: security-breach
topics: [security, supply-chain, auth]
stack: [okta, rdp, superuser, jira, slack]
impact: "An attacker controlled a Sitel support engineer's workstation for 25 minutes and accessed two Okta customer tenants through the SuperUser support tool; Okta first notified 366 potentially affected customers."
detected_by: alert
rule: "If a third party's device can reach your admin tools, you need your own visibility into that device; otherwise blocking the account tells you nothing about what the machine already did."
postmortem: https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/
sources: [https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/, https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/, https://www.okta.com/blog/company-and-culture/updated-okta-statement-on-lapsus/]
---

# Okta caught the attacker in January and learned what happened from LAPSUS$ screenshots in March

On [22 March 2022 at 03:30](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/), the extortion group LAPSUS$ posted screenshots taken from a computer used by one of Okta's customer support engineers. For a company whose product is identity, the people who sign everyone else in, it was about as bad a look as it gets. Okta's chief security officer called the screenshots ["embarrassing for myself and the whole Okta team"](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/).

The screenshots weren't new. They came from an intrusion in January that Okta had detected, and partly blocked, within hours. What Okta didn't have was any view of the machine the attacker was using. That machine belonged to Sitel, a contractor that supplied support engineers, and what happened on it reached Okta two months later as a summary report.

When Okta finished investigating in April, the actual impact was small: an attacker [actively controlled a single workstation](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/) for [25 consecutive minutes on 21 January 2022](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/) and accessed [two active customer tenants](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/). Before it knew that, Okta had told [366 customers](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/) they might have been affected.

## What happened

Timeline from Okta's [March investigation post](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/) (times in UTC, as Okta gives them) and its [April conclusion](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/):

- **16–21 January 2022.** Per the forensic report later commissioned by Sitel, the threat actor has access to Sitel's environment during a [five-day window](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/).
- **20 January, 23:18.** Okta Security gets an alert: a new factor, a password, was added to a Sitel support engineer's Okta account from a new location. The target [did not accept an MFA challenge](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/), so the takeover attempt failed.
- **20 January, 23:46.** Okta Security escalates the alert to a security incident.
- **21 January, 00:28.** The Okta Service Desk terminates the user's Okta sessions and suspends the account.
- **21 January, 18:00.** Okta shares indicators of compromise with Sitel. Sitel retains an outside forensic firm.
- **28 February.** The forensic firm's investigation ends; its report to Sitel is dated [10 March 2022](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/).
- **17 March.** Okta receives a summary report from Sitel.
- **22 March, 03:30.** LAPSUS$ posts the screenshots. By 05:00 Okta has linked them to the January incident. (Okta's April post instead says it first became aware of the screenshots [on 21 March](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/); the two posts disagree by a day.) At 12:27 Okta receives the complete investigation report from Sitel. That day Okta begins notifying the maximum number of potentially affected customers.
- **April.** Okta concludes its investigation and gives the initially notified customers the final forensic report.

## What the engineers believed

Okta's January response looked like a textbook success. An unusual factor change raised an alert, the attacker couldn't pass MFA, a human escalated it in under half an hour, and the account was suspended within about an hour. Okta's later description of the January event is ["an unsuccessful attempt to compromise the account"](https://www.okta.com/blog/company-and-culture/updated-okta-statement-on-lapsus/) of a support engineer.

The belief underneath was that the account was the thing to protect. If the attacker can't log in as the engineer, and the engineer's sessions are terminated, the attacker can't reach Okta's tools. Anything that happened on Sitel's side was Sitel's to investigate, and Sitel had hired a forensic firm.

Okta also believed its support tooling limited the blast radius by design, and that part held up. Its main support application, SuperUser, was ["built with least privilege in mind"](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/): support engineers couldn't create or delete users, download customer databases, or reach source code.

## What was actually going on

### The attacker didn't need the account; they had the desk

The screenshots, which were not in Sitel's summary report, came from a Sitel support engineer's computer on which the attacker had [obtained remote access using RDP](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/). That device was ["owned and managed by Sitel"](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/).

Okta's CSO compared it to walking away from your computer at a coffee shop and a stranger sitting down at your machine. The attacker ["never gained access to the Okta service via account takeover"](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/), but a machine already logged into Okta was compromised, so the attacker could take screenshots and control it through the RDP session.

That is the gap. Every control Okta ran was on the identity: new-factor alerts, MFA challenges, session termination. An attacker driving an already-authenticated session from the engineer's own machine looks, to the identity provider, like the engineer. Okta's alert fired because the attacker *also* tried to add a factor from a new location. Suspending the account cut off what the attacker could do next, but it said nothing about what they had already seen.

```diagram
title: what Okta saw vs what happened
flow: new factor added -> MFA not accepted -> account suspended
flow!: Sitel laptop via RDP -> logged-in Okta tools -> screenshots, 2 tenants
note: the identity controls worked; the attacker was on the device, which Okta couldn't see
```

### What a support engineer could reach

Support engineers used Okta's instances of Jira, Slack, Splunk, RingCentral and Salesforce support tickets, and did most of their work in [SuperUser](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/). They had access to [limited data](https://www.okta.com/blog/company-and-culture/updated-okta-statement-on-lapsus/) such as Jira tickets and lists of users, which is what showed up in the screenshots. They could also "facilitate the resetting of passwords and multi-factor authentication factors for users" without being able to see those passwords.

That last capability is why customers worried: an attacker who could trigger MFA resets on a customer's admin account could, in principle, take it over. The final forensic report found the attacker [was unable to successfully perform any configuration changes, MFA or password resets, or customer support "impersonation" events](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/), and couldn't authenticate directly to any Okta account.

### Why the blast radius went from 366 to two

Without device-level evidence of its own, Okta couldn't say what the attacker did during the five days. So it assumed the worst: it examined [all of the access performed by all Sitel employees](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/) to SuperUser during the window, analysing [more than 125,000 log entries](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/) in 24 hours. Every tenant any Sitel engineer had touched went on the list: [366 customers, approximately 2.5%](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/) of Okta's base.

The forensic report Okta commissioned narrowed that to one workstation, 25 minutes, and two tenants. But the narrowing took until April. In the meantime, hundreds of customers had to assume their identity provider's support desk might have touched their tenants.

### The two-month gap

Okta notified Sitel on 21 January. The forensic work ran until 28 February; the report to Sitel was dated 10 March; Okta got a summary on 17 March and the full report on 22 March, hours after the screenshots were public. Okta's CSO wrote that he was ["greatly disappointed by the long period of time"](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/) between Okta's notification and the full report, and that once it had the summary, Okta ["should have moved more swiftly to understand its implications"](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/).

## How they fixed it

The technical containment had happened in January: sessions terminated, account suspended, indicators shared. The March work was about scope and customer trust. Okta [shared SuperUser logs](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/) with each potentially affected customer and held meetings with Okta Security staff to help them read the data. At the end of the investigation it gave those customers the final forensic report and an "Okta Security Action Plan".

## What changed afterwards

From Okta's [April conclusion](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/):

- **Ended the vendor relationship.** Okta terminated its relationship with Sykes/Sitel.
- **Manage the devices directly.** Okta will directly manage all devices of third parties that access its customer support tools, so it can respond to incidents "without relying on a third party" and report actual rather than potential impact.
- **Zero Trust for sub-processors.** Support sub-processors must adopt Zero Trust architectures and authenticate through Okta for all workplace applications, with stronger audits.
- **Narrower support tooling.** Further restricting what a support engineer can view, and showing support-tool use in customers' System Log.
- **Faster communication.** New systems to tell customers about security and availability issues more quickly.

Okta's own summary: its technology ["excelled during the incident"](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/), but its efforts to communicate about events at Sitel fell short.

## The rule

Your identity controls protect accounts. They can't tell you what happened on a device that was already logged in. When contractors reach your admin tools from machines you don't manage, a blocked login on their account is the start of an investigation, not the end of one, and you will depend on someone else's forensics, on their timeline, to know your own blast radius. Okta's fix was to take that visibility in-house by managing the devices itself.

Two related lessons (interpretation, not from Okta's posts): least-privilege support tooling is what kept the real impact to two tenants, so design support tools on the assumption that a support session will one day be hijacked. And a "potentially affected" list scoped from logs gets much shorter when you have evidence from the device, so collect that evidence before you need it.

## Sources

- [David Bradbury, "Okta Concludes its Investigation Into the January 2022 Compromise", Okta blog, April 2022](https://www.okta.com/blog/company-and-culture/okta-concludes-its-investigation-into-the-january-2022-compromise/): Okta's concluding statement with the final forensic findings and corrective actions.
- [David Bradbury, "Okta's Investigation of the January 2022 Compromise", Okta blog, March 2022](https://www.okta.com/blog/2022/03/oktas-investigation-of-the-january-2022-compromise/): detailed timeline, the RDP mechanism, SuperUser's scope and the 366-customer scoping.
- [Okta, "Updated Okta Statement on LAPSUS$", Okta blog, 22 March 2022](https://www.okta.com/blog/company-and-culture/updated-okta-statement-on-lapsus/): Okta's initial statements, including what support engineers could and couldn't do.
