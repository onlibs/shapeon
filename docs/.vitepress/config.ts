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
const onlibs = `<a href="https://github.com/onlibs" title="Onlibs: developer libraries" style="color:var(--vp-c-text-1)"><svg viewBox="0 0 28.16 8" width="49" height="14" style="display:inline-block;vertical-align:-2px" role="img" aria-label="Onlibs"><path d="M6.5 0.8775A4 4 0 0 1 13 4V8H10.5V4A1.5 1.5 0 0 0 7.875 3.0078A4 4 0 0 0 6.5 0.8775Z" fill="#9CA3AF"/><path d="M0 4A4 4 0 1 1 8 4A4 4 0 1 1 0 4ZM2.5 4A1.5 1.5 0 1 0 5.5 4A1.5 1.5 0 1 0 2.5 4Z" fill="currentColor" fill-rule="evenodd"/><path d="M13.72 8L13.72 2.60L15.01 2.60L15.01 8M15.86 8L15.86 3.94L16.50 4.08L17.15 3.94L17.15 8L15.86 8M16.51 3.58Q16.16 3.58 15.95 3.40Q15.73 3.22 15.73 2.93Q15.73 2.62 15.95 2.45Q16.16 2.27 16.51 2.27Q16.86 2.27 17.07 2.45Q17.28 2.62 17.28 2.93Q17.28 3.22 17.07 3.40Q16.86 3.58 16.51 3.58M18 8L18 2.60L19.29 2.60L19.29 4.83Q19.58 4.40 20 4.15Q20.45 3.89 21.01 3.89Q21.60 3.89 22.05 4.15Q22.49 4.42 22.75 4.89Q23 5.37 23 6Q23 6.63 22.75 7.11Q22.49 7.58 22.05 7.85Q21.60 8.11 21.01 8.11Q20.45 8.11 20 7.85Q19.58 7.60 19.29 7.16L19.29 8L18 8M21.68 6Q21.68 5.68 21.55 5.43Q21.41 5.18 21.18 5.04Q20.94 4.89 20.64 4.89Q20.33 4.89 20.05 5.04Q19.77 5.18 19.56 5.43Q19.36 5.68 19.25 6Q19.36 6.32 19.56 6.57Q19.77 6.82 20.05 6.96Q20.33 7.11 20.64 7.11Q20.94 7.11 21.18 6.96Q21.41 6.82 21.55 6.57Q21.68 6.32 21.68 6M28.16 6.72Q28.16 7.16 27.90 7.48Q27.64 7.79 27.13 7.95Q26.63 8.11 25.91 8.11Q25.17 8.11 24.61 7.93Q24.06 7.75 23.75 7.42Q23.44 7.09 23.42 6.65L24.75 6.65Q24.79 6.83 24.95 6.96Q25.11 7.09 25.36 7.16Q25.61 7.23 25.95 7.23Q26.42 7.23 26.66 7.13Q26.89 7.03 26.89 6.84Q26.89 6.69 26.72 6.61Q26.55 6.53 26.11 6.50L25.38 6.44Q24.69 6.39 24.28 6.22Q23.88 6.06 23.71 5.80Q23.53 5.54 23.53 5.21Q23.53 4.77 23.81 4.48Q24.09 4.18 24.58 4.04Q25.07 3.89 25.73 3.89Q26.39 3.89 26.91 4.06Q27.42 4.24 27.73 4.55Q28.05 4.86 28.09 5.27L26.76 5.27Q26.73 5.13 26.61 5.01Q26.49 4.89 26.26 4.82Q26.03 4.74 25.67 4.74Q25.25 4.74 25.04 4.84Q24.82 4.93 24.82 5.10Q24.82 5.24 24.95 5.31Q25.08 5.39 25.46 5.42L26.40 5.49Q27.08 5.55 27.46 5.71Q27.84 5.87 28 6.12Q28.16 6.37 28.16 6.72" fill="currentColor"/></svg></a>`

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
