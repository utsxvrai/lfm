---
title: "Okta's support system held customers' live session tokens, and a saved password let an attacker read them"
dek: "Okta asked customers to upload HAR files to debug support cases. Those files contained working session tokens. An attacker who got a support-system service account, whose password had been saved into an employee's personal Google account, downloaded them and hijacked five customers' Okta sessions."
belief: "Okta treated support uploads as debugging data, separate from the production identity service. The HAR files held live session tokens, and the attacker's downloads were logged under an event type that Okta's case-based searches didn't surface for 14 days."
date: 2023-09-28
published: 2026-12-06
company: Okta
kind: security-breach
topics: [auth, security, data-leak, monitoring]
stack: [okta, har, chrome, session-tokens]
impact: "From 28 September to 17 October 2023 an attacker accessed support-system files belonging to 134 Okta customers; session tokens in HAR files were used to hijack the legitimate Okta sessions of 5 customers."
detected_by: customers
rule: "Any artifact that can contain a bearer token is a credential, wherever it is stored. Strip secrets before they are uploaded, and make sure your audit logs record every path to the data, not just the usual one."
postmortem: https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/
sources: [https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/, https://sec.okta.com/articles/2023/10/tracking-unauthorized-access-oktas-support-system, https://blog.cloudflare.com/how-cloudflare-mitigated-yet-another-okta-compromise/]
---

# Okta's support system held customers' live session tokens, and a saved password let an attacker read them

Okta is an identity provider: when an employee signs in to their company's apps, Okta is often what checks them. In October 2023, Okta told customers that an attacker had been inside its customer support system. Its root-cause report says that [from September 28, 2023 to October 17, 2023](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), the attacker accessed files associated with [134 Okta customers, or less than 1% of Okta customers](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/).

The support system was separate from the production Okta service, which Okta said was [fully operational and has not been impacted](https://sec.okta.com/articles/2023/10/tracking-unauthorized-access-oktas-support-system). That separation turned out to matter less than expected. Some of the files were HAR files containing session tokens, and the attacker [used these session tokens to hijack the legitimate Okta sessions of 5 customers](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/).

The first customers to notice were security companies. 1Password reported suspicious activity on 29 September. BeyondTrust followed on 2 October, and Cloudflare was the fifth and last target identified.

## What happened

Dates from Okta's [root-cause timeline](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/).

- **28 September.** The attacker's access to the support system begins.
- **29 September.** 1Password reports suspicious activity to Okta Support. Okta Security starts investigating, suspecting 1Password was [most likely the victim of malware or a phishing attack](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/). Okta meets 1Password on 29 and 30 September and 1 and 2 October.
- **2 October.** BeyondTrust reports suspicious activity. Okta meets 1Password and BeyondTrust multiple times through 11 October.
- **12 October.** A third customer reports suspicious activity.
- **13 October.** BeyondTrust gives Okta an indicator of compromise: an IP address.
- **16 October.** Using that IP, Okta Security finds a service account with previously unobserved events in the support system logs.
- **17 October.** Okta disables the service account, terminates its sessions, examines every file the attacker accessed and revokes the session tokens embedded in the HAR files.
- **18 October.** Okta notifies a fourth targeted customer and finds a gap in the support-system logs covering the final hours of the attacker's access. A re-run query fills it in.
- **19 October.** Okta finds additional files the attacker downloaded that it had missed [due to the delay in receiving the logs](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), revokes those tokens too, identifies Cloudflare as the fifth and final target, and alerts all customers with registered security contacts.
- **20 October.** Public advisory.
- **3 November.** Root cause and remediation published.

Cloudflare's own account says it [detected the activity internally more than 24 hours before](https://blog.cloudflare.com/how-cloudflare-mitigated-yet-another-okta-compromise/) Okta notified it, and that the attacker used an open Okta session [with Administrative privileges](https://blog.cloudflare.com/how-cloudflare-mitigated-yet-another-okta-compromise/) to access Cloudflare's Okta instance.

## What the engineers believed

There were two beliefs, both reasonable on their face.

The first was that **support files are debugging data, not credentials.** Okta Support routinely asks customers to upload an HTTP Archive (HAR) file, which [allows for troubleshooting of issues by replicating browser activity](https://sec.okta.com/articles/2023/10/tracking-unauthorized-access-oktas-support-system). It's a normal, useful practice. A HAR file shows the engineer exactly what the browser sent and received. The support system holding those files was not the production identity platform, so a problem there could look like a contained problem.

The second was that **the logs would show who read what.** When 1Password and BeyondTrust reported trouble, Okta looked at access to their support cases and the logs tied to those cases. It saw nothing suspicious there. For [a period of 14 days](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), while it was actively investigating, Okta did not identify the suspicious downloads, so the reports looked like problems on the customers' side.

## What was actually going on

### A HAR file is a recording of a logged-in browser

A HAR file records a browser's HTTP traffic: request and response headers, cookies, sometimes bodies. If the user was logged in when they recorded it, the file contains whatever proves they were logged in. Okta's advisory says plainly that HAR files [can also contain sensitive data, including cookies and session tokens, that malicious actors can use to impersonate valid users](https://sec.okta.com/articles/2023/10/tracking-unauthorized-access-oktas-support-system).

A session token is a bearer credential: whoever presents it is treated as the user, with no password or MFA prompt, until it expires or is revoked. Okta's reports don't say whose sessions the HAR files held, but Cloudflare says the session used against it had [Administrative privileges](https://blog.cloudflare.com/how-cloudflare-mitigated-yet-another-okta-compromise/). Once files like that sat in a support system, the support system was effectively storing live sessions for customers' identity providers.

That's how an attacker who never touched Okta's production service could hijack sessions inside customers' Okta tenants.

### How the attacker got into the support system

The access came through [a service account stored in the system itself](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), with permission to view and update customer support cases.

The route to that account's password was mundane. An Okta employee had [signed-in to their personal Google profile on the Chrome browser of their Okta-managed laptop](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/). The service account's username and password had been [saved into the employee's personal Google account](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/). Okta doesn't describe the mechanism, but the effect was a company credential sitting in a personal cloud account outside Okta's control. Okta says the most likely exposure was [the compromise of the employee's personal Google account or personal device](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/).

### Why 14 days of looking found nothing

This is the part that turned a breach into a slow-motion breach. In the customer support system, [viewing a file from within a support case](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/) generates one log event type and ID. Going straight to the **Files** tab, as the attacker did, generates [an entirely different log event with a different record ID](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/).

Okta's investigation started from the cases, then looked at the logs linked to those cases. The attacker's downloads were logged, but under a different event type, so a query that began from the case never found them. The breakthrough came from outside: BeyondTrust's IP address let Okta search by attacker rather than by case, and the service account's activity showed up.

```diagram
title: two paths to the same file
flow: open case -> view attachment -> event A, on case
flow!: Files tab -> download HAR -> event B, unlinked
note: investigators searched from the cases, so they only ever saw event A
```

Then there was the vendor-log delay. On 18 October Okta found [a gap in the logs](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/) covering the final hours of access. When the complete logs arrived, they showed more downloaded files whose tokens hadn't been revoked yet.

## How they fixed it

Once the account was found on 16 October, containment was quick: disable the service account, kill its sessions, copy and examine every file it touched, and [revoke the Okta session tokens embedded in the HAR files](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/). After the delayed logs came in, Okta revoked a second batch of tokens and notified every customer with a registered security contact whether or not they were affected.

Okta also published indicators of compromise, noting that most were [commercial VPN nodes](https://sec.okta.com/articles/2023/10/tracking-unauthorized-access-oktas-support-system), and recommended that customers sanitize credentials and cookies in HAR files before sharing them.

## What changed afterwards

From the [root-cause report](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/):

1. **Service account disabled** in the support system.
2. **Personal Google profiles blocked** in Chrome on Okta-managed laptops via a Chrome Enterprise setting.
3. **More detection and monitoring rules** for the customer support system.
4. **Session tokens bound to network location** for Okta administrators: admins must re-authenticate if Okta detects a network change. Customers could enable it in the early-access section of the admin portal.

The fourth item addresses the deeper problem. A stolen bearer token works from anywhere. With network binding, an admin whose session suddenly appears from a different network is [forced to re-authenticate](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), so a copied token replayed from the attacker's VPN should no longer be enough on its own.

Cloudflare's post adds a customer's view. It argued Okta should [take any report of compromise seriously and act immediately](https://blog.cloudflare.com/how-cloudflare-mitigated-yet-another-okta-compromise/), pointing out that BeyondTrust reported on 2 October while the attacker had access until at least 18 October by Cloudflare's account, and recommended hardware keys for all systems, including third-party support providers.

## The rule

Treat any file that can contain a bearer token as a credential. HAR files, debug bundles, browser exports and crash dumps with request headers all qualify. Strip tokens before upload, or expire them on receipt, because "it's just for support" doesn't change what the file can do.

The detection half matters as much (interpretation, not from Okta): an audit log is only useful if every path to the data produces an event your queries will find. If two UI routes to the same file log differently, an investigation that starts from one route will miss the other, and an attacker can stay invisible without any special effort.

## Sources

- [David Bradbury, "Unauthorized Access to Okta's Support Case Management System: Root Cause and Remediation", Okta Security, 3 November 2023](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/): Okta's root-cause report with scope, the service-account exposure, the logging gap, the investigation timeline and remediation.
- [Okta Security, "Tracking Unauthorized Access to Okta's Support System"](https://sec.okta.com/articles/2023/10/tracking-unauthorized-access-oktas-support-system): Okta's initial advisory explaining HAR files, session tokens and indicators of compromise.
- [Cloudflare, "How Cloudflare mitigated yet another Okta compromise"](https://blog.cloudflare.com/how-cloudflare-mitigated-yet-another-okta-compromise/): the fifth target's account of detecting and containing the session hijack, and its recommendations to Okta.
