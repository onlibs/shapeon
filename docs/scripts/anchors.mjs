// Every link to a heading (`page#anchor`) in the built site points at an id
// that exists. VitePress checks that linked pages exist, not their anchors,
// and its anchors are not always what one expects (`node'ga` → `node-ga`,
// `ё` → `е`), so a wrong one would only show as a link that scrolls nowhere.
//
//   node scripts/anchors.mjs   after `vitepress build`; fails on a broken anchor

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

const dist = resolve(import.meta.dirname, '..', '.vitepress', 'dist')

function pages(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...pages(path))
    else if (name.endsWith('.html')) out.push(path)
  }
  return out
}

const files = pages(dist)
const ids = new Map()
for (const file of files) {
  const html = readFileSync(file, 'utf8')
  ids.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])))
}

/** The built file a link points at, or undefined for an outside or missing page. */
function target(from, path) {
  if (/^[a-z]+:/i.test(path) || path.startsWith('//')) return undefined
  const base =
    path === '' ? from : path.startsWith('/') ? join(dist, path) : resolve(dirname(from), path)
  for (const candidate of [base, `${base}.html`, join(base, 'index.html')]) {
    if (ids.has(candidate)) return candidate
  }
  return undefined
}

const broken = []
for (const file of files) {
  const html = readFileSync(file, 'utf8')
  for (const [, href] of html.matchAll(/\shref="([^"]*#[^"]+)"/g)) {
    const [path, hash] = href.split('#')
    const page = target(file, path)
    if (!page) continue
    const id = decodeURIComponent(hash)
    if (!ids.get(page).has(id)) {
      broken.push(`${relative(dist, file).split(sep).join('/')}: ${href}`)
    }
  }
}

if (broken.length > 0) {
  console.error(`Links to headings that do not exist (${broken.length}):`)
  for (const line of [...new Set(broken)]) console.error(`  ${line}`)
  console.error('Build the docs and copy the id from the heading in docs/.vitepress/dist.')
  process.exit(1)
}
console.log(`anchors: ${files.length} pages checked`)
