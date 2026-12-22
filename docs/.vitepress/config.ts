import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitepress'
import frameworks from '../frameworks.json'

/** The version on npm: every @shapeon package has the same one. */
const version: string = JSON.parse(
  readFileSync(new URL('../../packages/core/package.json', import.meta.url), 'utf8'),
).version

const site = 'https://shapeon.onlibs.dev'
const keys = frameworks.map((item) => item.key)
// Keys go into a <script> and CSS selectors as they are.
for (const key of keys) {
  if (!/^[a-z][a-z0-9-]*$/.test(key)) throw new Error(`[docs] frameworks.json: bad key "${key}"`)
}

/** The chosen framework, before the page paints: the others' blocks never flash. */
const frameworkScript = `try{var f=localStorage.getItem('shapeon-framework');if(${JSON.stringify(keys)}.indexOf(f)>0)document.documentElement.dataset.framework=f}catch(e){}`

/** Blocks for the frameworks that are not chosen (`<Fw only>`); the first one without a choice. */
const frameworkStyle = keys
  .map((key, index) => {
    const chosen = [`html[data-framework="${key}"]`]
    if (index === 0) chosen.push('html:not([data-framework])')
    return `${chosen.map((html) => `${html} .fw:not([data-fw="${key}"])`).join(',')}{display:none}`
  })
  .join('')

/** The organization behind the library, by its logo: the same in light and dark (`currentColor`). */
const onlibs = `<a href="https://github.com/onlibs" title="Onlibs: developer libraries" style="color:var(--vp-c-text-1)"><svg viewBox="0 0 28.25 8" width="49" height="14" style="display:inline-block;vertical-align:-2px" role="img" aria-label="Onlibs"><path d="M6.5 0.8775A4 4 0 0 1 13 4V8H10.5V4A1.5 1.5 0 0 0 7.875 3.0078A4 4 0 0 0 6.5 0.8775Z" fill="#9CA3AF"/><path d="M0 4A4 4 0 1 1 8 4A4 4 0 1 1 0 4ZM2.5 4A1.5 1.5 0 1 0 5.5 4A1.5 1.5 0 1 0 2.5 4Z" fill="currentColor" fill-rule="evenodd"/><path d="M13.82 2L15.44 2L15.44 8L13.82 8M17.88 8L16.26 8L16.26 3.50L17.88 3.50L17.88 8M17.07 3.04Q16.74 3.04 16.50 2.82Q16.27 2.61 16.27 2.30Q16.27 1.99 16.50 1.78Q16.74 1.56 17.07 1.56Q17.40 1.56 17.63 1.78Q17.86 1.99 17.86 2.30Q17.86 2.61 17.63 2.82Q17.40 3.04 17.07 3.04M21.59 8.06Q21.28 8.06 21.03 7.95Q20.78 7.85 20.61 7.67Q20.43 7.49 20.34 7.26L20.30 7.26L20.30 8L18.70 8L18.70 2L20.32 2L20.32 4.29L20.34 4.29Q20.43 4.06 20.60 3.87Q20.77 3.67 21.02 3.56Q21.27 3.44 21.61 3.44Q22.05 3.44 22.45 3.68Q22.85 3.92 23.11 4.43Q23.36 4.94 23.36 5.75Q23.36 6.53 23.12 7.04Q22.88 7.55 22.47 7.80Q22.07 8.06 21.59 8.06M20.99 6.82Q21.22 6.82 21.37 6.69Q21.53 6.56 21.61 6.32Q21.69 6.08 21.69 5.75Q21.69 5.42 21.61 5.18Q21.53 4.94 21.37 4.81Q21.22 4.68 20.99 4.68Q20.77 4.68 20.61 4.81Q20.45 4.94 20.36 5.18Q20.28 5.42 20.28 5.75Q20.28 6.08 20.36 6.32Q20.45 6.56 20.61 6.69Q20.77 6.82 20.99 6.82M26.03 8.08Q25.42 8.08 24.95 7.91Q24.48 7.73 24.19 7.41Q23.90 7.09 23.82 6.65L25.32 6.43Q25.40 6.70 25.58 6.84Q25.76 6.99 26.10 6.99Q26.34 6.99 26.47 6.91Q26.60 6.84 26.60 6.70Q26.60 6.58 26.48 6.50Q26.36 6.42 26.09 6.37L25.29 6.23Q24.61 6.10 24.27 5.77Q23.92 5.44 23.92 4.91Q23.92 4.44 24.18 4.11Q24.43 3.79 24.89 3.61Q25.36 3.44 26 3.44Q26.60 3.44 27.04 3.60Q27.49 3.75 27.76 4.04Q28.03 4.33 28.10 4.74L26.68 4.95Q26.62 4.73 26.45 4.63Q26.27 4.52 26.03 4.52Q25.82 4.52 25.68 4.60Q25.53 4.67 25.53 4.81Q25.53 4.91 25.62 5Q25.71 5.09 25.96 5.13L26.88 5.30Q27.57 5.42 27.91 5.71Q28.25 6.01 28.25 6.51Q28.25 6.99 27.96 7.35Q27.67 7.70 27.17 7.89Q26.67 8.08 26.03 8.08" fill="currentColor"/></svg></a>`

