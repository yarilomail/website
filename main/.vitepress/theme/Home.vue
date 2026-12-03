<script setup lang="ts">
import News from '../components/News.vue'

const DOCS = 'https://doc.yarilomail.org/latest'

// The documentation's main pages, grouped as its own sidebar groups them.
const docs = [
  {
    title: 'Installation',
    links: [
      { text: 'Kubernetes with Helm', href: `${DOCS}/installation/` },
      { text: 'Docker Compose', href: `${DOCS}/installation/docker_compose.html` },
      { text: 'One host without Kubernetes', href: `${DOCS}/installation/single_host.html` },
      { text: 'DNS records for mail', href: `${DOCS}/installation/dns.html` },
      { text: 'Migrating a mail store', href: `${DOCS}/installation/migration.html` },
    ],
  },
  {
    title: 'Protocols',
    links: [
      { text: 'IMAP', href: `${DOCS}/protocols/imap.html` },
      { text: 'JMAP', href: `${DOCS}/protocols/jmap.html` },
      { text: 'POP3', href: `${DOCS}/protocols/pop3.html` },
      { text: 'SMTP submission', href: `${DOCS}/protocols/submission.html` },
      { text: 'LMTP delivery', href: `${DOCS}/protocols/lmtp.html` },
    ],
  },
  {
    title: 'Authentication',
    links: [
      { text: 'Password databases and schemes', href: `${DOCS}/auth/` },
      { text: 'OAuth2', href: `${DOCS}/auth/oauth2.html` },
      { text: 'SCRAM-SHA-256', href: `${DOCS}/auth/scram.html` },
      { text: 'Brute-force login backoff', href: `${DOCS}/auth/penalty.html` },
    ],
  },
  {
    title: 'Storage',
    links: [
      { text: 'maildir, sdbox and mdbox', href: `${DOCS}/storage/` },
      { text: 'Quota', href: `${DOCS}/storage/quota.html` },
      { text: 'Shared mailboxes', href: `${DOCS}/storage/owner_shared_ns.html` },
      { text: 'Mail encryption at rest', href: `${DOCS}/storage/mail_encryption.html` },
    ],
  },
  {
    title: 'Mail features',
    links: [
      { text: 'Full-text search', href: `${DOCS}/features/fts.html` },
      { text: 'Sieve and ManageSieve', href: `${DOCS}/features/sieve.html` },
      { text: 'Virtual mailboxes', href: `${DOCS}/features/virtual.html` },
      { text: 'DKIM signing', href: `${DOCS}/relay/dkim_milter.html` },
    ],
  },
  {
    title: 'Reference',
    links: [
      { text: 'All settings', href: `${DOCS}/reference/settings.html` },
      { text: 'Supported RFCs', href: `${DOCS}/reference/rfcs.html` },
      { text: 'Architecture', href: `${DOCS}/architecture/` },
      { text: 'Administration CLI', href: `${DOCS}/operations/yarilo_admin.html` },
    ],
  },
]
</script>

