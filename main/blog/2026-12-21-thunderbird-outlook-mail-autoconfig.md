---
date: 21 Dec 2026
category: Mail clients
title: "Mail autoconfig: Thunderbird and Outlook find your server"
link: /blog/2026-12-21-thunderbird-outlook-mail-autoconfig.html
image: /blog/2026-12-21-thunderbird-outlook-mail-autoconfig.png
imageAlt: "The orange autoconfig robot at the front desk of the YariloMail hotel hands a laptop and a phone the same guest pass for the IMAP, POP3 and SMTP rooms 993, 995, 465 and 587 of a self-hosted mail server, and points CalDAV, CardDAV and JMAP down the corridor"
description: "Let Thunderbird and Outlook set themselves up for your self-hosted mail server: yarilo-autoconfig, part of YariloMail, works in front of any IMAP server."
---

# Mail autoconfig: Thunderbird and Outlook find your server

*21 December 2026*

You run your own mail. A user opens Thunderbird or Outlook, types an address and a password, and waits. If the app cannot work out which IMAP server and which ports to use, it gives up and asks for host names, ports and TLS modes, and the user writes to you. Mail autoconfiguration answers that question for the app. This post shows how the apps look for their settings, and how `yarilo-autoconfig`, the autoconfig service of YariloMail, answers them for a self-hosted mail server.

![The orange autoconfig robot at the front desk of the YariloMail hotel hands a laptop and a phone the same guest pass for the IMAP, POP3 and SMTP rooms 993, 995, 465 and 587 of a self-hosted mail server, and points CalDAV, CardDAV and JMAP down the corridor](/blog/autoconfig-hotel-yarilo.webp)

## How mail apps look for their settings

Each app has its own way, and a domain needs to answer all of them:

- **Thunderbird and Thunderbird for Android** take the domain's first MX record, drop its first label and ask `autoconfig.` on what is left. With MX `mx.example.net` they ask `autoconfig.example.net` for an XML file.
- **FairEmail** reads the same XML file, and also the SRV records of RFC 6186.
- **Classic Outlook for Windows** follows the SRV record `_autodiscover._tcp` of the mail domain to an Autodiscover host and asks there.
- **Apple Mail, the Gmail app, the new Outlook and Outlook mobile** do not read any of this. Their users enter the hosts and ports by hand, so publish those on your help page too.

A trap worth knowing: if the first MX of a domain belongs to someone else, such as a spam filtering service, Thunderbird asks that provider instead of you and gets nothing.

## yarilo-autoconfig: part of YariloMail, no stack required

`yarilo-autoconfig` is the YariloMail service that gives these answers. It comes from the same project, under the same AGPL-3.0 licence, and its documentation lives with the rest of YariloMail. At the same time it is a separate program with its own image and Helm chart: it does not need the YariloMail IMAP server, calls no API of it and keeps no list of domains. Give it the host names of your IMAP server and your SMTP submission server, and it works in front of any open-source mail server you already run.

What it answers:

- the **autoconfig XML** for Thunderbird and FairEmail;
- the **POX Autodiscover** answer for classic Outlook;
- **redirects** from `/.well-known/caldav`, `/.well-known/carddav` and `/.well-known/jmap` to the addresses you set, for a user who types the autoconfig host into a calendar, contacts or JMAP app.

Every address gets the same hosts and ports. The service never looks an address up, so nobody can use it to find out which mailboxes exist.

## The ports it hands out

IMAP and POP3 are offered with TLS from the first byte, and submission with implicit TLS comes before STARTTLS, as RFC 8314 recommends:

- **IMAP** on 993;
- **POP3** on 995, only if you set a POP3 host;
- **SMTP submission** on 465 and 587. Thunderbird gets both, 465 first; Outlook takes one, 465 unless you turn it off.

## Running it

On Kubernetes, install the chart with the two required hosts and both names on the Ingress:

```sh
git clone https://github.com/yarilomail/yarilo-autoconfig.git
helm upgrade --install yarilo-autoconfig ./yarilo-autoconfig/helm -n mail \
  --set config.imap_host=imap.example.net \
  --set config.smtp_host=smtp.example.net \
  --set ingress.enabled=true \
  --set ingress.tlsSecretName=autoconfig-tls \
  --set 'ingress.hosts={autoconfig.example.net,autodiscover.example.net}'
```

Without Kubernetes, run the image `0kaba0/yarilo-autoconfig` from Docker Hub behind the reverse proxy that already serves HTTPS for your domain, with `IMAP_HOST` and `SMTP_HOST` set. It listens on port 8080 and stops at start with a list of every setting it does not accept.

## The DNS records

Each mail domain points the apps at your hosts. With `customer.example` as the mail domain and `example.net` as yours:

```
customer.example.                     IN  MX   10 mx.example.net.
_autodiscover._tcp.customer.example.  IN  SRV  0 0 443 autodiscover.example.net.
_imaps._tcp.customer.example.         IN  SRV  0 1 993 imap.example.net.
_submissions._tcp.customer.example.   IN  SRV  0 1 465 smtp.example.net.
_submission._tcp.customer.example.    IN  SRV  10 1 587 smtp.example.net.
```

Do not create `autodiscover.customer.example` in any form, not even with a wildcard record. Outlook tries that name before the SRV record, stops at the certificate error it gets there and never reads the SRV record.

These records only help while the name servers that hold them answer. If your DNS runs on one server, a secondary DNS service such as [SecondDNS](https://seconddns.com/) keeps the records, and the MX with them, reachable when that server is down.

## Checking it

Ask the way Thunderbird asks:

```sh
curl -s 'https://autoconfig.example.net/mail/config-v1.1.xml?emailaddress=alice@customer.example'
```

Then check the records of a mail domain. The last command must return nothing:

```sh
dig MX customer.example +short
dig SRV _autodiscover._tcp.customer.example +short
dig A autodiscover.customer.example +short
```

## Where to go next

- [Mail client autoconfiguration](https://doc.yarilomail.org/latest/installation/autoconfig.html): every setting of the chart, the Outlook request and the clients that need manual setup.
- [DNS for a mail domain](https://doc.yarilomail.org/latest/installation/dns.html): the MX, SPF, DKIM and DMARC records every domain needs.
- [Mail apps that were tested](https://doc.yarilomail.org/latest/installation/clients.html) against the YariloMail IMAP server and JMAP server.

`yarilo-autoconfig` is one piece of YariloMail, the open-source mail server with IMAP and JMAP, and it is useful on its own in front of any self-hosted mail server. If an app does not set itself up as described here, open an issue on [GitHub](https://github.com/yarilomail/yarilo-autoconfig/issues).
