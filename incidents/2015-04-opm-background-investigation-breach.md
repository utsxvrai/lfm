---
title: "OPM evicted one intruder and missed the second, who took 21.5 million security clearance files"
dek: "In 2014 the US Office of Personnel Management watched a hacker for two months and then expelled them in a planned 'Big Bang'. Another intruder had logged in weeks earlier with a contractor's stolen credential, and over the following year stole background investigation files, personnel records and fingerprints. A password with no second factor was enough to get in."
belief: "OPM thought the May 2014 cleanup removed the attacker. A second one, using a contractor's credential and no second factor, was already inside and stayed for nearly a year."
date: 2015-04-15
published: 2026-12-06
company: US Office of Personnel Management
kind: security-breach
topics: [security, data-leak, auth, monitoring]
stack: [windows, active-directory, plugx, mainframe]
impact: "Attackers exfiltrated personnel files of 4.2 million current and former government employees and background investigation information on 21.5 million individuals, plus fingerprint data of 5.6 million; 22.1 million people in total."
detected_by: engineers
rule: "When you evict one intruder, assume there is another you haven't found. And require a second factor on every remote login, contractors included, before you need it."
postmortem: https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf
sources: [https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf, https://oversight.house.gov/report/opm-data-breach-government-jeopardized-national-security-generation/, https://oversight.house.gov/wp-content/uploads/2016/09/Timeline-of-Key-Events-.pdf]
---

# OPM evicted one intruder and missed the second, who took 21.5 million security clearance files

On [April 15, 2015](https://oversight.house.gov/wp-content/uploads/2016/09/Timeline-of-Key-Events-.pdf), after a contractor on its IT security team raised an alert, the US Office of Personnel Management (OPM) told the government's computer emergency team, US-CERT, about suspicious network traffic to a domain called `opmsecurity.org`. The domain looked official but wasn't. It had been registered a year earlier to "Steve Rogers", Captain America's alter ego, and the attackers had been using it for command and control.

By the time OPM understood what was behind that traffic, the data was already gone. A House Oversight Committee investigation later found that attackers had exfiltrated the [personnel files of 4.2 million former and current government employees and security clearance background investigation information on 21.5 million individuals](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), plus [fingerprint data of 5.6 million](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). Allowing for overlap, [22.1 million](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf) people were affected.

The background investigation files were the worst loss. Anyone applying for a US security clearance fills in Standard Form 86, which asks for [employment history and home addresses for the past ten years](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), relatives' names and addresses, finances, and whether the applicant has had mental health treatment, used illegal drugs, abused alcohol or had gambling debts. The form is designed to surface anything that could be used to pressure someone, so it is also exactly what a foreign intelligence service would want. The committee concluded the damage [will harm counterintelligence efforts for at least a generation to come](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf).

This post follows the September 2016 [majority staff report](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf) of the House Committee on Oversight and Government Reform, a document based on transcribed interviews, OPM and US-CERT documents and hearings, and its published [timeline](https://oversight.house.gov/wp-content/uploads/2016/09/Timeline-of-Key-Events-.pdf). The report's naming is useful: it calls the first intruder **Hacker X1** and the second **Hacker X2**.

## What happened

From the committee's [timeline](https://oversight.house.gov/wp-content/uploads/2016/09/Timeline-of-Key-Events-.pdf) and [report](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf):

- **July 2012.** First known adversarial access to OPM's network, based on malware found in 2015.
- **November–December 2013.** First evidence of activity by both attackers.
- **20 March 2014.** US-CERT tells OPM a third party has reported data exfiltration from its network (Hacker X1). OPM chooses to watch the attacker to learn more.
- **25 April 2014.** `opmsecurity.org` is registered to "Steve Rogers".
- **7 May 2014.** Hacker X2, posing as an employee of background-investigation contractor KeyPoint, logs into OPM with that contractor's OPM credential and installs PlugX malware as a backdoor.
- **27 May 2014.** The "Big Bang": OPM shuts down compromised systems to expel Hacker X1. Hacker X2 is not found.
- **June 2014.** Hacker X2 runs a remote desktop session to sensitive servers supporting background investigations, and gets its first known access to OPM's mainframe.
- **July–August 2014.** Background investigation data is exfiltrated.
- **December 2014.** Having moved to the Department of the Interior data center that hosts OPM personnel records, the attacker exfiltrates those records.
- **26 March 2015.** Fingerprint data appears to be exfiltrated on or around this date.
- **15 April 2015.** OPM notifies US-CERT about traffic to `opmsecurity.org`.
- **4 June 2015.** OPM announces that personnel records of 4.2 million people were compromised.
- **9 July 2015.** OPM announces that background investigation data of over 20 million people was compromised.

## What OPM believed

OPM's belief in May 2014 was that **it had the attacker under observation and that the Big Bang would remove them.**

Watching an intruder before evicting them is a legitimate technique: you learn what they want, how they move and what tools they use, so you can remove all of their access at once. OPM monitored Hacker X1 [over a two-month period](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). When Hacker X1 got [dangerously close to the security clearance background information](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), including loading a key logger on several database administrators' workstations, OPM and DHS carried out the eviction. The report says [the agency was confident](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf) that it had eliminated Hacker X1's foothold.

That confidence assumed OPM was watching *the* attacker. It was watching *an* attacker.

## What was actually going on

### Two intruders with the same target

Hacker X2 had logged in on 7 May, [while OPM was monitoring and removing another attacker](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). Because of [gaps in OPM's IT security posture](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), Hacker X2 was not detected and remained after the Big Bang. The Big Bang removed the attacker OPM had been watching, and Hacker X2 was then the only one left.

The committee concluded the two were [likely connected, possibly coordinated](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf): they [shared the same target, conducted their attacks in a similarly sophisticated manner, and struck with similar timing](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). (The [timeline](https://oversight.house.gov/wp-content/uploads/2016/09/Timeline-of-Key-Events-.pdf) puts the first evidence of each in November and December 2013.) Hacker X1 had also stolen [manuals and other sensitive materials](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf) about OPM's systems, which the report calls a roadmap to the IT environment and which it says [likely aided Hacker X2](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf).

```diagram
title: the eviction that missed one
flow: Hacker X1 watched -> Big Bang May 27 -> X1 removed
flow!: Hacker X2 in May 7 -> not detected -> exfil Jul-Aug 2014
note: OPM's monitoring was focused on the attacker it already knew about
```

### A contractor's password was enough

The entry point was ordinary. OPM's Director of IT Security Operations told the committee that [a KeyPoint user credential [was] utilized for [the] initial vector infection](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), and that because the user wasn't an administrator, the attacker used [tactics in order to gain domain administrator credentials](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf).

A stolen password only works if the password is all that's needed. OMB had long required federal agencies to use multi-factor authentication, mainly the PIV smart card, for network logons. At the end of fiscal 2014, OPM was listed among agencies with the [weakest authentication profile[s]](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), with [only having one percent of user accounts requiring personal identity verification (PIV) cards](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). DHS testified that OPM's rollout of two-factor authentication for remote logons in early 2015 would have [precluded continued access by the intruder into the OPM network](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). By then, the background files had been gone for months.

### Limited visibility

The report says repeatedly that OPM couldn't see well inside its own network. The exact details of how and when the attackers got in and stayed [are not entirely clear](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), and the committee attributes that to [sloppy cyber hygiene and inadequate security technologies that left OPM with reduced visibility into the traffic on its systems](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). The report also cites a [failure to adequately log network activity](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), and our reading is that this is why OPM couldn't tell a second actor was present or later reconstruct exactly what it did.

Some key systems were also running without a security assessment or a valid Authority to Operate, the federal sign-off that a system's security has been reviewed. The Inspector General called the growing number of such systems [alarming](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf) in 2014, and had warned [since at least 2005](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf) that OPM's data was vulnerable.

### The tools that found it were available earlier

When OPM went looking in April 2015, the evidence turned up fast. OPM deployed an endpoint product, CylanceProtect, to [over 2,000 devices](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf) in alert mode, and an engineer said it [lit up like a Christmas tree](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf). OPM had run a product evaluation in June 2014, and its Director of IT Security Operations had recommended deploying the preventive tool after the 2014 intrusion. The report says the agency [did not choose to deploy a preventative technology until after the agency was severely compromised](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), and blames [internal politics and bureaucracy, and misplaced priorities](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf).

### How it was finally caught

Hacker X2 was not found by an alert on the data theft. It was found because a contractor noticed traffic to a domain that impersonated OPM's own name. The [last beaconing](https://oversight.house.gov/wp-content/uploads/2016/09/Timeline-of-Key-Events-.pdf) to `opmsecurity.org` had been in March 2015, a month before anyone looked.

## Response and aftermath

From April 2015, OPM ran incident response with US-CERT, Cylance and another contractor, CyTech, found malware across its environment, and determined in April and May that personnel records and then background investigation data had been taken. It disclosed the two breaches on 4 June and 9 July 2015.

Much of the committee's report covers what followed: that OPM had [failed to proactively announce the 2014 breach](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf), that it described the two incidents as unconnected, and that the then-CIO gave what the committee called false and misleading testimony. Its conclusion: the failure to implement basic cyber hygiene [despite years of warnings from the Inspector General, represents a failure of culture and leadership, not technology](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf).

## The rule

Finding one intruder doesn't tell you there's only one. When you discover a serious, targeted attacker, especially one going after your most valuable data, assume others with the same goal are already inside and look for them before declaring the incident over: new credentials, new remote sessions, new outbound destinations since the attack started. And don't wait for an incident to require a second factor. OPM's attacker needed only a contractor's username and password. The two-factor requirement had existed for years, and DHS testified that two-factor for remote logons would have precluded the intruder's continued access.

## Sources

- [US House Committee on Oversight and Government Reform, majority staff report, "The OPM Data Breach: How the Government Jeopardized Our National Security for More than a Generation", 7 September 2016 (PDF)](https://oversight.house.gov/wp-content/uploads/2016/09/The-OPM-Data-Breach-How-the-Government-Jeopardized-Our-National-Security-for-More-than-a-Generation.pdf): the committee's year-long investigation of both intrusions, the response and OPM's security record.
- [House Oversight Committee, report landing page](https://oversight.house.gov/report/opm-data-breach-government-jeopardized-national-security-generation/): the report's publication page with the associated documents.
- [House Oversight Committee, "Timeline of Key Events [short version]" (PDF)](https://oversight.house.gov/wp-content/uploads/2016/09/Timeline-of-Key-Events-.pdf): the condensed timeline from July 2012 to July 2015.
