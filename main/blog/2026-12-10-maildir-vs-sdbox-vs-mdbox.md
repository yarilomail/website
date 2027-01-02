---
date: 10 Dec 2026
category: Storage
updated: 20 Dec 2026
title: "Maildir, sdbox or mdbox: choosing a mailbox format"
link: /blog/2026-12-10-maildir-vs-sdbox-vs-mdbox.html
image: /blog/2026-12-10-maildir-vs-sdbox-vs-mdbox.png
imageAlt: "Maildir and sdbox keep one file per message while mdbox packs many messages into a few large files: the three mailbox formats of a self-hosted IMAP server side by side"
description: "Maildir, sdbox and mdbox compared for a self-hosted IMAP server: how each stores mail on disk, what it costs, what breaks, and how to convert between them."
---

# Maildir, sdbox or mdbox: choosing a mailbox format

*10 December 2026*

A mail server keeps every message somewhere on disk, and the way it lays them out is the mailbox format, also called the mail storage format. You pick it once, usually on day one, and live with it for years: it decides how many files the server keeps, what a backup looks like, what happens when a disk hiccups, and whether other tools can read the mail at all.

YariloMail is a self-hosted mail server, open source, and supports all three formats: **Maildir**, **sdbox** and **mdbox**. This post explains what each one is, where each one fits, and how to move from one to another. The settings and the repair procedures are on the [storage page](https://doc.yarilomail.org/latest/storage/) of the documentation.

![Maildir and sdbox keep one file per message while mdbox packs many messages into a few large files: the three mailbox formats of a self-hosted IMAP server side by side](/blog/maildir-sdbox-mdbox-formats.svg)

## Maildir: one file per message, readable by anything

In Maildir every message is a separate file, and every folder is a directory with three subdirectories: `tmp/`, `new/` and `cur/`. The message flags (read, answered, flagged) are part of the file name. That is the whole format.

Its strength is that it is plain. You can look at a mailbox with `ls`, back it up with any file tool, and other programs can read and write it: a delivery agent, a mail client on the same host, a script. YariloMail notices those outside changes on its own: when a folder is opened, it compares the folder with its index and picks up new, renamed or removed files, so mail dropped in by another program shows up without a manual rebuild.

The price is the file count. An account with 200,000 messages is 200,000 files, and so is its backup. On a large server that is millions of small files, which some filesystems and backup tools handle slowly.

**Choose Maildir when** other programs need to touch the mail, when you want to see your mail as plain files, or when the mailboxes are small.

## sdbox: one file per message, the index is in charge

sdbox also keeps one file per message, but the message file holds only the message. Flags, UIDs and the rest live in the folder's index, and the index is the authority: the server does not scan the directory on every access to find out what changed.

That makes sdbox a format for the mail server alone. Nothing else should write into it, because the server would not look for outside changes. In return it heals itself in the cases that matter: if a message file goes missing or is damaged, the folder is marked, and the next time a client opens it the server removes the lost messages from the index, while every other message keeps its UID. If a folder's index is lost, it is rebuilt from the message files on the next open.

The file count is the same as with Maildir.

**Choose sdbox when** only the mail server touches the mail, you want one file per message for simple backups and restores, and you want a lost folder index rebuilt without your help.

## mdbox: many messages per file, shared by all folders

mdbox stores many messages in each storage file, the `m.1`, `m.2` and so on of a user. The files are shared by all folders: a folder holds only its index, and the index points into the storage files through a per-user map.

Three things follow from that.

- **Far fewer files.** A large mailbox is a handful of big files instead of hundreds of thousands of small ones. Backups and filesystems that struggle with many small files cope better.
- **Copying is cheap.** When a client copies a message to another folder, the server adds a reference to the same bytes instead of writing the message again.
- **Deleting does not free space at once.** When a message is expunged, its bytes stay in the storage file until a purge rewrites that file without them. Run `yarctl backend mdbox purge <user>` on a schedule, or the disk keeps growing. The command is described in the [admin tool reference](https://doc.yarilomail.org/latest/operations/yarilo_admin.html#backend-mdbox).

mdbox is also the only format with a **cold tier**: older messages can be moved to a second, cheaper disk and stay readable as before, as described on the [mdbox alt storage page](https://doc.yarilomail.org/latest/storage/mdbox_alt.html).

A lost or damaged message heals the same way as in sdbox: the folder is marked, the next open removes that message from the index, and the rest keep their UIDs.

The flip side is a lost folder index. Because the messages of all folders share the same files, a folder whose index is lost cannot be rebuilt from its own directory. YariloMail refuses to open such a folder rather than show it empty, and the fix is a storage-wide rebuild run by the operator while that user's mail is quiet. It works, but it is a step you have to take, not something the server does on its own.

**Choose mdbox when** mailboxes are large, the number of files matters to your storage or your backups, and you are ready to schedule purges.

## Maildir vs sdbox vs mdbox side by side

| | Maildir | sdbox | mdbox |
|:---|:---|:---|:---|
| Files | one per message | one per message | a few large files per user |
| Other programs may write the mail | yes | no | no |
| Flags live in | the file name | the index | the index |
| Space freed on delete | at once | at once | after a purge |
| Lost or damaged message file | dropped from the index on the next open | dropped from the index on the next open | dropped from the index on the next open |
| Lost folder index | rebuilt from the files | rebuilt from the files | storage-wide rebuild by the operator |
| Cold tier for old mail | no | no | yes |

Some things are the same in all three. [Encryption of mail at rest](https://doc.yarilomail.org/latest/storage/mail_encryption.html) works with every format. So does the `mail_fsync` setting, which decides what has reached the disk before the server confirms a delivery; its default syncs the message body, the one part of a mailbox that cannot be rebuilt.

## Converting Maildir to mdbox or sdbox

A format is not forever. `yarilo-migrate` reads a Maildir or dbox store and writes a new sdbox or mdbox store next to it, leaving the source alone:

```sh
yarilo-migrate --src maildir --dst mdbox --config /etc/yarilo/yarilo.yaml \
               --from /old/mail --to /new/mail --dry-run
```

Run it with `--dry-run` first, then without. What a user notices:

- **Message identities survive.** Each message keeps its GUID, so JMAP clients recognise mail they already know.
- **UIDs are new.** IMAP clients see a new store and resynchronise every folder.
- **Conversations are rebuilt separately.** Run `yarilo-migrate --thread-backfill` afterwards.

The details, including what carries over and what does not, are in the [migration guide](https://doc.yarilomail.org/latest/installation/migration.html). If mail comes from another server that already stores it as sdbox or mdbox, YariloMail can also [take over that store in place](https://doc.yarilomail.org/latest/installation/migration.html#adoption-this-server-takes-over-the-store-in-place) on the first open of each folder. That step is one-way.

## A short answer

- A small server, or mail that other programs also handle: **Maildir**.
- Only the mail server touches the mail, and you want one file per message and an index that rebuilds itself: **sdbox**.
- Large mailboxes, millions of files, or a cheaper disk for old mail: **mdbox**, with a scheduled purge.

The format is set by `storage.mail_driver`. Whatever you pick, you can convert later with `yarilo-migrate`.

YariloMail is an open-source mail server: an IMAP server, a JMAP server and a POP3 server over any of the three formats. The [installation guide](https://doc.yarilomail.org/latest/installation/) sets it up on one host or on Kubernetes.
