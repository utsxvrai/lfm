---
title: "A Terminal Server licensing certificate and an MD5 collision let Flame's code pass as signed by Microsoft"
dek: "Microsoft's Terminal Services licensing CA issued customer certificates that chained to the Microsoft Root Authority, could sign code, used MD5 and had predictable serial numbers. Flame's authors used a chosen-prefix collision to turn one into a code-signing certificate that worked on every version of Windows."
belief: "Microsoft treated licensing certificates as plumbing for Remote Desktop, not as code-signing credentials. They chained to the Microsoft Root Authority, could sign code, and still used MD5."
date: 2012-06-03
published: 2026-12-06
company: Microsoft
kind: security-breach
topics: [certificate, security, supply-chain, auth]
stack: [windows, pki, x509, md5, terminal-services]
impact: "Components of the Flame malware carried valid signatures chaining to the Microsoft Root Authority; Microsoft revoked trust in three intermediate CAs with an update for all supported Windows releases."
rule: "Every certificate that chains to a trusted root is as powerful as its weakest allowed use. Constrain intermediate CAs to their purpose, retire weak hashes, and randomise serial numbers."
postmortem: https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx
sources: [https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx, https://web.archive.org/web/20160131023108/http://blogs.technet.com/b/srd/archive/2012/06/03/microsoft-certification-authority-signing-certificates-added-to-the-untrusted-certificate-store.aspx, https://web.archive.org/web/20160308012820/http://blogs.technet.com/b/msrc/archive/2012/06/03/microsoft-releases-security-advisory-2718704.aspx, https://learn.microsoft.com/en-us/security-updates/securityadvisories/2012/2718704]
---

# A Terminal Server licensing certificate and an MD5 collision let Flame's code pass as signed by Microsoft

On Sunday 3 June 2012, Microsoft released an out-of-band security advisory with an unusual admission. It was aware of [active attacks using unauthorized digital certificates derived from a Microsoft Certificate Authority](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2012/2718704). Components of Flame, a sophisticated piece of targeted malware, were signed with a certificate that chained up to the Microsoft Root Authority. To Windows, that code looked as if Microsoft had produced it.

The attackers didn't need Microsoft's signing keys. They used a certificate issuing service that Microsoft ran for customers, an algorithm that had been publicly broken for years, and serial numbers they could predict. Microsoft's response was to [invalidate the entire certificate authority hierarchy](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx) behind Terminal Server licensing, past and present.

## What happened

- **Before June 2012.** Microsoft's Terminal Server Licensing Service issues certificates to enterprise customers who activate Remote Desktop licensing. These certificates chain to the Microsoft Root Authority, and they [allow code signing without accessing Microsoft's internal PKI infrastructure](https://web.archive.org/web/20160131023108/http://blogs.technet.com/b/srd/archive/2012/06/03/microsoft-certification-authority-signing-certificates-added-to-the-untrusted-certificate-store.aspx).
- **The Flame investigation.** Microsoft examines Flame and finds a file with a valid signature chaining to a Microsoft root. The certificate looks wrong: it is missing extensions that Microsoft's Terminal Server licensing certificates carry.
- **3 June 2012.** Microsoft publishes [Security Advisory 2718704](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2012/2718704) and an update for all supported Windows releases that revokes trust in two "Microsoft Enforced Licensing Intermediate PCA" certificates and the "Microsoft Enforced Licensing Registration Authority CA (SHA1)". The licensing service [no longer issues certificates that allow code to be signed](https://web.archive.org/web/20160308012820/http://blogs.technet.com/b/msrc/archive/2012/06/03/microsoft-releases-security-advisory-2718704.aspx).
- **6 June 2012.** Microsoft's Security Research & Defense team publishes the technical explanation: [an MD5 chosen-prefix collision attack](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx).
- **13 June 2012.** The advisory is revised to say that Windows Mobile 6.x and Windows Phone 7 and 7.5 [are not affected](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2012/2718704).

## What the engineers believed

The licensing CA had a narrow job. Its certificates were meant only for [license server verification](https://web.archive.org/web/20160131023108/http://blogs.technet.com/b/srd/archive/2012/06/03/microsoft-certification-authority-signing-certificates-added-to-the-untrusted-certificate-store.aspx), part of how customers authorised Remote Desktop services in their enterprises. It wasn't treated as part of Microsoft's code-signing infrastructure.

But certificates don't carry their owner's intentions. They carry fields. These certificates chained to the Microsoft Root Authority, which Windows trusts, and nothing in them stopped them being used to sign code. MSRC's announcement put it directly: the service [used that older algorithm and provided certificates with the ability to sign code](https://web.archive.org/web/20160308012820/http://blogs.technet.com/b/msrc/archive/2012/06/03/microsoft-releases-security-advisory-2718704.aspx).

There was one safeguard, and newer Windows versions enforced it. That's why the attackers needed the collision.

## What was actually going on

### The certificate that was missing its extensions

When Microsoft examined Flame's signing certificate, it had [no X.509 extension fields](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx). A genuine licensing certificate would carry a CRL Distribution Point, an Authority Information Access extension, and a "Microsoft Hydra" extension marked critical.

It did have an obsolete field that Microsoft's software never uses, the Issuer Unique Identifier, and that field held structured data, not random bytes. Starting at byte offset 0x119 it contained a [correctly encoded X.509V3 extension field](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx): the CRL distribution point, the AIA, and the Hydra extension, all pushed into a field the verifier ignores.

### Why the critical extension mattered

X.509 has a rule for extensions marked critical. A verifier that doesn't understand a critical extension must reject the certificate. Microsoft explains that the Crypto API in Windows Vista and later [behave this way](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx), so a licensing certificate with the critical Hydra extension fails validation as a code-signing certificate there.

That gave two cases:

- On Windows XP and other pre-Vista systems, an ordinary licensing certificate could sign code that validated. Microsoft says an attack there was [possible without an MD5 hash collision](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx).
- On Vista and later, the attackers needed a certificate without the critical extension, but signed by Microsoft's CA. The CA wouldn't sign that, so they made a collision.

### The collision

A signature covers a hash of the certificate, not the certificate itself. If two different certificates have the same hash, a signature on one is valid for the other. Microsoft lists [the circumstances the attacker took advantage of](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx):

1. **Self-service enrollment.** Anyone going through Terminal Services licensing could get a certificate chaining to the Microsoft Root Authority, without internal access to Microsoft's PKI.
2. **MD5.** The certificate's signature algorithm was md5RSA.
3. **Predictable contents.** The CA used known validity periods and serial numbers that [could be predicted with high probability](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx).

The third point is the key one. In a chosen-prefix collision, the attacker builds two different certificate bodies that hash to the same MD5 value: the legitimate request the CA will sign, and the forgery. To do that, the attacker has to know in advance exactly what bytes the CA will put in the certificate, including its serial number and validity dates. Because serials were predictable, the attacker could make test enrollments to learn the likely serial. Then they could apply the published [rogue CA technique of Sotirov et al.](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx) to produce a forged certificate without the Hydra extension that matched the MD5 hash of the legitimate one the CA signed. Microsoft doesn't explain how the "missing" extensions came to sit inside the Issuer Unique Identifier field; a reasonable reading (ours, not Microsoft's) is that they are leftovers of the legitimate certificate's bytes carried along when the forged twin was built.

```diagram
title: how a licensing cert became a code-signing cert
flow: enroll via licensing -> predict serial + dates -> craft MD5 twin
flow!: CA signs real cert -> signature fits forged cert -> code validates as Microsoft
note: the forged twin drops the critical Hydra extension that Vista+ rejects
```

The MD5 rogue CA research Microsoft cites was published in [December 2008](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx), more than three years before Microsoft's advisory.

## How they fixed it

Microsoft's update put three certificates into the Windows Untrusted Certificate Store: the two Enforced Licensing Intermediate PCA certificates and the Enforced Licensing Registration Authority CA. It published their [thumbprints](https://web.archive.org/web/20160131023108/http://blogs.technet.com/b/srd/archive/2012/06/03/microsoft-certification-authority-signing-certificates-added-to-the-untrusted-certificate-store.aspx) so enterprises could block them via certutil, the Certificates snap-in or group policy instead. The update was cumulative and also covered unauthorized certificates from three earlier advisories.

Microsoft explained why it moved so quickly with an out-of-band release. Flame's collision attack was complex, but on pre-Vista systems copycats could do the same thing [without the complexity of a collision attack](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx). Its announcement said Flame itself had been used in highly targeted attacks, but the techniques [could also be leveraged by less sophisticated attackers](https://web.archive.org/web/20160308012820/http://blogs.technet.com/b/msrc/archive/2012/06/03/microsoft-releases-security-advisory-2718704.aspx).

## What changed afterwards

From the [SRD analysis](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx):

- **Revoked the whole hierarchy.** Microsoft didn't just revoke the certificates Flame used. It invalidated the entire certificate authority hierarchy associated with Terminal Server licensing, present and past, which it described as the fastest way to protect the most customers. Existing Terminal Server Client Access Licenses weren't affected.
- **A new root that Windows doesn't trust.** The replacement licensing chain no longer chains up to the Microsoft Root Authority; it has a separate standalone root that Windows clients don't trust, to minimize future risk.
- **SHA-1, not MD5,** for signatures in the new chain.
- **No code signing.** Microsoft stopped issuing code-signing certificates from the new hierarchy, and its certificates carry a new Enhanced Key Usage that isn't used for code signing, limiting them to Terminal Server licensing.

## The rule

A trusted root extends its trust to everything below it, so every intermediate CA effectively speaks for the whole root. The licensing CA was low-profile in Microsoft's view and fully trusted in Windows' view. Three weaknesses together made the attack possible: a public enrollment path, a broken hash, and serial numbers an outsider could predict. Without the public enrollment path there was no attack at all; without MD5 or the predictable serials there was no collision, and so no certificate that worked on Vista and later. Constrain each intermediate to its real purpose with Extended Key Usage, retire weak hash algorithms everywhere they still sign anything, and use random serial numbers so attackers can't predict exactly what the CA will sign.

## Sources

- [Microsoft Security Research & Defense, "Flame malware collision attack explained", 6 June 2012 (archived)](https://web.archive.org/web/20130120124319/http://blogs.technet.com/b/srd/archive/2012/06/06/more-information-about-the-digital-certificates-used-to-sign-the-flame-malware.aspx): Microsoft's technical analysis of the forged certificate, the critical extension, the MD5 chosen-prefix collision, and the changes to the licensing PKI.
- [Microsoft Security Research & Defense, "Microsoft certification authority signing certificates added to the Untrusted Certificate Store", 3 June 2012 (archived)](https://web.archive.org/web/20160131023108/http://blogs.technet.com/b/srd/archive/2012/06/03/microsoft-certification-authority-signing-certificates-added-to-the-untrusted-certificate-store.aspx): how licensing certificates could sign code, the revoked certificates and their thumbprints.
- [Microsoft Security Response Center, "Microsoft releases Security Advisory 2718704", 3 June 2012 (archived)](https://web.archive.org/web/20160308012820/http://blogs.technet.com/b/msrc/archive/2012/06/03/microsoft-releases-security-advisory-2718704.aspx): MSRC's announcement and the steps taken.
- [Microsoft Security Advisory 2718704, "Unauthorized Digital Certificates Could Allow Spoofing"](https://learn.microsoft.com/en-us/security-updates/securityadvisories/2012/2718704): the official advisory, affected software, revoked intermediate CAs and revision history.
