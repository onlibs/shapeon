// Pack every public package the way `pnpm publish` would, install the tarballs
// into an empty app outside the workspace, and run smoke.mjs there in plain
// Node (no DOM, no framework). This checks what users actually download:
// "exports" and "files" point at real files, no workspace-only condition or
// "workspace:" range ships, and the core works without a browser.
//
//   pnpm build && node scripts/pack-smoke/run.mjs
//
// PACK_SMOKE_DIR=<dir> keeps the app there, so CI can run <dir>/app/smoke.mjs
// again with another Node version.
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const repo = resolve(import.meta.dirname, '..', '..')
const packages = join(repo, 'packages')
const fixed = process.env.PACK_SMOKE_DIR
const work = fixed ? resolve(fixed) : mkdtempSync(join(tmpdir(), 'shapeon-pack-'))
if (fixed) {
  rmSync(work, { recursive: true, force: true })
  mkdirSync(work, { recursive: true })
}
const tarballs = join(work, 'tarballs')
const app = join(work, 'app')
const keep = Boolean(fixed) || process.argv.includes('--keep')

const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })

const problems = []
const deps = {}
try {
  for (const dir of readdirSync(packages)) {
    // Not a package: a file such as .DS_Store.
    if (!existsSync(join(packages, dir, 'package.json'))) continue
    const pkg = JSON.parse(readFileSync(join(packages, dir, 'package.json'), 'utf8'))
    if (pkg.private) continue
    // npm 11 drops a command whose path starts with "./" when it publishes (0.4.0 of the MCP).
    const bins = typeof pkg.bin === 'string' ? { [pkg.name]: pkg.bin } : (pkg.bin ?? {})
    for (const [name, path] of Object.entries(bins))
      if (String(path).startsWith('./'))
        problems.push(`${pkg.name}: the command ${name} is "${path}"; write it without "./"`)
    run('pnpm', ['pack', '--pack-destination', tarballs], join(packages, dir))
    const tarball = readdirSync(tarballs).find(
      (file) => file.startsWith(`${pkg.name.slice(1).replace('/', '-')}-`) && file.endsWith('.tgz'),
    )
    if (!tarball) throw new Error(`No tarball for ${pkg.name}`)
    const path = join(tarballs, tarball)
    const files = new Set(
      run('tar', ['-tzf', path], work)
        .split('\n')
        .filter(Boolean)
        .map((file) => file.replace(/^package\//, './')),
    )
    const packed = JSON.parse(run('tar', ['-xzOf', path, 'package/package.json'], work))

    const text = JSON.stringify(packed)
    if (text.includes('@shapeon/source'))
      problems.push(`${pkg.name}: "@shapeon/source" is in the published package.json`)
    if (text.includes('workspace:'))
      problems.push(`${pkg.name}: a "workspace:" range is in the published package.json`)
    if (packed.publishConfig?.exports)
      problems.push(`${pkg.name}: publishConfig.exports was not applied`)
    for (const [subpath, target] of Object.entries(packed.exports ?? {})) {
      const targets = typeof target === 'string' ? [target] : Object.values(target)
      for (const file of targets) {
        if (!files.has(file))
          problems.push(`${pkg.name}: exports["${subpath}"] → ${file} is not in the tarball`)
      }
    }
    deps[pkg.name] = `file:${path}`
  }

  // The peers, at the versions the packages are built and tested with.
  const dev = (dir) =>
    JSON.parse(readFileSync(join(packages, dir, 'package.json'), 'utf8')).devDependencies
  const { react, 'react-dom': reactDom } = dev('react')
  Object.assign(deps, { react, 'react-dom': reactDom, vue: dev('vue').vue })
  run('mkdir', ['-p', app], work)
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify(
      { name: 'shapeon-pack-smoke', private: true, type: 'module', dependencies: deps },
      null,
      2,
    ),
  )
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], app)
  copyFileSync(join(import.meta.dirname, 'smoke.mjs'), join(app, 'smoke.mjs'))
  process.stdout.write(run('node', ['smoke.mjs'], app))
} catch (error) {
  problems.push(error instanceof Error ? error.message : String(error))
} finally {
  if (keep) console.log(`Kept: ${work}`)
  else rmSync(work, { recursive: true, force: true })
}

if (problems.length > 0) {
  console.error(`\nPack smoke test failed:\n${problems.map((p) => `  - ${p}`).join('\n')}`)
  process.exit(1)
}
console.log('Pack smoke test passed.')
