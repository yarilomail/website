---
date: 16 Dec 2026
category: Protocols
title: "JMAP vs IMAP: which protocol your mail server needs"
link: /blog/2026-12-16-jmap-vs-imap.html
image: /blog/2026-12-16-jmap-vs-imap.png
imageAlt: "Card: JMAP vs IMAP, the two protocols a self-hosted mail server can offer, compared"
description: "JMAP vs IMAP compared: sync, push, round trips, sending and client support, and why a self-hosted mail server should offer the JMAP server and IMAP server both."
---

# JMAP vs IMAP: which protocol your mail server needs

*16 December 2026*

Almost every mail app on a phone or a desktop talks to its server over IMAP, a protocol older than the web. JMAP is the newer answer to the same job, built on HTTP and JSON. If you run a self-hosted mail server, or are choosing one, the question is not which protocol wins but what each one costs you and your users. This post compares them on the points that decide it, and ends with what YariloMail, an open-source mail server that is both an IMAP server and a JMAP server, serves today.

## The short answer

- **IMAP is what every client speaks.** Desktop and mobile mail apps, libraries and scripts all have it. A mail server without IMAP is not usable by most people.
- **JMAP is easier to build on.** Web apps, new clients and integrations get sync, push and sending in one HTTP API with JSON, without a long-lived connection per folder.
- **So offer both.** They read the same mailboxes; the protocol is just the way in.

## How each one talks

**IMAP** keeps one TCP connection open per session, usually per folder the client watches. The client sends text commands, `SELECT INBOX`, `FETCH 1:50 (FLAGS ENVELOPE)`, and parses the text that comes back. The current version is IMAP4rev2, [RFC 9051](https://www.rfc-editor.org/rfc/rfc9051.html), which folds in many extensions that used to be optional.

**JMAP** is a set of HTTP requests with JSON bodies, defined in [RFC 8620](https://www.rfc-editor.org/rfc/rfc8620.html) for the core and [RFC 8621](https://www.rfc-editor.org/rfc/rfc8621.html) for mail. One request can carry several method calls, and a later call can use the result of an earlier one. A client can ask for the folder list, the newest 50 messages in the inbox and their previews in a single round trip.

## Sync after a reconnect

This is where the protocols differ most for a phone that loses its network all day.

- **IMAP** needs the CONDSTORE and QRESYNC extensions ([RFC 7162](https://www.rfc-editor.org/rfc/rfc7162.html)) to resync quickly: the client sends the last state it saw and gets only the changes. Without them, it has to fetch the flags of every message again. Support is per server and per client, and the client resyncs folder by folder.
- **JMAP** has it in the core. Every object type has a state string, and `Email/changes` or `Mailbox/changes` return what was created, updated or destroyed since then, for the whole account at once.

## Push

- **IMAP** pushes with IDLE ([RFC 2177](https://www.rfc-editor.org/rfc/rfc2177.html)): the client keeps a connection open on one folder and the server tells it about new mail there. With IDLE alone, watching ten folders means ten connections. The NOTIFY extension ([RFC 5465](https://www.rfc-editor.org/rfc/rfc5465.html)) lets one connection watch many folders, but the server and the client both have to support it.
- **JMAP** pushes state changes for the whole account over one EventSource stream or one WebSocket ([RFC 8887](https://www.rfc-editor.org/rfc/rfc8887.html)). The client then asks for the changes with the same calls it uses to sync.

Both need the connection to survive a proxy that drops idle traffic; our post on [running a JMAP server in production](/blog/2026-12-04-jmap-server-in-production.html) covers the keepalive settings that keep push alive behind a load balancer.

## Sending mail

- **IMAP** does not send mail. Sending goes to a separate SMTP submission service with its own connection, login and error handling, and the client then appends a copy to the Sent folder itself.
- **JMAP** sends through the same API with `EmailSubmission/set`, and can move the message to Sent in the same request.

## Clients and tooling

IMAP's lead here is large. Almost every mail app supports it, every programming language has a library, and every admin knows how to test it with `openssl s_client`. JMAP clients are fewer, mostly web apps and newer projects, and libraries exist for the common languages. For a server, that settles the order: IMAP first, JMAP next to it, not instead of it.

## Side by side

| | IMAP | JMAP |
|:---|:---|:---|
| Transport | One TCP connection per session | HTTPS requests with JSON |
| Batching | One command at a time, pipelined | Many method calls per request |
| Resync | CONDSTORE and QRESYNC, per folder | Built in, per account |
| Push | IDLE on one folder, or NOTIFY for many | EventSource or WebSocket, whole account |
| Sending | Separate SMTP submission | `EmailSubmission` in the same API |
| Clients | Almost every mail app | Fewer, mostly web and new apps |

## What YariloMail serves

- **IMAP server:** IMAP4rev2 with IMAP4rev1 compatibility, including IDLE, NOTIFY, CONDSTORE, QRESYNC, MOVE, NAMESPACE and QUOTA. See the [IMAP configuration](https://doc.yarilomail.org/latest/protocols/imap.html).
- **JMAP server:** core, mail, submission, quota, Sieve and vacation response, with push over EventSource and WebSocket and the same logins, penalties and policy as IMAP. See the [JMAP configuration](https://doc.yarilomail.org/latest/protocols/jmap.html).
- **Not there yet on the JMAP side:** Web Push subscriptions, `Email/queryChanges` and `Mailbox/queryChanges` (clients refetch a query instead), and delayed sending.

Both protocols read the same mailboxes, whichever [mailbox format](/blog/2026-12-10-maildir-vs-sdbox-vs-mdbox.html) you store them in, so a user can read mail in a phone app over IMAP and in a web app over JMAP at the same time.

## Choosing

If you are picking a self-hosted mail server, look for IMAP with CONDSTORE, QRESYNC and IDLE, because that is what your users' apps will use. Then look for a JMAP server on the same mailboxes, because that is what makes a fast web client or an integration practical. YariloMail is an open-source mail server that serves both; the [release notes for 2.4.9](/news/2026-12-13-yarilo-2-4-9.html) show where it is now.
