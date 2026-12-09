// Fails when an icon class used by the theme has no rule with an SVG image in
// the built CSS, so the page would show an empty box where the icon belongs.
// Usage: check-icons.mjs <site dir> <theme dir>...

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const [dist, ...sources] = process.argv.slice(2)
const ICON = /\bi-(?:ri|heroicons)-[a-z0-9-]+[a-z0-9]/g

const used = new Set()
for (const dir of sources) {
  for (const f of readdirSync(dir, { recursive: true })) {
    if (!/\.(vue|mts|ts|md)$/.test(f)) continue
    for (const [c] of readFileSync(join(dir, f), 'utf8').matchAll(ICON)) used.add(c)
  }
}

const assets = join(dist, 'assets')
const css = readdirSync(assets)
  .filter((f) => f.endsWith('.css'))
  .map((f) => readFileSync(join(assets, f), 'utf8'))
  .join('\n')

const bad = []
for (const c of [...used].sort()) {
  // The class may share its rule with an attribute selector: `.i-x,[i-x=""]{...}`.
  const rule = css.match(new RegExp(`\\.${c}(?=[,{])[^{}]*\\{([^}]*)\\}`))?.[1]
  if (!rule) bad.push(`${c}: no rule in the built CSS`)
  else if (!/url\("data:image\/svg\+xml[^"]*%3Cpath/.test(rule)) bad.push(`${c}: rule has no SVG image`)
}

for (const b of bad) console.log(b)
if (!used.size) {
  console.error('no icon class found in the sources: the check read nothing')
  process.exit(1)
}
if (bad.length) {
  console.error(`${bad.length} of ${used.size} icon(s) would render empty`)
  process.exit(1)
}
console.log(`${used.size} icons, every one has an SVG rule in the built CSS`)
