---
title: "Amazon showed the last four card digits, Apple accepted them as proof of identity, and Mat Honan's devices were wiped"
dek: "Two phone-support processes, each reasonable alone, made an exploit chain. Amazon let a caller add a card and then an email to an account, which exposed the last four digits of the real card. AppleCare accepted those digits plus a billing address to issue an iCloud password, and Find My Mac wiped a journalist's laptop."
belief: "Amazon treated the last four card digits as safe to show, and Apple treated them as proof of identity. Each looked reasonable alone; together they let an attacker take over Mat Honan's iCloud account."
date: 2012-08-03
published: 2026-12-06
company: Apple
kind: security-breach
topics: [auth, security, human-error, data-leak]
stack: [icloud, apple-id, find-my-mac, amazon, gmail, twitter]
impact: "Attackers took over Wired reporter Mat Honan's Apple ID, Gmail and Twitter accounts, remotely wiped his iPhone, iPad and MacBook, and deleted his Google account."
detected_by: customers
rule: "A piece of data is only as secret as the least careful system that displays it. Never use a value another company shows openly as an identity check, and require a second factor for any destructive action."
postmortem: https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/
sources: [https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/, https://www.wired.com/2012/08/amazon-changes-policy-wont-add-new-credit-cards-to-accounts-over-the-phone/, https://www.wired.com/2012/08/apple-icloud-password-freeze/]
---

# Amazon showed the last four card digits, Apple accepted them as proof of identity, and Mat Honan's devices were wiped

On Friday 3 August 2012, Wired reporter Mat Honan's iPhone shut off and rebooted to its setup screen. His iCloud password didn't work. When he opened his MacBook, it went grey and asked for a four-digit PIN he had never set. In his words, ["In the space of one hour, my entire digital life was destroyed."](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/)

The attackers wiped his iPhone, iPad and MacBook remotely, deleted his Google account with eight years of email, and used his Twitter account, and [the Gizmodo account linked to it](https://www.wired.com/2012/08/apple-icloud-password-freeze/), to post racist and homophobic messages. Photos of his daughter's first year and a half were on the MacBook and nowhere else.

According to the attackers there was no password cracking. One of them later told Honan: ["didnt guess ur password or use bruteforce."](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/) The attack used two customer-support processes at two companies. Each looked defensible alone, but together they gave a stranger control of his accounts.

This is the victim's own account, written for Wired with reporting help. Apple and Amazon didn't publish postmortems, but Wired reproduced both exploits itself and reported the policy changes that followed.

## What happened

Times are from Apple's tech support records and emails, as Honan [reported them](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/):

- **Earlier.** The attackers want Honan's three-character Twitter handle. Recon: his Twitter links to his website, which shows his Gmail address. Google's account-recovery page shows a partly masked backup address at me.com, which tells them he has an Apple ID. A whois lookup on his domain gives his billing address.
- **Amazon.** A partner of the attacker calls Amazon to get the last four digits of Honan's card (method below).
- **4:33 PM.** Someone calls AppleCare as Honan, says he can't get into his me.com email, and gets a temporary password without answering Honan's security questions.
- **4:50 PM.** A password reset confirmation arrives in his me.com inbox and is immediately moved to the trash. The attackers use it to permanently reset his Apple ID password.
- **4:52 PM.** A Gmail recovery email arrives at me.com. Two minutes later his Google password is changed.
- **5:00, 5:01, 5:05 PM.** Via iCloud's "Find My" service, the iPhone, then the iPad, then the MacBook are remotely wiped. Around the same time the Google account is deleted.
- **5:02 PM.** His Twitter password is reset.
- **5:10 PM.** Honan calls AppleCare.
- **5:12 PM.** The attackers post on his Twitter account taking credit.

## What the companies believed

Neither company explained its reasoning publicly, so this section rests on what their support staff did and said, and on Honan's reading of it.

**Amazon** let a caller add a credit card to an account, or change the account's email, if they could give [the name, email address and mailing address](https://www.wired.com/2012/08/amazon-changes-policy-wont-add-new-credit-cards-to-accounts-over-the-phone/) on file. Once in the account, the website showed the last four digits of every saved card. Honan's reading is that Amazon considered those digits [unimportant enough to display in the clear](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/).

**Apple** support issued a temporary Apple ID password to a caller who gave the account's email address, a billing address, and the last four digits of a card on file. A support rep confirmed to Honan that this was enough: ["That's really all you have to have to verify something with us."](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/) In practice, AppleCare was treating a card's last four digits as something only the account holder would know.

Honan summarises the gap: ["the very four digits that Amazon considers unimportant enough to display in the clear on the web are precisely the same ones that Apple considers secure enough to perform identity verification."](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/)

## What was actually going on

### Step 1: turning public information into Amazon access

The method Honan was given, and that Wired [was able to duplicate twice in minutes](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/):

1. Call Amazon as the account holder and ask to add a credit card. You need only the name, email and billing address. Wired used a fake card number that passed the standard check-digit algorithm.
2. Hang up. Call again and say you've lost access to the account. To prove you're the owner, give the name, billing address and *the card you added on the first call*. Amazon lets you add a new email address.
3. On the website, send a password reset to the new email. You're in, and you can see the last four digits of every card on file.

Step 2 is the flaw. The proof of identity is a value the caller supplied themselves on the earlier call. The first call writes the "secret" and the second call checks it.

### Step 2: turning four digits into an Apple ID

With his email, billing address and the last four digits of his real card, the attacker called AppleCare and got a temporary password. Apple's spokesperson told Wired that Apple requires multiple forms of verification, and that in this case ["our own internal policies were not followed completely."](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/) Honan points out that AppleCare told him twice that weekend that those details were all that was needed, and an Apple employee later told Wired that a rep issuing a temporary password on that basis would have [“absolutely” been in compliance](https://www.wired.com/2012/08/apple-icloud-password-freeze/) with Apple policy. On the following Monday, Wired did the same thing to a different account [and succeeded](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/).

### Step 3: one account unlocks the rest

Everything from here ran through account recovery. Honan's Gmail used the me.com address as its recovery email, so control of the Apple ID meant control of Gmail. Gmail was the email for Twitter. He didn't have Google's two-factor authentication on. He notes that with it, or with a recovery address not tied to Apple, [everything would have stopped](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/) before Apple was involved.

```diagram
title: how the account chain unlocked
flow: public info -> Amazon: add card, add email -> last 4 digits shown
flow!: AppleCare: 4 digits + address -> iCloud password -> Gmail recovery -> Twitter
note: each system's secret was another system's display field
```

### Step 4: a remote wipe that the owner can't stop

The attackers wanted the Twitter handle. Wiping the devices was, in Honan's account, done mainly to [prevent me from regaining access](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/). Find My Mac made that possible. Find My iPhone makes sense for something you might lose, but Honan argues a laptop is more likely to be accessed remotely than lost. When a wipe is started, Find My Mac asks *the person who started it* to create a four-digit PIN that can reverse it. If an attacker starts the wipe, the owner can't enter that PIN. Anyone with the iCloud password had a destructive action with no second factor and no way for the owner to stop it.

## How it was contained

Honan spent [an hour and a half](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/) on the phone with AppleCare that evening, slowed down because the rep was looking at the wrong account, "Mr. Herman". One of the attackers, "Phobia", later contacted him on Twitter. Honan agreed not to press charges, and in return Phobia explained how the hack worked.

## What changed afterwards

The companies changed course within days:

- **Amazon** sent its customer service staff a policy change that [no longer allows people to call in and change account settings](https://www.wired.com/2012/08/amazon-changes-policy-wont-add-new-credit-cards-to-accounts-over-the-phone/), such as credit cards or email addresses. Wired found the change when it couldn't reproduce the exploit.
- **Apple** told support staff to stop processing Apple ID password changes by phone. An Apple employee said the freeze would last [at least 24 hours](https://www.wired.com/2012/08/apple-icloud-password-freeze/). In another call, a rep said phone resets would need the serial number of a device linked to the account. Apple declined to say whether permanent changes were planned.

Honan listed his own mistakes too: no regular MacBook backups, Gmail and iCloud linked to each other, the same email prefix across services, and Find My Mac turned on.

## The rule

A value is only as secret as the least careful system that handles it. The last four digits of a card are printed on receipts and shown in account pages, so they can't serve as proof of identity anywhere. When you choose verification factors for account recovery, check where else that data appears, including at other companies. And never let a caller verify themselves with a value they set on an earlier call.

For anyone building recovery flows (interpretation): recovery is the real login for an account, so it needs at least the protection of the normal login. And destructive actions like remote wipe, account deletion or bulk export should need a fresh second factor, because a single stolen password shouldn't be able to destroy someone's data.

## Sources

- [Mat Honan, "How Apple and Amazon Security Flaws Led to My Epic Hacking", Wired, 6 August 2012](https://www.wired.com/2012/08/apple-amazon-mat-honan-hacking/): the victim's first-person account, with the timeline from Apple's support records, the attacker's explanation, Wired's reproduction of both exploits and Apple's statement.
- [Nathan Olivarez-Giles, "Amazon Quietly Closes Security Hole After Journalist's Devastating Hack", Wired, 7 August 2012](https://www.wired.com/2012/08/amazon-changes-policy-wont-add-new-credit-cards-to-accounts-over-the-phone/): Amazon's policy change on phone-based account changes.
- [Nathan Olivarez-Giles and Mat Honan, "After Epic Hack, Apple Suspends Over-the-Phone AppleID Password Resets", Wired, 7 August 2012](https://www.wired.com/2012/08/apple-icloud-password-freeze/): Apple's freeze on phone password resets after the hack.
