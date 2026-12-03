// Fails when a built page links out of yarilomail.org without rel="nofollow",
// or closes a link to the site or its documentation with it.
// Usage: check-nofollow.mjs <site dir>

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const OWN = /^(?:https?:)?\/\/(?:[a-z0-9-]+\.)*yarilomail\.org(?=[/:?#]|$)/i
const ABSOLUTE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i
const dir = process.argv[2]
const bad = []
let external = 0
for (const f of readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.html'))) {
  for (const [a] of readFileSync(join(dir, f), 'utf8').matchAll(/<a\s[^>]*>/g)) {
    const href = a.match(/\shref="([^"]*)"/)?.[1]
    if (!href) continue
    const nofollow = /\srel="[^"]*\bnofollow\b[^"]*"/.test(a)
    if (ABSOLUTE.test(href) && !OWN.test(href)) {
      external++
      if (!nofollow) bad.push(`${f}: no nofollow on ${href}`)
    } else if (nofollow) bad.push(`${f}: nofollow on an own link ${href}`)
  }
}
for (const b of bad) console.log(b)
if (bad.length) {
  console.error(`${bad.length} link(s) with the wrong rel`)
  process.exit(1)
}
if (!external) {
  console.error('no external link found: the check read nothing')
  process.exit(1)
}
console.log(`${external} external links, every one is nofollow; own links are open`)
