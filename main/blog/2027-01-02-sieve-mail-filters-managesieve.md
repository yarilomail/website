---
date: 2 Jan 2027
category: Protocols
title: "Sieve mail filters: rules, vacation and ManageSieve"
link: /blog/2027-01-02-sieve-mail-filters-managesieve.html
image: /blog/2027-01-02-sieve-mail-filters-managesieve.png
imageAlt: "Yarilo sorts incoming mail into INBOX, Lists and Junk using Sieve filters"
description: "Sieve filters on a self-hosted IMAP server: sort mail into folders, send vacation replies, forward a copy, and upload scripts with ManageSieve on port 4190."
---

# Sieve mail filters: rules, vacation and ManageSieve

*2 January 2027*

Most people sort their mail with rules in a mail app. Those rules run only while the app is open, on one device, and the phone never sees them. Sieve (RFC 5228) moves the rules to the IMAP server: they run when a message is delivered, so the mail is in the right folder before any app connects. This post shows how Sieve works on a self-hosted mail server, gives scripts for the common jobs, and shows how a user uploads them with ManageSieve. The examples run on the YariloMail IMAP server and work on any server that supports the same extensions.

![Yarilo sorts incoming mail into INBOX, Lists and Junk using Sieve filters](/blog/sieve-pneumatic-mail-yarilo.webp)

## Where a Sieve script runs

The mail transfer agent hands a message to the IMAP server over LMTP. Before the message is stored, the server runs the recipient's **active script**. A user can keep several scripts, but only one is active at a time. The script decides what happens to the message:

- `keep`: store it in INBOX. This is also what happens when no rule matches (the implicit keep).
- `fileinto "Folder"`: store it in another folder instead.
- `redirect "address"`: forward it, with `:copy` to keep a copy as well.
- `discard`: drop it without a word to the sender.
- `vacation`: answer the sender with an automatic reply.

On YariloMail an administrator can also run a script before and after the user's script (`sieve_global_before` and `sieve_global_after`). The message is kept at most once, at the end. A new user starts with a script that holds only `keep;`.

## Scripts for the common jobs

Each script starts with `require` for the extensions it uses. A server answers a script that uses an extension it does not support with an error at upload, not at delivery.

**Mailing lists into their own folder.** Every message from a list carries a `List-Id` header, so one test sorts the whole list:

```sieve
require ["fileinto", "mailbox"];

if header :contains "List-Id" "announce.example.org" {
  fileinto :create "Lists/Announce";
  stop;
}
```

`:create` (from the `mailbox` extension) creates the folder on the first message, and `stop` ends the script for that message.

**Spam marked by the filter in front of the server.** Spam filters mark a message with a header. The header name depends on the filter; `X-Spam-Flag` is a common one:

```sieve
require ["fileinto"];

if header :is "X-Spam-Flag" "YES" {
  fileinto "Junk";
  stop;
}
```

**A copy to another address.** Forward the message and keep it in INBOX too:

```sieve
require ["copy"];

redirect :copy "alice@backup.example";
```

**A vacation reply.** The reply goes once per sender within the period given by `:days`:

```sieve
require ["vacation"];

vacation :days 7 :subject "Away until 12 January"
  "I am away until 12 January and read mail after that. For urgent questions write to support@example.net.";
```

Put the rules in one script, in the order they must apply: the spam rule first, so that a list message marked as spam goes to Junk.

## What a vacation reply does not answer

A careless automatic reply answers mailing lists and other robots, and two of them can answer each other in a loop. RFC 5230 sets the rules, and on YariloMail the reply is not sent when:

- the user's address is not in `To`, `Cc` or the other recipient headers, so mail that reached the user through a list or a Bcc copy gets no reply;
- the message is from a mailing list (`List-Id` and the other `List-` headers, or `Precedence: bulk`, `list` or `junk`);
- the message is itself automatic (`Auto-Submitted` other than `no`) or comes from `MAILER-DAEMON` or a list manager;
- the sender got a reply within the period. Without `:days` the server uses 7 days, and it keeps any period between 1 and 60 days.

The reply goes out with an empty envelope sender, so a bounce of the reply goes nowhere. Its `From` is the user's login or one of the user's aliases, never an address the script makes up. Replies and forwards need an SMTP submission host in the server's settings (`sieve_submission_host`); without one, the server has no way to send them.

## Uploading scripts with ManageSieve

A user does not log in to the server to change a script. ManageSieve (RFC 5804) is a small protocol on port 4190 for that: list the scripts, upload one, check it, make it active. It starts with STARTTLS, so the password does not cross the network in clear text. In the YariloMail Helm chart the ManageSieve service is reachable only inside the cluster by default; expose it the way you expose IMAP when users connect from outside.

Webmail is the easiest way for most users: Roundcube has a `managesieve` plugin with a form for rules and a vacation page, and it writes the script for the user. From a terminal, `sieve-connect` uploads a script and makes it active in one command:

```sh
sieve-connect --server imap.example.net --port 4190 --user alice@example.net \
  --localsieve filters.sieve --remotesieve filters --upload --activate
sieve-connect --server imap.example.net --port 4190 --user alice@example.net --list
```

The server checks a script when it is uploaded and refuses one that does not compile, with the error. It also limits the size of a script, the number of scripts and their total size per user, and refuses an upload past a limit. `CHECKSCRIPT` checks a script without storing it, and `HAVESPACE` asks whether one of a given size would fit.

YariloMail is also a JMAP server, and JMAP clients manage the same scripts through `urn:ietf:params:jmap:sieve` (RFC 9661). Both protocols use one store, so a script uploaded over JMAP shows in ManageSieve at once, and the reverse.

## Checking it

Send a message that matches a rule and look where it lands. If it stays in INBOX, the script did not match or was not active: list the scripts and look for the one marked active.

```sh
sieve-connect --server imap.example.net --port 4190 --user alice@example.net --list
```

For a vacation reply, send from an address that is not on a mailing list and has not got a reply yet, and put the user's address in `To`. A second message from the same sender must not get a second reply within the period.

## Where to go next

- [Sieve settings and supported extensions](https://doc.yarilomail.org/latest/features/sieve.html): every setting, the extension list, global scripts and the script limits.
- [When vacation replies are sent](https://doc.yarilomail.org/latest/features/sieve.html#vacation-replies): the reply headers, its `From` and the period per sender.
- [Sieve scripts over JMAP](https://doc.yarilomail.org/latest/protocols/jmap.html#sieve-scripts): how to upload and activate a script from a JMAP client.

YariloMail is an open-source mail server with IMAP, JMAP and ManageSieve, and Sieve filtering is part of it. If a script that should work is refused, or a rule does not fire, open an issue on [GitHub](https://github.com/yarilomail/yarilo/issues).
