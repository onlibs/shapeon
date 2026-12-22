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
const onlibs = `<a href="https://github.com/onlibs" title="Onlibs: developer libraries" style="color:var(--vp-c-text-1)"><svg viewBox="0 0 30.82 8" width="54" height="14" style="display:inline-block;vertical-align:-2px" role="img" aria-label="Onlibs"><path d="M6.5 0.8775A4 4 0 0 1 13 4V8H10.5V4A1.5 1.5 0 0 0 7.875 3.0078A4 4 0 0 0 6.5 0.8775Z" fill="#9CA3AF"/><path d="M0 4A4 4 0 1 1 8 4A4 4 0 1 1 0 4ZM2.5 4A1.5 1.5 0 1 0 5.5 4A1.5 1.5 0 1 0 2.5 4Z" fill="currentColor" fill-rule="evenodd"/><path d="M13.71 8L13.71 1.95L15.51 1.95L15.51 8M16.33 8L16.33 3.41L17.23 3.60L18.13 3.41L18.13 8L16.33 8M17.23 3.12Q16.78 3.12 16.49 2.89Q16.21 2.66 16.21 2.27Q16.21 1.88 16.49 1.65Q16.78 1.43 17.23 1.43Q17.70 1.43 17.98 1.65Q18.26 1.88 18.26 2.27Q18.26 2.66 17.98 2.89Q17.70 3.12 17.23 3.12M18.95 8L18.95 1.95L20.75 1.95L20.75 4.28Q21.03 3.88 21.43 3.66Q21.94 3.37 22.57 3.37Q23.23 3.37 23.73 3.66Q24.22 3.96 24.51 4.49Q24.79 5.03 24.79 5.75Q24.79 6.46 24.51 7Q24.22 7.54 23.73 7.84Q23.23 8.13 22.57 8.13Q21.93 8.13 21.43 7.84Q21.03 7.61 20.75 7.21L20.75 8L18.95 8M22.97 5.75Q22.97 5.46 22.84 5.22Q22.72 4.99 22.51 4.86Q22.29 4.73 22.01 4.73Q21.72 4.73 21.45 4.86Q21.18 4.99 20.98 5.22Q20.78 5.46 20.68 5.75Q20.78 6.05 20.98 6.28Q21.18 6.51 21.45 6.64Q21.72 6.77 22.01 6.77Q22.29 6.77 22.51 6.64Q22.72 6.51 22.84 6.28Q22.97 6.05 22.97 5.75M30.82 6.50Q30.82 7.04 30.49 7.41Q30.15 7.77 29.54 7.95Q28.93 8.13 28.10 8.13Q27.25 8.13 26.60 7.93Q25.96 7.73 25.59 7.35Q25.22 6.98 25.20 6.48L27.03 6.48Q27.07 6.64 27.22 6.76Q27.37 6.87 27.62 6.92Q27.86 6.98 28.20 6.98Q28.62 6.98 28.84 6.90Q29.07 6.83 29.07 6.68Q29.07 6.55 28.89 6.48Q28.71 6.42 28.30 6.39L27.54 6.34Q26.71 6.28 26.23 6.10Q25.74 5.92 25.53 5.62Q25.31 5.32 25.31 4.91Q25.31 4.40 25.64 4.05Q25.97 3.70 26.57 3.54Q27.16 3.37 27.95 3.37Q28.72 3.37 29.33 3.56Q29.93 3.76 30.30 4.11Q30.66 4.47 30.73 4.94L28.90 4.94Q28.86 4.80 28.73 4.69Q28.60 4.58 28.39 4.52Q28.18 4.46 27.87 4.46Q27.47 4.46 27.27 4.53Q27.07 4.61 27.07 4.75Q27.07 4.87 27.20 4.94Q27.32 5 27.65 5.02L28.68 5.09Q29.48 5.14 29.96 5.32Q30.43 5.49 30.62 5.79Q30.82 6.08 30.82 6.50" fill="currentColor"/></svg></a>`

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
