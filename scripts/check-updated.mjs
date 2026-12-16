// Fails when a pull request changes what a static page shows but leaves its
// `updated` date as it was: that date is the page's lastmod in the sitemap.
// Usage: check-updated.mjs <base commit>   (run in a git checkout of the PR)

import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// Changed file → the page whose `updated` it moves.
const PAGES = {
  'main/index.md': 'main/index.md',
  'main/.vitepress/theme/Home.vue': 'main/index.md',
  'main/.vitepress/components/News.vue': 'main/index.md',
  'main/blog/index.md': 'main/blog/index.md',
  'main/.vitepress/components/BlogList.vue': 'main/blog/index.md',
  'main/support.md': 'main/support.md',
  'main/.vitepress/theme/Support.vue': 'main/support.md',
  'main/donate.md': 'main/donate.md',
  'main/security.md': 'main/security.md',
  'main/.vitepress/components/Advisories.vue': 'main/security.md',
  'main/.vitepress/data/advisories.json': 'main/security.md',
}

const base = process.argv[2]
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' })
const updated = (text) => text.match(/^---\n[\s\S]*?^updated:\s*(\S+)/m)?.[1]
const before = (f) => { try { return updated(git('show', `${base}:${f}`)) } catch { return undefined } }

const changed = git('diff', '--name-only', base, 'HEAD').split('\n').filter(Boolean)
const pages = new Map()
for (const f of changed) if (PAGES[f]) pages.set(PAGES[f], [...(pages.get(PAGES[f]) ?? []), f])

const bad = []
for (const [page, files] of pages) {
  const now = updated(readFileSync(page, 'utf8'))
  const old = before(page)
  if (!now || (old && now <= old)) bad.push(`${page}: updated ${now ?? 'missing'} (was ${old}), changed: ${files.join(', ')}`)
}
for (const b of bad) console.log(b)
if (bad.length) {
  console.error(`${bad.length} page(s) changed without a newer updated date`)
  process.exit(1)
}
console.log(pages.size ? `${pages.size} changed page(s), each with a newer updated date` : 'no static page changed')
