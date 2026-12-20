// Writes dist/: kit.css with every @import put in place, so the published file is one request,
// and tokens.css and themes.css on their own, for a kit of your own on the same tokens.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const src = new URL('../src/', import.meta.url)
const dist = new URL('../dist/', import.meta.url)

const inline = (name) =>
  readFileSync(new URL(name, src), 'utf8').replace(/^@import "\.\/([\w-]+\.css)";\n/gm, (_, file) =>
    inline(file),
  )

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })
for (const name of ['kit.css', 'tokens.css', 'themes.css']) {
  const css = inline(name)
  // An import written another way would stay a second request: stop instead.
  if (css.includes('@import')) throw new Error(`An @import in ${name} was not put in place`)
  writeFileSync(new URL(name, dist), css)
}
