<script setup lang="ts">
const DOCS = 'https://doc.yarilomail.org/latest'

// Where an answer usually is, by the problem a person arrives with.
const topics = [
  {
    problem: 'Installing or upgrading',
    answer:
      'Pick the guide that matches the platform. Each one installs the same services, and an upgrade is the same steps with the new release.',
    links: [
      { text: 'Kubernetes with Helm', href: `${DOCS}/installation/` },
      { text: 'Docker Compose', href: `${DOCS}/installation/docker_compose.html` },
      { text: 'one host without Kubernetes', href: `${DOCS}/installation/single_host.html` },
    ],
  },
  {
    problem: 'A mail app cannot connect',
    answer:
      'The ports are the usual ones: IMAP on 993 with TLS or 143 with STARTTLS, SMTP submission on 465 or 587, POP3 on 995 or 110, JMAP on 8443. Thunderbird, FairEmail and classic Outlook configure themselves through autoconfig; Apple Mail, the Gmail app and the new Outlook need the hosts and ports entered by hand.',
    links: [
      { text: 'listeners, ports and TLS modes', href: `${DOCS}/architecture/services.html` },
      { text: 'autoconfig for mail apps', href: `${DOCS}/installation/autoconfig.html` },
      { text: 'mail apps that were tested', href: `${DOCS}/installation/clients.html` },
    ],
  },
  {
    problem: 'A login is refused',
    answer:
      'A password sent without TLS is refused while auth_allow_cleartext is false. With the login penalty enabled, repeated failures from one IP address slow that address down on every auth pod, and a successful login resets it.',
    links: [
      { text: 'authentication', href: `${DOCS}/auth/` },
      { text: 'OAuth2', href: `${DOCS}/auth/oauth2.html` },
      { text: 'the backoff after failed logins', href: `${DOCS}/auth/penalty.html` },
    ],
  },
  {
    problem: 'Mail does not arrive',
    answer:
      'The MTA, such as Postfix, hands mail to the server over LMTP on port 24, and the LMTP reply says per recipient why a message was refused. Check the domain\'s MX record, the user\'s Sieve rules and the quota next.',
    links: [
      { text: 'LMTP delivery', href: `${DOCS}/protocols/lmtp.html` },
      { text: 'DNS records for mail', href: `${DOCS}/installation/dns.html` },
      { text: 'Sieve filtering', href: `${DOCS}/features/sieve.html` },
      { text: 'quota', href: `${DOCS}/storage/quota.html` },
    ],
  },
  {
    problem: 'Search finds nothing',
    answer:
      'Full-text search is off until it is enabled with an engine; without the index, IMAP search falls back to reading the messages, which is slow on a large mailbox.',
    links: [{ text: 'full-text search', href: `${DOCS}/features/fts.html` }],
  },
  {
    problem: 'Moving existing mail',
    answer:
      'yarilo-migrate converts an existing Maildir or dbox store into the format the server uses, and leaves the source untouched. Run it with --dry-run first.',
    links: [
      { text: 'migrating a mail store', href: `${DOCS}/installation/migration.html` },
      { text: 'mailbox storage formats', href: `${DOCS}/storage/` },
    ],
  },
  {
    problem: 'What a setting does',
    answer:
      'Every key of yarilo.yaml is in the settings reference with its default; the RFC list says which protocol extensions the IMAP and JMAP server supports.',
    links: [
      { text: 'all settings', href: `${DOCS}/reference/settings.html` },
      { text: 'supported RFCs', href: `${DOCS}/reference/rfcs.html` },
    ],
  },
]
</script>

