import { defineConfig } from 'vitepress'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import UnoCSS from 'unocss/vite'
import unoConfig from './unocss.config.mts'
import { linkRel } from './data/links.mts'

const hostname = 'https://yarilomail.org'
// Site-wide fallback; every page sets its own `description` in frontmatter.
// Keep under ~155 characters, or search results cut it.
const description =
  'YariloMail is an open-source mail server in Go for Kubernetes: IMAP, POP3, LMTP, JMAP, ManageSieve and Submission, with built-in full-text search.'

// Schema.org JSON-LD. The Organization @id is shared with doc.yarilomail.org,
// which links its pages to the same entity.
const orgId = `${hostname}/#organization`
const organization = {
  '@type': 'Organization',
  '@id': orgId,
  name: 'YariloMail',
  alternateName: 'Yarilo',
  url: `${hostname}/`,
  logo: `${hostname}/apple-touch-icon.png`,
  sameAs: [
    'https://github.com/yarilomail',
    'https://github.com/yarilomail/yarilo',
    'https://x.com/yarilomail',
    'https://www.facebook.com/yarilomail/',
    'https://www.linkedin.com/company/yarilomail/',
  ],
}

// Home page graph. softwareVersion is left out on purpose: it would go stale
// with every release. No offers or ratings: nothing backs them.
const homeGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    organization,
    {
      '@type': 'WebSite',
      '@id': `${hostname}/#website`,
      url: `${hostname}/`,
      name: 'YariloMail',
      alternateName: 'Yarilo',
      description,
      inLanguage: 'en-US',
      publisher: { '@id': orgId },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${hostname}/#software`,
      name: 'YariloMail',
      alternateName: 'Yarilo',
      description,
      url: `${hostname}/`,
      applicationCategory: 'CommunicationApplication',
      applicationSubCategory: 'Mail server',
      operatingSystem: 'Linux, Kubernetes',
      downloadUrl: 'https://github.com/yarilomail/yarilo/releases',
      license: 'https://www.gnu.org/licenses/agpl-3.0.html',
      isAccessibleForFree: true,
      image: `${hostname}/og.png`,
      publisher: { '@id': orgId },
    },
    {
      '@type': 'SoftwareSourceCode',
      '@id': `${hostname}/#source`,
      name: 'yarilo',
      codeRepository: 'https://github.com/yarilomail/yarilo',
      programmingLanguage: 'Go',
      runtimePlatform: 'Kubernetes',
      license: 'https://www.gnu.org/licenses/agpl-3.0.html',
      targetProduct: { '@id': `${hostname}/#software` },
    },
  ],
}

// The default social image; a news post may name its own (1200x630 PNG) with
// `image` and `imageAlt` in frontmatter.
const ogImage = '/og.png'
const ogImageAlt = 'A user connecting a laptop and phone to the YariloMail cloud over IMAP, POP3, SIEVE, Submission and JMAP'

// Each news and blog post's last change (frontmatter `updated`, else `date`), and
// any other page's frontmatter `updated`, filled by transformPageData and read
// when the sitemap is written.
const lastmod = new Map<string, string>()

// Newest post date per kind: the home page lists the news, /blog/ the blog
// posts, so a new post changes those pages too.
const newest = { news: '', blog: '' }
const later = (a?: string, b?: string) => ((a ?? '') > (b ?? '') ? a : b) || undefined

// Every page's title and description, filled by transformPageData and written
// to /llms.txt at buildEnd, so a new post is listed without edits here.
// Keyed by URL: the dev server runs transformPageData again on every edit.
const llmsPages = new Map<string, { url: string; title: string; desc: string; date?: string; kind?: 'news' | 'blog' }>()

