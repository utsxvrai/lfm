---
title: "Code Spaces kept its backups in the same AWS account an attacker took over"
dek: "An extortionist with access to Code Spaces' Amazon EC2 control panel answered the company's attempt to lock him out by deleting snapshots, S3 buckets, machine images and instances. The backups and 'offsite' backups were reachable from the same control panel, so they went too, and the code-hosting company shut down."
belief: "Having backups, snapshots and offsite copies meant the data could always be restored. They were all deletable from the one account the attacker controlled."
date: 2014-06-17
published: 2026-12-06
company: Code Spaces
kind: data-loss
topics: [security, backup, auth]
stack: [aws, ec2, ebs, s3, svn, git]
impact: "Most of Code Spaces' data, backups, machine configurations and offsite backups were partially or completely deleted, and the company said it could not operate beyond this point."
detected_by: engineers
rule: "A backup that can be deleted with the same credentials as production won't survive a compromise of those credentials. Keep at least one copy where your everyday admin access can't delete it."
postmortem: http://web.archive.org/web/20140618165208/http://www.codespaces.com/
sources: [http://web.archive.org/web/20140618165208/http://www.codespaces.com/, https://www.theregister.com/2014/06/18/code_spaces_destroyed/]
---

# Code Spaces kept its backups in the same AWS account an attacker took over

On Tuesday 17 June 2014, Code Spaces, a hosted Subversion and Git service, came under what it called a [well orchestrated DDOS](http://web.archive.org/web/20140618165208/http://www.codespaces.com/). DDoS attacks weren't unusual for it: the company said they [happen quite often](http://web.archive.org/web/20140618165208/http://www.codespaces.com/) and were normally handled without customers noticing. This time, it wrote, [the DDOS was just the start](http://web.archive.org/web/20140618165208/http://www.codespaces.com/).

By the next day, Code Spaces' homepage had become a farewell letter. An attacker had deleted [all EBS snapshots, S3 buckets, all AMI's, some EBS instances and several machine instances](http://web.archive.org/web/20140618165208/http://www.codespaces.com/). The company's summary: [most of our data, backups, machine configurations and offsite backups were either partially or completely deleted](http://web.archive.org/web/20140618165208/http://www.codespaces.com/). And then: [Code Spaces will not be able to operate beyond this point](http://web.archive.org/web/20140618165208/http://www.codespaces.com/).

There was no hardware failure and no bug. The attacker used the company's own cloud control panel to delete its data, and the backups were within reach of the same panel.

**About the source.** Everything here comes from Code Spaces' own statement, posted on its homepage and captured by the Internet Archive on 18 June 2014, plus [The Register's report](https://www.theregister.com/2014/06/18/code_spaces_destroyed/) on it. The company promised to [elaborate on more](http://web.archive.org/web/20140618165208/http://www.codespaces.com/) once customers were looked after. We could not find a more detailed account, so how the attacker got in remains unknown.

## What happened

From the [Code Spaces statement](http://web.archive.org/web/20140618165208/http://www.codespaces.com/):

1. **17 June.** A DDoS hits Code Spaces' servers.
2. Code Spaces discovers that an unknown person has [gained access to our Amazon EC2 control panel](http://web.archive.org/web/20140618165208/http://www.codespaces.com/) and left messages asking to be contacted at a Hotmail address.
3. Code Spaces makes contact. The person tries to extort [a large fee](http://web.archive.org/web/20140618165208/http://www.codespaces.com/) to stop the DDoS.
4. Code Spaces investigates and finds that [no machine access had been achieved](http://web.archive.org/web/20140618165208/http://www.codespaces.com/), because the intruder didn't have its private keys. The attacker controlled the cloud account but couldn't log in to the servers.
5. Code Spaces changes passwords to regain control of the panel. The intruder [had already created a number of backup logins](http://web.archive.org/web/20140618165208/http://www.codespaces.com/), and when he sees the recovery attempt, he starts randomly deleting resources.
6. Code Spaces eventually gets its access back, but by then snapshots, buckets, images, volumes and instances are gone.
7. The events [took place over a 12 hour period](http://web.archive.org/web/20140618165208/http://www.codespaces.com/).

The damage, as listed by the company:

- SVN repositories at `[ACCOUNT].codespaces.com/svn/...` were deleted from live storage, along with all backups and snapshots.
- SVN repositories at `svn.codespaces.com/[ACCOUNT]/...` and all Git repositories were still available for export, but all their backups and snapshots were deleted.
- All machines were deleted except some old SVN nodes and one Git node.
- [All EBS volumes containing database files have been deleted as have all snapshots and backups](http://web.archive.org/web/20140618165208/http://www.codespaces.com/).

## What the engineers believed

The statement doesn't spell out a belief, but the architecture implies one: **we have backups, snapshots and offsite copies, so the data is safe.**

Most teams think about backups this way. Snapshots protect against a bad deploy or corruption, a second copy protects against losing a volume, an offsite copy protects against losing a region. Each of those failures happens below the control plane. None of them involves someone with administrative access to the account deciding to delete everything.

A second belief shows in the response: **if someone gets into the panel, we change the passwords and they're out.** That works against someone who only has your password. It doesn't work against someone who has had time to create their own credentials.

## What was actually going on

### The control panel could delete everything

*Background, general to AWS:* EC2 instances, EBS volumes, EBS snapshots, AMIs and S3 buckets are all managed through the same account and APIs. Anyone with sufficiently broad permissions in that account, through the console or the API, can delete any of them. A snapshot of a volume lives in the same account as the volume. An S3 bucket used as an "offsite" backup is offsite in the sense that it is a different service, but it is not outside the account.

That is the core of the incident. Code Spaces' production data and its recovery copies had a single owner, its AWS account, so one set of credentials could reach both. The attacker never needed the company's private keys: deleting a server's disk through the API is as final as wiping it from inside.

```diagram
title: one account, one blast radius
flow: attacker -> EC2 control panel -> delete instances
flow!: same panel -> delete snapshots + S3 -> no backups left
note: the backups shared credentials with what they protected
```

The statement says the attacker deleted [randomly](http://web.archive.org/web/20140618165208/http://www.codespaces.com/), which may explain the uneven damage: some repository layouts were still available for export and others weren't. What none of them kept was a backup.

### Changing the password started the deletions

The attacker had planned for being locked out. Before Code Spaces tried, he had already [created a number of backup logins to the panel](http://web.archive.org/web/20140618165208/http://www.codespaces.com/). The statement doesn't say what kind of logins, whether additional users or access keys. Either way, changing the main password left the extra credentials working.

The attempt to regain control also showed the attacker he was being shut out, and that is when the deleting started. Code Spaces' first move was its last chance, and it alerted the attacker before it removed his access. This is our reading of the sequence the company describes, not something it says itself: when you respond to an account takeover, the attacker sees what you do, and a partial lockout invites retaliation. Revoking every credential at once, or getting the provider to freeze the account, is safer than resetting one password and seeing what happens.

### What isn't known

Code Spaces didn't say how the attacker got into the EC2 control panel. The statement says only that the company had [no reason to think](http://web.archive.org/web/20140618165208/http://www.codespaces.com/) it was a current or former employee. Whether it was a phished password, a leaked access key, a reused credential, or whether multi-factor authentication was in use, the sources don't say, and we won't guess.

## How it ended

There was no fix. The company concluded that the cost of the incident so far and of refunding customers would put it [in a irreversible position both financially and in terms of on going credibility](http://web.archive.org/web/20140618165208/http://www.codespaces.com/), and that it had [no alternative but to cease trading](http://web.archive.org/web/20140618165208/http://www.codespaces.com/). What remained was helping customers export whatever survived, via support email, while the homepage warned of [massive demand on our support capacity](http://web.archive.org/web/20140618165208/http://www.codespaces.com/).

The Register noted this came [in recent weeks](https://www.theregister.com/2014/06/18/code_spaces_destroyed/) after DDoS extortion attacks on Evernote and Feedly. The difference was that Code Spaces' attacker had the cloud account as well as a botnet.

## What it teaches

These lessons are our own reading of the incident, not recommendations from Code Spaces:

- **Separate the backup's blast radius.** Copy backups to a different account, or a different provider, that production credentials cannot write to or delete from. Make the copies immutable or append-only where the platform supports it.
- **Protect the root and admin identities.** Use strong, unique credentials with multi-factor authentication for anything that can delete infrastructure, and keep day-to-day credentials scoped so they can't.
- **Know every credential in the account.** When responding to a takeover, list all users and access keys and revoke them together. Rotating one password while the attacker holds other credentials gives him a warning.
- **Assume extortion includes destruction.** Code Spaces had handled DDoS attacks often before. This time the account access was the real threat.

## The rule

A backup counts as one only if it survives the failure you're worried about. Code Spaces' backups were built for failures like losing a disk or an instance, but not the loss of the account, which is the failure an attacker causes. Ask of every backup: who can delete this, and with which credentials? If the answer includes the credentials that run production, keep a copy somewhere they can't reach.

## Sources

- [Code Spaces, "Code Spaces: Is Down!", statement on the codespaces.com homepage, captured 18 June 2014 (Internet Archive)](http://web.archive.org/web/20140618165208/http://www.codespaces.com/): the company's own account of the DDoS, the control-panel takeover, the deletions, the data status and the decision to cease trading.
- [Neil McAllister, The Register, "Code Spaces goes titsup FOREVER after attacker NUKES its Amazon-hosted data", 18 June 2014](https://www.theregister.com/2014/06/18/code_spaces_destroyed/): press report on the shutdown, with context on the DDoS extortion attacks on Evernote and Feedly.
