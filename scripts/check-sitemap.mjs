// Fails when a URL in the built sitemap has no <lastmod>: search engines
// use it to decide what to recrawl.
// Usage: check-sitemap.mjs <site dir>

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const xml = readFileSync(join(process.argv[2], 'sitemap.xml'), 'utf8')
const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, u]) => u)
const bad = urls.filter(u => !/<lastmod>\d{4}-\d{2}-\d{2}/.test(u)).map(u => u.match(/<loc>(.*?)<\/loc>/)?.[1])
for (const b of bad) console.log(b)
if (!urls.length || bad.length) {
  console.error(urls.length ? `${bad.length} sitemap URL(s) without lastmod` : 'sitemap has no URLs')
  process.exit(1)
}
console.log(`all ${urls.length} sitemap URLs have lastmod`)
