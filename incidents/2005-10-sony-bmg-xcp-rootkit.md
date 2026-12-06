---
title: "Sony BMG's copy-protection CDs installed a rootkit that hid anything named $sys$"
dek: "To keep its DRM from being removed, Sony BMG's XCP software patched the Windows kernel to hide every file, registry key and process whose name began with $sys$. Mark Russinovich found it with a rootkit scanner; any malware could use the same cloak, and deleting it by hand disabled the CD drive."
belief: "Sony BMG thought hiding its copy protection from users would stop them removing it. The cloak hid any $sys$ file, including malware's."
date: 2005-10-31
published: 2026-12-06
company: Sony BMG
kind: security-breach
topics: [security, supply-chain, software-bug]
stack: [windows, kernel-driver, drm, rootkit]
impact: "Sony BMG sold about 3 million XCP CDs; the software hid itself from Windows and security tools, opened a hiding place for malware, could not be easily uninstalled, and removing it manually disabled the CD drive."
detected_by: third-party
rule: "Never ship code that hides itself from the owner of the machine. Any mechanism that conceals your software conceals everything that matches it, and an uninstall path is part of the product."
postmortem: http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx
sources: [http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx, https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf, http://web.archive.org/web/20261030125103/https://www.ftc.gov/news-events/news/press-releases/2007/01/sony-bmg-settles-ftc-charges]
---

# Sony BMG's copy-protection CDs installed a rootkit that hid anything named $sys$

On 31 October 2005, Mark Russinovich, a Windows internals expert, published a blog post about a scan he'd run on his own PC. He was testing a new version of his RootkitRevealer tool and was ["shocked to see evidence of a rootkit"](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx): a hidden directory, several hidden device drivers and a hidden application.

He was careful about what he installed, so he dug in. The rootkit came from a music CD: Sony BMG's [*Get Right with the Man* by the Van Zant brothers](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx), which he'd bought from Amazon. Its copy-protection software, XCP from a company called First 4 Internet, had installed itself and then hidden itself from Windows.

The US Federal Trade Commission later charged that Sony BMG's hidden software [created security vulnerabilities that could allow hackers and other third parties to gain access to consumers' computers](http://web.archive.org/web/20261030125103/https://www.ftc.gov/news-events/news/press-releases/2007/01/sony-bmg-settles-ftc-charges). Sony BMG had sold [approximately 3 million XCP CDs](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf).

## What happened

- **April 2005.** Sony BMG starts selling CDs with XCP software, according to the [FTC complaint](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf). It also sells CDs with another DRM product, MediaMax. In all, DRM software goes on [over 100 music CD titles](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf).
- **On insertion into a Windows PC.** An end-user licence agreement appears. Accept it, and the DRM software installs; reject it, and the CD ejects. Without the software, the audio files [can't be accessed on a Windows computer's CD drive](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf).
- **Late October 2005.** Russinovich's scan finds the cloaked files. He traces them to the Sony BMG CD and [publishes his analysis on 31 October 2005](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx).
- **Before December 2005.** Getting an uninstaller requires visiting a website, filling in a form with your email address, waiting for an email and installing another program, per the [FTC](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf).
- **30 January 2007.** The FTC announces its [settlement with Sony BMG](http://web.archive.org/web/20261030125103/https://www.ftc.gov/news-events/news/press-releases/2007/01/sony-bmg-settles-ftc-charges).

## What the engineers believed

Neither Sony BMG nor First 4 Internet published a design rationale, so this is our reading of what the design implies.

The goal of DRM is to limit copying, here to [three physical copies](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf) made directly from the CD. DRM that a user can see is DRM a user can stop or delete. So the design choice was to make the software invisible: not listed in Add/Remove Programs, and hidden from the operating system itself.

The implied belief is that hiding is a form of protection, and that the only party affected by the hiding is the user trying to remove the DRM. Russinovich's analysis shows why that's wrong: a cloak doesn't know whose files it's hiding.

## What was actually going on

### How the cloak worked

Russinovich's post is a clear walk-through of a kernel-mode rootkit, worth reading in full. The short version:

*Windows background, from Russinovich:* every kernel service exported to applications has a pointer in the kernel's [system service table](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx). If a driver replaces an entry with a pointer to its own function, the kernel calls the driver's function every time an application uses that API, and the driver controls what the API returns.

Dumping that table with a kernel debugger showed several patched functions. They pointed into a driver called `Aries.sys`, itself one of the hidden files, in a directory named `$sys$filesystem`. Disassembling it, he found the rule: the driver hides [any file, directory, registry key or process whose name begins with "$sys$"](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx). He tested it by copying Notepad to `$sys$notepad.exe`, and it disappeared.

### A cloak for anyone

That prefix rule is the security vulnerability. The cloak isn't tied to Sony's own files. Any program that names itself `$sys$something` becomes invisible to Windows and to the security software running on it. The FTC put it plainly: malicious software ["can exploit the cloaking technology to conceal itself from the computers' security software."](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf)

So a CD bought from a shop gave every future piece of malware on that PC a free hiding place, installed with kernel privileges.

```diagram
title: why the cloak was a vulnerability
flow: XCP installs Aries.sys -> patches system calls -> hides $sys$ names
flow!: malware named $sys$x -> hidden from Windows -> hidden from antivirus
note: the filter matched a prefix, not Sony's files
```

### Disguised and hard to remove

The rest of the design made things worse:

- **A misleading name.** One hidden process, `$sys$DRMServer.exe`, ran a service called ["Plug and Play Device Manager"](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx), which Russinovich read as an attempt to look like a core part of Windows.
- **Constant overhead.** Even with the player closed, it used [between one and two percent](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx) CPU, scanning the executables of running processes every two seconds.
- **Loaded even in Safe Mode.** The drivers were configured as boot-start drivers or in groups that load in Safe Mode, which would make recovery ["extremely difficult"](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx) if one had a bug that stopped Windows booting.
- **An unsafe unload.** The driver supported unloading, which is never safe for a driver that patches the system call table; a thread about to enter a hooked function [could jump into invalid memory](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx). Russinovich also noted system call hooking doesn't work at all on 64-bit Windows.
- **No uninstaller.** Nothing in Add/Remove Programs, nothing on the CD, nothing on the vendor's site, and nothing in the licence agreement saying it couldn't be uninstalled.

### Deleting it broke the CD drive

Russinovich did what a careful user would: deleted the driver files and their registry keys and rebooted. His CD drive [vanished from Explorer](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx).

Another hidden driver, `Crater.sys`, had registered itself as a lower filter driver on the CD-ROM device. Windows lets drivers sit above or below another driver to see its I/O; if a registered filter's file is missing, Windows doesn't start the device. Removing the registration needed the Local System account, because of the key's permissions. Russinovich used his own PsExec tool to run Regedit as Local System, deleted the filter entries (one more on the IDE channel, from `Cor.sys`), and got his drive back.

His conclusion: ["most users that stumble across the cloaked files with a RKR scan will cripple their computer if they attempt the obvious step of deleting the cloaked files."](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx) The FTC complaint makes the same finding: removing XCP manually before an uninstall tool was readily available [rendered the CD-ROM drive inoperable](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf).

### Not only XCP

The FTC found problems with the other DRM product too. MediaMax 5.0 created a ["privilege escalation vulnerability"](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf) that could let someone with low-privilege physical access take full control of the PC, and some of its files were installed [even if the user rejected the licence agreement](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf). The bundled media player on many CDs also contacted Sony BMG's servers, sending the user's IP address and an album identifier to fetch images and promotional messages, which the FTC said wasn't adequately disclosed.

## How they fixed it

The FTC records that, before December 2005, uninstalling required a web form and an emailed download, implying a more accessible uninstall tool after that. The [settlement](http://web.archive.org/web/20261030125103/https://www.ftc.gov/news-events/news/press-releases/2007/01/sony-bmg-settles-ftc-charges) required Sony BMG to provide, for two years, an uninstall tool and patches to repair the security vulnerabilities its software had created, advertised on its website.

## What changed afterwards

Under the [FTC settlement](http://web.archive.org/web/20261030125103/https://www.ftc.gov/news-events/news/press-releases/2007/01/sony-bmg-settles-ftc-charges), Sony BMG had to:

- clearly disclose copying and playback limits on future CD packaging;
- stop installing content-protection software without consumer consent, and stop installing software that hides itself or prevents its removal;
- provide a reasonable way to uninstall any such software;
- let consumers exchange affected CDs bought before 31 December 2006;
- reimburse consumers [up to $150](http://web.archive.org/web/20261030125103/https://www.ftc.gov/news-events/news/press-releases/2007/01/sony-bmg-settles-ftc-charges) for damage to their computers from trying to remove the software;
- not use the listening data it had already collected for marketing.

## The rule

Never ship software that hides from the owner of the machine. A cloak is a general-purpose mechanism: XCP hid whatever matched `$sys$`, so it hid malware as well as DRM, and it hid itself from the security tools meant to protect the user.

And treat removal as part of the product. If your software hooks the kernel or registers filter drivers, its uninstall has to undo every hook in the right order, and it has to exist from day one. Software you can't remove safely isn't protected. It's a liability you've installed on your customers' computers.

## Sources

- [Mark Russinovich, "Sony, Rootkits and Digital Rights Management Gone Too Far", Sysinternals / TechNet blog, 31 October 2005 (archived)](http://web.archive.org/web/20100428161458/http://blogs.technet.com:80/markrussinovich/archive/2005/10/31/sony-rootkits-and-digital-rights-management-gone-too-far.aspx): the original technical analysis of XCP's kernel rootkit, its cloaking rule, CPU usage, boot configuration and the broken CD drive after manual removal.
- [Federal Trade Commission, Complaint, In the Matter of Sony BMG Music Entertainment, FTC File No. 0623019, 2007 (archived PDF)](https://web.archive.org/web/20210212091638/https://www.ftc.gov/sites/default/files/documents/cases/2007/01/070130cmp0623019.pdf): the regulator's findings on XCP and MediaMax, sales figures, the security vulnerabilities and removal difficulties.
- [Federal Trade Commission, "Sony BMG Settles FTC Charges", press release, 30 January 2007 (archived)](http://web.archive.org/web/20261030125103/https://www.ftc.gov/news-events/news/press-releases/2007/01/sony-bmg-settles-ftc-charges): summary of charges and settlement terms.
