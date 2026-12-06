---
title: "Ashley Madison's VPN asked for three secrets that added up to one factor, and the shared one was on Google Drive"
dek: "Attackers logged into Avid Life Media's VPN with an employee's credentials and a passphrase shared by every VPN user, stayed for months, deleted logs, and published data from about 36 million Ashley Madison accounts. Canada's and Australia's privacy regulators found its safeguards had been adopted without due consideration of the risks and without documented security policies."
belief: "A VPN needing a username, password and shared passphrase seemed strong enough to protect a site built on discretion. All three were things an attacker could learn, and the passphrase was on Google Drive."
date: 2015-07-12
published: 2026-12-06
company: Ashley Madison
kind: security-breach
topics: [security, data-leak, auth, monitoring]
stack: [vpn, ssh, bcrypt]
impact: "The attackers published database files with details from approximately 36 million Ashley Madison user accounts, plus ALM emails, source code and business documents, on 18 and 20 August 2015."
detected_by: engineers
rule: "Count authentication factors by type, not by how many fields the login form has. Anything sensitive needs a second factor that isn't knowledge, and secrets don't belong in shared drives, emails or plain-text files."
postmortem: https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/
sources: [https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/]
---

# Ashley Madison's VPN asked for three secrets that added up to one factor, and the shared one was on Google Drive

On [12 July 2015](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), IT staff at Avid Life Media (ALM), the Toronto company behind the affair-dating site Ashley Madison, noticed unusual behaviour in their database management system. The next day, a notice appeared on computers used by customer service staff. It was signed "The Impact Team", said ALM had been hacked, and demanded that Ashley Madison and another ALM site, Established Men, shut down. Otherwise, the stolen data would be published.

ALM didn't shut down. On [18 and 20 August 2015](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) the attackers posted a large number of files online: Ashley Madison database files with [details from approximately 36 million user accounts](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), plus ALM's emails, source code and business documents. Regulators later received reports of [extortion attempts](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) against people in the dump, threatening to tell their families or employers unless they paid.

For most breaches, the harm is fraud. Here, merely being on the list was the harm. The site's front page had promised a ["100% discreet service"](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) and displayed a "trusted security award" badge. The [joint investigation](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) by the Privacy Commissioner of Canada (OPC) and the Australian Information Commissioner (OAIC), published in August 2016, examined what was actually behind that promise.

## What happened

