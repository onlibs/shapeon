// Docs for AI coding assistants, written into the built site after `vitepress build`:
//
//   /llms.txt         every page with its one-line summary (llmstxt.org)
//   /llms-full.txt    every page as plain Markdown, with its examples and props tables
//   /<page>.md        each page alone, the same Markdown: what its <link rel="alternate"> names
//
// Plain means: example files (`<<< @/snippets/…`) and generated tables (`<!--@include: …-->`)
// put in, VitePress containers and Vue components taken out, links made absolute. The build
// fails if anything VitePress-specific is left over.
//
//   node scripts/llms.mjs              after `vitepress build` (and scripts/props.mjs)
//   node scripts/llms.mjs --out <dir>  the same two files into <dir>, without the site: for the
//                                      docs that @shapeon/mcp carries
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, posix, relative, resolve } from 'node:path'

const docs = resolve(import.meta.dirname, '..')
const at = process.argv.indexOf('--out')
const out = at > 0 ? process.argv[at + 1] : undefined
const dist = out ? resolve(out) : join(docs, '.vitepress', 'dist')
const site = 'https://shapeon.onlibs.dev'
const frameworks = JSON.parse(readFileSync(join(docs, 'frameworks.json'), 'utf8'))

if (out) mkdirSync(dist, { recursive: true })
else if (!existsSync(dist)) {
  console.error('docs/.vitepress/dist is missing: run `vitepress build` first')
  process.exit(1)
}

/** The sidebar's groups and pages, in its order, from the config. */
function sidebar() {
  const config = readFileSync(join(docs, '.vitepress', 'config.ts'), 'utf8')
  const block = config.slice(config.indexOf('sidebar:'), config.indexOf('outline:'))
  const groups = []
  for (const line of block.split('\n')) {
    const group = line.match(/^\s*text: '([^']+)',\s*$/)
    if (group) groups.push({ title: group[1], pages: [] })
    const page = line.match(/\{ text: '([^']+)', link: '([^']+)' \}/)
    if (page && groups.length > 0) groups.at(-1).pages.push({ title: page[1], link: page[2] })
  }
  return groups
}

const fileOf = (link) => join(docs, link.endsWith('/') ? `${link}index.md` : `${link}.md`)

function frontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n+/)
  const description = match?.[1].match(/^description: *(.+)$/m)?.[1] ?? ''
  return {
    description: description.replace(/^"(.*)"$/, '$1'),
    body: text.slice(match?.[0].length ?? 0),
  }
}

/** Links on the site made absolute, as an assistant reads the file away from it. */
function absolute(link, text) {
  return text.replace(/\]\((?!https?:|#)([^)\s]+)\)/g, (_, target) => {
    const [path, hash] = target.split('#')
    const base = link.endsWith('/') ? link : posix.dirname(link)
    const full = path.startsWith('/') ? path : posix.normalize(posix.join(base, path))
    return `](${site}${full}${hash ? `#${hash}` : ''})`
  })
}

/** A page as plain Markdown. */
function plain(link) {
  const { body } = frontmatter(readFileSync(fileOf(link), 'utf8'))
  const out = []
  // Inside a code fence of the page itself, lines are code; outside, the page's own script and
  // its configurators are Vue for the site only, and an assistant gets nothing from them.
  let fence // the open fence, such as ``` or ````: only as many of the same or more close it
  let skipped // the tag being skipped, its opening tag on more lines (`opening`) or its body
  for (const line of body.split('\n')) {
    if (skipped?.opening) {
      if (/>\s*$/.test(line)) skipped = /\/>\s*$/.test(line) ? undefined : { name: skipped.name }
      continue
    }
    if (skipped) {
      if (line.trim() === `</${skipped.name}>`) skipped = undefined
      continue
    }
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1]
    if (fence) {
      const closes = marker?.[0] === fence[0] && marker.length >= fence.length
      if (closes && line.trim() === marker) fence = undefined
    } else if (marker) fence = marker
    else {
      const name = line.match(/^<(script|Configurator|ThemeBuilder)\b/)?.[1]
      if (
        name === 'Configurator' ||
        name === 'ThemeBuilder' ||
        (name === 'script' && /^<script setup\b/.test(line))
      ) {
        if (/\/>\s*$/.test(line) || line.includes(`</${name}>`)) skipped = undefined
        else skipped = { name, opening: !/>\s*$/.test(line) }
        continue
      }
    }
    const example = line.match(/^<<< @\/(\S+?)(?:\s+\[(.+)\])?\s*$/)
    if (example) {
      const [, file, label] = example
      const code = readFileSync(join(docs, file), 'utf8').trimEnd()
      if (label) out.push(`${label}:`, '')
      out.push(`\`\`\`${extname(file).slice(1)}`, code, '```', '')
      continue
    }
    const include = line.match(/^<!--@include: \.\.\/\.generated\/([\w-]+)\.md-->$/)
    if (include) {
      out.push(readFileSync(join(docs, '.generated', `${include[1]}.plain.md`), 'utf8').trimEnd())
      continue
    }
    const container = line.match(/^:::\s*(\w[\w-]*)?\s*(.*)$/)
    if (container) {
      const [, kind, title] = container
      if (kind && kind !== 'code-group') out.push(`**${title || kind}:**`)
      continue
    }
    // The live examples: the code next to them says the same.
    if (/^<Demo\b[^>]*\/>\s*$/.test(line)) continue
    out.push(line.replace(/<kbd>(.*?)<\/kbd>/g, '$1'))
  }
  if (skipped) throw new Error(`${link}: a <${skipped.name}> that does not close`)
  return absolute(link, out.join('\n'))
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const groups = sidebar()
const index = [
  '# Shapeon',
  '',
  '> Headless, accessible UI components on one framework-free core, with adapters for React and Vue today. On npm as @shapeon/react and @shapeon/vue, in 0.x: the API may change before 1.0.',
  '',
  `Everything below in one file: ${site}/llms-full.txt`,
  '',
]
const full = [
  '# Shapeon',
  '',
  `Headless, accessible UI components on one framework-free core. Import each component from its own entry point of your framework's adapter: ${frameworks.map((item) => `\`${item.package}/<name>\``).join(', ')}.`,
  '',
]
for (const group of groups) {
  index.push(`## ${group.title}`, '')
  for (const page of group.pages) {
    const { description } = frontmatter(readFileSync(fileOf(page.link), 'utf8'))
    index.push(`- [${page.title}](${site}${page.link}): ${description}`)
    const body = plain(page.link)
    full.push('---', '', `Source: ${site}${page.link}`, '', body, '')
    if (out) continue
    const file = join(dist, relative(docs, fileOf(page.link)))
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, `${body}\n`)
  }
  index.push('')
}

const text = full.join('\n')
const left = text.match(
  /^(<<<|:::).*|<!--@include|<Demo\b|<Fw\b|<Badge\b|<Configurator\b|<FreshPreview\b|<ThemeBuilder\b/m,
)
if (left) {
  console.error(`llms-full.txt still has VitePress syntax: ${left[0]}`)
  process.exit(1)
}
writeFileSync(join(dist, 'llms.txt'), `${index.join('\n').trim()}\n`)
writeFileSync(join(dist, 'llms-full.txt'), `${text.trim()}\n`)
const pages = groups.reduce((sum, group) => sum + group.pages.length, 0)
console.log(`llms: ${pages} pages, llms-full.txt ${Math.round(text.length / 1024)} KB`)
