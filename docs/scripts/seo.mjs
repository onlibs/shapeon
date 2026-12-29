// What search engines and AI search read of each built page, checked after `vitepress build`
// (and scripts/llms.mjs): the build fails when a page lacks a tag or has a wrong one.
//
// Every page: a <title> of its own, a description of 70–160 characters, one canonical address
// on the site that is the page's own, OG and Twitter title and description, structured data
// that parses, and the Markdown file its <link rel="alternate"> names. The sitemap and
// robots.txt are there, and robots.txt names the sitemap. The page for an address that is not
// there is kept out of search, with no address or Markdown of its own.
//
//   node scripts/seo.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const dist = join(import.meta.dirname, '..', '.vitepress', 'dist')
const site = 'https://shapeon.onlibs.dev'

const pages = []
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== 'assets') walk(path)
    } else if (entry.name.endsWith('.html') && path !== join(dist, '404.html')) pages.push(path)
  }
}
walk(dist)

/** The page's address under `cleanUrls`: `/components/select`, `/guide/`, `/`. */
const addressOf = (file) => {
  const path = `/${relative(dist, file).split(sep).join('/')}`.replace(/\.html$/, '')
  return path.endsWith('/index') ? path.slice(0, -'index'.length) : path
}

const entities = { amp: '&', quot: '"', lt: '<', gt: '>', '#39': "'" }
const decode = (text) => text.replace(/&(amp|quot|lt|gt|#39);/g, (_, name) => entities[name])

/**
 * The value of each `<meta … name="key" content="…">`, by `name` or `property`, as a browser
 * reads it. VitePress writes a page's description into its own tag as it is: a `"` there ends
 * the value early, and the comparison with the OG tag, which is escaped, finds it.
 */
const metas = (html) => {
  const found = {}
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/g)) {
    const key = tag.match(/\b(?:name|property)="([^"]+)"/)?.[1]
    const content = tag.match(/\bcontent="([^"]*)"/)?.[1]
    if (key && content !== undefined) found[key] = [...(found[key] ?? []), decode(content)]
  }
  return found
}

const problems = []
const titles = new Map()
for (const file of pages) {
  const html = readFileSync(file, 'utf8')
  const address = addressOf(file)
  const fail = (problem) => problems.push(`${address}: ${problem}`)
  const head = html.slice(0, html.indexOf('</head>'))

  const title = head.match(/<title>([^<]*)<\/title>/)?.[1]
  if (!title) fail('no <title>')
  else if (titles.has(title)) fail(`the same <title> as ${titles.get(title)}: "${title}"`)
  else titles.set(title, address)

  const meta = metas(head)
  const keys = ['description', 'og:title', 'og:description', 'og:url', 'og:image']
  for (const key of [...keys, 'twitter:title', 'twitter:description']) {
    if (meta[key]?.length !== 1) fail(`${meta[key]?.length ?? 0} <meta> "${key}", not one`)
  }
  const description = meta.description?.[0] ?? ''
  if (description.length < 70 || description.length > 160)
    fail(`a description of ${description.length} characters, not 70–160`)
  if (meta['og:description']?.[0] !== description)
    fail('og:description is not the description: a " or < in it cuts the description short')

  const canonical = [...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1])
  if (canonical.length !== 1) fail(`${canonical.length} canonical links, not one`)
  else if (canonical[0] !== `${site}${address}`) fail(`canonical ${canonical[0]}, not its own`)
  if (meta['og:url']?.[0] !== canonical[0]) fail('og:url is not the canonical address')
  if (meta['twitter:title']?.[0] !== meta['og:title']?.[0]) fail('twitter:title is not og:title')
  if (meta['twitter:description']?.[0] !== description)
    fail('twitter:description is not the description')

  // The home page has the library; every other page is an article about it, with its place.
  const data = []
  for (const [, json] of head.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) {
    try {
      data.push(JSON.parse(json))
    } catch {
      fail('structured data that does not parse')
    }
  }
  const types = data.map((item) => item['@type']).sort()
  const expected = address === '/' ? ['SoftwareSourceCode'] : ['BreadcrumbList', 'TechArticle']
  if (types.join() !== expected.join())
    fail(`structured data ${types.join(', ') || 'none'}, not ${expected.join(', ')}`)
  const crumbs = data.find((item) => item['@type'] === 'BreadcrumbList')?.itemListElement ?? []
  if (crumbs.some((crumb, at) => crumb.position !== at + 1 || !crumb.item?.startsWith(site)))
    fail('breadcrumbs out of order or off the site')
  if (crumbs.length > 0 && crumbs.at(-1).item !== canonical[0])
    fail('the last breadcrumb is not the page')

  const markdown = head.match(/<link rel="alternate" type="text\/markdown" href="([^"]+)"/)?.[1]
  if (address !== '/' && !markdown) fail('no Markdown alternate')
  if (markdown && !existsSync(join(dist, markdown))) fail(`its Markdown ${markdown} is missing`)
}

const missing = readFileSync(join(dist, '404.html'), 'utf8')
const missingHead = missing.slice(0, missing.indexOf('</head>'))
if (!/<meta name="robots" content="noindex">/.test(missingHead))
  problems.push('/404.html: not kept out of search (noindex)')
if (/rel="(canonical|alternate)"/.test(missingHead))
  problems.push('/404.html: an address or Markdown of its own')

if (!existsSync(join(dist, 'sitemap.xml'))) problems.push('sitemap.xml is missing')
const robots = existsSync(join(dist, 'robots.txt'))
  ? readFileSync(join(dist, 'robots.txt'), 'utf8')
  : ''
if (!robots.includes(`Sitemap: ${site}/sitemap.xml`))
  problems.push('robots.txt does not name the sitemap')

if (problems.length > 0) {
  console.error(`seo: ${problems.length} problem(s)\n${problems.join('\n')}`)
  process.exit(1)
}
console.log(`seo: ${pages.length} pages, every tag in place`)
