---
title: "WannaCry hit the NHS through a patch that had been out for two months"
dek: "Microsoft fixed the SMBv1 flaw in March 2017 and NHS Digital told trusts to apply it. On 12 May a worm that spread over Windows file sharing locked devices at dozens of NHS trusts and hundreds of GP practices, and nobody centrally knew who had patched."
belief: "The NHS believed sending critical patch alerts to trusts was enough. Nobody checked whether they had been applied, and a worm found the gaps in a day."
date: 2017-05-12
published: 2026-12-06
company: NHS
kind: security-breach
topics: [security, networking, monitoring]
stack: [windows, smbv1, windows-xp, windows-7]
impact: "At least 80 of 236 NHS trusts in England were affected, 34 of them infected and locked out of devices, plus 603 primary care and other NHS organisations infected; NHS England identified 6,912 cancelled appointments and estimated 19,494 in total."
rule: "An advisory without a way to verify it was applied is a hope, not a control. Track patch state centrally, and make sure internet-facing and lateral SMB is blocked even where you can't patch."
postmortem: https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/
sources: [https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/, https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf, https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010, https://web.archive.org/web/2017/https://www.malwaretech.com/2017/05/how-to-accidentally-stop-a-global-cyber-attacks.html]
---

# WannaCry hit the NHS through a patch that had been out for two months

On Friday 12 May 2017, ransomware called WannaCry was [released worldwide](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/). It encrypted data on infected computers and demanded payment to unlock it. In England it became, in the words of the National Audit Office, [the largest cyber attack to affect the NHS](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/).

Staff were locked out of the machines they used to read and update patient records. Diagnostic equipment such as MRI scanners was locked or cut off from the network. Five infected acute trusts [had to divert patients to other accident and emergency departments](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf). NHS England identified [6,912 cancelled appointments](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf) and estimated the true total at [around 19,494](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf).

None of this required a sophisticated attacker. The NAO's head called it [a relatively unsophisticated attack that could have been prevented by the NHS following basic IT security best practice](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/). The patch existed. The warnings had been sent. What was missing was any way of knowing whether either had landed.

## What happened

From the [NAO report](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf) unless noted.

- **2014.** The Department of Health and Cabinet Office write to trusts saying it is essential they have ["robust plans" to migrate away from old software](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/) such as Windows XP by April 2015.
- **14 March 2017.** Microsoft publishes [security bulletin MS17-010](https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010), rated Critical, fixing remote code execution in the SMBv1 file-sharing server.
- **17 March and 28 April 2017.** NHS Digital issues CareCERT alerts asking trusts to apply the patch.
- **Friday 12 May, late morning.** The first trusts begin to report problems. At 1:06 pm NHS England's emergency preparedness team gets its first notification.
- **4:00 pm.** NHS England declares a national major incident. At 6:45 pm it is decided that NHS England will lead the response.
- **Evening.** A security researcher registers a domain the malware checks for, which stops WannaCry locking new devices.
- **Sunday 14 May, evening.** [3,486 GP practices (44%)](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf) have applied the necessary patches.
- **Tuesday 16 May.** Only two trusts are still diverting patients away from A&E.
- **Friday 19 May, 5:30 pm.** NHS England stands the incident down.

The count of affected trusts depends on which version of the NAO's material you read. The report web page says [at least 81 out of 236 trusts](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/) were affected and refers to 37 infected trusts. The full report gives [at least 80 out of 236](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf): 34 infected and locked out of devices and 46 not infected but disrupted, and explains that three of the 37 trusts first identified as infected were later recategorised. A further [603 primary care and other NHS organisations](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/) were infected, including 595 GP practices.

## What the engineers believed

The NHS's cyber security model was devolved. The Department of Health had national responsibility, but [devolves responsibility for managing cyber-security to local organisations](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf), meaning trusts, GPs and others. Centrally, NHS Digital provided guidance and alerts. It [cannot mandate a local body to take remedial action](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf), even when it has concerns.

The working assumption was that alerts plus local responsibility produced patched systems. The critical alerts had gone out in March and April. Before 12 May, however, [the Department had no formal mechanism for assessing whether local NHS organisations had complied](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/).

There was a warning sign in the data that did exist. NHS Digital offered voluntary on-site cyber security assessments. By 12 May it had inspected [88 out of 236 trusts and none had passed](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf). Its own review later concluded that advice was mostly followed by organisations that were already mature, while vulnerable trusts were not acting, and that trusts [tended to overestimate their readiness](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf).

## What was actually going on

### A worm, not a phishing email

WannaCry didn't need anyone to open anything. The NAO says it [exploited weaknesses within parts of Microsoft's Windows operating system used to share files within organisations](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf), so it spread automatically in some cases, and organisations with large Windows networks were among the worst affected.

That file-sharing protocol is SMB. Microsoft's bulletin describes the flaw: the most severe vulnerability could [allow remote code execution if an attacker sends specially crafted messages to a Microsoft Server Message Block 1.0 (SMBv1) server](https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010). No login, no user action. A machine that listens on SMB and hasn't been patched can be taken over by any machine that can reach it.

