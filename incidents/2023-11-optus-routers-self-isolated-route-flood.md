---
title: "About 90 Optus routers protected themselves at the same moment and took the whole Optus network down"
dek: "A peering router Optus relied on was down for a routine upgrade, so routing information came in through an alternate one that was configured differently. The flood of routes tripped a default self-protection limit on about 90 Cisco provider-edge routers, and each one disconnected itself from the core."
belief: "Optus believed its layered redundancy could absorb one peering link going down for maintenance. A default safety limit on about 90 routers made each of them disconnect at once."
date: 2023-11-08
published: 2026-12-06
company: Optus
kind: outage
topics: [bgp, networking, config-change, cascading-failure]
stack: [bgp, ipv6, cisco, routers]
impact: "All Optus internet, mobile and fixed-line services in Australia failed from 4:05am AEDT; an estimated 10.2 million subscribers were affected, at least 2,697 Triple Zero calls failed, and Optus declared the outage over at 4pm."
rule: "A protective limit that every router in a tier shares is not a safety net, it is a synchronized kill switch. Know every default failsafe in your network, and make sure one bad input cannot trip all of them at once."
postmortem: https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage
sources: [https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage, https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442]
---

# About 90 Optus routers protected themselves at the same moment and took the whole Optus network down

At [4.05am Australian Eastern Daylight Time on 8 November 2023](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage), every internet, mobile and fixed-line service on the Optus network in Australia stopped working at once. The Senate committee that investigated estimated [10.2 million Optus subscribers were affected](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage), plus customers of smaller carriers that run on the Optus network.

The effects went well beyond phones. The committee records that hospitals, banks, train operators and government agencies were hit. Metro Trains Melbourne had [an hour-long shutdown](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) because drivers couldn't reach the control centre. Optus told the committee that [around 50 per cent of payment terminals](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) were unable to switch to another provider. Optus first told the Senate that 229 Triple Zero (emergency) calls had failed, then corrected that in January 2024: the figure was [at least 2697 calls](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage).

Optus declared the outage over [at 4.00pm](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage), with services restored for 99 per cent of customers. The cause was not an attack or a failed device. The routers did exactly what they were configured to do.

## What happened

