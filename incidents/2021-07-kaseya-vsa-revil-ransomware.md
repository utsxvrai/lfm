---
title: "Kaseya VSA: ransomware pushed to managed PCs through the tool that managed them"
dek: "Attackers chained zero-day flaws in on-premises Kaseya VSA servers, including an unauthenticated credential leak that Dutch researchers had already reported, to get past authentication. Then they used VSA's own job to push software to every managed machine, and pushed ransomware. Fewer than 60 Kaseya customers were hit directly, and through them fewer than 1,500 businesses."
belief: "Kaseya's customers trusted VSA to push updates to every PC they managed. Attackers used that same push to deliver ransomware."
date: 2021-07-02
published: 2026-12-06
company: Kaseya
kind: security-breach
topics: [security, supply-chain, auth]
stack: [kaseya-vsa, iis, asp, rmm, revil]
impact: "Fewer than 60 Kaseya customers, all running VSA on-premises, were directly compromised, and fewer than 1,500 downstream businesses were affected; Kaseya shut down its VSA SaaS service and told every on-premises customer to turn off their servers."
detected_by: customers
rule: "A tool that can run code on every machine you manage is your most valuable target; keep its management plane off the open internet and treat its authentication bugs as emergencies, not routine patches."
postmortem: https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689
sources: [https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689, https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details, https://csirt.divd.nl/cases/DIVD-2021-00011/, https://csirt.divd.nl/cves/CVE-2021-30116/, https://csirt.divd.nl/2021/07/07/Kaseya-Limited-Disclosure/, https://www.cisa.gov/news-events/alerts/2021/07/02/kaseya-vsa-supply-chain-ransomware-attack]
---

# Kaseya VSA: ransomware pushed to managed PCs through the tool that managed them

On the afternoon of Friday 2 July 2021, Kaseya sent its customers an urgent message: they were experiencing a potential attack against VSA, [limited to a small number of on-premise customers only as of 2:00 PM EDT](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689), and every customer should IMMEDIATELY shut down their VSA server. The reason it gave was short: ["one of the first things the attacker does is shutoff administrative access to the VSA."](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689)

VSA is remote monitoring and management (RMM) software. Managed service providers (MSPs), the outside IT firms that run computers for small businesses, use it to patch, script and install software on all their clients' machines from one console. That same reach was what the attackers used. Kaseya later said the attackers exploited zero-day vulnerabilities to [bypass authentication and run arbitrary command execution](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details), and then used ["the standard VSA product functionality to deploy ransomware to endpoints."](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details)

CISA published an alert the same day calling it a [supply-chain ransomware attack](https://www.cisa.gov/news-events/alerts/2021/07/02/kaseya-vsa-supply-chain-ransomware-attack) and told organisations to follow Kaseya's guidance to shut VSA servers down. Kaseya's count settled at [fewer than 60 Kaseya customers](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689) directly compromised, all on-premises, and because many were MSPs, [fewer than 1,500 downstream businesses](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689).

## What happened

From Kaseya's [running advisory](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689), DIVD's [case timeline](https://csirt.divd.nl/cases/DIVD-2021-00011/) and Kaseya's [technical overview](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details):

- **Early April 2021.** A researcher at the Dutch Institute for Vulnerability Disclosure (DIVD) finds multiple vulnerabilities in VSA. DIVD informs Kaseya on [6 April](https://csirt.divd.nl/cases/DIVD-2021-00011/) under coordinated disclosure: seven CVEs, including a credentials leak, SQL injection, remote code execution and a 2FA bypass.
- **April–May.** Kaseya ships patches fixing [CVE-2021-30118 (RCE) on 10 April, and CVE-2021-30117 (SQLi), -30121 and -30201 on 8 May](https://csirt.divd.nl/cases/DIVD-2021-00011/).
- **4 June.** DIVD hands Kaseya a list of internet-facing VSA hosts it has identified.
- **26 June.** Kaseya releases 9.5.7 on its SaaS platform, [fixing CVE-2021-30116 and CVE-2021-30119](https://csirt.divd.nl/cases/DIVD-2021-00011/). On-premises servers don't have that fix yet.
- **Friday 2 July, around mid-day US time.** Kaseya [receives reports from customers](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details). It shuts down its SaaS servers as a precaution and tells on-premises customers, by email, in-product notice and phone, to shut theirs down. DIVD starts scanning for internet-reachable VSA servers and notifying their owners.
- **3 July.** Kaseya releases a [compromise detection tool](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details); [over 2,000 customers](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689) download it.
- **6–10 July.** The SaaS relaunch slips while Kaseya adds security layers; an issue found during the SaaS deployment blocks the first attempt.
- **Sunday 11 July, 4 PM EDT.** The [on-premises patch ships](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689) and SaaS restoration begins. Kaseya later reports 100% of SaaS customers live as of 3:30 AM US EDT.
- **21 July.** Kaseya [obtains a decryptor](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689) from a third party. It later states it did not pay a ransom, directly or indirectly.

## What the engineers believed

There were two sets of engineers here, and each relied on something reasonable.

**The MSPs** ran VSA on their own servers, reachable from the internet, because that's how an RMM works: agents on thousands of client PCs, at many different businesses, phone home to it. They trusted VSA's login, and its 2FA, to keep the console for the managed PCs closed to strangers.

**Kaseya** was in the middle of a disclosure process that, by DIVD's account, was going well. DIVD later wrote that Kaseya's response had been ["on point and timely"](https://csirt.divd.nl/2021/07/07/Kaseya-Limited-Disclosure/), with two patches already shipped, and its timeline shows a third fix, 9.5.7, out on SaaS by 26 June. The belief behind coordinated disclosure is that the vendor fixes and ships the bugs before anyone else finds them, as long as researchers keep the details quiet.

## What was actually going on

### An agent installer that handed out credentials

DIVD's write-up of [CVE-2021-30116](https://csirt.divd.nl/cves/CVE-2021-30116/), which it says was exploited in the wild in July 2021, describes the core flaw. On-premises VSA offers a public download page, by default at `/dl.asp`, where clients can download the agent installer. When you install the Windows agent, it writes a file called `KaseyaD.ini` that contains an `Agent_Guid` and an `AgentPassword`.

Those agent credentials can be sent back to `dl.asp`, as a GET request, to log in. The response is a `sessionId` cookie, and that cookie works ["for services not intended for use by agents"](https://csirt.divd.nl/cves/CVE-2021-30116/). In DIVD's words, from `dl.asp` "enough information can be obtained to give an attacker a sessionId that can be used to execute further (semi-authenticated) attacks against the system."

So the barrier to entry was: download the public installer, install it somewhere you control, read a config file, and log in as an agent. Agents are supposed to be the least trusted thing in the system, and the bug let agent credentials reach services that weren't meant for agents.

DIVD stated later that [one of the two vulnerabilities used in the attack](https://csirt.divd.nl/2021/07/07/Kaseya-Limited-Disclosure/) was one it had previously disclosed to Kaseya. Kaseya had fixed it on its SaaS platform on 26 June. On 2 July, on-premises customers still had no patch for it.

### What the logs show

Kaseya published the request sequence from a compromised server's IIS logs, all made with `curl/7.69.1`: [`POST /dl.asp`, `GET /done.asp`, `POST /cgi-bin/KUpload.dll`, `GET /done.asp`, `POST /cgi-bin/KUpload.dll`, `POST /userFilterTableRpt.asp`](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details).

The first request hits `dl.asp`, the page DIVD's CVE-2021-30116 write-up describes as the way to obtain a session. Kaseya doesn't say in that document what each later request did, and DIVD says [two vulnerabilities were used in the attack](https://csirt.divd.nl/2021/07/07/Kaseya-Limited-Disclosure/), only one of them its own. Neither source maps the remaining requests to a specific bug, so we won't guess at the rest of the chain from file names.

### The payload went out through VSA's normal deployment

Once the attackers were past authentication and could run commands, they didn't need to break into the PCs that VSA managed. VSA's job is to run things on them. Kaseya's [technical overview](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details) lists the files used to deploy the encryptor on endpoints: `cert.exe` (a legitimate copy of Windows' `certutil.exe` with a random string appended), `agent.crt` (encoded malicious content), `agent.exe` (the decoded contents of `agent.crt`) and `mpsvc.dll`, the ransomware payload.

Kaseya also said there was [no evidence its VSA codebase had been maliciously modified](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details). So, on Kaseya's account, this wasn't a poisoned update: the product's normal deployment functionality was used, by the wrong person.

```diagram
title: one server, many businesses
flow: public dl.asp -> agent creds -> session cookie
flow!: auth bypass -> VSA deploy feature -> ransomware on PCs
note: one compromised MSP server fans out to every client it manages
```

### Why the blast radius had that shape

That's why the numbers multiply. A compromised VSA server isn't one victim; it's every business that MSP manages. Fewer than 60 Kaseya customers turned into fewer than 1,500 downstream businesses.

It's also why Kaseya told everyone to switch off, including customers who hadn't been touched. With the root cause not yet confirmed, any internet-facing VSA server was a possible next victim, and the attacker's first move was to lock out the admins. Kaseya shut down its SaaS too, as a precaution, to protect its [more than 36,000 customers](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689); it later found no evidence that any SaaS customer was compromised.

## How they fixed it

Containment was turning the product off. On-premises servers stayed down until a patch shipped on 11 July. Kaseya's restart instructions for on-premises customers came as a runbook and a hardening guide, including changes to the [IIS rewrite tool](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689) so customers could control access with their own firewalls, and a tool to clear queued procedures before restarting VSA. That last step matters (our reading; Kaseya doesn't explain it): a server that comes back up and runs every job queued while it was down could run a job the attacker left behind.

For SaaS, Kaseya added ["an additional layer of security"](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689) that changed the underlying IP addresses of its VSA servers, pointing customers to Cloudflare's published IP ranges for the new addresses, and said the new measures "greatly reduces the attack surface of Kaseya VSA overall." Kaseya met with the FBI and CISA about hardening requirements before restoring service.

## What changed afterwards

- **Patched and fronted.** VSA 9.5.7 and later patches closed the reported CVEs; subsequent releases included a security enhancement to the Edge Service [to protect against HTTP spoofing](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689).
- **Full disclosure.** DIVD published full technical details on [4 April 2022](https://csirt.divd.nl/cases/DIVD-2021-00011/).
- **Decryption.** Kaseya distributed a decryptor to affected customers with help from Emsisoft, after obtaining it on 21 July.

## The rule

An RMM server, a CI system, a configuration-management master, anything that can run code on a fleet, is worth more to an attacker than any machine it manages. Keep its control plane off the open internet, put strong authentication in front of it that doesn't rely only on the product's own login code, and assume that agent credentials will leak, so they must never be worth more than an agent.

On disclosure (interpretation, from DIVD's timeline): fixing the SaaS fleet first is sensible, but every day an on-premises fix lags is a day the bug is known, at least to the vendor and researcher, and live on customer servers. For an authentication bypass in a tool with that much reach, even a short gap was enough.

## Sources

- [Kaseya, "Important Notice July 2nd, 2021" (running incident advisory)](https://helpdesk.kaseya.com/hc/en-gb/articles/4403440684689): Kaseya's official advisory, updated from 2 July through August 2021; timeline, impact counts, shutdown instructions, patch and decryptor updates.
- [Kaseya, "Incident Overview & Technical Details"](https://helpdesk.kaseya.com/hc/en-gb/articles/4403584098961-Incident-Overview-Technical-Details): Kaseya's technical summary with the IIS request sequence, endpoint artefacts and IOCs.
- [DIVD CSIRT, case DIVD-2021-00011 "Kaseya VSA Disclosure"](https://csirt.divd.nl/cases/DIVD-2021-00011/): disclosure timeline and list of reported CVEs and patch dates.
- [DIVD CSIRT, CVE-2021-30116 "Unauthenticated credential leak and business logic flaw in Kaseya VSA <= v9.5.6"](https://csirt.divd.nl/cves/CVE-2021-30116/): technical description of the `dl.asp` / `KaseyaD.ini` authentication flaw.
- [DIVD CSIRT, "Kaseya VSA Limited Disclosure", 7 July 2021](https://csirt.divd.nl/2021/07/07/Kaseya-Limited-Disclosure/): DIVD's account of the disclosure and its statement that one exploited vulnerability was one it had reported.
- [CISA, "Kaseya VSA Supply-Chain Ransomware Attack", 2 July 2021](https://www.cisa.gov/news-events/alerts/2021/07/02/kaseya-vsa-supply-chain-ransomware-attack): US government alert.
