import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'

// The skill is written by hand. These checks fail when a name in it stops being true,
// so an assistant is never told to import an entry point or call a tool that is gone.
const root = resolve(import.meta.dirname, '..')
const skill = readFileSync(join(root, 'skills/shapeon/SKILL.md'), 'utf8')
const body = skill.slice(skill.indexOf('\n---\n') + 5)
const manifest = (dir) =>
  JSON.parse(readFileSync(join(root, 'packages', dir, 'package.json'), 'utf8'))
const all = (pattern) => [...new Set([...skill.matchAll(pattern)].map((match) => match[1]))]

it('the skill has the name of its folder and a description an assistant can pick it by', () => {
  const head = skill.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? ''
  const name = head.match(/^name: (.+)$/m)?.[1]
  const description = head.match(/^description: (.+)$/m)?.[1] ?? ''
  expect(name).toBe('shapeon')
  expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  expect(description.length).toBeGreaterThan(50)
  expect(description.length).toBeLessThanOrEqual(1024)
  expect(description).not.toMatch(/[<>]/)
  expect(body.split('\n').length).toBeLessThan(500)
})

it('every entry point the skill imports from exists', () => {
  const entries = all(/@shapeon\/((?:react|vue|kit)\/[a-z.-]+)/g)
  expect(entries.length).toBeGreaterThan(3)
  for (const entry of entries) {
    const [dir, name] = entry.split('/')
    expect(Object.keys(manifest(dir).exports), entry).toContain(`./${name}`)
  }
})

it('every name the skill imports or calls a part is exported, by React and by Vue', async () => {
  const modules = {}
  for (const adapter of ['react', 'vue']) {
    const entries = Object.keys(manifest(adapter).exports).filter((key) => key !== './package.json')
    modules[adapter] = Object.fromEntries(
      await Promise.all(
        entries.map(async (key) => [
          key.slice(2),
          await import(`@shapeon/${adapter}${key.slice(1)}`),
        ]),
      ),
    )
  }
  const imports = [
    ...skill.matchAll(/import \{ ([^}]+) \} from '@shapeon\/(react|vue)\/([a-z-]+)'/g),
  ]
  expect(imports.length).toBeGreaterThan(1)
  for (const [, names, adapter, entry] of imports)
    for (const name of names.split(',').map((part) => part.trim()))
      expect(
        Object.keys(modules[adapter][entry] ?? {}),
        `${name} from ${adapter}/${entry}`,
      ).toContain(name)
  const parts = all(/`((?:use)?[A-Z][A-Za-z]+)`/g).filter((name) => !(name in globalThis))
  expect(parts.length).toBeGreaterThan(5)
  for (const adapter of ['react', 'vue']) {
    const exported = Object.values(modules[adapter]).flatMap((module) => Object.keys(module))
    for (const name of parts) expect(exported, `${adapter}: ${name}`).toContain(name)
    for (const name of ['ShapeonProvider', 'uz', 'ru', 'en'])
      expect(Object.keys(modules[adapter].texts), `${adapter}: ${name}`).toContain(name)
  }
})

it('every package the skill names is one this repository publishes', () => {
  const packages = readdirSync(join(root, 'packages'))
    .map(manifest)
    .filter((pkg) => pkg.private !== true)
    .map((pkg) => pkg.name)
  for (const name of all(/(@shapeon\/[a-z-]+)(?![a-z/-])/g)) expect(packages, name).toContain(name)
})

it('every MCP tool the skill names is one the server has', () => {
  const server = readFileSync(join(root, 'packages/mcp/src/server.ts'), 'utf8')
  const tools = all(/\b(shapeon_[a-z_]+)/g)
  expect(tools.length).toBeGreaterThan(2)
  for (const tool of tools) expect(server, tool).toContain(`name: '${tool}'`)
})

it('every page the skill points to is in the docs', () => {
  const pages = [
    ...all(/https:\/\/shapeon\.onlibs\.dev\/([a-z-]+\/[a-z-]+)/g),
    ...all(/`((?:guide|components)\/[a-z-]+)`/g),
  ]
  expect(pages.length).toBeGreaterThan(2)
  for (const page of pages) expect(existsSync(join(root, 'docs', `${page}.md`)), page).toBe(true)
  // The file names as the script writes them, not as its comments mention them.
  const built = readFileSync(join(root, 'docs/scripts/llms.mjs'), 'utf8')
  for (const file of all(/https:\/\/shapeon\.onlibs\.dev\/([a-z-]+\.txt)/g))
    expect(built, file).toContain(`join(dist, '${file}')`)
})

it('every CSS variable the skill names is set by core, and every state is in the styling guide', () => {
  const dir = join(root, 'packages/core/src')
  const core = readdirSync(dir)
    .filter((file) => !file.includes('.test.'))
    .map((file) => readFileSync(join(dir, file), 'utf8'))
    .join('\n')
  const variables = all(/`(--shapeon-[a-z-]+)`/g)
  expect(variables.length).toBeGreaterThan(1)
  for (const name of variables) expect(core, name).toContain(`'${name}':`)
  // The states come from the engine; the styling guide is where Shapeon promises them.
  const styling = readFileSync(join(root, 'docs/guide/styling.md'), 'utf8')
  for (const name of all(/`(data-(?!shapeon)[a-z-]+)`/g))
    expect(styling, name).toContain(`\`${name}\``)
})

it('the plugin brings this skill and the published MCP server, under the names the docs give', () => {
  const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
  const marketplace = read('.claude-plugin/marketplace.json')
  const plugin = read('.claude-plugin/plugin.json')
  expect(marketplace.plugins).toEqual([expect.objectContaining({ name: plugin.name, source: '.' })])
  expect(existsSync(join(root, plugin.icon))).toBe(true)
  // The server of the release the plugin comes with, not whatever is newest on npm.
  const mcp = manifest('mcp')
  expect(plugin.mcpServers.shapeon).toEqual({
    command: 'npx',
    args: ['-y', `${mcp.name}@${mcp.version}`],
  })
  const guide = readFileSync(join(root, 'docs/guide/ai.md'), 'utf8')
  expect(guide).toContain(`plugin install ${plugin.name}@${marketplace.name}`)
  expect(guide).toContain(`plugin marketplace update ${marketplace.name}`)
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  expect(readme).toContain(`/plugin install ${plugin.name} --marketplace onlibs/shapeon`)
})
