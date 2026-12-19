<script setup lang="ts">
import { withBase } from 'vitepress'

// Every post but the index page itself.
const pages = import.meta.glob(['../../blog/*.md', '!../../blog/index.md'], { eager: true })
// The same files as text, to find the illustration a post opens with.
const sources = import.meta.glob(['../../blog/*.md', '!../../blog/index.md'], {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

// The first image in the article body with its alt; without one, the post's
// social card with its imageAlt.
function cover(path: string, card: string, cardAlt: string): { src: string; alt: string } {
  const body = (sources[path] ?? '').replace(/^---[\s\S]*?\n---\n/, '')
  const m = body.match(/!\[([^\]]*)\]\(([^)\s]+)\)/)
  return m ? { src: m[2], alt: m[1] } : { src: card, alt: cardAlt }
}

const posts = Object.entries(pages)
  .map(([path, mod]: [string, any]) => {
    const fm = mod.__pageData.frontmatter
    const title = fm?.title ?? 'Untitled'
    return {
      date: fm?.date ?? '',
      title,
      link: fm?.link ?? '#',
      description: fm?.description ?? '',
      cover: cover(path, fm?.image ?? '', fm?.imageAlt ?? title),
    }
  })
  // By the date it names, not its text: "15 Aug" sorts after "04 Oct" as a string.
  .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
</script>

<template>
  <div class="not-prose mt-8 rounded-lg bg-[#f3ece0] p-4 sm:p-6">
    <div class="grid gap-6 md:grid-cols-2">
      <a
        v-for="(post, i) in posts"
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
          <span class="text-sm text-gray-500">{{ post.date }}</span>
          <span class="text-[19px] leading-snug text-ink font-semibold group-hover:text-brand transition-colors">{{ post.title }}</span>
          <span class="text-base text-gray-600 line-clamp-3">{{ post.description }}</span>
          <span class="mt-auto pt-2 text-base font-semibold text-brand">Read the article →</span>
        </div>
      </a>
    </div>
  </div>
</template>
