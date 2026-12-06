---
title: "A dictionary word, guessed thousands of times on Twitter's public login page, gave an attacker admin control"
dek: "Almost every Twitter employee had admin powers, and they logged in to them on the same page as users, with no lockout. In January 2009 an automated tool guessed one employee's lowercase dictionary-word password, and fake tweets went out from accounts including Barack Obama's and Fox News."
belief: "Twitter treated its admin login like any user login. A guessing tool found a dictionary-word admin password, and the attacker could reset any account."
date: 2009-01
published: 2026-12-06
company: Twitter
kind: security-breach
topics: [security, auth, human-error]
stack: [web-login, admin-tools, passwords]
impact: "An intruder gained administrative control of Twitter, could read nonpublic tweets and user information for any user, and reset passwords; others then sent fake tweets from nine accounts, including Barack Obama's and Fox News'."
rule: "Admin access is not a user account with extra powers. Give it its own login, lockout, unique strong credentials, a second factor and least privilege, because one guessed password otherwise becomes control of every account."
postmortem: https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf
sources: [https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf, http://web.archive.org/web/20260924013140/https://www.ftc.gov/news-events/news/press-releases/2010/06/twitter-settles-charges-it-failed-protect-consumers-personal-information-company-will-establish]
---

# A dictionary word, guessed thousands of times on Twitter's public login page, gave an attacker admin control

In January 2009, fake tweets appeared from some of the most-followed accounts on Twitter. One, apparently from President-elect Barack Obama, offered his [more than 150,000 followers a chance to win $500 in free gasoline](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf) for filling out a survey. Another came from the [Fox News account](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf).

The full story came out in June 2010, when the US Federal Trade Commission published a complaint against Twitter and a settlement, the [agency's first such case against a social networking service](http://web.archive.org/web/20260924013140/https://www.ftc.gov/news-events/news/press-releases/2010/06/twitter-settles-charges-it-failed-protect-consumers-personal-information-company-will-establish). The FTC's account is not a hacker story. It's a description of an admin system that had grown up with a startup and never been separated from the product.

The attacker didn't exploit a bug. They guessed a password, on the same login page every user used, until it worked.

## What happened

The FTC [complaint](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf) describes two intrusions between January and May 2009.

**January 2009.** On [approximately January 4, 2009](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf), an intruder used an automated password-guessing tool to derive an employee's administrative password, ["after submitting thousands of guesses into Twitter's public login webpage."](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf) The password was ["a weak, lowercase, letter-only, common dictionary word."](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf)

With it, the intruder could read nonpublic user information and nonpublic tweets (protected tweets and direct messages) for any Twitter user. The intruder reset user passwords and [posted some of them on a website](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf). Other people picked those passwords up and used them to send the fake tweets: one from Obama's account and others from [eight other accounts, including Fox News](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf).

**April 2009.** On [approximately April 27, 2009](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf), a different intruder compromised an employee's personal email account. In it were two passwords similar to the employee's Twitter admin password, stored in plain text for [at least six months](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf). From those, the intruder inferred the admin password, and again had the ability to read nonpublic data for any user and reset passwords. They reset at least one user's password.

## What the engineers believed

The FTC complaint doesn't record what Twitter's engineers thought, so this section reads the beliefs from the setup the FTC describes.

**Admin access is a property of an account, not a separate system.** From [approximately July 2006 until July 2009](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf), Twitter gave almost all of its employees administrative control: resetting any user's password, viewing nonpublic tweets and user information, and tweeting on behalf of any user. Employees used admin credentials, and until January 2009 they typed them into [the same webpage where users logged in](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf).

That's the natural shape of an early startup. Everyone is on call, everyone helps with support, and building a separate admin interface is work nobody has time for. If you assume the people with access are trustworthy and their passwords are private, then where they log in doesn't seem to matter.

**Personal email is fine for work.** From [approximately July 2006 until July 2008](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf), Twitter didn't provide company email and told employees to use personal accounts for company business. That put work credentials, and hints about them, into accounts Twitter didn't control.

## What was actually going on

### A login page that answers every guess

Online password guessing only works if the server keeps answering. Each attempt costs the attacker a request, and a tool can send thousands. The defence is equally simple: after a few failures, slow down or lock the account. The FTC lists that Twitter didn't ["suspend or disable administrative passwords after a reasonable number of unsuccessful login attempts."](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf)

*Background, our explanation:* a lowercase dictionary word is among the first things any guessing tool tries. A word list is short compared with the space of random passwords, which is why a few thousand attempts could be enough. A long random password would have made the same tool useless; a lockout would have made even a weak password hard to find. Twitter had neither for admin accounts.

### The public page was also the admin door

Because admin logins went through the public login page, the attacker didn't need to know where an admin interface was, or even that a given account was an admin. Any username was a target, and an admin's username was just as reachable as anyone else's. The FTC says Twitter should have provided ["an administrative login webpage that is made known only to authorized persons and is separate from the login webpage provided to other users"](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf), and restricted admin access by other means, such as [to specified IP addresses](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf).

### Everyone was an admin

The blast radius came from privilege. One guessed password unlocked admin control because almost every employee had admin control. The FTC says Twitter should have [restricted each person's access according to the needs of their job](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf). With least privilege, a guessed password for a random employee would usually have been a guessed password for a non-admin.

### Password reuse across systems

The April intrusion shows the second path in. The attacker didn't touch Twitter's login page at first. They broke into a personal email account, found two similar passwords stored in plain text, and inferred the Twitter admin password from them. The FTC faults Twitter for not requiring admin passwords to be ["different from any password that the employee uses to access third-party programs, websites, and networks"](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf), for not prohibiting storage of admin passwords in plain text in personal email, and for not enforcing periodic changes, for example [every 90 days](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf).

```diagram
title: two paths to the same keys
flow!: guessing tool -> public login page -> dictionary-word admin password
flow!: personal email hacked -> similar passwords -> admin password inferred
flow!: admin control -> read private data -> reset any account
note: almost every employee had admin control
```

### Why the FTC cared

Twitter's privacy policy said it employed ["administrative, physical, and electronic measures designed to protect your information from unauthorized access."](http://web.archive.org/web/20260924013140/https://www.ftc.gov/news-events/news/press-releases/2010/06/twitter-settles-charges-it-failed-protect-consumers-personal-information-company-will-establish) It also told users that [only the author and recipient can view direct messages](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf) and that protected tweets were visible only to approved followers. The FTC's two counts are that these representations were false or misleading, given how admin access was secured. The private features were real at the product level, but anyone holding an admin password could see past them.

## How they fixed it

The complaint gives two dates that show changes in practice: employees stopped entering admin credentials into the public login page [after January 2009](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf), and near-universal admin access for employees ran [until July 2009](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf). Company email accounts existed from July 2008. The FTC's documents don't describe Twitter's incident response in more detail than that.

## What changed afterwards

Under the [June 2010 settlement](http://web.archive.org/web/20260924013140/https://www.ftc.gov/news-events/news/press-releases/2010/06/twitter-settles-charges-it-failed-protect-consumers-personal-information-company-will-establish), Twitter was barred for 20 years from misleading consumers about how it protects nonpublic information, and had to set up a comprehensive information security program assessed by an independent auditor [every other year for 10 years](http://web.archive.org/web/20260924013140/https://www.ftc.gov/news-events/news/press-releases/2010/06/twitter-settles-charges-it-failed-protect-consumers-personal-information-company-will-establish). The FTC notes that a consent agreement is not an admission of a law violation.

Admin tooling came back as an attack path later. In July 2020, attackers used phone pretexts to get into internal tools and took over high-profile accounts; see [Phone calls about the VPN gave attackers Twitter's account-takeover tools](/incidents/2020-07-twitter-phone-spear-phishing). The 2020 attackers needed social engineering and MFA approval; in 2009, a guessing tool was enough.

## The rule

Treat the admin plane as a separate system with stricter rules than the product. It gets its own login, not the public one. It gets lockout and rate limiting. Its credentials are unique, strong and never reused or stored in personal accounts, and today they should carry a phishing-resistant second factor. And it belongs to as few people as possible, each with only the powers their job needs.

The test is simple: if any one employee's password is guessed tomorrow, what can the attacker do? At Twitter in 2009 the answer was "read and impersonate anyone". The answer you want is "very little, and we'd see it".

## Sources

- [Federal Trade Commission, Complaint, In the Matter of Twitter, Inc., FTC File No. 0923093, June 2010 (archived PDF)](https://web.archive.org/web/20210210064047/https://www.ftc.gov/sites/default/files/documents/cases/2010/06/100624twittercmpt.pdf): the regulator's account of Twitter's admin access practices, both 2009 intrusions, and the security failures alleged.
- [Federal Trade Commission, "Twitter Settles Charges that it Failed to Protect Consumers' Personal Information", press release, 24 June 2010 (archived)](http://web.archive.org/web/20260924013140/https://www.ftc.gov/news-events/news/press-releases/2010/06/twitter-settles-charges-it-failed-protect-consumers-personal-information-company-will-establish): summary of the case, Twitter's privacy-policy statement, and the settlement terms.
