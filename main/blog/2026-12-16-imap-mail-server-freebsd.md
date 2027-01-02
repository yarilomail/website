---
date: 16 Dec 2026
category: Deployment
title: "How to run a self-hosted IMAP mail server on FreeBSD"
link: /blog/2026-12-16-imap-mail-server-freebsd.html
image: /blog/2026-12-16-imap-mail-server-freebsd.png
imageAlt: "The BSD daemon relaxes with a cocktail under the YariloMail sun, now that the self-hosted IMAP mail server runs on FreeBSD from the ports tree"
description: "YariloMail is now in the FreeBSD ports tree as mail/yarilo: install the open-source IMAP and JMAP server with pkg or ports and run it without root."
---

# How to run a self-hosted IMAP mail server on FreeBSD

*16 December 2026*

FreeBSD has long been a home for mail servers: a stable base system, jails, ZFS and a ports tree that builds everything the same way. As of 15 December 2026 the tree has one more. YariloMail, an open-source mail server that is an IMAP server and a JMAP server in one, is now the port `mail/yarilo`. This post shows how to install it, start it and run a self-hosted mail server on FreeBSD without anything running as root but the supervisor.

![The BSD daemon relaxes with a cocktail under the YariloMail sun, now that the self-hosted IMAP mail server runs on FreeBSD from the ports tree](/blog/freebsd-daemon-yarilo-sun.webp)

## What the port gives you

`mail/yarilo` builds the current release, 2.4.9, with the Go of the ports tree. One install brings:

- **The protocols:** IMAP, POP3, Submission, LMTP for delivery from the local MTA, ManageSieve and JMAP, each behind a login proxy that terminates TLS.
- **An rc.d script** that starts one supervisor, `yarilo-master`, which starts every component and starts again one that dies.
- **Its own account**, `yarilo` (uid and gid 801), the directories for mail, state and logs, and log rotation through `newsyslog`.
- **Two options:** `FTS`, on by default, for full-text search on Xapian, and `REDIS` for state shared across several hosts.

## Install it

Once the FreeBSD package builders have built it, the binary package is one command:

```sh
pkg install yarilo
```

To build it yourself, update the ports tree and build the port. `make config` sets the options first:

```sh
cd /usr/ports/mail/yarilo && make install clean
```

Installing creates the account and the directories and starts nothing.

## Start it

The port ships a sample configuration for one host. Copy it, put the TLS certificate and key in place and enable the service:

```sh
install -o root -g yarilo -m 0640 /usr/local/etc/yarilo/yarilo.yaml.sample /usr/local/etc/yarilo/yarilo.yaml
install -o root -g yarilo -m 0640 key.pem /usr/local/etc/yarilo/tls/key.pem
install -o root -g wheel -m 0644 cert.pem /usr/local/etc/yarilo/tls/cert.pem
sysrc yarilo_enable=YES
service yarilo start
```

`service yarilo status` lists the components, and `service yarilo restart imap` restarts one of them without touching the rest. Mail is stored under `/var/mail/vhosts`, logs go to `/var/log/yarilo`.

## Mail ports without root

The listeners need ports below 1024: 143 and 993 for IMAP, 587 and 465 for Submission, 110 and 995 for POP3, 24 for LMTP. On FreeBSD the account gets them through `mac_portacl(4)`, so no component runs as root. To go a step further, the login proxies can run as an account of their own, which reaches neither the mail nor the users database. The documentation walks through both: [running YariloMail on FreeBSD](https://doc.yarilomail.org/latest/installation/single_host.html#running-on-freebsd).

## Delivery from Postfix

Postfix stays the MTA and hands each message to YariloMail over LMTP:

```sh
postconf -e virtual_transport=lmtp:inet:127.0.0.1:24
```

## Where to go next

- The port on [FreshPorts](https://www.freshports.org/mail/yarilo/).
- [One host without Kubernetes](https://doc.yarilomail.org/latest/installation/single_host.html): the processes, accounts, databases and the full configuration file.
- [JMAP vs IMAP](/blog/2026-12-16-jmap-vs-imap.html): why a mail server should offer both protocols.

A FreeBSD mail server no longer needs a hand-built stack: `mail/yarilo` gives you a self-hosted mail server with IMAP and JMAP from the ports tree, under an rc.d script you already know. If something in the port does not work as described, open an issue on [GitHub](https://github.com/yarilomail/yarilo/issues).
