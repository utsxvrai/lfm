---
title: "An unpatched Jenkins and one forwarded SSH agent gave an attacker root on Matrix.org"
dek: "An attacker got into Matrix.org's public Jenkins through a known RCE, then planted a trap on a build machine that hijacked any SSH agent forwarded through it. One developer login was enough to push the attacker's key to root accounts across the network."
belief: "The Matrix.org team believed forwarding SSH agents to their own servers was safe. A compromised build box used one forwarded agent to put the attacker's key on most of their servers' root accounts."
date: 2019-04-11
published: 2026-12-06
company: Matrix.org
kind: security-breach
topics: [security, auth, data-leak]
stack: [jenkins, ssh, debian, cloudflare-dns]
impact: "An attacker had root on much of the legacy Matrix.org production network, accessed the production database including password hashes, and reached release signing keys; every Matrix.org access token was revoked and the Riot/Android app had to be republished from scratch."
detected_by: third-party
rule: "Never forward your SSH agent to a server; anything running there can use your keys for as long as you're logged in. Use jump hosts, and patch anything you expose to the internet on a schedule, not when you notice an advisory."
postmortem: https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/
sources: [https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/]
---

# An unpatched Jenkins and one forwarded SSH agent gave an attacker root on Matrix.org

On 11 April 2019, the team behind Matrix, the open protocol for decentralised chat, removed an attacker [who had gained superuser access to much of our production network](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). The network ran the Matrix.org homeserver, the oldest and biggest server on the Matrix network, along with its websites, bridges, CI and release infrastructure.

Users of the Matrix.org server were logged out everywhere: since the production database had been accessed, the team [had no choice but drop all access_tokens](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/) and advised everyone to change their passwords. The next morning the attacker defaced the website. Weeks later, the team was still restoring services.

The team is clear that the Matrix protocol was not the problem. The servers were compromised [via a Jenkins vulnerability and bad ops practices](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). Its postmortem is one of the most candid of its kind, and the core mechanism, SSH agent forwarding, is something many backend engineers use every day.

## What happened

From the [Matrix.org postmortem](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/).

- **13 March 2019.** The attacker compromises Matrix.org's public Jenkins through a remote code execution vulnerability, CVE-2019-1003000.
- **After that.** They compromise a Jenkins build slave, an old Mac Pro used for mobile CI, which is reachable from the internet over SSH on a high port. They add their SSH key and set a trap.
- **4 April, 12:32 GMT.** A Riot devops team member SSHes into the build slave with their SSH agent forwarded. The trap fires, and the majority of the attacker's keys are inserted on other hosts.
- **4 to 6 April.** Most of the attacker's access to hosts happens in this window: exploring, targeted exfiltration, and installing backdoors.
- **5 April.** Two more hosts are compromised the same way through another developer's forwarded agent.
- **End of 9 April.** A security researcher tells the team their Jenkins is outdated.
- **10 April.** The team updates Jenkins, investigates, and finds an unrecognised key in `/root/.ssh/authorized_keys2`. The same key is on 19 hosts.
- **About 2 am, 11 April.** First eviction: SSH locked down, keys removed, traffic blocked. A full rebuild starts that morning.
- **1 am, 12 April.** The core matrix.org server is back up on new infrastructure.
- **About 7 am, 12 April.** The website is defaced: the attacker repoints matrix.org DNS through Cloudflare.

## What the engineers believed

The postmortem explains how the infrastructure got where it was. In August 2017 the project had to leave its previous datacenter at short notice. With no dedicated ops staff, developers spun up plain Debian machines and moved services across [as simply as we could](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). That meant no VPN, just SSH over the internet; configs checked into a private git repo; and default Debian SSH settings, which allowed root login and agent forwarding.

The team believed these were temporary and would be fixed once they had ops people. When an ops specialist was hired in March 2018, they were directed to build new infrastructure for other projects instead. The postmortem calls the result [a good example of the normalisation of deviance](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/).

Two specific beliefs mattered most:

1. **A public Jenkins was an acceptable, managed risk.** Running it publicly was deliberate, for transparency to contributors, and the plan was to keep watch for security alerts. But Jenkins was on [version 2.117](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/) with ad hoc plugin updates, and the advisory was missed, partly because most CI had moved to other services.
2. **Forwarding your SSH agent to your own servers is safe.** Several people doing ops work had `Host *.matrix.org ForwardAgent: yes` in their SSH configs, reasoning, as the postmortem puts it, ["well, what can we trust if not our own servers?"](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/)

## What was actually going on

### How SSH agent forwarding works

Your SSH private key lives in an agent on your laptop. When you SSH into a server with forwarding on (`ssh -A`, or `ForwardAgent yes`), the server gets a socket connected back to your agent. Programs on that server can ask your agent to sign authentication challenges, which is how you can then SSH onward from that server, or `git pull` over SSH, without copying your key there.