// https://llmstxt.org: a Markdown index of the site for language models.
function buildLlmsTxt(outDir: string) {
  const line = (p: { url: string; title: string; desc: string }) => `- [${p.title}](${p.url}): ${p.desc}`
  const page = (path: string) => llmsPages.get(`${hostname}${path}`)
  const posts = (kind: 'news' | 'blog') =>
    [...llmsPages.values()]
      .filter((p) => p.kind === kind)
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
  const news = posts('news')
  const blog = posts('blog')
  const project = [page('/security.html'), page('/yarilo-support.html'), page('/donate.html')].filter((p) => p !== undefined)
  const text = [
    '# YariloMail',
    '',
    '> YariloMail (Yarilo) is an open-source mail server written in Go for',
    '> Kubernetes: IMAP, POP3, LMTP, JMAP, ManageSieve and Submission, with',
    '> built-in full-text search. Licensed under AGPL-3.0.',
    '',
    '## Documentation',
    '',
    '- [Documentation index](https://doc.yarilomail.org/llms.txt): every docs page with a summary',
    '- [Full documentation](https://doc.yarilomail.org/llms-full.txt): all docs pages as one file',
    '- [Installation](https://doc.yarilomail.org/latest/installation/): Kubernetes with Helm, or Docker Compose',
    '- [Feature coverage](https://doc.yarilomail.org/latest/architecture/parity.html): what is complete, partial and absent',
    '',
    '## Project',
    '',
    '- [Source code](https://github.com/yarilomail/yarilo)',
    '- [Releases](https://github.com/yarilomail/yarilo/releases)',
    ...project.map(line),
    '',
    ...(blog.length ? ['## Blog', '', ...blog.map(line), ''] : []),
    '## News',
    '',
    ...news.map(line),
  ]
  writeFileSync(join(outDir, 'llms.txt'), text.join('\n') + '\n')
}

const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// RSS 2.0 feed of the news and blog posts together, newest first. Built from
// the same page data as llms.txt, so a new post is in the feed without edits.
function buildFeed(outDir: string) {
  const posts = [...llmsPages.values()]
    .filter((p) => p.kind && p.date)
    .sort((a, b) => b.date!.localeCompare(a.date!))
  const rfc822 = (iso: string) => new Date(`${iso}T00:00:00Z`).toUTCString()
  const items = posts.map((p) =>
    [
      '    <item>',
      `      <title>${xml(p.title)}</title>`,
      `      <link>${p.url}</link>`,
      `      <guid isPermaLink="true">${p.url}</guid>`,
      `      <pubDate>${rfc822(p.date!)}</pubDate>`,
      `      <category>${p.kind === 'blog' ? 'Blog' : 'News'}</category>`,
      `      <description>${xml(p.desc)}</description>`,
      '    </item>',
    ].join('\n'),
  )
  const text = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>YariloMail: news and blog</title>',
    `    <link>${hostname}/</link>`,
    `    <description>${xml(description)}</description>`,
    '    <language>en-us</language>',
    ...(posts.length ? [`    <lastBuildDate>${rfc822(posts[0].date!)}</lastBuildDate>`] : []),
    `    <atom:link href="${hostname}/feed.xml" rel="self" type="application/rss+xml"/>`,
    ...items,
    '  </channel>',
    '</rss>',
  ]
  writeFileSync(join(outDir, 'feed.xml'), text.join('\n') + '\n')
}