From the [regulators' report](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/):

- **At least several months before July 2015.** An attacker gets in using an employee's valid account credentials, through the VPN, via a proxy that makes the traffic appear to come from a Toronto IP address.
- **Over the following months.** The attacker compromises more accounts and systems, maps the network, escalates to administrator access, and exfiltrates user data, deleting log files along the way.
- **12 July 2015.** ALM IT staff detect unusual database activity and take immediate steps to cut off access, including temporarily shutting down the VPN server.
- **13 July.** The Impact Team's notice appears on customer service computers. ALM hires a cybersecurity consultant.
- **19 July.** The Impact Team publishes notices online announcing the attack and repeating its ultimatum. (The report's summary gives [15 July](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) for the public announcement; its detailed account says 19 July.)
- **20 July.** ALM confirms the breach in a press release and reports it to the OPC.
- **18 and 20 August.** The data is published.

## What ALM believed

ALM believed its network was protected. It gave the regulators a list of real safeguards: production servers in a [cage](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) requiring a biometric scan, access card, photo ID and combination lock; network segmentation and firewalls; encrypted web traffic; encrypted storage of users' real names, addresses and purchase information, with access monitored; and passwords [hashed using the BCrypt algorithm](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), apart from some legacy ones. It had a bug bounty and code review. It said that although its security policies weren't written down, [undocumented policies did exist, and were well understood and implemented](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) by the relevant employees.

The specific belief that mattered was about remote access. To connect to ALM's VPN, a user needed [a username, a password, a 'shared secret' (a common passphrase used by all VPN users to access a particular network segment), the VPN group name, and the IP address of ALM's VPN server](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). That is a lot of things to know, and it looked like a hard door to open.

## What was actually going on

### More secrets isn't more factors

The regulators' central technical point is basic but often misunderstood. Authentication factors come in three types: [something you know](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) (a password), something you are (a fingerprint), and something you have (a hardware token or phone). Multi-factor authentication means requiring two or more *different types*.

Every item ALM's VPN asked for was something you know. The report puts it plainly: although users needed several pieces of information, these [provided only a single factor of authentication](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). Knowledge factors have one weakness in common: they can be copied. Anyone who has read them can use them, from anywhere, without the owner noticing. Five copied secrets are no stronger than one if they can all be copied from the same places.

Our point, not the regulators': the "shared secret" is a particularly weak kind of knowledge factor. It is the same for every VPN user, so it can't identify anyone, every employee who has ever had VPN access knows it, and it is rarely rotated because rotating it means telling everyone.

### Where the secrets were

The secrets could be copied from the same places. After the breach, ALM found that the VPN shared secret was [available on the ALM Google drive](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), so that anyone with access to any employee's drive could have found it. The regulators also found [storage of passwords as plain, clearly identifiable text in emails and text files](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/); [encryption keys](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) stored in plain text on ALM systems, which put the encrypted data at risk; and a server with [an SSH key that was not password protected](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), which would let an attacker connect to other servers.

This explains how one employee login became administrator access. Once inside, an attacker finds credentials everywhere: in emails, in text files, on servers. The encryption ALM applied to its most sensitive data is only as strong as the protection on the key, and the key was stored in plain text where an intruder could find it.

```diagram
title: how one login became admin access
flow: employee creds -> VPN + shared secret -> corporate network
flow!: plaintext passwords -> unprotected SSH key -> admin, logs deleted
note: every step used a secret stored where an intruder could read it
```

### Nobody was watching for intruders

ALM had monitoring, but aimed elsewhere. Its systems watched for [system performance issues and unusual employee requests for decryption of sensitive user data](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), the insider threat. It had [not implemented an intrusion detection system or prevention system](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), had no security information and event management (SIEM) system, and no data loss prevention monitoring. VPN logins were [tracked and reviewed on a weekly basis](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), but unusual login behaviour wasn't well monitored.

The attacker took advantage of exactly that. It used a Toronto IP address so logins looked local, and worked [over a long period of time in a manner that minimized unusual activity or patterns in the ALM VPN logs](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). Once it was an administrator, it deleted logs. ALM's consultant later found [other instances of unauthorized access](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) using valid credentials in the weeks before the breach was discovered, which nobody had noticed at the time. Because of the deleted logs, ALM [has been unable to fully determine the path the attacker took](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/).

### No framework behind the controls

The regulators' overall finding was less about any single control and more about the absence of a system for choosing them. ALM had [no documented information security policies or practices for managing network permissions](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), no documented risk management framework, and security training that had reached only [approximately 25% of staff](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). Its safeguards [appeared to have been adopted without due consideration of the risks faced](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). ALM had a biometric lock on its server cage and protected remote access with a passphrase stored on a shared drive. It also had [no documented risk management framework](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) guiding which safeguards fit which risks, which may be why nobody compared those two decisions.

### Data that should have been deleted

The report also found that the breach exposed data that shouldn't have existed. Ashley Madison offered a free "basic deactivation", after which the profile was [retained indefinitely](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), and a "full delete" that cost Canadian users [C$19](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). Even after a paid full delete, data was kept [for a further 12 months](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/), and because of an error, photos from deleted accounts had been moved to a folder for disposal but never actually deleted. The attackers may have accessed them. ALM's own figures showed that of users who reactivated, [99.9%](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) did so within 29 days, so the indefinite retention mostly held data on people who were never coming back.

ALM also didn't verify email addresses at sign-up, so the dump contained addresses of people who had never used the site. ALM's breach notification email had to warn that receiving it [may not mean that you in fact ever were a visitor](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/).

## Response and aftermath

ALM shut down the VPN server on the day of discovery, hired a consultant, set up phone and email lines for users, and sent takedown notices to sites hosting the leaked data. It notified users by email, including [1.03 million in Canada, and 0.67 million in Australia](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). In October 2015 it hired a Chief Information Security Officer reporting to the CEO, and brought in Deloitte to rebuild its security framework.

The regulators found that ALM contravened Canada's PIPEDA and Australia's Privacy Act, both through the lack of a framework and through the specific weaknesses: [single factor authentication and poor key and password management practices](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/). ALM agreed to a compliance agreement in Canada and an enforceable undertaking in Australia, including a comprehensive security review [by 31 December 2016](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/) and a documented, implemented security framework by 31 May 2017. After the breach it told the regulators it was not currently charging for full deletion.

## The rule

Count authentication factors by type. A password plus a shared passphrase plus a group name is still one factor, because all of it can be written down, copied and reused without the owner noticing. Remote access to a network holding sensitive data needs something the attacker can't copy from a document, such as a hardware key or a device-bound token. Then look for every place a secret is stored in plain text: shared drives, emails, unencrypted key files, SSH keys without passphrases. Each one is a way to escalate from the first login. Finally, delete data you don't need. Data you've already deleted can't be leaked.

## Sources

- [Office of the Privacy Commissioner of Canada and Office of the Australian Information Commissioner, "PIPEDA Report of Findings #2016-005: Joint investigation of Ashley Madison", August 2016](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2016/pipeda-2016-005/): the regulators' joint report, covering the breach timeline, ALM's safeguards and their gaps, data retention, email verification and the agreed remediation.
