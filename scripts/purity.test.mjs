import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'

// A new framework must need only a new adapter. That holds while core imports none.
it('core does not know any framework', () => {
  const dir = resolve(import.meta.dirname, '../packages/core/src')
  const files = readdirSync(dir).filter((name) => !name.includes('.test.'))
  expect(files.length).toBeGreaterThan(3)
  for (const file of files) {
    expect(readFileSync(join(dir, file), 'utf8'), file).not.toMatch(
      /from '(react|vue|svelte|solid|@angular|lit|preact|@zag-js\/(react|vue|svelte|solid|preact|vanilla))/,
    )
  }
})
