// The API part of every component page, written from the types: docs/.generated/<name>.md.
//
// A page asks for it with `<!--@include: ../.generated/<name>.md-->`. For each component that the
// entry point exports (`@shapeon/react/<name>` and `@shapeon/vue/<name>`), in source order, it
// writes a heading, the component's comment, and a table of its own props for each framework:
// those declared in Shapeon's sources, not the HTML attributes that every element takes. A hook
// gets a table of what it returns. Nothing here is written by hand, so it cannot go out of date.
//
//   node scripts/props.mjs    before `vitepress dev` and `vitepress build`
//
// TypeScript 7 has no JavaScript API yet, so this uses TypeScript 6 (`typescript-api` in the root
// package.json), as scripts/api-report.mjs does.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative, resolve, sep } from 'node:path'

const docs = resolve(import.meta.dirname, '..')
const repo = resolve(docs, '..')
const ts = createRequire(join(repo, 'package.json'))('typescript-api')
const out = join(docs, '.generated')

// Every framework with an adapter: packages/<key>/src/<name>.<source>.
const frameworks = JSON.parse(readFileSync(join(docs, 'frameworks.json'), 'utf8'))

/** The components that pages include: `<!--@include: ../.generated/select.md-->`. */
function wanted() {
  const names = new Set()
  const dir = join(docs, 'components')
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.md')) continue
    const text = readFileSync(join(dir, file), 'utf8')
    for (const [, name] of text.matchAll(/@include: \.\.\/\.generated\/([\w-]+)\.md/g))
      names.add(name)
  }
  return [...names].sort()
}

const names = wanted()
const files = names.flatMap((name) =>
  frameworks.map(({ key, source }) => join(repo, 'packages', key, 'src', `${name}.${source}`)),
)
const program = ts.createProgram(files, {
  target: ts.ScriptTarget.ES2019,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  customConditions: ['@shapeon/source'],
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  exactOptionalPropertyTypes: true,
  skipLibCheck: true,
  noEmit: true,
})
const checker = program.getTypeChecker()
const packages = `${sep}packages${sep}`
const flags =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope |
  ts.TypeFormatFlags.WriteArrowStyleSignature

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A comment as HTML: `code` spans, the rest escaped. */
function prose(text) {
  return text
    .split(/(`[^`]+`)/)
    .map((part) =>
      part.startsWith('`') && part.endsWith('`') && part.length > 1
        ? `<code>${escapeHtml(part.slice(1, -1))}</code>`
        : escapeHtml(part),
    )
    .join('')
    .replace(/\s*\n\s*/g, ' ')
    .trim()
}

const comment = (symbol) => ts.displayPartsToString(symbol.getDocumentationComment(checker))

/** The comment up to the first blank line: the summary, without examples. */
const summary = (symbol) => comment(symbol).split(/\n\s*\n/)[0] ?? ''

/** Whether a symbol is declared in Shapeon's own sources. */
const own = (symbol) =>
  (symbol.declarations ?? []).some(
    (node) =>
      node.getSourceFile().fileName.includes(packages) &&
      !node.getSourceFile().fileName.includes(`${sep}node_modules${sep}`),
  )

function typeText(symbol, at) {
  const type = checker.getTypeOfSymbolAtLocation(symbol, at)
  return checker
    .typeToString(type, at, flags)
    .replace(/ \| undefined$/, '')
    .replace(/^\((.*)\)$/, '$1')
}

/** A member's comment; the attribute getters of a hook all say the same, so it is made here. */
function describe(member) {
  const text = comment(member)
  const getter = member.name.match(/^get(\w+)Props$/)
  if (text || !getter) return text
  const part = getter[1].replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase()
  return `Attributes for your ${part} element.`
}

/** Own members that have no comment: listed after the run, so that the sources get one. */
const missing = []

/** A cell of a Markdown table: one line, no unescaped pipe. */
const cell = (text) =>
  text
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\|/g, '\\|')
    .trim()

/** A table of a type's own members, as HTML for the page and as Markdown for llms-full.txt. */
function table(type, at, heading) {
  const html = []
  const md = []
  // Options or the api of a hook (`OptionsOrApi`): what is required comes from the options.
  const options = type.isUnion?.()
    ? type.types.find((one) => {
        const api = one.getProperty('api')
        return !api || (api.flags & ts.SymbolFlags.Optional) !== 0
      })
    : undefined
  for (const member of checker.getPropertiesOfType(type)) {
    if (!own(member)) continue
    const text = describe(member)
    if (!text) {
      const node = member.declarations?.[0]
      const file = node?.getSourceFile()
      const line = file ? file.getLineAndCharacterOfPosition(node.getStart()).line + 1 : 0
      missing.push(`${member.name} (${file ? relative(repo, file.fileName) : '?'}:${line})`)
    }
    const declared = options?.getProperty(member.name) ?? member
    const optional = (declared.flags & ts.SymbolFlags.Optional) !== 0
    const kind = typeText(member, at)
    const badge = optional ? '' : ' <Badge type="info" text="required" />'
    html.push(
      `<tr><td><code>${escapeHtml(member.name)}</code>${badge}</td><td v-pre><code>${escapeHtml(kind)}</code></td><td v-pre>${prose(text)}</td></tr>`,
    )
    md.push(
      `| \`${member.name}\`${optional ? '' : ' (required)'} | \`${cell(kind)}\` | ${cell(text)} |`,
    )
  }
  if (html.length === 0) {
    const none = 'No props of its own: it takes the attributes of its element.'
    return { html: `<p>${none}</p>`, md: none }
  }
  return {
    html: [
      // `v-pre` on the cells with types and comments: the badge in the name cell is a component.
      '<table class="props">',
      `<thead><tr><th>${heading}</th><th>Type</th><th>Description</th></tr></thead>`,
      '<tbody>',
      ...html,
      '</tbody>',
      '</table>',
    ].join('\n'),
    md: [`| ${heading} | Type | Description |`, '|---|---|---|', ...md].join('\n'),
  }
}

