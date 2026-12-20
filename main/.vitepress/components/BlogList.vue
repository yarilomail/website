<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'

// Every post but the index page itself.
const pages = import.meta.glob(['../../blog/*.md', '!../../blog/index.md'], { eager: true })
// The same files as text, to find the illustration a post opens with.
const sources = import.meta.glob(['../../blog/*.md', '!../../blog/index.md'], {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

// The order the categories are offered in. A post names one of them in its
// `category` frontmatter; any other value fails the build.
const CATEGORIES = ['Protocols', 'Deployment', 'Storage', 'Migration', 'Mail clients'] as const
const PAGE_SIZE = 8

// Category buttons: pills in a row on a phone, full-width rows in the right column.
const CHIP = 'flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold transition lg:justify-between lg:rounded-md lg:border-transparent lg:px-3 lg:py-1.5 lg:text-left'
const CHIP_ON = 'border-brand bg-brand text-white lg:border-brand'
const CHIP_OFF = 'border-[#e8dcc6] bg-white text-ink hover:border-brand lg:hover:bg-[#faf6ee]'

// The first image in the article body with its alt; without one, the post's
// social card with its imageAlt.
function cover(path: string, card: string, cardAlt: string): { src: string; alt: string } {
  const body = (sources[path] ?? '').replace(/^---[\s\S]*?\n---\n/, '')
  const m = body.match(/!\[([^\]]*)\]\(([^)\s]+)\)/)
  return m ? { src: m[2], alt: m[1] } : { src: card, alt: cardAlt }
}

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const posts = Object.entries(pages)
  .map(([path, mod]: [string, any]) => {
    const fm = mod.__pageData.frontmatter
    const title = fm?.title ?? 'Untitled'
    if (!(CATEGORIES as readonly string[]).includes(fm?.category)) {
      throw new Error(`${path}: category "${fm?.category}" is not one of ${CATEGORIES.join(', ')}`)
    }
    return {
      date: fm?.date ?? '',
      title,
      link: fm?.link ?? '#',
      description: fm?.description ?? '',
      category: fm.category as string,
      cover: cover(path, fm?.image ?? '', fm?.imageAlt ?? title),
    }
  })
  // By the date it names, not its text: "15 Aug" sorts after "04 Oct" as a string.
  .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))

const categories = CATEGORIES.map((name) => ({
  name,
  slug: slugOf(name),
  count: posts.filter((p) => p.category === name).length,
})).filter((c) => c.count > 0)

// Every card stays in the HTML; the filter and the pages only hide some of
// them, so each post is linked from /blog/ for crawlers.
const active = ref('')
const page = ref(1)
const matching = computed(() => posts.filter((p) => !active.value || slugOf(p.category) === active.value))
const pageCount = computed(() => Math.max(1, Math.ceil(matching.value.length / PAGE_SIZE)))
const shown = computed(() => new Set(matching.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE)))

function choose(slug: string) {
  active.value = slug
  page.value = 1
}

// The chosen category lives in the URL hash. A hash changed from outside
// (back button, a pasted link) picks the category again from page one.
function readHash() {
  const hash = decodeURIComponent(location.hash.slice(1))
  active.value = categories.some((c) => c.slug === hash) ? hash : ''
  page.value = 1
}

onMounted(() => {
  readHash()
  window.addEventListener('hashchange', readHash)
})
onUnmounted(() => window.removeEventListener('hashchange', readHash))
// Clearing the filter keeps the query string; only the hash goes.
watch(active, (slug) => history.replaceState(null, '', slug ? `#${slug}` : location.pathname + location.search))
</script>

<template>
  <div class="not-prose mt-8 rounded-lg bg-[#f3ece0] p-4 sm:p-6">
    <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:items-start lg:gap-6">
    <!-- A row of buttons above the cards on a phone, a column on the right from lg up. -->
    <aside class="mb-5 lg:order-2 lg:mb-0 lg:sticky lg:top-24 lg:rounded-lg lg:border lg:border-[#e8dcc6] lg:bg-white lg:p-4">
      <h2 class="hidden lg:block mb-3 text-sm font-bold uppercase tracking-wide text-gray-500">Categories</h2>
      <nav aria-label="Blog categories" class="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
        <button
          type="button"
          :aria-pressed="!active"
          :class="[CHIP, !active ? CHIP_ON : CHIP_OFF]"
          @click="choose('')"
        >
          <span>All</span> <span class="opacity-70">{{ posts.length }}</span>
        </button>
        <button
          v-for="c in categories"
          :key="c.slug"
          type="button"
          :aria-pressed="active === c.slug"
          :class="[CHIP, active === c.slug ? CHIP_ON : CHIP_OFF]"
          @click="choose(c.slug)"
        >
          <span>{{ c.name }}</span> <span class="opacity-70">{{ c.count }}</span>
        </button>
      </nav>
    </aside>

    <div class="lg:order-1">
    <div class="grid gap-6 md:grid-cols-2">
      <a
        v-for="(post, i) in posts"
        v-show="shown.has(post)"
        :key="post.link"
        :href="withBase(post.link)"
        class="group flex flex-col overflow-hidden rounded-lg border border-[#e8dcc6] bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md no-underline"
      >
        <div class="aspect-[1200/630] overflow-hidden bg-[#faf6ee]">
          <img
            v-if="post.cover.src"
            :src="withBase(post.cover.src)"
            :alt="post.cover.alt"
            width="1200"
            height="630"
            :loading="i < 2 ? 'eager' : 'lazy'"
            decoding="async"
            class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>
        <div class="flex flex-1 flex-col gap-2 px-5 py-4">
          <span class="text-sm text-gray-500">{{ post.date }} · {{ post.category }}</span>
          <span class="text-[19px] leading-snug text-ink font-semibold group-hover:text-brand transition-colors">{{ post.title }}</span>
          <span class="text-base text-gray-600 line-clamp-3">{{ post.description }}</span>
          <span class="mt-auto pt-2 text-base font-semibold text-brand">Read the article →</span>
        </div>
      </a>
    </div>

    <nav v-if="pageCount > 1" aria-label="Blog pages" class="mt-6 flex justify-center gap-2">
      <button
        v-for="n in pageCount"
        :key="n"
        type="button"
        :aria-current="page === n ? 'page' : undefined"
        :class="['h-9 w-9 rounded-full border text-sm font-semibold transition', page === n ? 'border-brand bg-brand text-white' : 'border-[#e8dcc6] bg-white text-ink hover:border-brand']"
        @click="page = n"
      >
        {{ n }}
      </button>
    </nav>
    </div>
    </div>
  </div>
</template>
