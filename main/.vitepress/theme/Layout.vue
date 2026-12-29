<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import Home from './Home.vue'
import Support from './Support.vue'
import { linkRel } from '../data/links.mts'

interface NavItem {
  text: string
  link: string
}

const { theme, frontmatter } = useData()

const nav = (theme.value.nav as NavItem[]) || []

// Footer icons: the project's own profiles, and the site's RSS feed.
const social = [
  { label: 'YariloMail on X', href: 'https://x.com/yarilomail', icon: 'i-ri-twitter-x-fill' },
  { label: 'YariloMail on Facebook', href: 'https://www.facebook.com/yarilomail/', icon: 'i-ri-facebook-circle-fill' },
  { label: 'YariloMail on LinkedIn', href: 'https://www.linkedin.com/company/yarilomail/', icon: 'i-ri-linkedin-box-fill' },
  { label: 'RSS feed of news and blog posts', href: '/feed.xml', icon: 'i-ri-rss-fill' },
]
</script>

<template>
  <div class="min-h-screen flex flex-col bg-white">
    <div class="max-w-7xl mx-auto w-full px-6 md:px-12 xl:px-16">
      <!-- Navbar -->
      <header class="w-full border-b border-gray-200">
        <nav class="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
          <!-- Left: logo + wordmark -->
          <a :href="withBase('/')" class="flex items-center gap-2 no-underline">
            <img src="/favicon.svg" alt="YariloMail" class="h-9 w-9" />
            <span class="text-2xl font-extrabold tracking-tight">
              Yarilo<span class="text-brand">Mail</span>
            </span>
          </a>

          <!-- Right: nav links; below the logo on narrow screens -->
          <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a
              v-for="item in nav"
              :key="item.link"
              :target="item.link.startsWith('http') ? '_blank' : ''"
              :rel="linkRel(item.link)"
              :href="item.link.startsWith('http') ? item.link : withBase(item.link)"
              class="text-gray-700 hover:text-brand text-base transition-colors"
            >
              {{ item.text }}
            </a>
          </div>
        </nav>
      </header>

      <!-- Main content -->
      <main class="w-full py-10">
        <Home v-if="frontmatter.home" />
        <Support v-else-if="frontmatter.support" />
        <article v-else class="prose max-w-full">
          <Content />
        </article>
      </main>
    </div>

    <footer class="mt-auto w-full py-6 text-center text-sm text-gray-500 border-t border-gray-200">
      <div class="mb-4 flex items-center justify-center gap-3">
        <a
          v-for="s in social"
          :key="s.href"
          :href="s.href"
          :rel="linkRel(s.href)"
          :target="s.href.startsWith('http') ? '_blank' : undefined"
          :aria-label="s.label"
          :title="s.label"
          class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#fdf0e6] text-brand hover:bg-brand hover:text-white transition-colors"
        >
          <span :class="s.icon" class="text-xl" aria-hidden="true" />
        </a>
      </div>
      &copy; 2026&ndash;2027 YariloMail &middot; open-source mail server &middot;
      <a class="underline hover:text-brand" href="https://github.com/yarilomail/website" rel="nofollow noopener noreferrer" target="_blank">source</a>
    </footer>
  </div>
</template>
