---
title: "Symantec issued a google.com certificate as a test, and Certificate Transparency caught it"
dek: "Symantec's Thawte CA issued an Extended Validation pre-certificate for google.com that Google never asked for. It was a QA test made with a legacy tool that skipped domain validation. Google spotted it in a public Certificate Transparency log, then used the same logs to find more misissued certificates than Symantec's first audit had."
belief: "Test certificates were internal and harmless, so they didn't need the full validation real ones got. One for google.com was publicly trusted, and the public logs showed it."
date: 2015-09-14
published: 2026-12-06
company: Symantec
kind: security-breach
topics: [certificate, security, human-error, monitoring]
stack: [pki, tls, certificate-transparency, thawte]
impact: "An unauthorized, browser-trusted EV pre-certificate for google.com and www.google.com was issued; Symantec's audits later found test certificates covering other organizations' domains and 2,458 certificates for unregistered domains."
detected_by: third-party
rule: "A certificate authority's test certificates are real certificates. If a tool can issue them without the normal checks, it is a misissuance tool, and public logs will eventually show it."
postmortem: https://security.googleblog.com/2015/09/improved-digital-certificate-security.html
sources: [https://security.googleblog.com/2015/09/improved-digital-certificate-security.html, https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html, http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update, https://wiki.mozilla.org/CA:Symantec_Issues, https://security.googleblog.com/2017/09/chromes-plan-to-distrust-symantec.html]
---

# Symantec issued a google.com certificate as a test, and Certificate Transparency caught it

On [14 September 2015, around 19:20 GMT](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html), Symantec's Thawte-branded certificate authority issued an Extended Validation (EV) pre-certificate for `google.com` and `www.google.com`. Google [neither requested nor authorized](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html) it.

A certificate like that is a master key for impersonation. Anyone holding it and its private key could pose as Google to every browser that trusted Thawte, which was close to every browser. No one broke into Symantec, though. The certificate came out of a [Symantec-internal testing process](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html).

Google didn't hear about it from Symantec. It found it in a public, append-only log that its own Chrome team had made mandatory for EV certificates [starting January 1st](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html) of that year. That log is the main reason this story is worth telling.

## What happened

- **14 September 2015, ~19:20 GMT.** Thawte issues the EV pre-certificate for `google.com` and `www.google.com`. It is recorded in both [Google-operated and DigiCert-operated](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html) Certificate Transparency (CT) logs. It is valid for [only one day](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html).
- **Following days.** Google finds it in the CT logs and raises it with Symantec. Chrome's revocation metadata is updated with the public key of the misissued certificate. (Google doesn't say exactly when it spotted the entry.)
- **18 September.** Google publishes its first post and says it has no reason to believe users were at risk.
- **Next.** Symantec publishes a report saying [23 test certificates](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html) had been issued without the domain owner's knowledge, covering five organizations including Google and Opera. Symantec fires staff over it; Mozilla's record says [3 employees were fired](https://wiki.mozilla.org/CA:Symantec_Issues).
- **6 October.** Google, having found [several more questionable certificates](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html) in the CT logs, shares them with other root store operators.
- **12 October.** After another audit, Symantec announces [an additional 164 certificates over 76 domains and 2,458 certificates issued for domains that were never registered](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html).
- **28 October.** Google requires that from [June 1st, 2016](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html), every certificate Symantec issues support CT.

## What the people involved believed

Symantec's report doesn't state a belief outright, but its root causes imply one: test certificates were treated as something different from real ones. QA staff used them to [test order placement through an API](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update), and they were meant for internal use. Symantec's investigation [uncovered no evidence of malicious intent](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update), and it concluded that [all of the mis-issued certificates identified were issued for internal Symantec testing purposes](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update).

The flaw is in what "internal" means for a CA. A certificate signed by a publicly trusted root is valid on the open internet the moment it is signed, whoever it was made for and wherever it is stored. Nothing in the certificate records that it was meant as a test.

## What was actually going on

### How a CA is supposed to work

*Background:* a browser trusts a TLS certificate because it chains to a root CA in the browser's trust store. The CA's single most important job is to check that whoever asks for a certificate for `google.com` actually controls `google.com`. The CA/Browser Forum's Baseline Requirements say [the CA MUST confirm that the Applicant controls the Fully-Qualified Domain Name](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update). EV certificates add more checks on the organization itself. Any trusted CA can issue for any domain, so one CA that skips the check weakens security for every site on the web.

### Three root causes

Symantec's final report named [three root causes](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update):

1. **An old exemption that no longer applied.** Symantec kept issuing internal test certificates to unregistered domains after the April 2014 change in the Baseline Requirements that removed permission to do so. According to Mozilla, before [3rd April 2014](https://wiki.mozilla.org/CA:Symantec_Issues) such names counted as "Internal Server Names" and were allowed. Symantec says the [overwhelming majority](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update) of the misissued certificates fall into this category.
2. **A tool that skipped review.** Certain QA personnel had systems access, [including the ability to use certain legacy tools](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update), that let them request test certificates issued without review by authentication personnel. The tool was for testing order placement through an API.
3. **Validators who trusted colleagues.** Authentication staff [did not consistently follow all verification steps](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update) when test requests came from other Symantec employees, or when they requested test certificates themselves.

The second cause is the important one. A CA's issuance pipeline is a security boundary, and the QA tool was a path around it. The tool took an input file with a CSR, subject information and validity, and QA engineers [re-used the input files](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update) and only changed the fields their test case needed. Symantec first said private keys weren't persisted. Its later report admitted the keys [were exposed to QA engineers when creating the CSRs](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update). Mozilla's summary is that Symantec personnel [would have had access to the public and private keys](https://wiki.mozilla.org/CA:Symantec_Issues) of the test certificates, for domains Symantec didn't own.

### Why CT caught it and audits didn't

Certificate Transparency requires CAs to submit certificates, or "pre-certificates" (signed promises to issue), to public, append-only logs that anyone can search. A domain owner like Google can watch the logs for any certificate naming its domains, whoever issued it. Chrome required CT for EV certificates, and this was an EV pre-certificate, so it was logged in Google's and DigiCert's logs and Google found it.

The misissued certificates that were not EV were a different matter. CT wasn't required for them, so nothing outside Symantec would show them. That is why the scope kept growing. Symantec's first report counted 23 certificates. Google then found more [using only the Certificate Transparency logs and a few minutes of work](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html). A second Symantec audit raised the count into the thousands. Google wrote that [logging of non-EV certificates would have provided significantly greater insight](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html) and may have allowed earlier detection.

```diagram
title: what each kind of certificate exposed
flow: EV test cert -> CT log required -> Google spots it
flow!: non-EV test certs -> no CT required -> invisible for years
note: Mozilla dates the test-cert practice from April 2009
```

Mozilla's record dates the practice from [April 2009](https://wiki.mozilla.org/CA:Symantec_Issues) to September 2015 and says that, given the numbers, it [appears to have been common practice at Symantec](https://wiki.mozilla.org/CA:Symantec_Issues).

## How it was handled

Google [updated Chrome's revocation metadata](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html) to block the misissued certificate's public key. Symantec revoked the certificates or let them expire, contacted the owners of the affected domains, and fired staff.

Because Symantec's first audit missed so much, Google asked it for a postmortem explaining [why they did not detect the additional certificates](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html), a root cause for each Baseline Requirements and EV Guidelines failure, a Point-in-Time Readiness Assessment, and a third-party security audit. That audit was to check, among other things, that Symantec employees could not use the tool to get certificates for which the employee controlled the private key.

Symantec brought in Deloitte, which analyzed the [approximately 2.18 million](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update) certificates active as of 3 November 2015, using risk scoring and statistical sampling.

## What changed afterwards

- **CT for everything from Symantec.** Google required all Symantec-issued certificates to support CT from 1 June 2016, or risk [interstitials or other problems](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html) in Google products. Symantec then expanded CT support to its OV and DV products.
- **The tool was removed.** In September and October 2015 Symantec [removed the QA team's access](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update) to the test tool, added senior sign-off for any privileged test tool, and introduced quarterly access reviews.
- **Test certificates follow production rules.** Symantec's policy now required that [all test certificates must follow the same fulsome authentication procedures as commercial certificates](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update).
- **It wasn't the end.** Six more test certificates for unregistered domains were issued in February and March 2016 through [cached validation data](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update) in test accounts. A separate set of problems surfaced in 2017. Google described the 2015 incident as part of [a continuing pattern of issues](https://security.googleblog.com/2017/09/chromes-plan-to-distrust-symantec.html) that made Chrome lose confidence in Symantec's infrastructure. Chrome planned to remove trust in Symantec-issued certificates, and Symantec chose to sell its PKI business to DigiCert.

## The rule

If a system can issue a production credential, everything it issues is production, whatever the request was labelled. A test path that skips the real checks is a bypass, and over enough years someone will use it for a name that matters. The way to find it is the approach that worked here: make issuance publicly visible, so the people affected can check for themselves instead of relying on the issuer's audit. This applies beyond CAs to anything that mints tokens, keys or signed artifacts. Use the same validation for test requests, and record everything issued somewhere the issuer can't edit.

## Sources

- [Stephan Somogyi and Adam Eijdenberg, "Improved Digital Certificate Security", Google Online Security Blog, 18 September 2015](https://security.googleblog.com/2015/09/improved-digital-certificate-security.html): Google's first disclosure of the misissued google.com pre-certificate and how CT revealed it.
- [Ryan Sleevi, "Sustaining Digital Certificate Security", Google Online Security Blog, 28 October 2015](https://security.googleblog.com/2015/10/sustaining-digital-certificate-security.html): the expanded scope, the CT requirement for Symantec, and the audits Google required.
- [Symantec, "Test Certificates Incident" update page, archived](http://web.archive.org/web/20170709170946/https://www.symantec.com/page.jsp?id=test-certs-update): Symantec's final investigation results, three root causes, details of the QA tool, and remediation.
- [Mozilla wiki, "CA:Symantec Issues"](https://wiki.mozilla.org/CA:Symantec_Issues): Mozilla's record of Symantec CA issues, including the dates of the test-certificate practice and the firings.
- [Devon O'Brien, Ryan Sleevi and Andrew Whalley, "Chrome's Plan to Distrust Symantec Certificates", Google Online Security Blog, 11 September 2017](https://security.googleblog.com/2017/09/chromes-plan-to-distrust-symantec.html): the later outcome, linking the 2015 incident to a pattern of issues.
