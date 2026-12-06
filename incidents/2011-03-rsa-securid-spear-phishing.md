---
title: "A spreadsheet called '2011 Recruitment plan' led attackers to RSA's SecurID data"
dek: "Attackers sent two small batches of phishing emails to RSA staff. One employee pulled the message out of the junk folder and opened the Excel attachment, which carried a Flash zero-day. From that one PC, the attackers worked their way to servers holding information about SecurID, the two-factor product RSA sells to protect everyone else."
belief: "RSA's perimeter and endpoint defences were thought strong enough for a security company. One opened spreadsheet led to information about its SecurID tokens leaving the building."
date: 2011-03
published: 2026-12-06
company: RSA
kind: security-breach
topics: [security, auth, data-leak]
stack: [securid, adobe-flash, excel, poison-ivy, ftp]
impact: "Information related to RSA's SecurID two-factor authentication products was extracted from RSA's systems."
detected_by: engineers
rule: "Assume someone will open the attachment. What matters is how far one compromised desktop can reach and how quickly you notice it moving."
postmortem: https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/
sources: [https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/, https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm]
---

# A spreadsheet called "2011 Recruitment plan" led attackers to RSA's SecurID data

In March 2011, RSA, the security division of EMC, told its customers it had been breached. In an open letter filed with the SEC on 17 March, executive chairman Art Coviello said "our security systems" had identified ["an extremely sophisticated cyber attack in progress"](https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm), and that the attack had resulted in ["certain information being extracted from RSA's systems"](https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm). Some of it was [specifically related to RSA's SecurID two-factor authentication products](https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm).

SecurID is a token that shows a changing code, used as the second factor in two-factor logins. The breach meant information about that second factor had been taken from the company that makes it.

On [1 April 2011](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/), RSA's Uri Rivner described how the attackers got in. It wasn't an exotic network exploit. It was an email with a spreadsheet attached.

## What happened

From Rivner's ["Anatomy of an Attack"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/) and its appendix, published on RSA's blog:

1. **Reconnaissance.** Rivner says groups running these attacks usually start by gathering public information about specific employees, with social media sites ["always a favorite"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/).
2. **Phishing.** The attacker sent [two different phishing emails over a two-day period](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/), to two small groups of employees who weren't particularly high-profile. The subject line: "2011 Recruitment Plan."
3. **The click.** The email landed in junk mail. One employee [pulled it out of their Junk folder](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/) and opened the attachment, an Excel file named "2011 Recruitment plan.xls".
4. **Exploit.** The spreadsheet contained a zero-day exploit for an Adobe Flash vulnerability, [CVE-2011-0609](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/), which installed a backdoor.
5. **Remote control.** The attacker installed a [Poison Ivy RAT variant](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/) in reverse-connect mode.
6. **Lateral movement.** The attacker harvested credentials from compromised users, including [user, domain admin, and service accounts](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/), escalated privileges, and reached high-value targets, including process experts and server administrators.
7. **Staging and extraction.** The attacker set up staging servers at key aggregation points, copied data from servers of interest onto them, and compressed and encrypted it. Then they used FTP to send [many password protected RAR files](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/) from an RSA file server to an external, compromised machine at a hosting provider, pulled the files from there and deleted them to cover their tracks.
8. **Detection.** RSA's Computer Incident Response Team [detected the attack in progress](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/).

## What the engineers believed

RSA is a security vendor. It had the controls a security vendor would have: perimeter defences, endpoint protection, a security operations team. The implicit belief, common to most large companies then, was that layered perimeter and endpoint security keeps outsiders out, and that the people worth protecting most carefully are the obviously important ones.

Rivner names the problem with that directly. The companies hit by these attacks, he writes, ["deploy any imaginable combination of state-of-the-art perimeter and end-point security controls"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/), and attackers still get in. His explanation is that these attacks are ["first and foremost, a new attack doctrine built to circumvent the existing perimeter and endpoint defenses"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/).

The second belief is about targets. The people who received the phishing email weren't executives or administrators. Rivner: ["you wouldn't consider these users particularly high profile or high value targets"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/). They didn't have to be. They only had to be inside.

## What was actually going on

### Every control in the path was bypassed, not broken

Rivner's point is that APTs [do not "defeat" security products](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/). *Interpretation, applying that to the chain RSA described:*

- **The spam filter worked.** The email went to junk. A person moved it back.
- **The exploit was new.** It was a zero-day, so at the time there was no patch for it. Rivner notes Adobe had since released an emergency patch.
- **The firewall saw outbound traffic.** Poison Ivy in reverse-connect mode pulls commands from the attacker's server instead of listening for connections. As Rivner puts it, this makes it harder to detect because ["the PC reaches out to the command and control rather than the other way around"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/). To a firewall, that looks like an employee's PC browsing out.
- **Data left over FTP.** Encrypted, password-protected archives going to an external host don't reveal their contents to anything inspecting traffic.

Rivner's analogy is a stealth aircraft: it doesn't defeat radar, it [flies below the existing technology](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/).

### The initial PC was not the target

The employee who opened the spreadsheet was a way in, not the goal. Rivner's appendix describes the middle phase as the one that matters: the entry points ["are not strategic enough for the attackers"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/), so they look for users with more access. Here the attacker collected credentials on the compromised machines, including domain admin and service accounts, and used them to get to the people and servers that mattered.

*Interpretation, not from RSA:* in a typical Windows enterprise of the time, administrators logged into many machines, and their credentials could be recovered from any machine they had used. A single compromised desktop could therefore become a domain-wide compromise once an admin had touched it. Service accounts often had broad rights and passwords that never changed. That is the general pattern Rivner describes; he doesn't detail the specific technique used at RSA.

```diagram
title: from one inbox to the file server
flow: phishing email -> junk folder -> opened xls -> Flash 0-day
flow!: Poison Ivy -> harvest admin creds -> staging server -> FTP out
note: the first PC was a foothold; the credentials on it were the path
```

### What was taken, and what RSA said it meant

Neither the open letter nor the blog says exactly what was extracted. The letter says RSA was confident the information ["does not enable a successful direct attack on any of our RSA SecurID customers"](https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm), but that it ["could potentially be used to reduce the effectiveness of a current two-factor authentication implementation as part of a broader attack"](https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm).

Read that the way a security engineer would: someone who also stole a user's password, and had the right information about their token, might no longer need the token. Two-factor authentication is only two factors if both stay secret. RSA said it did not believe customer or employee personal information was compromised.

### Detection was the part that worked

Rivner stresses one thing RSA did well. Many companies he'd spoken to found these intrusions [after months, or didn't detect them at all and learned about it from the government](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/). RSA's incident response team caught this one in progress. Rivner argues this probably forced the attacker to move fast to the noisy extraction stage, though data still left.

