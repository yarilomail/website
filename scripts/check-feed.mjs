// Fails when the built RSS feed misses a news or blog post, carries one that
// does not exist, is not well-formed, or lists posts out of date order.
// Usage: check-feed.mjs <site dir> <source dir>

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const [dist, src] = process.argv.slice(2)
const host = 'https://yarilomail.org'
const bad = []

// Every post page in the source: news/*.md and blog/*.md except the indexes.
const expected = ['news', 'blog'].flatMap((d) =>
  readdirSync(join(src, d))
    .filter((f) => f.endsWith('.md') && f !== 'index.md')
    .map((f) => `${host}/${d}/${f.replace(/\.md$/, '.html')}`),
)

const feed = readFileSync(join(dist, 'feed.xml'), 'utf8')

// Well-formed enough for a feed reader: one root, every element closed in order.
const stack = []
for (const [, close, name, selfClose] of feed.replace(/<\?xml[^>]*\?>/, '').matchAll(/<(\/?)([a-zA-Z:]+)[^>]*?(\/?)>/g)) {
  if (selfClose) continue
  if (!close) stack.push(name)
  else if (stack.pop() !== name) { bad.push(`unbalanced </${name}>`); break }
}
if (stack.length) bad.push(`unclosed <${stack.join('>, <')}>`)
if (/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;)/.test(feed)) bad.push('bare & in the feed')
if (!feed.includes(`<atom:link href="${host}/feed.xml" rel="self"`)) bad.push('no atom:link rel="self"')

const items = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, body]) => ({
  link: body.match(/<link>([^<]*)<\/link>/)?.[1],
  guid: body.match(/<guid[^>]*>([^<]*)<\/guid>/)?.[1],
  date: Date.parse(body.match(/<pubDate>([^<]*)<\/pubDate>/)?.[1] ?? ''),
}))

for (const it of items) {
  if (!it.link?.endsWith('.html')) bad.push(`link without .html: ${it.link}`)
  if (it.guid !== it.link) bad.push(`guid differs from link: ${it.link}`)
  if (Number.isNaN(it.date)) bad.push(`no valid pubDate: ${it.link}`)
}
const links = new Set(items.map((i) => i.link))
for (const url of expected) if (!links.has(url)) bad.push(`missing from the feed: ${url}`)
for (const url of links) if (!expected.includes(url)) bad.push(`in the feed but no such post: ${url}`)
if (items.length !== expected.length) bad.push(`${items.length} items for ${expected.length} posts`)
for (let i = 1; i < items.length; i++) {
  if (items[i].date > items[i - 1].date) bad.push(`out of order: ${items[i].link} after ${items[i - 1].link}`)
}
const last = Date.parse(feed.match(/<lastBuildDate>([^<]*)<\/lastBuildDate>/)?.[1] ?? '')
if (items.length && last !== items[0].date) bad.push('lastBuildDate is not the newest post date')

for (const b of bad) console.log(b)
if (bad.length) {
  console.error(`${bad.length} problem(s) in feed.xml`)
  process.exit(1)
}
console.log(`feed.xml: ${items.length} posts, all present, newest first`)
