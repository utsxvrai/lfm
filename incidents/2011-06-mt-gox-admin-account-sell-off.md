---
title: "A leftover admin account crashed Mt. Gox's Bitcoin price to one cent"
dek: "When Mt. Gox changed hands, the previous owner kept an admin account to audit commissions. An attacker got into it, gave himself bitcoins that didn't exist, and sold them, driving the price from $17.50 to $0.01 in 30 minutes. Mt. Gox suspected the admin's password came from its user database, leaked through a SQL injection with weakly hashed passwords."
belief: "Mt. Gox kept an admin account for the previous owner just to audit commissions. It could also create balances out of nothing, and someone stole it."
date: 2011-06-20
published: 2026-12-06
company: Mt. Gox
kind: security-breach
topics: [auth, security, data-leak]
stack: [sql, md5]
impact: "An attacker sold unbacked bitcoins from a compromised admin account, driving Mt. Gox's price from $17.50 to $0.01 within 30 minutes and withdrawing about 2000 BTC; the exchange's user list with hashed passwords was leaked."
detected_by: engineers
rule: "An account kept 'just to look' should only be able to look. Least privilege applies most of all to accounts left over from a handover."
postmortem: https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html
sources: [https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html]
---

# A leftover admin account crashed Mt. Gox's Bitcoin price to one cent