## How they fixed it

The open letter says RSA took ["a variety of aggressive measures"](https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm) against the threat, including further hardening its IT infrastructure, began an investigation with the appropriate authorities, and gave SecurID customers immediate steps to strengthen their deployments through its SecurCare Online support system. Rivner published three URLs associated with the attacker so others could correlate the attack with other APTs, and described RSA as making both short-term hardening moves and longer-term changes.

## What changed afterwards

Rivner's post is mostly an argument that the industry needed a new ["defense doctrine"](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/) built on information sharing, deep analytics and advanced threat management, rather than more perimeter. He compares it to banks' response to phishing, which he says took the financial sector [7 years](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/) to build. Coviello's letter commits RSA to sharing its experience with customers, partners and other security vendors.

The details of the response, and what RSA changed internally, are not in these two sources.

## The rule

Someone will always open the attachment. RSA's phishing email went to people chosen because they weren't important, and was opened by one who rescued it from junk mail. Treat a compromised desktop as a certainty, then ask how far it can reach: whether privileged credentials ever land on ordinary machines, whether service accounts are limited, whether a file server can send encrypted archives to the Internet over FTP, and how fast you'd notice.

One more lesson, as interpretation. The value of a second factor depends on secrets held by the vendor as well as the user. If you buy a security product, your threat model includes the vendor's network too.

## Sources

- [Uri Rivner, "Anatomy of an Attack" and "Anatomy of an Attack (Appendix)", Speaking of Security, the RSA blog, 1 April 2011 (Internet Archive copy)](https://web.archive.org/web/20111224013858/http://blogs.rsa.com/rivner/anatomy-of-an-attack/): RSA's own account of the phishing emails, Flash zero-day, Poison Ivy backdoor, lateral movement, staging and FTP exfiltration.
- [Art Coviello, "Open Letter to RSA Customers", Exhibit 99.1 to EMC's Form 8-K, filed 17 March 2011](https://www.sec.gov/Archives/edgar/data/790070/000119312511070159/dex991.htm): RSA's official disclosure that information related to SecurID was extracted, and its assessment of the risk to customers.
