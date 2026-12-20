// The public API of every published package, as committed text: api/<package>.d.ts.
//
// For each entry point in "exports" it lists every export with its
// declaration as published (from the built .d.ts, without comments), sorted
// by name. Exports marked @internal are left out: semver does not cover them
// (VERSIONING.md). A pull request that changes the API therefore changes these files,
// and the diff shows exactly what changed. CI fails when they are out of date.
//
//   pnpm build && node scripts/api-report.mjs          write api/*.d.ts
//   pnpm build && node scripts/api-report.mjs --check  fail if any is out of date
//
// TypeScript 7 has no JavaScript API yet, so this uses TypeScript 6
// (the `typescript-api` alias in the root package.json).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const repo = resolve(import.meta.dirname, '..')
const ts = createRequire(join(repo, 'package.json'))('typescript-api')
const check = process.argv.includes('--check')
const out = join(repo, 'api')
const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed })
const hasTag = (node, name) => ts.getJSDocTags(node).some((tag) => tag.tagName.text === name)

/** Entry points of a package: [subpath, absolute .d.ts path]. */
function entries(dir, pkg) {
  const list = []
  for (const [subpath, target] of Object.entries(pkg.exports ?? {})) {
    const types = typeof target === 'object' ? target.types : undefined
    if (!types) continue
    const file = join(dir, types)
    if (!existsSync(file))
      throw new Error(`${pkg.name}: ${types} is missing. Run pnpm build first.`)
    list.push([subpath, file])
  }
  return list
}

/** Follow `export { a as B } from './chunk'` to the real declaration. */
function resolveAlias(checker, symbol) {
  let current = symbol
  const seen = new Set()
  while (current.flags & ts.SymbolFlags.Alias && !seen.has(current)) {
    seen.add(current)
    const next = checker.getAliasedSymbol(current)
    if (!next || next === current) break
    current = next
  }
  return current
}

/** Whether a declaration is marked @internal (on itself or, for a variable, its statement). */
function isInternal(node) {
  return hasTag(node, 'internal')
}

/** Mark deprecated members of an interface or class, since comments are removed. */
function markDeprecatedMembers(node, text) {
  if (!ts.isInterfaceDeclaration(node) && !ts.isClassDeclaration(node)) return text
  let out = text
  for (const member of node.members) {
    const name = member.name && ts.isIdentifier(member.name) ? member.name.text : null
    if (!name || !hasTag(member, 'deprecated')) continue
    out = out.replace(
      new RegExp(`^(\\s+)((?:readonly |get |set |static )*${name}\\b)`, 'm'),
      '$1/** @deprecated */\n$1$2',
    )
  }
  return out
}

function print(node) {
  const text = printer
    .printNode(ts.EmitHint.Unspecified, node, node.getSourceFile())
    .replace(/^export (declare )?/, '')
    .replace(/^declare /, '')
    // The .d.ts bundler renames clashing imports (Extension$1): not part of the API.
    .replace(/\b([A-Za-z_]\w*)\$\d+\b/g, '$1')
  const marked = markDeprecatedMembers(node, text)
  // Comments are removed, so keep the tags that change what semver promises.
  const tags = ['deprecated', 'experimental'].filter((tag) => hasTag(node, tag))
  const deprecated = tags.length ? `/** ${tags.map((tag) => `@${tag}`).join(' ')} */\n` : ''
  if (ts.isVariableDeclaration(node)) {
    const list = node.parent
    const keyword = list && list.flags & ts.NodeFlags.Const ? 'const' : 'let'
    return `${deprecated}${keyword} ${marked}`
  }
  return `${deprecated}${marked}`
}

function report(pkg, list) {
  const program = ts.createProgram(
    list.map(([, file]) => file),
    {
      noEmit: true,
      skipLibCheck: true,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      target: ts.ScriptTarget.ES2022,
    },
  )
  const checker = program.getTypeChecker()
  const sections = []
  for (const [subpath, file] of list) {
    const source = program.getSourceFile(file)
    const module = source && checker.getSymbolAtLocation(source)
    const name = subpath === '.' ? pkg.name : `${pkg.name}${subpath.slice(1)}`
    const lines = [`// ${name}`, '']
    const exports = module ? checker.getExportsOfModule(module) : []
    for (const symbol of [...exports].sort((a, b) => a.name.localeCompare(b.name))) {
      const target = resolveAlias(checker, symbol)
      const declarations = target.declarations ?? []
      if (declarations.length > 0 && declarations.every(isInternal)) continue
      const printed = declarations
        .filter((node) => !ts.isSourceFile(node))
        .map((node) => {
          // `export { X }` of something outside this package's files.
          if (ts.isExportSpecifier(node) || ts.isImportSpecifier(node)) {
            return `export { ${symbol.name} } // from another package`
          }
          const text = print(node)
          const own = target.name
          return own === symbol.name || own === 'default'
            ? text
            : `// exported as ${symbol.name}\n${text}`
        })
      if (printed.length === 0) printed.push(`export { ${symbol.name} } // unresolved`)
      lines.push(...printed.map((text) => `${text}\n`))
    }
    sections.push(lines.join('\n').trimEnd())
  }
  return `// Generated by scripts/api-report.mjs. Do not edit.\n\n${sections.join('\n\n')}\n`
}

const stale = []
if (!check) mkdirSync(out, { recursive: true })
for (const dir of readdirSync(join(repo, 'packages')).sort()) {
  const root = join(repo, 'packages', dir)
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const list = entries(root, pkg)
  // A package with no types, such as the CSS of the kit, has no API to report.
  if (list.length === 0) continue
  const text = report(pkg, list)
  const file = join(out, `${dir}.d.ts`)
  const current = existsSync(file) ? readFileSync(file, 'utf8') : null
  if (current === text) continue
  stale.push(`api/${dir}.d.ts`)
  if (!check) writeFileSync(file, text)
}

if (check && stale.length > 0) {
  console.error(
    `The public API changed: ${stale.join(', ')} ${stale.length === 1 ? 'is' : 'are'} out of date.\n` +
      'Run `pnpm build && node scripts/api-report.mjs`, review the diff and commit it.',
  )
  process.exit(1)
}
console.log(
  check
    ? 'API reports are up to date.'
    : stale.length
      ? `Updated: ${stale.join(', ')}`
      : 'Up to date.',
)