On 20 June 2011, [at approximately 3:00am Japan time](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html), someone logged into an administrator account at Mt. Gox, then the exchange that described itself as [the world's leading Bitcoin exchange](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html). Using the account's permissions, they gave themselves a large number of bitcoins and started selling.

The price on the exchange went [from $17.50 to $0.01 within the span of 30 minutes](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html). With bitcoins briefly worth a cent each, the attacker was able to make a larger withdrawal, and got out [approximately 2000 BTC](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html) before Mt. Gox's security measures stopped them.

The account wasn't a normal admin's. It belonged to the exchange's **previous owner**, kept after the sale for an audit job that only needed to read numbers. Separately, Mt. Gox found a SQL injection flaw that it suspected had let someone read its user database, and it speculated that the admin account's credentials came from there. Its own conclusion was blunt: ["The admin account responsible had more permissions than necessary"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).

## What happened

From Mt. Gox's [press release clarifying the incident](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html):

- **March 2011.** Tibanne Co. Ltd. buys MtGox.com. Under the purchase agreement, Tibanne must pay the previous owner a percentage of commissions for a period. To audit that percentage, the previous owner keeps an admin-level user account.
- **Before 20 June.** That account is compromised. Mt. Gox says it has not been able to determine how the credentials were obtained.
- **20 June, about 3:00 AM JST.** An unknown person logs into the compromised admin account and, using its permissions, arbitrarily assigns himself a large number of bitcoins, then sells them on the exchange.
- **Within 30 minutes.** The price falls from $17.50 to $0.01. The attacker withdraws about 2000 BTC before security measures stop further action.
- **"Late last week"**, as the release puts it (the release doesn't give a date). Mt. Gox discovers a SQL injection vulnerability in its code that it suspects gave an attacker read-only access to the user database.
- **After that.** Mt. Gox confirms its list of emails, usernames and hashed passwords has been released on the Internet, and that many simple passwords have been cracked.
- **26 June 2011.** Mt. Gox relaunches the service together with a new site with [greatly improved security and back end](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).

## What the engineers believed

The audit account looked like a contractual detail, not a security risk. The previous owner was owed a share of commissions; to check the numbers, he needed to see them; so he kept an account. In a business handover, that seems like a reasonable courtesy.

What nobody seems to have asked is what that account could **do**. Mt. Gox admits it was an [admin level user account](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html), and its permissions were enough to [arbitrarily assign](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html) bitcoins to an account. The need was read access to commission figures. The grant was full control.

The second belief was about the exchange's ledger. Mt. Gox writes that for a brief period, the number of bitcoins on the exchange [vastly outnumbered the Bitcoins in our wallet](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html), and adds: ["Normally, this should be impossible."](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html) It was possible, because an admin could write numbers into accounts directly.

## What was actually going on

### Balances that were just numbers

*Background:* an exchange like Mt. Gox keeps two records of bitcoin: the real coins in its wallet, and each user's balance in its own database. Trading happens entirely in the database; only withdrawals touch the wallet. As long as every database balance is backed by real coins, those two stay in step.

The attacker used the admin account to add bitcoins to his own balance with nothing behind them. Mt. Gox stresses that these weren't taken from other users. They were ["simply numbers with no wallet backing"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html). But on the exchange, a number in your balance can be sold like any other, so the attacker sold a huge quantity into the order book. Buyers' orders were filled at lower and lower prices until the price hit a cent.

### Why crash the price first

*Interpretation, not stated in the release:* the release says that ["With the price low, the thief was able to make a larger withdrawal"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html). That implies a withdrawal limit based on value, not on number of coins. If the limit is worth a fixed number of dollars, then the cheaper bitcoin is, the more bitcoins fit under it. The attacker's own selling made bitcoin nearly worthless on Mt. Gox for a short time, which raised how many coins they could take out. Those 2000 BTC **were** real coins from the wallet, and Mt. Gox said it would [replace them at its own expense](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).

Mt. Gox itself remarks on the ["relatively small amount of damage considering what was potentially possible"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).

### Where the password probably came from

Mt. Gox found a SQL injection vulnerability that it suspected had given an attacker [read-only access to the Mt. Gox user database](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html). That database held:

- plain-text email addresses and usernames,
- **unsalted MD5** password hashes for accounts that hadn't logged in since the ownership transfer,
- **salted MD5** hashes for accounts created or used after it.

Mt. Gox speculates that the admin account's credentials came from this database. The password ["would have been hashed but it may not have been strong enough to prevent cracking"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).

*Background:* MD5 is a fast hash, designed for checksums rather than passwords. Fast is bad here: an attacker with the hashes can try enormous numbers of guesses offline. Without a salt, the same password has the same hash for every user, so precomputed tables crack many at once. Old accounts had no salt at all. The release doesn't say which kind of hash the admin account had, only that its password [may not have been strong enough to prevent cracking](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).

```diagram
title: from a SQL bug to a one-cent bitcoin
flow: SQL injection -> user DB copied -> MD5 hashes cracked
flow!: old admin login -> mint unbacked BTC -> sell to $0.01 -> withdraw
note: the audit account only needed to read, but it could write balances
```

So two separate weaknesses lined up: a leak that exposed weakly hashed credentials, and an over-privileged account those credentials unlocked.

## How they fixed it

The release doesn't give a detailed incident timeline for the response. What it describes:

- Mt. Gox's security measures stopped further action after the 2000 BTC withdrawal.
- The 2000 BTC would be replaced at Mt. Gox's expense. Apart from the admin account, Mt. Gox said, no user account was manipulated and [all BTC and cash balances remain intact](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).
- Users were told to change any password they'd reused elsewhere and to watch for phishing, since their email addresses were now public. Mt. Gox thanked Google for proactively flagging and temporarily locking Gmail accounts that appeared in the stolen list.
- On 26 June the service relaunched on a new site.

## What changed afterwards

From the release:

- **Password storage.** The new site used [SHA-512 multi-iteration, triple salted hashing](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html), and Mt. Gox said it would enforce strong passwords.
- **Separate withdrawal password**, planned, apart from the login password.
- **One-time password keys**, planned.
- **Assume breach.** Mt. Gox said it was now operating ["under the presumption that another security breach will happen"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html) and building layers of fail-safes to limit the damage.

It was also candid about the root cause. The old system ["was built as a hobby when Bitcoins were worth pennies a piece"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html), not to handle millions of dollars a day. And while it could blame the owner of the compromised account, ["at the end of the day the responsibility to secure the site and protect our users rests with us"](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html).

## The rule

The audit account needed to read commission figures. It could create money. Every account should have the narrowest permissions its job needs, and accounts that exist because of a deal, a migration or a handover deserve extra suspicion, because nobody uses them day to day and nobody watches them.

Two more lessons, as interpretation. First, in any system that tracks money, the internal ledger should be checked continuously against what really backs it; Mt. Gox's own words were that the mismatch "should be impossible", and an automated reconciliation would have made it alarm the moment it happened. Second, password storage is a security control even for a site that "only" leaks read-only data: if Mt. Gox's own speculation is right, weakly hashed passwords turned a database leak into a working admin login.

## Sources

- [Mt. Gox, "Clarification of Mt. Gox compromised accounts and major Bitcoin sell-off", press release, June 2011 (Internet Archive copy)](https://web.archive.org/web/20120112163825/https://mtgox.com/press_release_20110630.html): Mt. Gox's official account of the admin compromise, the sell-off, the SQL injection and database leak, and its remediation and planned changes.