// Post frontmatter dates read "11 Oct 2026"; schema.org wants ISO 8601.
function isoDate(date: string): string | undefined {
  const ms = Date.parse(`${date} UTC`)
  return Number.isNaN(ms) ? undefined : new Date(ms).toISOString().slice(0, 10)
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
  // Every page title is "<subject> | YariloMail", the home page and the news
  // posts included (see transformPageData).
  title: 'YariloMail',
  titleTemplate: ':title | YariloMail',
  description,
  lang: 'en-US',
  base: '/',
  metaChunk: true,

  // Runs after the built-in link rule, so the rel it writes is the final one.
  markdown: {
    config: (md) => {
      const builtin = md.renderer.rules.link_open!
      md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
        builtin(tokens, idx, options, env, self)
        const rel = linkRel(tokens[idx].attrGet('href') ?? '')
        if (rel) tokens[idx].attrSet('rel', rel)
        return self.renderToken(tokens, idx, options)
      }
    },
  },
  // lastUpdated is intentionally off: it shells out to `git`, which is not
  // present in the Docker build stage (no git binary, .git not in context).

  sitemap: {
    hostname,
    transformItems: (items) =>
      items.map((item) => {
        const url = new URL(item.url, `${hostname}/`).href
        let date = lastmod.get(url)
        if (url === `${hostname}/`) date = later(date, newest.news)
        if (url === `${hostname}/blog/`) date = later(date, newest.blog)
        return date ? { ...item, lastmod: date } : item
      }),
  },

  head: [
    // SVG first for browsers that support it; .ico covers the rest (and is
    // fetched from the root anyway). apple-touch-icon is the iOS home screen.
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: '48x48' }],
    ['link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' }],
    ['meta', { name: 'theme-color', content: '#e0701a' }],
    ['link', { rel: 'alternate', type: 'application/rss+xml', title: 'YariloMail: news and blog', href: `${hostname}/feed.xml` }],
    ['meta', { property: 'og:site_name', content: 'YariloMail' }],
    // og:type, og:title, og:description, og:url and the image are per page:
    // see transformPageData.
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],

  transformPageData(pageData) {
    // Per-page canonical link for duplicate-free indexing. Must match the
    // sitemap: pages end in .html, a directory index in /.
    const canonical = `${hostname}/${pageData.relativePath}`
      .replace(/index\.md$/, '')
      .replace(/\.md$/, '.html')
    // Open Graph tags mirror the page's own <title> and meta description,
    // so a shared news link previews as that post, not as the home page.
    const fm = pageData.frontmatter
    const isNews = pageData.relativePath.startsWith('news/')
    const isBlog = pageData.relativePath.startsWith('blog/') && pageData.relativePath !== 'blog/index.md'
    const isPost = isNews || isBlog
    // One form for every page: "<subject> | YariloMail". A news headline
    // opens with the brand; its page title carries the brand once, at the end.
    // A blog headline has no brand in it and is the page's subject as written.
    // fm.title stays the headline for the post list, the card and JSON-LD.
    const headline = fm.title ? String(fm.title) : ''
    const bare = headline.replace(/^YariloMail\s+/, '')
    const subject = isNews && bare ? bare[0].toUpperCase() + bare.slice(1) : headline
    if (isNews && subject) pageData.title = subject
    const title = subject ? `${subject} | YariloMail` : 'YariloMail'
    const desc = fm.description || description
    // Absolute URL: crawlers do not resolve relative paths.
    const image = `${hostname}${fm.image || ogImage}`
    const published = fm.date ? isoDate(fm.date) : undefined
    const modified = fm.updated ? isoDate(fm.updated) : published
    fm.head ??= []
    fm.head.push(
      ['link', { rel: 'canonical', href: canonical }],
      ['meta', { property: 'og:type', content: isPost ? 'article' : 'website' }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: desc }],
      ['meta', { property: 'og:image', content: image }],
      ['meta', { property: 'og:image:type', content: 'image/png' }],
      ['meta', { property: 'og:image:width', content: '1200' }],
      ['meta', { property: 'og:image:height', content: '630' }],
      ['meta', { property: 'og:image:alt', content: fm.imageAlt || ogImageAlt }],
      ['meta', { name: 'twitter:image', content: image }],
    )
    if (pageData.relativePath !== 'index.md' && fm.title) {
      llmsPages.set(canonical, {
        url: canonical,
        title: fm.title,
        desc,
        date: isPost ? published : undefined,
        kind: isNews ? 'news' : isBlog ? 'blog' : undefined,
      })
    }
    if (isPost && published) {
      fm.head.push(['meta', { property: 'article:published_time', content: published }])
      fm.head.push(['meta', { property: 'article:modified_time', content: modified }])
      lastmod.set(canonical, modified)
      const kind = isNews ? 'news' : 'blog'
      newest[kind] = later(newest[kind], modified) ?? ''
    } else if (modified) {
      lastmod.set(canonical, modified)
    }

    let graph: object | undefined
    if (pageData.relativePath === 'index.md') {
      graph = homeGraph
    } else if (isPost) {
      graph = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        '@id': `${canonical}#article`,
        mainEntityOfPage: canonical,
        headline: fm.title,
        description: desc,
        datePublished: published,
        dateModified: modified,
        image,
        author: organization,
        publisher: { '@id': orgId },
        inLanguage: 'en-US',
      }
    }
    if (graph) {
      fm.head.push(['script', { type: 'application/ld+json' }, JSON.stringify(graph)])
    }
  },

  buildEnd(siteConfig) {
    buildLlmsTxt(siteConfig.outDir)
    buildFeed(siteConfig.outDir)
  },

  themeConfig: {
    nav: [
      { text: 'Documentation', link: 'https://doc.yarilomail.org/latest/' },
      { text: 'Blog', link: '/blog/' },
      { text: 'Releases', link: 'https://github.com/yarilomail/yarilo/releases' },
      { text: 'Support', link: '/yarilo-support.html' },
      { text: 'Security', link: '/security.html' },
      { text: 'Donate', link: '/donate.html' },
      { text: 'GitHub', link: 'https://github.com/yarilomail/yarilo' },
    ],
  },

  vite: {
    build: {
      // esbuild's CSS minifier drops the & in nested selectors (space-y-*).
      cssMinify: 'lightningcss',
    },
    optimizeDeps: {
      exclude: ['vitepress'],
    },
    server: {
      hmr: {
        overlay: false,
      },
    },
    plugins: [
      UnoCSS(unoConfig),
    ],
  },
})