The researcher behind the MalwareTech blog, who later stopped it, watched a sample do exactly this. After encrypting test files it began [connecting out to random IP addresses on port 445 (used by SMB)](https://web.archive.org/web/2017/https://www.malwaretech.com/2017/05/how-to-accidentally-stop-a-global-cyber-attacks.html). Each infected machine became a scanner looking for the next one.

*Interpretation, not from the NAO:* that is why flat internal networks matter so much here. Inside a hospital trust, desktops, servers and medical devices often sit on networks where any machine can reach any other on port 445, because file and printer sharing is how ordinary work gets done. Once one unpatched machine was infected, every other reachable unpatched machine was a target. The NAO also notes the ransomware [spread via the internet, including through the N3 network](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf), the broadband network that connected NHS sites in England.

```diagram
title: how one infection became a trust-wide outage
flow: patch MS17-010 -> SMBv1 closed -> scan finds nothing
flow!: unpatched host -> scans port 445 -> next unpatched host -> devices locked
note: every infected machine became a scanner for the next one
```

### Two kinds of exposure

The NAO is precise about why machines were vulnerable. NHS Digital told it that [all organisations infected by WannaCry shared the same vulnerability](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/): unpatched or unsupported Windows.

1. **Supported but unpatched.** Most infected devices were [unpatched but on the supported Windows 7 operating system](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf). According to the Department, [more than 90% of devices in the NHS](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf) ran Windows 7. These machines could have been protected by the March patch.
2. **Unsupported.** About [5% of the NHS IT estate](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf), including computers and medical equipment, was still on Windows XP, for which Microsoft was no longer releasing patches. Some of it, such as MRI scanners with XP embedded, was managed by equipment vendors, and trusts could not update it themselves. Those devices could only be protected by isolating them from the network.

The NAO adds a point that cuts across both: [whether organisations had patched their systems or not, taking action to manage their firewalls facing the internet would have guarded organisations against infection](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/).

### Why the domain registration stopped it

The researcher found the malware [queried an unregistered domain](https://web.archive.org/web/2017/https://www.malwaretech.com/2017/05/how-to-accidentally-stop-a-global-cyber-attacks.html), and registered it, as he routinely did with malware domains, to track infections. It turned out the code tried to connect to that domain and [if the connection is not successful it ransoms the system, if it is successful the malware exits](https://web.archive.org/web/2017/https://www.malwaretech.com/2017/05/how-to-accidentally-stop-a-global-cyber-attacks.html). He believes it was meant as a sandbox check rather than a deliberate kill switch, but because it used one hardcoded domain, registering it made every new infection exit.

That timing shaped the NHS impact. Of the 34 infected trusts, [29 were in the North and the Midlands and East regions](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf), which NHS England believes were hit earlier in the day, before the kill switch was activated.

### The disruption beyond the infected

Infection was only part of the damage. 46 trusts were not infected but reported disruption, often because they [shut down their email and other systems as a precaution](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf) without central advice, or because they shared systems with an infected trust. The response plan [had not been tested at a local level](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/), and with email down, local staff [shared information through personal mobile devices, including using the encrypted WhatsApp application](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/).

## How they fixed it

The worm was stopped from outside the NHS, by the domain registration. Inside, NHS England focused first on emergency care, then primary care, then remediation. On 12 May NHS Digital and NHS England [put in place a formal mechanism for assessing whether NHS organisations had complied](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf) with CareCERT alerts, asking providers to confirm by midnight that they had patched or remediated. Staff worked through the weekend of 13 and 14 May to stop a fresh wave on Monday. Immediately after the attack, Microsoft issued a patch for Windows XP as well.

No NHS organisation paid the ransom, according to the Department, NHS England and the National Crime Agency. The Department [does not know how much the disruption cost](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/).

## What changed afterwards

From the [NAO report](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf):

- NHS England and NHS Improvement wrote to every major health body asking boards to confirm they had implemented [all 39 CareCERT alerts](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf) issued between March and May 2017 and secured local firewalls.
- In July 2017 the Department told local bodies to move away from, or actively manage, unsupported software by April 2018.
- The lessons identified included the need to ensure organisations implement critical CareCERT alerts, and to develop a response plan with clear local and national roles.

## The rule

Publishing a patch alert is the easy half of patch management. The other half is knowing, per machine, whether it was applied, and acting when it wasn't. The NHS had a voluntary assessment that every inspected trust had failed, and no way to see patch status from the centre. A worm that spreads over SMB tests every machine you forgot about, within hours.

For backend teams (interpretation): the same layers apply to any fleet. Track patch state as data, not as a checklist. Don't expose SMB, or any lateral-movement-friendly protocol, more widely than the work needs. And for systems you can't patch, the answer is isolation, decided in advance, not during the incident.

## Sources

- [National Audit Office, "Investigation: WannaCry cyber attack and the NHS" (report page), 27 October 2017](https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/): the NAO's summary of key findings and the head of the NAO's quote.
- [National Audit Office, "Investigation: WannaCry cyber attack and the NHS", full report (PDF, HC 414)](https://www.nao.org.uk/wp-content/uploads/2017/10/Investigation-WannaCry-cyber-attack-and-the-NHS.pdf): the full investigation with the timeline, impact figures, Windows 7 and XP analysis, and response.
- [Microsoft, "Security Bulletin MS17-010 - Critical", 14 March 2017](https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010): the SMBv1 remote code execution fix that would have protected supported Windows systems.
- [MalwareTech, "How to Accidentally Stop a Global Cyber Attacks", May 2017 (archived)](https://web.archive.org/web/2017/https://www.malwaretech.com/2017/05/how-to-accidentally-stop-a-global-cyber-attacks.html): the researcher's account of finding the port 445 scanning and the domain check that stopped the spread.
