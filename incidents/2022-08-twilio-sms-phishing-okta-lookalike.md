---
title: "Twilio's 2022 breach: text messages, a fake Okta page, and a second factor that could be phished"
dek: "Attackers texted Twilio employees links to lookalike Okta sign-in pages, captured their credentials, and used them to reach internal admin tools and data for 209 customers and 93 Authy users. A near-identical attack on Cloudflare around the same time failed, because Cloudflare's second factor was a FIDO2 key that a fake site can't phish."
belief: "Twilio's employees signed in through Okta, and a second factor is supposed to make a phished password useless. The campaign Twilio was hit by harvested one-time codes along with passwords."
date: 2022-08-04
published: 2026-12-06
company: Twilio
kind: security-breach
topics: [security, auth, human-error]
stack: [okta, sms, totp, fido2, authy]
impact: "Data belonging to 209 Twilio customers was accessed and unauthorized devices were registered to 93 Authy users' accounts; Twilio found no evidence that customer console credentials, auth tokens or API keys were accessed."
detected_by: engineers
rule: "If a second factor can be typed into a web page, a real-time phishing proxy can relay it; only origin-bound authenticators like FIDO2 keys stop a lookalike login page."
postmortem: https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack
sources: [https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack, https://blog.cloudflare.com/2022-07-sms-phishing-attacks/]
---

# Twilio's 2022 breach: text messages, a fake Okta page, and a second factor that could be phished

On [4 August 2022](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack), Twilio discovered that someone had been inside its internal tools. The way in was a text message. Current and former employees had received SMS messages that looked like they came from Twilio IT, saying a password had expired or a schedule had changed, with a link to log in. The link led to a page that looked like Twilio's Okta sign-in. Some employees entered their credentials.

By the time Twilio closed its investigation, it counted [209 customers](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack), out of a base of more than 270,000, whose accounts were affected, plus [93 users of Authy](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack), its two-factor authentication app, out of about 75 million. The attackers had registered additional devices to those Authy accounts.

Around the same time, an attack with [very similar characteristics](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/) hit Cloudflare. Three Cloudflare employees also typed their passwords into a fake page, and the attack still failed. The difference between the two outcomes is the engineering lesson.

## What happened

From Twilio's [incident report](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack), first published on 7 August 2022 and updated three times through 27 October 2022:

- **29 June 2022.** A Twilio employee is talked into handing over credentials on a voice call ("vishing"). The attacker reaches contact information for a limited number of customers. Twilio identified and removed the access [within 12 hours](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack) and notified affected customers on 2 July. Twilio later concluded the same actors were likely behind both incidents.
- **Mid-July 2022.** Attackers send [hundreds of smishing text messages](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack) to current and former employees. The links point to fake Okta login pages on attacker-registered domains such as `twilio-sso.com`, `twilio-okta.com` and `sendgrid-okta.org`.
- **Some employees enter their credentials.** The attackers use them to get into [internal Twilio administrative tools and applications](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack) and from there to customer data.
- **4 August.** Twilio becomes aware of the unauthorized access, revokes access for the compromised employee accounts and brings in a forensics firm.
- **7 August.** Initial public post.
- **9 August.** The [last observed unauthorized activity](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack) in Twilio's environment.
- **10 August.** About [125 customers](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack) identified and notified.
- **24 August.** [163 customers](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack), plus 93 Authy users.
- **27 October.** Final count: 209 customers and 93 Authy users. No evidence that customers' console credentials, authentication tokens or API keys were accessed.

## What the engineers believed

Twilio, like most companies its size, put its internal apps behind a single sign-on provider, Okta, with a second factor. That's the standard defence against stolen passwords: a password alone isn't enough, so a phished password alone shouldn't be enough either.

The belief underneath is that the second factor is something the attacker can't get. An SMS code goes to the employee's phone; a TOTP code comes from an app on that phone. Phishing someone's password is easy, the reasoning goes, but phishing a code that changes every 30 seconds is not.

Twilio's own posts don't say which second-factor method its employees used. What they do say is that afterwards Twilio implemented ["stronger two factor precautions"](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack) and distributed FIDO2 tokens to all employees, which suggests (our inference; Twilio doesn't say) that the factor in place before was one this kind of attack could get past.

## What was actually going on

### The phishing page was a live relay, not a form

Cloudflare took the phishing kit apart and [wrote it up](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/). The attackers' messages to Cloudflare employees began at [22:50 UTC on 20 July 2022](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/); at least [76 employees](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/) got texts in under a minute, some on personal phones, some sent to family members. The domain, `cloudflare-okta.com`, had been registered [less than 40 minutes](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/) before the first message, too recently for Cloudflare's own brand-monitoring to have caught it.

The page looked identical to an Okta login. When a victim submitted a username and password, the kit [relayed them to the attacker via Telegram](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/) immediately. Then the page asked for a TOTP code.

That sequence is the whole trick. Cloudflare describes what the attacker could do with it: take the credentials in real time, enter them on the company's real login page, which then prompts the employee's phone or authenticator app for a code; the employee types that code into the phishing page; it's relayed too; and the attacker uses it before it expires, ["defeating most two-factor authentication implementations"](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/).

```diagram
title: why a one-time code doesn't stop a relay
flow: employee -> fake Okta page -> attacker (Telegram)
flow!: attacker -> real Okta login -> code prompt to employee
note: the employee types the fresh code into the fake page, and it is relayed before it expires
```

If someone got past the login steps, the page also tried to download [AnyDesk remote access software](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/) to take over the machine.

Twilio's final update cites independent researchers who named the campaign "0ktapus" or "Scatter Swine" and describes the same pattern: find employees' phone numbers, send texts or make calls, harvest [credentials and one-time passwords](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack) through fake Okta, Azure, Duo and other login pages, then use them for further reconnaissance. Twilio says the attack on it used similar tactics.

### Why time-based codes can't help

*Background:* SMS codes and TOTP codes prove that you have the phone, but they aren't tied to *where* you type them. The code is just six digits. A human can't reliably tell `twilio-okta.com` from Twilio's real Okta tenant, and the code works the same in either place, so the person ends up passing it straight to the attacker.

FIDO2 / WebAuthn security keys work differently. The browser tells the key which website origin is asking, and the key's response is bound to that origin. A signature produced for `cloudflare-okta.com` is useless on Cloudflare's real Okta. There's nothing for a human to type and therefore nothing to relay.

### Same attack, different result

Cloudflare confirmed that [three employees](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/) entered their credentials. The attacker tried to log in with them. But Cloudflare doesn't use TOTP codes; every employee has a [FIDO2-compliant security key](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/), and because the keys implement origin binding, "even a sophisticated, real-time phishing operation like this cannot gather the information necessary to log in." Cloudflare's logs showed login attempts blocked at the hardware-key step, which proved the passwords were correct.

Cloudflare describes the attack on it as having very similar characteristics to Twilio's, and employees clicked at both companies. On Cloudflare's account, what stopped it there was the type of second factor.

### The other gaps

A few other details explain how the attackers got so far:

- **Phone numbers.** Twilio says the attackers had ["sophisticated abilities to match employee names from sources with their phone numbers"](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack). Cloudflare couldn't determine how the attacker built its list and found no sign its employee directory had been compromised.
- **Rotating infrastructure.** Twilio worked with US carriers and hosting providers to shut down the senders and URLs, but the actors ["continued to rotate through carriers and hosting providers"](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack).
- **What admin tools could reach.** Twilio found no evidence the attackers accessed customers' console credentials, auth tokens or API keys; they didn't need them. Internal administrative tools and applications gave them customer information, and they registered additional devices to 93 Authy users' accounts (Twilio doesn't say through which tool).

## How they fixed it

From Twilio's [final update](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack), the immediate eradication steps were:

- reset credentials for the compromised employee accounts;
- revoke all active sessions associated with the compromise of Okta-integrated apps;
- block all indicators of compromise associated with the attack.

For Authy, Twilio removed the unauthorized devices from the 93 accounts, contacted those users, and advised them to review linked accounts and devices, add a backup device and disable "Allow Multi-device" so new devices can't be added silently.

Cloudflare's response is a useful comparison: it blocked the domain in its secure web gateway, reset the three employees' credentials and sessions, scanned their devices, and worked with DigitalOcean and the Porkbun registrar to take down the server and seize the domain.

## What changed afterwards

Twilio's [listed changes](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack):

- **FIDO2 tokens for every employee**, alongside "stronger two factor precautions".
- **Removing and limiting functionality** within specific administrative tooling.
- **Shorter-lived sessions:** increasing the refresh frequency of tokens for Okta-integrated applications.
- **Mandatory training** on social-engineering attacks.

Cloudflare, which wasn't breached, still [tightened things](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/): restricting or sandboxing access to domains registered within the last 24 hours, isolating non-allow-listed sites containing words like "okta" and "sso", and blocking logins from unknown VPNs and residential proxies. It also said the three employees who fell for the texts [were not reprimanded](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/).

## The rule

A second factor that a person can read and type will be phished by a kit that relays it in real time. SMS and TOTP codes raise the cost of using a stolen password, but they don't stop a fake login page that forwards everything as soon as it's entered. Origin-bound authenticators (FIDO2 / WebAuthn security keys, passkeys) do stop it, because the credential is tied to the real site and there's nothing for the user to hand over.

Two smaller lessons (interpretation, drawn from both write-ups): your internal admin tools are part of your customer-data perimeter, so limit what they can do and who can do it; and assume employees will click, because some of them always do. Cloudflare's defences held even though people clicked, which is the kind of defence worth building.

## Sources

- [Twilio, "Incident Report: Employee and Customer Account Compromise", initial post 7 August 2022, final update 27 October 2022](https://www.twilio.com/en-us/blog/archive/2022/august-2022-social-engineering-attack): Twilio's official incident report with all status updates, counts of affected customers and Authy users, the June vishing incident, eradication steps and security changes.
- [Cloudflare, "The mechanics of a sophisticated phishing scam and how we stopped it", Cloudflare blog, 9 August 2022](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/): Cloudflare's analysis of the same campaign against its employees, including how the phishing kit relayed credentials and TOTP codes and why FIDO2 keys stopped it.
