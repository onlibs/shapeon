// Turns the built docs into the dev site, https://dev.shapeon.onlibs.dev: what is merged into
// `dev` and not released yet. The Docs dev workflow runs it after `vitepress build`; the real
// site is built the same way and left as it is.
//
// - Every page says `noindex` in its head: the dev site must not stand in search beside the real
//   one. robots.txt lets crawlers in, so that they read it; each page keeps its canonical address
//   on the real site.
// - No sitemap and no llms files. The Markdown of each page stays, for its Copy page button, but
//   no page links to it and robots.txt keeps crawlers out of it: a text file cannot say noindex.
// - CNAME names the dev host.
// - A badge in a corner says it is the dev site, of which commit, and links to what changed
//   since the last release.
//
// Every page is read again at the end: if one lacks any of that, the script fails and nothing is
// published.
//
//   node scripts/dev-site.mjs <dist> <commit>
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [dist, commit] = process.argv.slice(2)
// The commit goes into every page: only a full hexadecimal one is taken.
if (!dist || !existsSync(join(dist, 'index.html')) || !/^[0-9a-f]{40}$/.test(commit ?? '')) {
  console.error('usage: node scripts/dev-site.mjs <dist with index.html> <full commit>')
  process.exit(1)
}

const host = 'dev.shapeon.onlibs.dev'
const noindex = '<meta name="robots" content="noindex">'
const markdownLink = /<link rel="alternate" type="text\/markdown"[^>]*>/g
const badge =
  `<a id="shapeon-dev" href="https://github.com/onlibs/shapeon/compare/main...${commit}"` +
  ` title="What changed since the last release">dev · ${commit.slice(0, 7)} · not released</a>`
const style =
  '<style>#shapeon-dev{position:fixed;z-index:100;inset-block-end:12px;inset-inline-end:12px;' +
  'padding:4px 10px;border:1px solid var(--vp-c-divider);border-radius:999px;' +
  'background:var(--vp-c-bg-soft);color:var(--vp-c-text-2);' +
  'font:500 12px/1.5 var(--vp-font-family-base);text-decoration:none}' +
  '#shapeon-dev:hover{color:var(--vp-c-brand-1)}</style>'

const pages = []
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      // The build's scripts and styles, at the top only: a folder of pages may have that name.
      if (path !== join(dist, 'assets')) walk(path)
    } else if (entry.name.endsWith('.html')) pages.push(path)
  }
}
walk(dist)

const count = (text, part) => text.split(part).length - 1
// Only a page with one head and one body is changed: anything else is not where it is expected.
const shapeless = (html) => count(html, '</head>') !== 1 || count(html, '</body>') !== 1

const problems = []
for (const page of pages) {
  const html = readFileSync(page, 'utf8')
  if (shapeless(html)) {
    problems.push(`${page}: not one </head> and one </body>`)
    continue
  }
  const headEnd = html.indexOf('</head>')
  const bodyEnd = html.indexOf('</body>')
  const head = html.slice(0, headEnd).replace(markdownLink, '')
  writeFileSync(
    page,
    head +
      (head.includes(noindex) ? '' : noindex) +
      style +
      html.slice(headEnd, bodyEnd) +
      badge +
      html.slice(bodyEnd),
  )
}

for (const file of ['sitemap.xml', 'llms.txt', 'llms-full.txt'])
  rmSync(join(dist, file), { force: true })
writeFileSync(
  join(dist, 'robots.txt'),
  `# The dev site of Shapeon: what is not released yet. Every page says noindex; the docs are at
# https://shapeon.onlibs.dev.
User-agent: *
Allow: /
Disallow: /*.md$
`,
)
writeFileSync(join(dist, 'CNAME'), `${host}\n`)

for (const page of pages) {
  const html = readFileSync(page, 'utf8')
  if (shapeless(html)) continue
  const head = html.slice(0, html.indexOf('</head>'))
  if (!head.includes(noindex)) problems.push(`${page}: no noindex in its head`)
  if (head.match(markdownLink)) problems.push(`${page}: links to its Markdown`)
  if (count(html, 'id="shapeon-dev"') !== 1) problems.push(`${page}: not one badge`)
}
for (const file of ['sitemap.xml', 'llms.txt', 'llms-full.txt'])
  if (existsSync(join(dist, file))) problems.push(`${file}: still there`)
if (problems.length > 0) {
  console.error(`dev-site: not ready to publish\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`dev-site: ${pages.length} pages marked, for ${commit.slice(0, 7)}`)
