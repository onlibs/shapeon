// Each package.json "exports" has a "@shapeon/source" condition that points at
// ./src/*.ts. The workspace (tsconfig, Vite, Vitest) uses it; the published
// package has no src/, so the condition must not ship. pnpm replaces "exports"
// with "publishConfig.exports" on pack and publish, so this script keeps
// "publishConfig.exports" equal to "exports" without the source condition.
//
//   node scripts/publish-exports.mjs          write publishConfig.exports
//   node scripts/publish-exports.mjs --check  fail if any package is out of date
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const SOURCE = '@shapeon/source'
const check = process.argv.includes('--check')
const root = resolve(import.meta.dirname, '..', 'packages')

const strip = (target) => {
  if (typeof target !== 'object' || target === null) return target
  return Object.fromEntries(Object.entries(target).filter(([key]) => key !== SOURCE))
}

const stale = []
for (const dir of readdirSync(root)) {
  const file = join(root, dir, 'package.json')
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    continue
  }
  const pkg = JSON.parse(text)
  if (!pkg.exports) continue
  const exports = Object.fromEntries(
    Object.entries(pkg.exports).map(([key, value]) => [key, strip(value)]),
  )
  const publishConfig = { ...pkg.publishConfig, exports }
  if (JSON.stringify(pkg.publishConfig) === JSON.stringify(publishConfig)) continue
  stale.push(pkg.name)
  if (!check) {
    pkg.publishConfig = publishConfig
    writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
  }
}

if (check && stale.length > 0) {
  console.error(
    `publishConfig.exports is out of date in: ${stale.join(', ')}\nRun: node scripts/publish-exports.mjs`,
  )
  process.exit(1)
}
if (!check) console.log(stale.length ? `Updated: ${stale.join(', ')}` : 'Up to date.')