/** What a hook returns; in Vue, the value inside its computed ref. */
function returned(signature, at) {
  const type = checker.getReturnTypeOfSignature(signature)
  const value = type.getProperty('value')
  return value && !own(value) ? checker.getTypeOfSymbolAtLocation(value, at) : type
}

/** Components and hooks of one entry point, in source order. */
function parts(file) {
  const source = program.getSourceFile(file)
  if (!source) throw new Error(`[docs] ${file} is missing`)
  const module = checker.getSymbolAtLocation(source)
  const list = []
  for (const symbol of checker.getExportsOfModule(module)) {
    const declaration = symbol.valueDeclaration
    if (!declaration || declaration.getSourceFile() !== source) continue
    const type = checker.getTypeOfSymbolAtLocation(symbol, declaration)
    const signature = type.getCallSignatures()[0]
    if (!signature) continue
    const kind = /^use[A-Z]/.test(symbol.name) ? 'hook' : /^[A-Z]/.test(symbol.name) ? 'part' : ''
    if (!kind) continue
    list.push({ symbol, declaration, signature, kind, at: declaration.pos })
  }
  return list.sort((a, b) => a.at - b.at)
}

function section(name, framework) {
  const file = join(repo, 'packages', framework.key, 'src', `${name}.${framework.source}`)
  const found = new Map()
  for (const { symbol, declaration, signature, kind } of parts(file)) {
    const props = signature.getParameters()[0]
    const body =
      kind === 'hook'
        ? table(returned(signature, declaration), declaration, 'Returns')
        : props
          ? table(checker.getTypeOfSymbolAtLocation(props, declaration), declaration, 'Prop')
          : { html: '<p>No props.</p>', md: 'No props.' }
    found.set(symbol.name, { summary: summary(symbol), body })
  }
  return found
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const name of names) {
  const byFramework = frameworks.map((framework) => section(name, framework))
  // The simple component first, then its parts in source order, the hook last.
  const simple = name.replace(/(^|-)(\w)/g, (_, _dash, letter) => letter.toUpperCase())
  const rank = (key) => (key === simple ? 0 : key.startsWith('use') ? 2 : 1)
  const order = [...new Set(byFramework.flatMap((found) => [...found.keys()]))]
  order.sort((a, b) => rank(a) - rank(b))
  const page = []
  const plain = []
  for (const key of order) {
    const summaries = new Set(byFramework.map((found) => found.get(key)?.summary ?? ''))
    // One summary for both, or each framework's own when they differ (`tabIndex` / `tabindex`).
    const shared = summaries.size === 1 ? [...summaries][0] : undefined
    page.push(`### ${key}`, '')
    plain.push(`### ${key}`, '')
    if (shared) {
      page.push(prose(shared), '')
      plain.push(shared.replace(/\s*\n\s*/g, ' '), '')
    }
    frameworks.forEach((framework, index) => {
      const entry = byFramework[index].get(key)
      const none = `Not in ${framework.label}.`
      const own = shared === undefined && entry?.summary ? entry.summary : ''
      page.push(`<Fw only="${framework.key}">`, '')
      if (own) page.push(prose(own), '')
      page.push(entry ? entry.body.html : `<p>${none}</p>`, '')
      page.push('</Fw>', '')
      plain.push(`${framework.label}:`, '')
      if (own) plain.push(own.replace(/\s*\n\s*/g, ' '), '')
      plain.push(entry ? entry.body.md : none, '')
    })
  }
  writeFileSync(join(out, `${name}.md`), `${page.join('\n').trim()}\n`)
  // For llms-full.txt: the same, as plain Markdown.
  writeFileSync(join(out, `${name}.plain.md`), `${plain.join('\n').trim()}\n`)
}
console.log(`props: ${names.length} components`)
if (missing.length > 0) {
  console.error(`Props without a comment in the sources:\n  ${[...new Set(missing)].join('\n  ')}`)
  process.exit(1)
}
