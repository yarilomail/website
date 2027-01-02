---
date: 4 Dec 2026
category: Protocols
updated: 20 Dec 2026
title: "JMAP server in production: push, limits, proxies"
link: /blog/2026-12-04-jmap-server-in-production.html
image: /blog/2026-12-04-jmap-server-in-production.png
imageAlt: "The JMAP robot opens the door of the YariloMail house while IMAP, POP3, LMTP and Sieve wave from the windows: a JMAP server in production beside the IMAP server"
description: "Running a JMAP server in production with YariloMail: two processes, the limits a client reads, push over EventSource and WebSocket, and the proxy in front."
---

# JMAP server in production: push, limits, proxies

*4 December 2026*

JMAP is easy to try: one HTTPS endpoint, JSON in, JSON out. Running it for real users raises the questions the protocol leaves to the server: who is allowed to assert a user, what a request may cost, what happens to push when a connection drops, and what a proxy in front does to a stream that stays silent for minutes.

This post goes through how YariloMail answers them. Every setting named here is described on the [JMAP page](https://doc.yarilomail.org/latest/protocols/jmap.html) of the documentation.

![The JMAP robot opens the door of the YariloMail house while IMAP, POP3, LMTP and Sieve wave from the windows: a JMAP server in production beside the IMAP server](/blog/jmap-yarilomail-house.svg)

## Two processes, not one

JMAP is served by two binaries with different jobs:

| Binary | Faces | Terminates client TLS | Authenticates |
|:---|:---|:---:|:---:|
| `yarilo-jmap-login` | the internet, port 8443 | yes | yes |
| `yarilo-jmap` | the login pod only, port 10443 | no | no |

The backend runs no authentication of its own. The login layer has already checked the credentials and names the user in a header, so the backend believes that header only from a peer it was told to trust: the peer's certificate under internal mutual TLS, or the peer's address from a configured list. With neither configured it still listens, and answers `403` to every request with the cause named. A closed port would look like a network fault and send you looking in the wrong place.

## Authentication is the one you already have

`yarilo-jmap-login` authenticates every request against the same passdb chain IMAP uses, so penalties, the policy server and `nologin` apply to JMAP without a second configuration.

- `Authorization: Basic` is a password login.
- `Authorization: Bearer` is an OAuth2 login, when an OAuth2 passdb is configured.

A `401` lists only the schemes that can succeed. With `auth_allow_cleartext: false`, both are refused on a request that did not arrive over TLS.

## Limits a client can read

A JMAP client batches against the limits the server publishes, so every limit is advertised in the session resource as well as enforced.

| Setting | Default | What it bounds |
|:---|:---|:---|
| `jmap_max_size_request` | 10M | one API request body |
| `jmap_max_size_upload` | 40M | one blob upload |
| `jmap_max_calls_in_request` | 16 | method calls in one batch |
| `jmap_max_objects_in_get`, `jmap_max_objects_in_set` | 500 | objects in one `/get` or `/set` |
| `jmap_query_max_limit` | 256 | ids returned by one query |

Three things about how they are enforced matter in operation:

- **The body cap runs at the edge.** An oversized request is refused by `yarilo-jmap-login` before it is proxied, so no backend reads it.
- **A refusal names the limit.** The `413` or `400` carries a problem document with the `limit` member, for example `maxSizeRequest`. A client can act on that; it cannot act on "too big".
- **A query is never answered in part.** A full-text query over more folders than `jmap_max_query_folders` (64 by default) is refused with both numbers, not answered from the first 64. Part of an account's mail would look exactly like all of it.

Connections are limited too, per user and client address, with JMAP's own `mail_max_userip_connections`. A connection over the limit gets `429 Too Many Requests` with `Retry-After` (`jmap_limit_retry_after`, 10 seconds by default). The count is per connection, not per request: an idle keep-alive connection holds its slot, so a client should reuse its connections.

## Push that survives a reconnect

Push is served two ways: an EventSource stream at `/jmap/eventsource/`, and JMAP over WebSocket at `/jmap/ws/`. Push subscriptions over Web Push are not implemented.

Both report the same thing, a `StateChange` naming the types whose state moved. Every write announces itself whatever protocol made it, so a message delivered over LMTP or flagged over IMAP reaches a JMAP client's stream at once. Under the events lies a safety net: every `jmap_push_poll` seconds (60 by default) a stream recomputes its types, which catches a write made while a pod had lost its event channel.

What makes push dependable is the reconnect, and neither transport keeps per-client state on the server for it:

- **EventSource.** Reconnect with `Last-Event-ID`. The current state of every requested type is sent at once, so nothing is missed.
- **WebSocket.** Each `StateChange` carries a `pushState`. Send it back in `WebSocketPushEnable` and every type that moved since arrives in one message.

Because the server keeps nothing, a client can resume on any backend pod, also after its user was moved to another one. A kick from the admin API, or a move of the user, ends the stream on purpose; the client reconnects and reaches the user's new backend.

## The proxy in front

`yarilo-jmap-login` terminates TLS itself, so a balancer in front passes the connection through and has to say who the client is.

| In front | Client address from | Configure |
|:---|:---|:---|
| a TCP load balancer | the PROXY header | `haproxy_protocol` on the listener, the balancer's addresses in the trusted networks |
| Cloudflare, proxied, through that balancer | `CF-Connecting-IP` | the same, plus `client_ip_header: CF-Connecting-IP` and Cloudflare's ranges in the trusted networks |

The header is read only from a trusted peer, so a client cannot choose its own address. That address is what the per-address limits count, so getting it wrong puts every user behind one address.

The second trap is idle time. A push stream is silent most of the time, and a proxy sees a silent connection as a dead one. Cloudflare's [connection limits](https://developers.cloudflare.com/fundamentals/reference/connection-limits/) list a Proxy Read Timeout of 125 seconds towards the origin, and its [WebSockets page](https://developers.cloudflare.com/network/websockets/) says a WebSocket is closed when no data passes in either direction for a period of time, without naming the period. So keep something on the wire well inside that limit:

- an EventSource client should ask for a `ping` below 100 seconds;
- the server pings a WebSocket every half of `jmap_websocket_timeout`, which is 1800 seconds by default, a ping every 15 minutes. Behind Cloudflare set it below 200, which brings the ping under 100 seconds.

Otherwise push still works, but as a loop of disconnects and reconnects.

A browser adds one more constraint: it cannot send an `Authorization` header on a WebSocket. A web client takes a short-lived ticket over HTTP first (`POST /jmap/ws/ticket`) and opens the WebSocket with it. The ticket is bound to the client's address, valid for `jmap_websocket_ticket_ttl` (60 seconds by default) and signed with a key every login replica shares, which the Helm chart generates. Browser origins are checked against `jmap_cors_allow_origins`, which is empty by default: every cross-origin request is denied until you list the origin of your web client.

## Search

`Email/query` answers conditions on folder, date, size and keywords from the mail index. Full-text conditions go to the search service. Without one, header conditions such as `from` and `subject` are answered by reading headers, and only `text` and `body` are refused, by name, so a client can drop exactly those and retry.

When the index cannot answer, the error tells the client what to do:

| Answer | Meaning |
|:---|:---|
| `serverUnavailable` | retry: indexing is catching up, or the search service is busy or restarting |
| `serverFail` | a retry will not help |

A client is entitled to treat `serverFail` as final and show an empty result, which is why a search that is merely behind never gets that answer.

## Sending mail

The submission capability is advertised only when a relay is configured, and mail goes out the way the Submission service sends it: the same relay, the same size and recipient limits. A message is sent at once; delayed sending and unsending are not offered. A final refusal from the relay comes back as `forbiddenToSend` with the relay's reply, a temporary one as an error the client retries.

## What is not there yet

- Push subscriptions over Web Push (RFC 8620 section 7.2).
- `Email/queryChanges` and `Mailbox/queryChanges`: they answer `cannotCalculateChanges`, so a client refetches a query instead of diffing it.
- Quota is read-only over JMAP.
- Delayed sending and unsending.

The [capability table](https://doc.yarilomail.org/latest/protocols/jmap.html#capabilities) is the current list.

## Check it

Three requests with `curl` cover the path a client takes. Run them from outside, through the balancer and the proxy your clients will use.

```sh
# 1. No credentials: 401, and the schemes that can succeed.
curl -si https://mail.example.com/.well-known/jmap | head -n 5

# 2. The session resource, with the limits the server advertises.
curl -s -u alice@example.com https://mail.example.com/.well-known/jmap

# 3. One method call. Core has to be named in "using".
curl -s -u alice@example.com -H 'Content-Type: application/json' \
  -d '{"using":["urn:ietf:params:jmap:core"],"methodCalls":[["Core/echo",{"hello":true},"0"]]}' \
  https://mail.example.com/jmap/api/
```

The first shows that the login layer answers and what it accepts. The second proves the hop to the backend, which serves the session itself: a backend that does not trust the login layer answers `403` already here. It also shows `jmap_base_url` in every URL of the session: if it carries a pod address or the wrong name, no client gets further. The third proves that a method call is carried out.

The trust between the two processes, the client address and the idle timeout are all on that outside path, and none of them shows from inside the cluster. The project's own per-rollout gate runs the same path and more, from a checkout of the source; see [Testing](https://doc.yarilomail.org/latest/operations/testing.html).