The key never leaves your laptop. But that is less comforting than it sounds. The postmortem: [your private SSH keys end up available for use by the server for as long as you are logged into it, letting the server impersonate you](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). Anyone with root on that server, or running as your user there, can use that socket. They don't need your key; they just need you connected.

### The trap

On the compromised build slave, the attacker placed a trap that [waited for any user to SSH into the jenkins user](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/), then used any forwarded agent to add the attacker's SSH key to `root` on as many other hosts as possible.

On 4 April a devops engineer logged into that box to do some admin, with their agent forwarded for convenience. The trap used their agent to log into the other servers as them, and since their key had root access broadly, it wrote the attacker's key into root's authorized keys on remote hosts. One login accounted for [the majority of the malicious keys](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/).

```diagram
title: how one login spread the attacker's key
flow: dev laptop agent -> ssh -A to build box -> forwarded socket
flow!: trap on build box -> uses dev's agent -> ssh root@every host -> adds attacker key
note: the private key never left the laptop, and it didn't need to
```

### Why nobody noticed for days

The attacker's key went into `/root/.ssh/authorized_keys2`, a file the postmortem describes as [a legacy location from back when OpenSSH transitioned from SSH1->SSH2](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). The postmortem calls it an obscure file, and nothing was monitoring SSH keys. The team says [if we'd had sufficient monitoring of the SSH configuration, the breach could have been caught instantly](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/).

### What they got

Once in, the attacker found a lot lying around. The internal configuration git repo [was cloned on most accounts on most servers](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/), full of unencrypted secrets such as database passwords and API keys. The production database had been accessed, and password hashes, salted with [4096 rounds of bcrypt](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/), had likely been exfiltrated. The signing keys for the Synapse and Riot Debian repositories and for Riot/Android on Google Play were on compromised hosts. The team found no evidence of large-scale data exfiltration, or of tampering with source code or distributed packages.

### The second hit: a key rotated on the wrong account

During the rebuild the team rotated every secret, including the Cloudflare API key used to automate DNS. They logged in as their admin account in Cloudflare and clicked "Change API Key". But that button changed [your personal one, rather than the admin one](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). The admin key the attacker held still worked, and they used it to point matrix.org at a defacement page. It took a few hours to notice, because monitoring and paging weren't back yet.

## How they fixed it

The team evicted the attacker, then treated everything as untrusted: [the only responsible course of action when an attacker has acquired root is to salt the earth and start over afresh](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). They rotated all secrets, isolated all old hosts, including ones that seemed clean, and redeployed onto new hosts. They revoked all access tokens. For the defacement, they logged in directly as the admin user, rotated the right key and fixed DNS.

Because Google gives no way to recover from a compromised Play signing key, the team republished Riot/Android as a new app and [lost all our ratings, reviews and download counts](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/).

## What changed afterwards

From the [postmortem](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/):

- **No agent forwarding.** Use `ssh -J` to jump through hosts, deploy keys for server-side git, and HTTPS for public repos.
- **No SSH from the internet.** VPN plus bastion hosts, least-privilege keys, no root login, per-device keys and 2FA for SSH.
- **Keys managed centrally.** Users can no longer manage their own `authorized_keys`. All keys come from Ansible under `/etc/ssh/authorized_keys/`, and changes are monitored.
- **Secrets in vaults.** All configuration moves to Ansible, with secrets encrypted in Ansible vaults rather than a cloned git repo.
- **Patching on a schedule.** A formal regular process for security updates, plus vulnerability scans of production. Jenkins replaced by Buildkite.
- **Air-gapped releases.** Signing keys live only on a dedicated, normally offline release machine.

## The rule

SSH agent forwarding turns every server you log into into a place that can act as you. "Only forward to trusted hosts" fails the moment one of those hosts is compromised, and you can't tell from your terminal. The Matrix team's conclusion is blunt: [SSH agent forwarding is incredibly unsafe, and in general you should never use it](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/). Use `ProxyJump` instead.

The second rule is about "temporary" infrastructure (the postmortem's own lesson): it only gets fixed if someone owns the fix and someone else checks it. And a third, from the defacement: after a breach, verify that each rotated credential is actually dead by trying it, rather than trusting the button you clicked.

## Sources

- [Matrix.org, "Post-mortem and remediations for Apr 11 security incident", 8 May 2019](https://matrix.org/blog/2019/05/08/post-mortem-and-remediations-for-apr-11-security-incident/): the Matrix.org team's full postmortem, including the infrastructure history, attack timeline, SSH agent forwarding mechanism, the Cloudflare key mistake and the remediation plan.