All times AEDT, from the [Senate committee's timeline](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) unless marked otherwise.

- **4.05am.** Nationwide outage of all Optus internet, mobile and fixed-line services.
- **4.37am.** The Optus network team is "fully engaged".
- **4.38am.** Optus issues a nationwide alert to frontline teams.
- **6.33am.** Optus issues its first public statement.
- **7.02am.** Optus tells the regulator, ACMA, about the effect on Triple Zero calls.
- **10.20am.** Optus says it is "confident" a cyberattack was not the cause.
- **10.21am.** Optus later said it found that [resetting routing connectivity addressed the loss of network services](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442) at this time.
- **10.30am.** Optus begins a hard reboot of the network.
- **10.38am.** Consumer internet services start coming back.
- **2.00pm.** Services restored for the "vast majority" of customers; [98 per cent of Radio Access Network sites](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) restored.
- **4.00pm.** Services restored for 99 per cent of customers. Optus declares the outage over. Slow and intermittent access continues overnight for some.

## What the engineers believed

Optus's network was built with layers of redundancy, and the outage started during a routine event those layers were supposed to absorb. Optus received routing information from Singtel's international peering network, STiX. Singtel was running a [routine software upgrade](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) at one STiX location in North America, according to [iTnews's reading of the filings](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442). One peering link going away for maintenance is an ordinary night for a carrier.

Then-CEO Kelly Bayer Rosmarin described the expectation to the committee: the network should have had enough redundancy to manage traffic being redirected from one link during an upgrade. She also described what Optus had not modelled:

> "we did not have an articulated clear risk that each one of our 90 routers would independently shut itself down at the same time, using a failsafe on those Cisco routers that our team was not aware of." ([Senate committee](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage))

The belief, in short, was that the redundancy would absorb a lost link. By the CEO's own account, the team wasn't even aware of the failsafe that would take every one of those routers out at once.

## What was actually going on

### Background: routing tables and prefix limits

*Background, not from the Optus sources:* routers exchange reachability information with BGP, where each route is a "prefix", a block of addresses. A router keeps every prefix it learns in memory. A peer that suddenly sends far more prefixes than usual can exhaust that memory or the router's processing capacity, so router operating systems let you set a limit on how many prefixes a session or router will accept. When the limit is exceeded, the protective action is typically to tear down the session or isolate the router. It's sensible behaviour for one router facing one misbehaving neighbour.

### The alternate path was configured differently

With the usual STiX peering router under maintenance, the routing information arrived through [an alternate Singtel peering router](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442). Bayer Rosmarin told the committee the diverted traffic went through another link that [happened to be configured differently](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage), and it propagated through Optus's network in a way that triggered the failsafes.

Optus's 13 November statement, quoted by the committee, described it as routing information changes that [propagated through multiple layers in our network and exceeded preset safety levels on key routers](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage). Equipment logs during the incident showed [multiple Border Gateway Protocol (BGP) IPv6 prefixes exceeding threshold alerts](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442), according to Optus's submission as reported by iTnews.

### The failsafe was a default

Optus's written submission put the cause in one sentence: [approximately 90 PE [provider edge] routers automatically self-isolating](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442) to protect themselves from an overload of IP routing information, with limits that were [default settings provided by the relevant global equipment vendor (Cisco)](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442).

Lambo Kanagaratnam, Optus's Managing Director of Networks, explained what self-isolation meant for the network: [almost 90 routers across the country](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) reached the preset limit, shut down, and "effectively disconnected all these levels of redundancy." Redundancy assumes failures are independent. These weren't. Our reading: routers running the same vendor default, fed the same flood of routes, all made the same decision at the same moment.

Cisco's response was brief: [Cisco routers performed as configured](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage).

```diagram
title: the same safety limit, everywhere at once
flow: one router flooded -> trips limit -> others carry on
flow!: route flood -> ~90 PE routers trip -> core cut off
note: a failsafe shared by every router in a tier fails them all together
```

### The disputed "root cause"

The sources record a public disagreement over blame. Optus initially pointed at the upgrade on STiX. Singtel replied that while it had done a routine upgrade, [the upgrade was not the root cause](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) and that a large increase in addresses had triggered preset failsafes in Optus's network. Optus's later account to the Senate called the STiX update the "trigger event" and its own improperly configured routers the "root cause"; Bayer Rosmarin said Optus's root-cause statement had been agreed with Singtel and that Singtel's was [not a contradiction but rather a clarification](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage). iTnews noted that Optus did not say why the defaults were in use or [how long the routers had operated with these defaults in place](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442).

### Why Triple Zero calls failed

Normally an Australian mobile that can't reach its own network can make an emergency call over another carrier's. Many couldn't that morning. The government's post-incident review, quoted by the committee, found that Optus's network [automatically wilted its 4G and 5G towers](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage), but some 3G towers stayed live while unable to carry calls because the core had failed. Optus suggested it was the presence of these live towers that stopped some Optus mobiles from seeking out alternative networks for their emergency calls. Telstra said the Triple Zero system itself operated normally throughout.

## How they fixed it

iTnews, reporting Optus's submission, said engineers spent [the first six hours or so](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442) pursuing six possible explanations in parallel, including Optus's own overnight works (rolled back, no effect), DDoS, network authentication and other vendors. The BGP threshold alerts became the leading hypothesis, and resetting routing connectivity worked at 10.21am.

Recovery was physical as well as logical. Kanagaratnam said [around 100 devices across 14 locations](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) had to be rebooted. Engineers then reintroduced traffic to the mobile core [carefully and methodically](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442) to avoid a signalling surge on the network. Optus said [150 engineers and technicians](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442) worked directly on investigation and restoration, supported by another 250 staff and five vendors.

## What changed afterwards

Optus performed unspecified "resiliency" works on the network between 8 and 13 November, according to [iTnews](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442). The CEO announced her resignation on [20 November 2023](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage).

The government's review made [18 recommendations](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage), all of which the government said it would implement. Two speak directly to the engineering failure: carriers should run end-to-end Triple Zero testing every six months, and network operators should be able to [remotely access and activate network management tools](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage) when the core network is down. The regulator, ACMA, opened an investigation into Optus's compliance with emergency call rules.

## The rule

Every protective limit in your network is also a way to fail. When the same limit, with the same default value, sits on every device in a redundant tier, one bad input trips all of them together, and the redundancy disappears exactly when you need it. Inventory your failsafes, including vendor defaults you never set, and ask what happens if one event trips every instance of each at once.

The emergency-call failure adds a second point (interpretation): a node that is up but can't do its job is often worse than one that is down, because clients trust it and don't fail over. The live 3G towers that couldn't carry calls stopped phones from finding a network that could.

## Sources

- [Parliament of Australia, Senate Environment and Communications References Committee, "Optus Network Outage" report, Chapter 2: The Optus network outage](https://www.aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/OptusNetworkOutage/Report/Chapter_2_-_The_Optus_network_outage): the Senate inquiry's chronology, impact figures, Optus, Singtel and Cisco statements, sworn testimony from Optus executives, the Triple Zero findings and the government review's recommendations.
- [iTnews, "Optus outage blamed on edge router default settings"](https://www.itnews.com.au/news/optus-outage-blamed-on-edge-router-default-settings-602442): reporting on Optus's written submission to the Senate, including the ~90 PE routers, Cisco default limits, BGP IPv6 prefix threshold alerts and the restoration effort.
