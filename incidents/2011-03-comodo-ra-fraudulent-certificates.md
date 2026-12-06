---
title: "One hacked reseller login let an attacker get certificates for Google, Yahoo and Skype"
dek: "Comodo's root keys were never touched. An attacker broke into one user account at one of its Registration Authorities, created a new login, and ordered nine certificates for high-value domains. Comodo revoked them, but browsers didn't rely on revocation alone and shipped hard-coded blocklists too."
belief: "Certificate security was thought to rest on the CA's keys in HSMs. One stolen reseller login was enough to get valid certificates for mail.google.com and login.yahoo.com."
date: 2011-03-15
published: 2026-12-06
company: Comodo
kind: security-breach
topics: [certificate, auth, security]
stack: [tls, x509, ocsp, crl]
impact: "Nine fraudulent TLS certificates were issued across seven domains including mail.google.com, login.yahoo.com, login.skype.com, addons.mozilla.org and login.live.com."
detected_by: engineers
rule: "Any account that can cause a trusted signature to be produced is as sensitive as the signing key itself. And a revocation system that fails open is not a revocation system."
postmortem: https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html
sources: [https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html, https://blog.mozilla.org/security/2011/03/22/firefox-blocking-fraudulent-certificates/, https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/, https://learn.microsoft.com/en-us/security-updates/securityadvisories/2011/2524375]
---

# One hacked reseller login let an attacker get certificates for Google, Yahoo and Skype

On 15 March 2011, someone logged into Comodo's certificate ordering system with a stolen account belonging to one of its Registration Authorities, a reseller allowed to request certificates on Comodo's behalf. Using it, the attacker had Comodo issue [9 certificates across 7 different domains](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html): mail.google.com, www.google.com, login.yahoo.com (three times), login.skype.com, addons.mozilla.org, login.live.com, and one for "global trustee".

These weren't forgeries. They were real certificates signed by a CA that every major browser trusted. Anyone holding one and able to intercept a victim's traffic could pose as Gmail or Yahoo login with a valid padlock in the address bar.

Comodo revoked them all. Then the browser makers did something telling: rather than rely on that revocation alone, Google, Mozilla and Microsoft shipped software updates with the specific certificates hard-coded as untrusted.

## What happened

- **15 March 2011.** An attacker compromises one user account at one Comodo RA, then [creates a new userID, with a new username and password, on the compromised account](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html). Using it, they submit orders for nine certificates. Comodo says the attack came from several IP addresses, [mainly from Iran](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html).
- **On discovery.** Comodo revokes [all of these certificates immediately](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html), suspends the RA account, and contacts the principal browser makers and the domain owners. The Tor Project later found from CRL data that the CA [knew to revoke on March 15th](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/).
- **16 March.** Comodo advises Microsoft that [nine certificates had been signed on behalf of a third party without sufficiently validating its identity](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2011/2524375).
- **17 March, 00:48 UTC.** A Chromium code change, [revision 78478](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/), adds a function that treats certificates with particular serial numbers as blacklisted. About twelve hours later Google announces a Chrome update involving HTTPS certificates.
- **22 March.** Mozilla publishes that it has [updated Firefox 4.0, 3.6, and 3.5 to recognize these certificates and block them automatically](https://blog.mozilla.org/security/2011/03/22/firefox-blocking-fraudulent-certificates/).
- **23 March.** Microsoft publishes [Security Advisory 2524375](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2011/2524375), with an update for Windows.

## What the engineers believed

The model that CAs and browsers worked under was this: the CA's private keys are the crown jewels, they live in hardware security modules, and as long as they're safe, so is the system. Comodo's report opens by stressing exactly that. ["Our CA infrastructure was not compromised. Our keys in our HSMs were not compromised."](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html)

That was true, and it didn't matter. A CA doesn't only sign with its keys; it signs on request. Anyone whose request the system accepts as valid gets a valid certificate. The RA account sat upstream of the HSM: it couldn't touch the key, but it could tell the key what to sign.

The second belief was about cleanup. If something goes wrong, the CA revokes the certificate, publishes it on its Certificate Revocation List (CRL) and its OCSP responder, and browsers refuse it. Microsoft's advisory repeats this model: the certificates [are listed in Comodo's current CRL](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2011/2524375), and browsers with OCSP enabled will validate them and block them. Then it ships an update anyway.

## What was actually going on

### The weak point was a login, not a key

In 2011, Comodo let partner RAs validate and request certificates through an online ordering platform. That meant every RA user account was, in effect, a way to get Comodo's signature.

According to Comodo, one user account at one RA [was compromised](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html). The report doesn't say how. The attacker then created a fresh login under it, so the fraudulent activity didn't even use the original credentials. Comodo describes an attacker who ["knew in advance what he was to try to achieve"](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html), with a list of targets, ready to generate certificate signing requests quickly and submit the orders.

Microsoft's wording of the root cause is worth reading closely: the certificates were signed ["without sufficiently validating its identity"](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2011/2524375). The point of a CA is to verify that whoever asks for a certificate for mail.google.com actually controls mail.google.com. That check was delegated to the RA, and the RA's account was the thing the attacker owned.

### Why a certificate for Gmail is worth so much

A TLS certificate binds a domain name to a public key. A browser connecting to mail.google.com accepts any valid certificate for that name from any trusted CA. There's no rule that Google's certificates must come from Google's usual CA. So a certificate from Comodo for mail.google.com is, to the browser, as good as Google's real one.

Comodo notes the catch: the attacker [can only make use of these certificates if it had control of the DNS infrastructure](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html), or more generally can get in the path of victims' traffic. Mozilla's warning says the same thing: users [on a compromised network](https://blog.mozilla.org/security/2011/03/22/firefox-blocking-fraudulent-certificates/) could be sent to sites using these certificates and mistake them for the real ones. Comodo concluded the attack was [likely to be a state-driven attack](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html), based on the targets and origin. That is Comodo's interpretation, and it labels it as such.

Comodo says the attacker definitely received one of the certificates, and its list marks one login.yahoo.com certificate as [seen live on the internet](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html). It says that when the certificate the attacker received was first tested, it got a "revoked" response from Comodo's OCSP responders, and the site in Iran where it was tested quickly became unavailable.

### Why revocation wasn't enough

Revocation in 2011 worked in two ways. Browsers could download the CA's CRL, a list of revoked serial numbers, or ask the CA's OCSP responder about one certificate at a time. Both need the browser to reach the CA over the network.

The Tor Project's Jacob Appelbaum, who spotted the browser patches before the incident was public, explains why that fails in exactly this scenario. Browsers treated revocation errors as soft failures: an attacker able to intercept the TLS connection can also intercept the OCSP or CRL request, and by [returning a HTTP 500 error](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/), make the browser carry on as if the certificate were fine. His summary of the question "Does certificate revocation really work?" was: ["No, it does not."](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/)

The vendors' actions lean his way, though not entirely: Mozilla's own post said the revocation [should protect most users](https://blog.mozilla.org/security/2011/03/22/firefox-blocking-fraudulent-certificates/). Chrome and Firefox both added hard-coded lists of the bad serial numbers, and Microsoft pushed the nine certificates into Windows' untrusted store, including to phones. *Interpretation:* when the people who build browsers had a real fraudulent certificate in front of them, they didn't trust the revocation path alone to protect users.

```diagram
title: why revocation fails open
flow: browser sees cert -> asks CA's OCSP -> "revoked" -> blocked
flow!: attacker on path -> blocks OCSP query -> browser soft-fails -> fake site trusted
note: the attacker who can intercept TLS can also intercept the revocation check
```

### The disclosure question

Appelbaum also found that the vendors coordinated quietly. He agreed to hold his write-up until [Tuesday March 22nd, the launch day for Firefox 4](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/), and says the embargo was later [extended until Wednesday, March 23rd](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/) so Microsoft could ship its fix. He criticised what he called selective disclosure to the principal browsers and domain owners, and noted that the Tor Project, which shipped its own browser, was [not notified](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/). Comodo describes the same period as ["a coordinated effort for a responsible disclosure"](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html). Both describe the same facts and judge them differently.

## How they fixed it

Comodo revoked all nine certificates on discovery, suspended the RA account, informed browser makers, domain owners and government authorities, and ["immediately introduced new controls"](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html) on its authentication platform. Its report doesn't describe what those controls were.

The browser makers shipped blocklists: Chrome first, then Firefox [4.0, 3.6 and 3.5](https://blog.mozilla.org/security/2011/03/22/firefox-blocking-fraudulent-certificates/), then a Windows update that adds the certificates to the untrusted certificate store. Microsoft's advisory was revised [several times through July 2011](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2011/2524375) as updates reached Windows Mobile, Windows Phone 7 and Zune HD devices.

## What changed afterwards

The new controls held at least once. Comodo's report has an update describing an attempt on 26 March against another reseller account, which it [detected and thwarted](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html). Comodo says the controls introduced after 15 March removed any risk of fraudulent issuance, and it believed the attacker was the same one.

The bigger change was in how the industry talked about CA trust. Appelbaum ended his post calling for browsers to [hard fail on certificate revocation errors](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/) and pointing to proposals such as DANE and CAA as steps in the right direction.

## The rule

Comodo protected its signing keys and lost anyway, because the system that decided what those keys signed could be driven from a reseller login. When you threat-model a signing service, include every path that can cause a signature: user accounts, partner accounts, APIs. Protect them like the key, because to an attacker they work like the key.

On revocation, as interpretation: a safety mechanism that silently passes when it can't reach its backend fails in exactly the case it's meant for. Fail-open made sense for a CA's flaky OCSP server. It doesn't make sense against an attacker who controls the network. If the only way to stop a known-bad credential is to ship a software update, you don't have revocation, you have a release process.

## Sources

- [Comodo, "Comodo Report of Incident", March 2011, updated 31 March 2011](https://www.comodo.com/Comodo-Fraud-Incident-2011-03-23.html): Comodo's official incident report listing the nine certificates, what was and wasn't compromised, its response, and the thwarted 26 March attempt.
- [Mozilla Security Blog, "Firefox Blocking Fraudulent Certificates", 22 March 2011](https://blog.mozilla.org/security/2011/03/22/firefox-blocking-fraudulent-certificates/): Mozilla's announcement of the Firefox blocklist update.
- [Jacob Appelbaum, "Detecting Certificate Authority compromises and web browser collusion", Tor Project blog, March 2011](https://blog.torproject.org/detecting-certificate-authority-compromises-and-web-browser-collusion/): analysis of the Chromium and Firefox patches, CRL evidence, disclosure timeline and why revocation fails open.
- [Microsoft Security Advisory 2524375, "Fraudulent Digital Certificates Could Allow Spoofing", published 23 March 2011](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2011/2524375): Microsoft's advisory and Windows update adding the nine certificates to the untrusted store.
