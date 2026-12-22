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
const onlibs = `<a href="https://github.com/onlibs" title="Onlibs: developer libraries" style="color:var(--vp-c-text-1)"><svg viewBox="0 0 29.10 8" width="51" height="14" style="display:inline-block;vertical-align:-2px" role="img" aria-label="Onlibs"><path d="M6.5 0.8775A4 4 0 0 1 13 4V8H10.5V4A1.5 1.5 0 0 0 7.875 3.0078A4 4 0 0 0 6.5 0.8775Z" fill="#9CA3AF"/><path d="M0 4A4 4 0 1 1 8 4A4 4 0 1 1 0 4ZM2.5 4A1.5 1.5 0 1 0 5.5 4A1.5 1.5 0 1 0 2.5 4Z" fill="currentColor" fill-rule="evenodd"/><path d="M15.62 7.85L14.48 7.85L14.48 1.73L15.62 1.73M18.38 2.73L17.25 2.73L17.25 1.73L18.38 1.73L18.38 2.73M18.38 7.85L17.25 7.85L17.25 3.35L18.38 3.35M22.14 7.97Q21.47 7.97 21.02 7.66Q20.97 7.63 20.93 7.59L20.93 7.85L19.93 7.85L19.93 1.85L21.07 1.85L21.07 3.50Q21.49 3.23 22.08 3.23Q22.73 3.23 23.21 3.53Q23.69 3.84 23.95 4.38Q24.22 4.91 24.22 5.60Q24.22 6.28 23.96 6.81Q23.70 7.35 23.23 7.66Q22.76 7.97 22.14 7.97M21.96 6.97Q22.32 6.97 22.56 6.78Q22.79 6.60 22.90 6.29Q23.02 5.98 23.02 5.60Q23.02 5.22 22.90 4.91Q22.78 4.60 22.54 4.42Q22.30 4.23 21.92 4.23Q21.56 4.23 21.34 4.40Q21.13 4.58 21.03 4.88Q20.93 5.19 20.93 5.60Q20.93 6.01 21.03 6.32Q21.13 6.63 21.35 6.80Q21.58 6.97 21.96 6.97M27.07 7.97Q26.22 7.97 25.69 7.59Q25.17 7.20 25.06 6.50L26.22 6.33Q26.29 6.64 26.53 6.82Q26.78 7 27.15 7Q27.46 7 27.63 6.88Q27.79 6.76 27.79 6.55Q27.79 6.42 27.73 6.34Q27.66 6.25 27.43 6.17Q27.20 6.10 26.71 5.97Q26.16 5.83 25.83 5.65Q25.50 5.47 25.35 5.23Q25.21 4.99 25.21 4.64Q25.21 4.21 25.43 3.89Q25.65 3.57 26.05 3.40Q26.45 3.23 27 3.23Q27.53 3.23 27.94 3.39Q28.35 3.55 28.60 3.85Q28.85 4.15 28.91 4.56L27.75 4.77Q27.72 4.52 27.53 4.37Q27.35 4.23 27.03 4.20Q26.71 4.18 26.52 4.28Q26.33 4.39 26.33 4.58Q26.33 4.70 26.41 4.78Q26.50 4.86 26.75 4.94Q27.01 5.03 27.53 5.16Q28.05 5.29 28.36 5.47Q28.67 5.65 28.81 5.89Q28.95 6.14 28.95 6.49Q28.95 7.18 28.45 7.58Q27.95 7.97 27.07 7.97" fill="currentColor" stroke="currentColor" stroke-width="0.3" stroke-linejoin="round"/></svg></a>`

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