export default defineConfig({
  title: 'Shapeon',
  description:
    'Headless, accessible UI components on one framework-free core. Adapters for React and Vue today.',
  lang: 'en-US',
  cleanUrls: true,
  sitemap: { hostname: site },
  head: [
    ['script', {}, frameworkScript],
    ['style', {}, frameworkStyle],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Shapeon' }],
    ['meta', { property: 'og:image', content: `${site}/og.png` }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: '48x48' }],
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }],
    ['link', { rel: 'manifest', href: '/site.webmanifest' }],
  ],
  // Run the packages from source, as the playground does: no build before the docs.
  vite: {
    resolve: { conditions: ['@shapeon/source', 'module', 'browser', 'development|production'] },
    ssr: {
      resolve: { conditions: ['@shapeon/source', 'module', 'node', 'development|production'] },
    },
  },
  themeConfig: {
    logo: { light: '/logo.svg', dark: '/logo-dark.svg', alt: 'Shapeon' },
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '^/guide/' },
      { text: 'Components', link: '/components/', activeMatch: '^/components/' },
      { text: 'Roadmap', link: '/roadmap' },
      { text: 'Releases', link: '/releases' },
      {
        text: `v${version}`,
        items: [
          { text: 'npm', link: 'https://www.npmjs.com/org/shapeon' },
          { text: 'GitHub releases', link: 'https://github.com/onlibs/shapeon/releases' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/onlibs/shapeon' }],
    sidebar: {
      '/': [
        {
          text: 'Guide',
          items: [
            { text: 'Getting started', link: '/guide/getting-started' },
            { text: 'Core concepts', link: '/guide/concepts' },
            { text: 'Forms', link: '/guide/forms' },
            { text: 'Control from outside', link: '/guide/outside' },
            { text: 'Styling', link: '/guide/styling' },
            { text: 'The kit', link: '/guide/kit' },
            { text: 'Build your own kit', link: '/guide/own-kit' },
            { text: 'Texts and languages', link: '/guide/texts' },
            { text: 'Server rendering', link: '/guide/ssr' },
            { text: 'Write an adapter', link: '/guide/adapters' },
            { text: 'Accessibility', link: '/guide/accessibility' },
            { text: 'Working with AI', link: '/guide/ai' },
            { text: 'Update from 0.x', link: '/guide/migrate' },
          ],
        },
        {
          text: 'Components',
          items: [
            { text: 'Overview', link: '/components/' },
            { text: 'Button', link: '/components/button' },
            { text: 'Field', link: '/components/field' },
            { text: 'Input', link: '/components/input' },
            { text: 'Textarea', link: '/components/textarea' },
            { text: 'Checkbox', link: '/components/checkbox' },
            { text: 'CheckboxGroup', link: '/components/checkbox-group' },
            { text: 'RadioGroup', link: '/components/radio-group' },
            { text: 'Switch', link: '/components/switch' },
            { text: 'Select', link: '/components/select' },
            { text: 'Combobox', link: '/components/combobox' },
            { text: 'MultiSelect', link: '/components/multi-select' },
            { text: 'DatePicker', link: '/components/date-picker' },
            { text: 'NumberInput', link: '/components/number-input' },
            { text: 'MaskInput', link: '/components/mask-input' },
            { text: 'PinInput', link: '/components/pin-input' },
            { text: 'FileUpload', link: '/components/file-upload' },
            { text: 'Dialog', link: '/components/dialog' },
            { text: 'ConfirmDialog', link: '/components/confirm-dialog' },
            { text: 'Menu', link: '/components/menu' },
            { text: 'Tooltip', link: '/components/tooltip' },
            { text: 'Toast', link: '/components/toast' },
            { text: 'Alert', link: '/components/alert' },
            { text: 'Accordion', link: '/components/accordion' },
            { text: 'Tabs', link: '/components/tabs' },
            { text: 'Pagination', link: '/components/pagination' },
            { text: 'Breadcrumbs', link: '/components/breadcrumbs' },
            { text: 'Avatar', link: '/components/avatar' },
            { text: 'Progress', link: '/components/progress' },
            { text: 'DataTable', link: '/components/data-table' },
            { text: 'Card', link: '/components/card' },
            { text: 'Tag', link: '/components/tag' },
            { text: 'Skeleton', link: '/components/skeleton' },
            { text: 'EmptyState', link: '/components/empty-state' },
          ],
        },
        {
          text: 'Project',
          items: [
            { text: 'Roadmap', link: '/roadmap' },
            { text: 'Releases', link: '/releases' },
          ],
        },
      ],
    },
    outline: { level: [2, 3] },
    search: { provider: 'local' },
    footer: {
      message: 'MIT License. In 0.x: the API may change before 1.0.',
      copyright: onlibs,
    },
  },
})
