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
const onlibs = `<a href="https://github.com/onlibs" title="Onlibs: developer libraries"><svg viewBox="0 0 26.24 8" width="46" height="14" style="display:inline-block;vertical-align:-2px" role="img" aria-label="Onlibs"><path d="M6.5 0.8775A4 4 0 0 1 13 4V8H10.5V4A1.5 1.5 0 0 0 7.875 3.0078A4 4 0 0 0 6.5 0.8775Z" fill="#9CA3AF"/><path d="M0 4A4 4 0 1 1 8 4A4 4 0 1 1 0 4ZM2.5 4A1.5 1.5 0 1 0 5.5 4A1.5 1.5 0 1 0 2.5 4Z" fill="currentColor" fill-rule="evenodd"/><path d="M15.19 8L14.19 8L14.19 2.56L15.19 2.56M17.39 3.44L16.38 3.44L16.38 2.56L17.39 2.56L17.39 3.44M17.39 8L16.38 8L16.38 4L17.39 4M20.46 8.11Q19.86 8.11 19.46 7.83Q19.42 7.80 19.38 7.77L19.38 8L18.49 8L18.49 2.67L19.50 2.67L19.50 4.13Q19.88 3.89 20.41 3.89Q20.98 3.89 21.41 4.16Q21.83 4.44 22.07 4.91Q22.30 5.39 22.30 6Q22.30 6.60 22.07 7.08Q21.84 7.56 21.43 7.83Q21.01 8.11 20.46 8.11M20.30 7.21Q20.62 7.21 20.83 7.05Q21.04 6.89 21.14 6.61Q21.24 6.34 21.24 6Q21.24 5.67 21.13 5.39Q21.03 5.11 20.81 4.95Q20.60 4.79 20.26 4.79Q19.94 4.79 19.75 4.94Q19.56 5.09 19.47 5.36Q19.38 5.64 19.38 6Q19.38 6.36 19.47 6.64Q19.56 6.91 19.76 7.06Q19.96 7.21 20.30 7.21M24.57 8.11Q23.81 8.11 23.35 7.77Q22.89 7.43 22.79 6.80L23.81 6.64Q23.88 6.93 24.09 7.09Q24.31 7.24 24.64 7.24Q24.92 7.24 25.07 7.14Q25.21 7.03 25.21 6.84Q25.21 6.73 25.16 6.65Q25.10 6.58 24.89 6.51Q24.69 6.44 24.25 6.33Q23.76 6.20 23.47 6.04Q23.18 5.89 23.05 5.67Q22.92 5.46 22.92 5.15Q22.92 4.76 23.11 4.48Q23.31 4.20 23.67 4.04Q24.03 3.89 24.51 3.89Q24.98 3.89 25.34 4.03Q25.71 4.18 25.93 4.44Q26.16 4.71 26.21 5.07L25.18 5.26Q25.15 5.04 24.99 4.91Q24.82 4.78 24.53 4.76Q24.26 4.74 24.09 4.83Q23.92 4.92 23.92 5.10Q23.92 5.20 23.99 5.27Q24.06 5.34 24.29 5.41Q24.52 5.49 24.99 5.61Q25.44 5.73 25.72 5.88Q25.99 6.04 26.12 6.26Q26.24 6.48 26.24 6.79Q26.24 7.41 25.80 7.76Q25.36 8.11 24.57 8.11" fill="currentColor"/></svg></a>`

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
