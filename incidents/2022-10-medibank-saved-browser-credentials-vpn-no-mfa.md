---
title: "Medibank: an admin password saved in a browser profile, a VPN with no MFA, and alerts that weren't escalated"
dek: "The regulator alleges a contractor's IT service desk operator saved his Medibank admin credentials in his browser profile, which synced them to his home computer, where malware stole them. Medibank's VPN accepted a username and password alone, so the attacker logged straight in, and from late August to mid-October took about 520 GB of data on 9.7 million people while security alerts went unescalated."
belief: "Medibank had security software raising alerts on unusual activity. The regulator alleges the alerts fired but weren't appropriately triaged or escalated."
date: 2022-10
published: 2026-12-06
company: Medibank
kind: security-breach
topics: [security, auth, monitoring, data-leak]
stack: [globalprotect, vpn, mfa, edr, browser-sync, exchange]
impact: "The regulator alleges an attacker exfiltrated about 520 GB of data, including health claims data, and that the privacy of about 9.7 million current and former customers was interfered with; stolen data was published on the dark web between November and December 2022."
detected_by: alert
rule: "Any credential that opens remote access must need a second factor, and an alert that goes to a mailbox nobody triages is the same as no alert."
postmortem: https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf
sources: [https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf, https://web.archive.org/web/20261115000328/https://www.oaic.gov.au/news/media-centre/oaic-takes-civil-penalty-action-against-medibank]
---

# Medibank: an admin password saved in a browser profile, a VPN with no MFA, and alerts that weren't escalated

In October 2022, Medibank, a large Australian private health insurer, learned that its customers' data had left the building. Not just names and dates of birth, but [health claims data](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf): patient names, provider names, diagnosis and procedure codes, treatment dates. Between [9 November and 1 December 2022](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf), a threat actor published stolen data on the dark web.

The Australian Information Commissioner later filed civil penalty proceedings alleging that Medibank [seriously interfered with the privacy of 9.7 million Australians](https://web.archive.org/web/20261115000328/https://www.oaic.gov.au/news/media-centre/oaic-takes-civil-penalty-action-against-medibank). The concise statement filed in the Federal Court sets out how it says the attacker got in, and it is the most detailed public account of the breach. Everything below is drawn from it and is the regulator's allegation, not a court finding.

The path in started with one person's browser. It worked because of two things that weren't in place: a second factor on the VPN, and someone reading the alerts.

## What happened

From the OAIC's [concise statement](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf), filed 19 June 2024 (names of the contractor, malware and some systems are redacted in the public version):

- **Before 7 August 2022.** An IT Service Desk Operator, employed full-time by Medibank's third-party IT contractor, saves his Medibank username and password for several accounts to his personal browser profile on his work computer. When he signs into that browser profile on his personal computer, the credentials sync across to it. One of the accounts is an elevated "Admin Account".
- **On or around 7 August.** The credentials are stolen from his personal computer by a threat actor using malware.
- **12 August.** The attacker logs onto Medibank's Microsoft Exchange server and tests the Admin Account credentials.
- **On or around 23 August.** The attacker logs into Medibank's Global Protect VPN for the first time, and, the same day, does something the filing describes only as involving "a type of malicious script commonly used by threat actors" (the specifics are redacted).
- **24–25 August.** Medibank's Endpoint Detection and Response (EDR) software generates alerts on the attacker's activity. They go to a Medibank IT Security Operations email address and are [not appropriately triaged or escalated](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) by Medibank or its service provider.
- **25 August to about 13 October.** The attacker moves through Medibank systems, including a file system ("MPLFiler"), Confluence, and the MARS customer database, and exfiltrates [approximately 520 gigabytes](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf). Further alerts are generated and, again, not triaged or escalated.
- **11 October.** Medibank's Security Operations team triages a high-severity alert for modification of files needed to exploit the "ProxyNotShell" vulnerability, and engages its incident-response partner.
- **16 October.** An analyst notices a series of suspicious volumes of data exfiltrated from the network. Until then, the OAIC says, Medibank was [not aware that customer data had been accessed](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf).
- **19 and 22 October.** A threat actor contacts Medibank with sample files.
- **25 October.** The breach is [notified to the OAIC](https://web.archive.org/web/20261115000328/https://www.oaic.gov.au/news/media-centre/oaic-takes-civil-penalty-action-against-medibank).

## What the engineers believed

The OAIC's filing doesn't describe what Medibank's engineers thought at the time, so this section is about the controls that existed and what they were trusted to do.

Medibank had a security framework on paper: an [enterprise security policy, an access control standard, an audit logging standard](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) and more, listed in the filing's Annexure A. It ran EDR software on endpoints. It had a security operations team and an outsourced provider for first-level alert review. It had an existing digital forensics and incident response partner.

The model these controls imply is defence in depth: if a password leaks, something else stops the attacker; if the attacker gets in, the EDR sees them; if the EDR sees them, someone acts. Each layer assumes the next one is there.

## What was actually going on

### Browser sync carried a work credential home

The first link is mundane, and that's the point. The operator saved Medibank credentials in his personal browser profile on a work machine. Browser sync then copied them to his personal computer, which Medibank didn't manage, and that's where the credentials were stolen by [a variant of malware](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) (the family is redacted).

*Background (the filing redacts the malware's name, so this is general context, not a finding):* stealing saved browser passwords from home computers is what infostealer malware does at scale. It doesn't target a company; it harvests every saved password from every infected machine. A company's credentials end up in that market whenever an employee's personal device holds them. You can't stop people from getting malware at home. You can only make sure that a stolen password, on its own, doesn't get anyone in.

### The VPN let a password alone in

That's where the second link failed. The filing alleges the attacker could log into the Global Protect VPN ["using only the Medibank Credentials"](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) because access [did not require two or more proofs of identity or multi-factor authentication](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf). The VPN was configured so that ["only a device certificate, or a username and password"](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) was required.

Read that "or" carefully. A device certificate is a reasonable factor, because it proves the connection comes from a managed machine. But if a username and password is accepted as an *alternative*, the certificate protects nothing: the attacker just takes the other branch.

```diagram
title: either-or is not two factors
flow: managed laptop -> device certificate -> VPN
flow!: stolen password -> username + password -> VPN
note: allowing either path made the password alone sufficient
```

Among the steps the OAIC says Medibank should have taken is testing whether MFA was enforced on the VPN after any configuration change ["which had the potential to impact the configuration of MFA"](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf), and annual penetration tests of the VPN that check whether MFA is properly configured. The public filing doesn't say whether such a change happened (the relevant annexure is redacted), but (our reading) the recommendation reads like a control that was meant to be there and wasn't verified.

### One admin account reached nearly everything

Once in, the attacker had the operator's Admin Account, which the OAIC says had access to ["most (if not all) of Medibank's systems"](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf), including network drives, management consoles, and remote desktop access to jump boxes used to reach databases. The attacker accessed Confluence, which held information on how the MARS database was structured, and the MARS database itself, which held customer data.

The filing also lists warnings Medibank had received before the breach. A June 2020 Active Directory risk assessment found an excessive number of people with access to Active Directory and that MFA had not been enabled for privileged and non-privileged users, which it called a ["critical" defect](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf). An August 2021 internal audit found MFA not implemented for privileged users accessing particular systems. A July 2022 audit said security event monitoring should be uplifted to include unsuccessful MFA attempts.

### The alerts fired and went to an inbox

The EDR software did its job. On or around 24 and 25 August, right after the attacker's first VPN login on or around 23 August, it [generated various alerts](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) on the attacker's activity. They were sent to a security operations email address. The OAIC alleges they were not appropriately triaged or escalated by Medibank or its provider. More alerts followed during the weeks of exfiltration that ran to about 13 October, with the same result.

What finally triggered a response on 11 October was a high-severity alert about ProxyNotShell exploitation. Even then, it took until 16 October for someone to notice the volumes of data leaving. Among the controls the OAIC says were reasonable is [volumetric alerts](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) for large or abnormal exfiltration from servers that reach sensitive data. 520 GB is a lot of egress to go unremarked.

## How they fixed it

The public filing covers detection, not remediation. It records that Medibank [engaged its incident response partner](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf) on 11 October and that the attacker's access ended around 13 October. It doesn't describe the containment steps, so we won't guess at them.

## What changed afterwards

What's on the record is the regulator's view of what should have been in place. The OAIC's Annexure B lists the measures it alleges were reasonable for a company of Medibank's size, including:

- **MFA for VPN access**, and for access to sensitive data stores once inside the network.
- **Change management** for changes to security controls.
- **Least-privilege and privileged-access review**, removing dormant accounts and excess group memberships.
- **Monitoring of privileged accounts** against a baseline of normal behaviour.
- **First-level triage of all EDR alerts**, documented escalation paths, and regular review of the triage team's work.
- **Volumetric exfiltration alerts.**
- **Contractor assurance:** auditing third-party contractors' compliance with Medibank's security policies, and clear allocation of security responsibilities when they're outsourced.

The case was brought under the Privacy Act, which for the alleged period allowed a penalty of up to [$2,220,000 per contravention](https://web.archive.org/web/20261115000328/https://www.oaic.gov.au/news/media-centre/oaic-takes-civil-penalty-action-against-medibank); the OAIC's primary case is [a separate contravention for each of the approximately 9.7 million individuals](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf), with alternative ways of counting pleaded.

## The rule

Assume every password will leak, because some employee's home computer will get an infostealer. Then make sure no single leaked password is enough: every remote-access path needs a second factor, and an "either certificate or password" policy is one factor. Test that the enforcement is actually on, especially after configuration changes.

The second rule is about detection: an alert nobody triages doesn't detect anything. Medibank's EDR flagged the attacker's activity within days; the OAIC alleges those alerts went to an email address and weren't appropriately triaged or escalated, and the attacker kept going until mid-October. If you outsource first-level triage, check the triage itself, not just that alerts are being sent.

## Sources

- [Australian Information Commissioner v Medibank Private Limited, Concise Statement, Federal Court of Australia VID497/2024, filed 19 June 2024 (PDF, archived from oaic.gov.au)](https://web.archive.org/web/20261118011429/https://www.oaic.gov.au/__data/assets/pdf_file/0025/221974/Australian-Information-Commissioner-v-Medibank-Private-Limited-concise-statement.pdf): the regulator's account of the intrusion path, timeline, alerts, prior audit findings and the measures it alleges were reasonable.
- [OAIC, "OAIC takes civil penalty action against Medibank" (archived)](https://web.archive.org/web/20261115000328/https://www.oaic.gov.au/news/media-centre/oaic-takes-civil-penalty-action-against-medibank): the OAIC's announcement of proceedings, including the 9.7 million figure and notification date.
