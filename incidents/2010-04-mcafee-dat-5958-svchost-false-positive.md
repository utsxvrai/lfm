---
title: "McAfee's antivirus update quarantined Windows' own svchost.exe"
dek: "DAT 5958 flagged svchost.exe, a core Windows process, as the W32/Wecorl.a virus. On Windows XP SP3 machines it quarantined the file, and they rebooted in a loop without networking, so the same update channel couldn't push the fix. McAfee later said a recent change to its QA environment let the bad file through."
belief: "McAfee's signature update passed QA, so it was assumed safe to push to every machine. McAfee later said a recent change to its QA environment had let the faulty file through."
date: 2010-04-21
published: 2026-12-06
company: McAfee
kind: bug
topics: [deploy, software-bug, automation]
stack: [mcafee-virusscan, windows-xp, epolicy-orchestrator]
impact: "Windows XP SP3 machines that received DAT 5958 quarantined svchost.exe and fell into reboot loops or lost network access; affected systems had to be repaired locally."
detected_by: customers
rule: "Anything you push automatically to every machine needs a test that runs on what those machines actually are. And never ship an update that can cut off the channel you'd use to roll it back."
postmortem: https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/
sources: [https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/, https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/, https://isc.sans.edu/diary/8656, https://learn.microsoft.com/en-us/archive/blogs/nickmac/mcafee-false-positive-detection-of-w32wecorl-a-when-using-5958-dat-file, https://www.cisa.gov/news-events/alerts/2010/04/21/mcafee-dat-5958-issues]
---

# McAfee's antivirus update quarantined Windows' own svchost.exe

On Wednesday 21 April 2010, McAfee released virus definition file 5958 at [2.00 PM GMT+1 (6am Pacific Time)](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/). It contained a new detection for a threat McAfee's researchers had just found. On Windows XP Service Pack 3, the detection matched something else: `svchost.exe`, the Windows process that hosts many of the operating system's own services.

McAfee's software did what antivirus does with a virus. It reported that `C:\WINDOWS\system32\svchost.exe` [contains the W32/Wecorl.a Virus](https://isc.sans.edu/diary/8656) and quarantined it. Without `svchost.exe`, the machine fell apart. Microsoft described machines shutting down [with a DCOM error](https://learn.microsoft.com/en-us/archive/blogs/nickmac/mcafee-false-positive-detection-of-w32wecorl-a-when-using-5958-dat-file), sometimes with a blue screen. The SANS Internet Storm Center reported affected systems would [enter a reboot loop and lose all network access](https://isc.sans.edu/diary/8656).

That last detail is what made this so painful. The fix travelled over the network, and the broken machines no longer had a network.

## What happened

- **[In the 24 hours](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/) before McAfee's first statement.** McAfee researchers identify a new threat that attacks critical Windows executables, and create a detection and removal for it. McAfee says the remediation [passed our quality testing](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/).
- **21 April, 6 AM PT.** DAT 5958 is released and starts reaching customers through automatic updates.
- **Same day.** Reports pile up. SANS publishes a diary saying DAT 5958 is [causing widespread problems with Windows XP SP3](https://isc.sans.edu/diary/8656). US-CERT issues an alert that the update is [incorrectly identifying the valid system file](https://www.cisa.gov/news-events/alerts/2010/04/21/mcafee-dat-5958-issues) as malicious.
- **Within hours.** McAfee removes the faulty update [from all McAfee download servers](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/) and releases DAT 5959.
- **22 April, about 1 AM PT.** McAfee publishes a [SuperDAT Remediation Tool](https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/) that suppresses the false detection with an EXTRA.DAT file and restores `svchost.exe` from quarantine.
- **22 April.** In [a follow-up post](https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/), McAfee's Barry McPherson, EVP of worldwide technical support, explains how the file got past QA.

## What the engineers believed

The belief was the ordinary one behind every signature update: it had passed QA, so it was safe to ship automatically to everyone. McAfee's first statement on the day says exactly that, that the remediation [passed our quality testing](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/) before release.

Signature updates are also treated differently from software releases. *Background:* they're data, not code. They ship often and reach machines automatically because a stale signature is a security risk. Nobody wants a slow, staged rollout for a file that's supposed to stop a live threat.

## What was actually going on

### A test environment that no longer matched production

McPherson's follow-up answered the question everyone was asking, ["how the faulty DAT made it past our quality assurance checks"](https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/):

> "We recently made a change to our QA environment that resulted in a faulty DAT making its way out of our test environment and onto customer systems."

He doesn't describe the change. But the symptoms narrow it down: Microsoft said the issue [appears to only occur on Windows XP SP3 clients](https://learn.microsoft.com/en-us/archive/blogs/nickmac/mcafee-false-positive-detection-of-w32wecorl-a-when-using-5958-dat-file) (SANS had [individual reports of other versions of Windows](https://isc.sans.edu/diary/8656) in particular configurations), and McAfee's own statement said the error caused [moderate to significant issues on systems running Windows XP Service Pack 3](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/). *Interpretation:* a QA run that included XP SP3 with the scanning features customers used would have quarantined `svchost.exe` on the test machine. The QA run passed, so whatever the change was, the tested configuration no longer represented a large group of real customer machines.

### Why matching a system file is catastrophic

*Background:* on Windows XP, `svchost.exe` is a generic host process. Many Windows services run inside instances of it, including those that networking and remote procedure calls depend on. Quarantine it and those services can't start.

The new detection targeted a threat that, McAfee said, [attacks critical Windows system executables](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/). A signature built to catch malware that hides in or near system binaries is, by design, looking very close to legitimate system binaries. A tiny mistake moves it from "malware that resembles svchost" to "svchost".

McAfee's statement adds a configuration detail. Corporate users were less affected if they kept a VirusScan Enterprise feature called ["Scan Processes on Enable"](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/) disabled, as it is by default, though a later scan could still hit them. So whether a given machine broke depended on OS version, service pack and scan settings, which is also why a test matrix missing one combination could miss the whole problem.

### Push distribution made it fast; broken networking made it sticky

In enterprises, McAfee's ePolicy Orchestrator (ePO) server pushes DAT files across the fleet. SANS noted ePO [appears to have led to a faster spread](https://isc.sans.edu/diary/8656) of the bad file, and that it ["can not be used to undo this bad signature because affected system will lose network connectivity"](https://isc.sans.edu/diary/8656).

That is the trap. The same channel that delivered the bad update in minutes could not deliver the fix, because the update had broken the machine's ability to receive anything. Repairs moved to the slowest possible channel, a person at each machine.

```diagram
title: why the fix couldn't follow the bug
flow: DAT 5958 pushed -> svchost quarantined -> reboot loop, no network
flow!: fixed DAT 5959 -> ePO push -> can't reach broken PCs
note: the update broke the channel needed to undo it
```

## How they fixed it

McAfee pulled DAT 5958 and shipped DAT 5959 [within a few hours](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/). US-CERT told users to make sure they had [DAT 5959 or greater](https://www.cisa.gov/news-events/alerts/2010/04/21/mcafee-dat-5958-issues) before running scans.

For machines already broken, McAfee released an EXTRA.DAT, described by SANS as [a patch to just fix the bad signature](https://isc.sans.edu/diary/8656), and the SuperDAT Remediation Tool. Administrators shared workarounds: boot into safe mode, copy EXTRA.DAT into McAfee's engine folder, restore `svchost.exe`. SANS warned the fix [has to be applied locally at the workstation](https://isc.sans.edu/diary/8656), though one reader described recovering machines remotely with a Group Policy startup script, as long as `svchost.exe` had not been deleted or moved.

## What changed afterwards

From [McPherson's update](https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/):

- **Extra QA for system files.** McAfee was ["implementing additional QA protocols for any releases that directly impact critical system files"](https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/).
- **A whitelist check.** It planned to add capabilities to its cloud-based Artemis system that would guard against false positives ["by leveraging an expansive whitelist of critical system files"](https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/).

The second is a different kind of safety net: instead of trying to prove each new signature is correct, check it against a list of files that must never be flagged.

## The rule

McAfee's QA passed because it tested the wrong thing, not because it skipped testing. A change to the test environment quietly took it away from what customers ran. If you ship automatically to a fleet, your test environment is part of the release pipeline and needs the same change control as the code.

Two more lessons, as interpretation. First, "it's only data" doesn't make an update safe. A signature file, a feature flag or a config file runs with the same power as code on every machine it reaches. Second, before you push anything that can touch networking, booting or the update agent itself, ask how you'd undo it if the target machines went dark. If the only answer is "visit each one", stage the rollout and add a must-never-match list for the things that keep the machine reachable.

## Sources

- [Barry McPherson, "McAfee Response To Current False Positive Issue", McAfee Blog Central, 21–22 April 2010 (Internet Archive copy)](https://web.archive.org/web/20101227014517/http://siblog.mcafee.com/support/mcafee-response-on-current-false-positive-issue/): McAfee's first statement with release time, affected systems, the "Scan Processes on Enable" detail, DAT 5959 and the remediation tool.
- [Barry McPherson, "An Update on False Positive Remediation", McAfee Blog Central, April 2010 (Internet Archive copy)](https://web.archive.org/web/20110119111359/http://siblog.mcafee.com/support/an-update-on-false-positive-remediation/): McAfee's explanation that a change to its QA environment let the faulty DAT through, and its follow-up actions.
- [SANS Internet Storm Center, "McAfee DAT 5958 Update Issues", 21 April 2010](https://isc.sans.edu/diary/8656): field reports of reboot loops, loss of networking, ePO spreading the file, and recovery procedures.
- [Microsoft, "McAfee false positive detection of w32/wecorl.a when using 5958 DAT file"](https://learn.microsoft.com/en-us/archive/blogs/nickmac/mcafee-false-positive-detection-of-w32wecorl-a-when-using-5958-dat-file): Microsoft support blog describing the DCOM shutdowns and XP SP3 scope.
- [US-CERT (CISA), "McAfee DAT 5958 Issues", 21 April 2010](https://www.cisa.gov/news-events/alerts/2010/04/21/mcafee-dat-5958-issues): US-CERT alert on the false positive and recommended mitigation.
