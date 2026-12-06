---
title: "Azure renewed its storage certificates in time and still let them expire"
dek: "The new SSL certificates for Windows Azure Storage were ready six weeks early. They sat in a release nobody had flagged as urgent, the alerting system went quiet because it thought the job was done, and HTTPS to blobs, tables and queues failed in every region at once."
belief: "The certificate had been renewed and the alerts had stopped, so the job was done. The new certificate was sitting in an unshipped build when the old one expired everywhere at once."
date: 2013-02-22
published: 2026-12-06
company: Microsoft
kind: outage
topics: [certificate, deploy, monitoring, human-error]
stack: [windows-azure, azure-storage, ssl, fabric-controller]
impact: "HTTPS access to Windows Azure Storage blobs, tables and queues failed in all regions from 12:29 PM PST on 22 February 2013 until availability was restored worldwide at 00:09 AM PST on 23 February."
detected_by: alert
rule: "Monitor certificate expiry on the live endpoint, not in the store you renewed it in. A renewed certificate that hasn't been deployed is still an expiring certificate."
postmortem: http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx
sources: [http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx, https://devblogs.microsoft.com/bharry/bad-day/]
---

# Azure renewed its storage certificates in time and still let them expire

At [12:29 PM PST on Friday 22 February 2013](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx), every customer talking to Windows Azure Storage over HTTPS started getting their connections rejected. Blobs, tables and queues all failed, and they failed in [all regions](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) at the same moment. Plain HTTP kept working the whole time.

Availability was not restored worldwide until [00:09 AM PST on 23 February](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx). Services built on Azure Storage went down with it. Microsoft's own Team Foundation Service, which keeps source code, Git repos and work-item attachments in Azure Storage and reads them over HTTPS, was [mostly down for approximately 9 hours](https://devblogs.microsoft.com/bharry/bad-day/), according to Brian Harry, who ran it.

The cause was an expired SSL certificate, which sounds like the most avoidable failure in operations. The interesting part is that Microsoft *had* renewed it, six weeks early, through an automated system built to stop exactly this. The postmortem explains how that still wasn't enough.

## What happened

All times PST, from Microsoft's [postmortem](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx).

- **Months before.** Azure's internal certificate service, the Secret Store, warns the storage team that its three wildcard certificates are approaching expiry.
- **7 January 2013.** The storage team updates the three certificates in the Secret Store and includes them in a future release of the storage service. The release is not flagged as containing certificate updates.
- **The following weeks.** Releases flagged as higher priority go out first. The one carrying the new certificates waits.
- **22 February, 12:29:53 PM.** `*.blob.core.windows.net` expires. `*.queue.core.windows.net` follows at 12:31:22 and `*.table.core.windows.net` at 12:32:52.
- **12:44 PM.** Normal monitoring detects the incident and the expired certificates are diagnosed as the cause.
- **1:15 PM.** The issue is triaged and several work streams are set up.
- **6:22 PM.** A process that updates the certificate directly on storage nodes is developed and tested.
- **7:20 PM.** It is applied to storage nodes in the US West data center, where service is restored at 8:50 PM.
- **10:45 PM.** The rollout reaches all storage nodes globally and HTTPS is back for the majority of customers.
- **23 February, 00:09 AM.** After more monitoring and validation, the Azure dashboard goes green.
- **23 February, 7:59 PM.** A full, normal redeployment of the storage service with the new certificates, started at 11:00 PM the night before, completes.

## What the engineers believed

The belief was a reasonable one: **certificate renewal is automated, and the alerts will keep nagging until it's done.**

Azure had built real machinery for this. The Secret Store [scans the certificates it manages every week](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) and starts alerting the owning team [180 days in advance](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx). The team refreshes the certificate, puts it in a new build, and updates it in the Secret Store's database. The postmortem says this process [regularly happens hundreds of times per month](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) across Azure services. The system also keeps humans away from the secrets themselves, for compliance and security reasons.

The storage team followed the process. The alert arrived, they renewed all three certificates on 7 January, more than six weeks before the first one expired, and the alerts stopped. From inside the process, the work looked finished.

## What was actually going on

### "Renewed" and "deployed" are two different states

Azure Storage certificates live in three places. They [originate from the Secret Store, are stored locally on each storage node, and are deployed by the Fabric Controller](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx), Azure's provisioning and deployment layer. A new certificate reaches the nodes only when a new build of the storage service is rolled out.

So renewal had two steps. Step one, update the Secret Store, was done in January. Step two, ship the build containing the certificate, depended on release scheduling. The team [failed to flag the storage service release](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) as one that included certificate updates. Without the flag, the release had no deadline attached to it, and it was [delayed behind updates flagged as higher priority](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx).

### The alert watched the wrong copy

The alerting looked at the Secret Store, and the Secret Store held a fresh certificate. In Microsoft's words, [because the certificate had already been updated in the Secret Store, no additional alerts were presented to the team](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx), and the postmortem calls that "a gap in our alerting system."

The monitor measured whether a new certificate existed, which is a proxy. The thing that mattered was the certificate customers' TLS clients were actually being handed by `myaccount.blob.core.windows.net`, and nothing was checking that.

```diagram
title: what the alert saw vs what customers saw
flow: Secret Store -> new cert (Jan 7) -> alerts stop
flow!: storage nodes -> old cert -> expires Feb 22
note: the build that would carry the new cert to the nodes was still queued
```

### One certificate, every region, three minutes

The blast radius came from a design choice. Each storage type used [a unique SSL certificate](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx), and [the certificates for blobs, tables and queues were the same for all regions and stamps](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx). They had also been issued close together, so they expired within about three minutes of each other. Microsoft says it directly: because the certificates were shared across regions and temporally close, [they were a single point of failure for the storage system](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx).

Azure ran storage as [multiple physical deployments per region](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx), called stamps. Our reading, not the postmortem's: that kind of separation helps against hardware and software faults, but a shared certificate expiry date bypasses it, because time passes at the same rate everywhere.

### Why the fix took ten hours

The incident was detected through normal monitoring at 12:44, about fifteen minutes after the first expiry, and the expired certificates were diagnosed as the cause. The rest of the outage came from deployment. The normal path to change a certificate is a new build that the Fabric Controller rolls out by walking update domains, a process designed for zero customer impact that takes [many hours](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) for a global service.

The faster option was to put the new certificate onto each node directly, but the Fabric Controller works against that. It drives every node toward a "goal state" defined by the service definition, which includes the [thumbprints of certificates](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx). A node changed by hand no longer matches its goal state, and the controller [tries to return a node to its goal state](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx). The automation built to keep the fleet consistent would also undo an emergency hotfix.

## How they fixed it

Microsoft ran two tracks in parallel.

The fast track was the per-node certificate update. The team worked out the manual steps, then turned them into an automated process that was [developed and tested by 18:22](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx). They deliberately took time to test it: the postmortem says a key learning from a previous outage was [to take the time upfront to test and validate the fix](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx), and several issues were found and fixed during that testing. (The postmortem doesn't say which previous outage it means.) The fix went to US West first, then globally, and was done by 22:45.

The slow track was a complete, normal update of the storage service carrying the new certificates, so every node's goal state would match what was actually on it. That rollout ran from [23:00 on 22 February to 19:59 on 23 February](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) without affecting availability.

During the outage HTTP still worked, and some customers [quickly mitigated](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) by switching to HTTP temporarily, so the team had to avoid breaking HTTP while it repaired HTTPS.

Microsoft gave affected customers a [25% service credit](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) on Storage, Mobile Services, Service Bus, Media Services and Web Sites for the billing period, plus 25% on data transfer.

## What changed afterwards

From the [postmortem](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx):

- **Monitor the endpoint.** Expiry monitoring would cover [not only the Secret Store, but the production endpoints as well](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx).
- **Treat near-expiry as an incident.** Any production certificate with [less than 3 months](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx) to expiry would open an operational incident, tracked like a Service Impacting Event.
- **Automate the flag.** Builds containing certificate updates would be tracked and prioritized automatically, not through a manual flag.
- **A practised emergency path.** Specific mechanisms for critical certificate updates, exercised regularly.
- **Spread expiry out.** Partition certificates [across a service, across regions and across time](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx), so one missed expiry can't cause a worldwide simultaneous failure.

Brian Harry's post from the Team Foundation Service side makes a related point. His team had been hit by an expired certificate years earlier and relied on a manual review of "expiring objects" every few months, and he wrote that even automated checks [might fail](https://devblogs.microsoft.com/bharry/bad-day/), or their alerts might go to an address nobody reads any more.

## The rule

A certificate is renewed when the server presents the new one, not when the new one exists somewhere. Monitor expiry by connecting to your real endpoints the way a client would and reading the certificate you get back. Then make sure a single forgotten date can't take out every region together: stagger expiries, avoid sharing one certificate across independent failure domains, and keep a tested fast path for swapping a certificate that doesn't depend on a normal multi-hour release.

## Sources

- [Mike Neil, "Details of the February 22nd 2013 Windows Azure Storage Disruption", Windows Azure blog (MSDN), 1 March 2013, archived copy](http://web.archive.org/web/20140404094439/http://blogs.msdn.com/b/windowsazure/archive/2013/03/01/details-of-the-february-22nd-2013-windows-azure-storage-disruption.aspx): Microsoft's official root cause analysis, with the certificate expiry times, the Secret Store process, the recovery timeline, service credits and follow-up actions.
- [Brian Harry, "Bad day", Microsoft devblogs, 23 February 2013](https://devblogs.microsoft.com/bharry/bad-day/): the impact on Team Foundation Service and its own approach to expiring credentials.
