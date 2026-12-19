// Runs in the app that run.mjs installs from the packed tarballs, in plain Node.
// Every entry point of every package must load, and a component must render on
// the server in React and in Vue, from the files that users download.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const problems = []

for (const name of ['@shapeon/core', '@shapeon/react', '@shapeon/vue']) {
  const pkg = JSON.parse(readFileSync(require.resolve(`${name}/package.json`), 'utf8'))
  const entries = Object.keys(pkg.exports).filter((subpath) => subpath !== './package.json')
  for (const subpath of entries) {
    const specifier = subpath === '.' ? name : `${name}${subpath.slice(1)}`
    try {
      const module = await import(specifier)
      if (Object.keys(module).length === 0) problems.push(`${specifier}: exports nothing`)
    } catch (error) {
      problems.push(`${specifier}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  console.log(`${name}@${pkg.version}: ${entries.length} entry points load`)
}

const { createElement } = await import('react')
const { renderToString: reactToString } = await import('react-dom/server')
const { Button: ReactButton } = await import('@shapeon/react/button')
const react = reactToString(createElement(ReactButton, null, 'Save'))
if (!/<button[^>]*>Save<\/button>/.test(react)) problems.push(`React rendered: ${react}`)

const { createSSRApp, h } = await import('vue')
const { renderToString: vueToString } = await import('vue/server-renderer')
const { Button: VueButton } = await import('@shapeon/vue/button')
const vue = (
  await vueToString(createSSRApp({ render: () => h(VueButton, null, () => 'Save') }))
).replace(/<!--[[\]]-->/g, '') // Vue marks the slot's fragment for hydration.
if (!/<button[^>]*>Save<\/button>/.test(vue)) problems.push(`Vue rendered: ${vue}`)
console.log('A button renders on the server in React and in Vue')

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