<template>
  <h1 class="type-h1 mb-6">Support</h1>
  <p class="type-body">
    YariloMail is a community-driven open-source mail server. Help comes from
    the documentation and from the project's issue tracker on GitHub. This
    page says where to look first and what a useful report contains.
  </p>

  <div class="mt-10 flex flex-col gap-10">
    <div class="flex gap-5">
      <i class="i-heroicons-book-open-solid text-4xl text-brand shrink-0" />
      <div class="flex flex-col gap-3">
        <h2 class="type-h2">Find the answer in the documentation</h2>
        <p class="type-body">
          The
          <a :href="`${DOCS}/`" class="underline hover:text-brand" rel="noopener" target="_blank">documentation</a>
          covers installation, every protocol, authentication, storage and the
          settings. The answers below cover the questions asked most often about the
          self-hosted mail server, each with the page that explains it in full.
        </p>
        <ul class="type-body list-disc pl-6 flex flex-col gap-2">
          <li v-for="topic in topics" :key="topic.problem">
            <strong>{{ topic.problem }}.</strong>
            {{ topic.answer }}
            See
            <template v-for="(link, i) in topic.links" :key="link.href">
              {{ i === 0 ? '' : ', ' }}<a :href="link.href" class="underline hover:text-brand" rel="noopener" target="_blank">{{ link.text }}</a>
            </template>.
          </li>
        </ul>
        <p class="type-body">
          To tell a broken deployment from a broken mail app, run the
          <a :href="`${DOCS}/operations/smoke.html`" class="underline hover:text-brand" rel="noopener" target="_blank">end-to-end smoke test</a>:
          it logs in, delivers a message over LMTP and reads it back over IMAP
          and POP3.
        </p>
      </div>
    </div>

    <div class="flex gap-5">
      <i class="i-heroicons-arrow-path-solid text-4xl text-brand shrink-0" />
      <div class="flex flex-col gap-3">
        <h2 class="type-h2">Upgrade before reporting</h2>
        <p class="type-body">
          Fixes go into the latest release of the current stable line.
          Upgrade to the
          <a href="https://github.com/yarilomail/yarilo/releases" class="underline hover:text-brand" rel="nofollow noopener noreferrer" target="_blank">latest release</a>
          and check that the problem is still there. What each release changed
          is in the <a href="/" class="underline hover:text-brand">news</a>.
        </p>
      </div>
    </div>

    <div class="flex gap-5">
      <i class="i-heroicons-bug-ant-solid text-4xl text-brand shrink-0" />
      <div class="flex flex-col gap-3">
        <h2 class="type-h2">Report a bug or request a feature</h2>
        <p class="type-body">
          Bugs and feature requests go to the
          <a href="https://github.com/yarilomail/yarilo/issues" class="underline hover:text-brand" rel="nofollow noopener noreferrer" target="_blank">issue tracker on GitHub</a>.
          Search it first: the problem may already be reported. A report that
          can be acted on has:
        </p>
        <ul class="type-body list-disc pl-6 flex flex-col gap-2">
          <li>the YariloMail version;</li>
          <li>how it is installed: Helm on Kubernetes, Docker Compose or a single host;</li>
          <li>the part of the configuration the problem touches;</li>
          <li>the steps that reproduce it, what you expected and what happened;</li>
          <li>the server's log lines from that moment, and the mail app with its version when an app is involved.</li>
        </ul>
        <p class="type-body">
          Remove passwords, keys and tokens from everything you paste: an
          issue is public.
        </p>
      </div>
    </div>

    <div class="flex gap-5">
      <i class="i-heroicons-shield-check-solid text-4xl text-brand shrink-0" />
      <div class="flex flex-col gap-3">
        <h2 class="type-h2">Security issues</h2>
        <p class="type-body">
          Do not report a vulnerability in the public tracker. The
          <a href="/security.html" class="underline hover:text-brand">security</a>
          page gives the private channels and lists the published advisories.
        </p>
      </div>
    </div>

    <div class="flex gap-5">
      <i class="i-heroicons-heart-solid text-4xl text-brand shrink-0" />
      <div class="flex flex-col gap-3">
        <h2 class="type-h2">Support the project</h2>
        <p class="type-body">
          YariloMail is developed in the open under the AGPL-3.0 license. To
          help it along, see the
          <a href="/donate.html" class="underline hover:text-brand">donate</a>
          page.
        </p>
      </div>
    </div>
  </div>
</template>