<template>
  <!-- Hero: text left, illustration right -->
  <section class="flex flex-col md:flex-row items-center gap-8 py-8">
    <div class="md:w-1/2 flex flex-col gap-6 text-left">
      <h1 class="text-5xl md:text-6xl font-bold tracking-tight text-ink">
        YariloMail
      </h1>
      <p class="text-2xl md:text-3xl font-semibold text-ink">
        An open-source, high-performance mail server
      </p>
      <p class="type-body">
        A scalable, standards-compliant mail server speaking IMAP, POP3, JMAP,
        Submission, LMTP, ManageSieve and Sieve, with built-in full-text search:
        a drop-in replacement for your current mail stack.
      </p>
      <div class="flex flex-wrap gap-4 pt-2">
        <a
          href="https://doc.yarilomail.org/latest/installation/"
          class="inline-block bg-brand hover:bg-branddark text-white font-bold px-6 py-3 rounded transition-colors"
          rel="noopener"
          target="_blank"
        >
          Get started
        </a>
      </div>
    </div>
    <div class="md:w-1/2">
      <img
        src="/hero.webp"
        alt="A user connecting laptop and phone to the YariloMail cloud over IMAP, POP3, SIEVE, Submission and JMAP"
        class="w-full h-auto"
        width="1376"
        height="768"
        fetchpriority="high"
      />
    </div>
  </section>

  <hr class="my-12 border-t border-gray-200 w-full" />

  <!-- News -->
  <section>
    <News />
  </section>

  <hr class="my-12 border-t border-gray-200 w-full" />

  <!-- Documentation -->
  <section class="max-w-8xl mx-auto w-full">
    <h2 class="type-h2 mb-3">Documentation</h2>
    <p class="type-body mb-8">
      Installation guides, protocol configuration and the settings reference
      are in the
      <a :href="`${DOCS}/`" class="underline hover:text-brand" rel="noopener" target="_blank">YariloMail documentation</a>.
    </p>

    <div class="grid sm:grid-cols-2 md:grid-cols-3 gap-x-12 gap-y-10">
      <div v-for="group in docs" :key="group.title" class="space-y-2">
        <h3 class="type-h3 text-brand">{{ group.title }}</h3>
        <ul class="type-body flex flex-col gap-1">
          <li v-for="link in group.links" :key="link.href">
            <a :href="link.href" class="underline hover:text-brand" rel="noopener" target="_blank">{{ link.text }}</a>
          </li>
        </ul>
      </div>
    </div>
  </section>

  <hr class="my-12 border-t border-gray-200 w-full" />

  <!-- Features -->
  <section class="max-w-8xl mx-auto w-full">
    <h2 class="type-h2 mb-8">Features</h2>

    <div class="grid md:grid-cols-2 gap-x-12 gap-y-10">
      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-rocket-launch-solid text-xl" />
          High performance
        </h3>
        <p class="type-body">
          Among the best-performing IMAP servers while supporting standard mailbox
          formats. Mailboxes are transparently indexed for excellent throughput and
          full compatibility.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-user-group-solid text-xl" />
          Flexible authentication
        </h3>
        <p class="type-body">
          Feature-rich user authentication supporting many different authentication
          databases and mechanisms.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-clipboard-document-check-solid text-xl" />
          Standards compliant
        </h3>
        <p class="type-body">
          Passes IMAP server standards-compliance tests where many other servers
          fall short.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-arrow-right-end-on-rectangle-solid text-xl" />
          Easy migration
        </h3>
        <p class="type-body">
          Drop-in compatible with existing deployments, allowing the change to be
          transparent to existing users.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-cloud-solid text-xl" />
          Cluster-ready
        </h3>
        <p class="type-body">
          Mailboxes and their indexes can be shared across multiple nodes on
          clustered storage while still performing well.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-lock-closed-solid text-xl" />
          Security-focused
        </h3>
        <p class="type-body">
          Designed with security in mind at every layer. Report vulnerabilities via
          our <a href="/security.html" class="underline hover:text-brand">security</a> page.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-magnifying-glass-solid text-xl" />
          Full-text search
        </h3>
        <p class="type-body">
          Built-in FTS engine indexes message bodies and attachments for instant
          server-side search across the whole mailbox.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-server-stack-solid text-xl" />
          Hybrid infrastructure
        </h3>
        <p class="type-body">
          Runs across hybrid setups (on-prem, cloud or both) with mixed data
          storages: different mailbox formats and storage backends coexist in a
          single deployment.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-user-group-solid text-xl" />
          User-group isolation
        </h3>
        <p class="type-body">
          Isolate groups of users on dedicated backend groups, each with its own
          storage type: tag-based separation within one cluster.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="type-h3 flex items-center gap-2 text-brand">
          <i class="i-heroicons-code-bracket-square-solid text-xl" />
          Advanced API
        </h3>
        <p class="type-body">
          A high-quality administration and automation API out of the box to
          manage users, mailboxes and the cluster programmatically.
        </p>
      </div>
    </div>
  </section>
</template>
