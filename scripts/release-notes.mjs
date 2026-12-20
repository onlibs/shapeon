// The notes of one version for its GitHub release: the section under `## <version>` of
// docs/releases.md, with the links of the docs made whole, and a link to the page.
//
//   node scripts/release-notes.mjs 0.2.2 > notes.md
import { readFileSync } from 'node:fs'

const site = 'https://shapeon.onlibs.dev'
const version = process.argv[2]
if (!version) {
  console.error('Usage: node scripts/release-notes.mjs <version>')
  process.exit(1)
}

const lines = readFileSync(new URL('../docs/releases.md', import.meta.url), 'utf8').split('\n')
const start = lines.findIndex((line) => line.trim() === `## ${version}`)
if (start < 0) {
  console.error(`docs/releases.md has no "## ${version}": write the notes of this version first.`)
  process.exit(1)
}
const next = lines.findIndex((line, at) => at > start && line.startsWith('## '))
const notes = lines
  .slice(start + 1, next < 0 ? lines.length : next)
  .join('\n')
  .trim()
  // `](/guide/kit)` on the site; on GitHub, a whole address.
  .replace(/\]\((\/[^)\s]*)\)/g, `](${site}$1)`)

process.stdout.write(`${notes}\n\nAll versions: ${site}/releases\n`)
