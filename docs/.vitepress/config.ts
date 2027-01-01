import { readdirSync, readFileSync } from 'node:fs'
import { type DefaultTheme, defineConfigWithTheme } from 'vitepress'
import frameworks from '../frameworks.json'
import { adapterNames, headOf, isComponentPage, site } from './seo'
import { isNewLink, isVersion, markSince, newBadge, sinceIn } from './since'

/** The version on npm: every @shapeon package has the same one. */
const version: string = JSON.parse(
  readFileSync(new URL('../../packages/core/package.json', import.meta.url), 'utf8'),
).version

if (!isVersion(version))
  throw new Error(`[docs] packages/core/package.json: "${version}" is not a version like 0.9.0`)

/** The version each component came in, by its page: `since` in the page's frontmatter. */
const since = new Map<string, string>()
const componentPages = new URL('../components/', import.meta.url)
for (const file of readdirSync(componentPages)) {
  if (!file.endsWith('.md') || file === 'index.md') continue
  const value = sinceIn(readFileSync(new URL(file, componentPages), 'utf8'))
  if (!isVersion(value))
    throw new Error(
      `[docs] components/${file}: the frontmatter needs since: <the version it came in, like 0.9.0>, not ${JSON.stringify(value)}`,
    )
  since.set(file.slice(0, -3), value)
}

/** A sidebar item, with "New" beside a new component. */
const marked = (item: DefaultTheme.SidebarItem): DefaultTheme.SidebarItem =>
  item.link && isNewLink(since, version, item.link)
    ? { ...item, text: `${item.text} ${newBadge}` }
    : item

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
const onlibs = `<a href="https://github.com/onlibs" title="Onlibs: developer libraries" style="color:var(--vp-c-text-1)"><svg viewBox="0 0 30.821 8.135" width="53" height="14" style="display:inline-block;vertical-align:-2px" role="img" aria-label="Onlibs"><path d="M6.5 0.8775A4 4 0 0 1 13 4V8H10.5V4A1.5 1.5 0 0 0 7.875 3.0078A4 4 0 0 0 6.5 0.8775Z" fill="#9CA3AF"/><path d="M0 4A4 4 0 1 1 8 4A4 4 0 1 1 0 4ZM2.5 4A1.5 1.5 0 1 0 5.5 4A1.5 1.5 0 1 0 2.5 4Z" fill="currentColor" fill-rule="evenodd"/><path d="M13.707 8L13.707 1.953L15.505 1.953L15.505 8M16.330 8L16.330 3.414L17.233 3.602L18.128 3.414L18.128 8L16.330 8M17.233 3.115Q16.777 3.115 16.495 2.887Q16.212 2.660 16.212 2.275Q16.212 1.882 16.495 1.654Q16.777 1.427 17.233 1.427Q17.704 1.427 17.983 1.654Q18.262 1.882 18.262 2.275Q18.262 2.660 17.983 2.887Q17.704 3.115 17.233 3.115M18.953 8L18.953 1.953L20.751 1.953L20.751 4.277Q21.034 3.885 21.435 3.657Q21.937 3.366 22.565 3.366Q23.233 3.366 23.728 3.661Q24.223 3.955 24.505 4.493Q24.788 5.031 24.788 5.754Q24.788 6.461 24.505 6.999Q24.223 7.537 23.728 7.835Q23.233 8.134 22.565 8.134Q21.929 8.134 21.435 7.835Q21.034 7.607 20.751 7.215L20.751 8L18.953 8M22.966 5.754Q22.966 5.455 22.844 5.224Q22.723 4.992 22.507 4.859Q22.291 4.725 22.008 4.725Q21.717 4.725 21.446 4.859Q21.175 4.992 20.979 5.224Q20.783 5.455 20.681 5.754Q20.783 6.052 20.979 6.280Q21.175 6.508 21.446 6.641Q21.717 6.775 22.008 6.775Q22.291 6.775 22.507 6.641Q22.723 6.508 22.844 6.280Q22.966 6.052 22.966 5.754M30.819 6.500Q30.819 7.042 30.486 7.407Q30.152 7.772 29.543 7.953Q28.935 8.134 28.102 8.134Q27.246 8.134 26.602 7.929Q25.958 7.725 25.589 7.352Q25.220 6.979 25.196 6.484L27.026 6.484Q27.073 6.641 27.223 6.755Q27.372 6.869 27.615 6.924Q27.859 6.979 28.196 6.979Q28.620 6.979 28.844 6.904Q29.068 6.830 29.068 6.681Q29.068 6.547 28.891 6.484Q28.715 6.421 28.298 6.390L27.537 6.335Q26.712 6.280 26.225 6.099Q25.738 5.919 25.526 5.620Q25.314 5.322 25.314 4.914Q25.314 4.395 25.644 4.050Q25.974 3.704 26.567 3.535Q27.160 3.366 27.945 3.366Q28.723 3.366 29.327 3.563Q29.932 3.759 30.297 4.113Q30.662 4.466 30.725 4.937L28.895 4.937Q28.856 4.796 28.730 4.690Q28.605 4.584 28.393 4.521Q28.181 4.458 27.866 4.458Q27.466 4.458 27.270 4.533Q27.073 4.607 27.073 4.749Q27.073 4.874 27.195 4.937Q27.317 5 27.654 5.024L28.675 5.094Q29.484 5.141 29.955 5.318Q30.427 5.495 30.623 5.789Q30.819 6.084 30.819 6.500" fill="currentColor"/></svg></a>`

const title = 'Shapeon'
const description =
  'Headless, accessible UI components on one framework-free core. Adapters for React and Vue today.'

export default defineConfigWithTheme<DefaultTheme.Config & { version: string }>({
  title,
  description,
  lang: 'en-US',
  cleanUrls: true,
  // The date a page last changed, from git: on the page, in the sitemap and its structured data.
  lastUpdated: true,
  sitemap: { hostname: site },
  // A title says what the page is, for search: a component's "Select: headless React and Vue
  // component", the home page's what the library is.
  transformPageData(pageData) {
    if (pageData.relativePath === 'index.md') {
      pageData.title = `Shapeon: headless, accessible UI components for ${adapterNames}`
      pageData.titleTemplate = false
    }
    if (isComponentPage(pageData.relativePath))
      pageData.titleTemplate = `:title: headless ${adapterNames} component | Shapeon`
  },
  transformHead: ({ pageData }) => headOf(pageData, { title, description, version }),
  // "Since" under a component's title, "New" in the list of components.
  markdown: { config: (md) => markSince(md, since, version) },
  head: [
    ['script', {}, frameworkScript],
    ['style', {}, frameworkStyle],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Shapeon' }],
    ['meta', { property: 'og:image', content: `${site}/og.png` }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    // Proves to Yandex Webmaster that the site is ours. Google is proven by a DNS record of the
    // domain; Yandex wants one for this very host, which is a CNAME to GitHub Pages and can hold
    // no other record.
    ['meta', { name: 'yandex-verification', content: 'ab1f5be16566411a' }],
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
      { text: 'Theme builder', link: '/theme' },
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
    // For the <New> mark of a part of a page.
    version,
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
            { text: 'Theme builder', link: '/theme' },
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
            { text: 'ToggleGroup', link: '/components/toggle-group' },
            { text: 'Select', link: '/components/select' },
            { text: 'Combobox', link: '/components/combobox' },
            { text: 'MultiSelect', link: '/components/multi-select' },
            { text: 'CascadeSelect', link: '/components/cascade-select' },
            { text: 'DatePicker', link: '/components/date-picker' },
            { text: 'TimeInput', link: '/components/time-input' },
            { text: 'NumberInput', link: '/components/number-input' },
            { text: 'Slider', link: '/components/slider' },
            { text: 'RatingGroup', link: '/components/rating-group' },
            { text: 'MaskInput', link: '/components/mask-input' },
            { text: 'PasswordInput', link: '/components/password-input' },
            { text: 'PinInput', link: '/components/pin-input' },
            { text: 'FileUpload', link: '/components/file-upload' },
            { text: 'Dialog', link: '/components/dialog' },
            { text: 'ConfirmDialog', link: '/components/confirm-dialog' },
            { text: 'Drawer', link: '/components/drawer' },
            { text: 'Menu', link: '/components/menu' },
            { text: 'Popover', link: '/components/popover' },
            { text: 'Tooltip', link: '/components/tooltip' },
            { text: 'Toast', link: '/components/toast' },
            { text: 'Alert', link: '/components/alert' },
            { text: 'Accordion', link: '/components/accordion' },
            { text: 'Tabs', link: '/components/tabs' },
            { text: 'Pagination', link: '/components/pagination' },
            { text: 'Breadcrumbs', link: '/components/breadcrumbs' },
            { text: 'Steps', link: '/components/steps' },
            { text: 'Avatar', link: '/components/avatar' },
            { text: 'Progress', link: '/components/progress' },
            { text: 'Timer', link: '/components/timer' },
            { text: 'Carousel', link: '/components/carousel' },
            { text: 'DataTable', link: '/components/data-table' },
            { text: 'SortableList', link: '/components/sortable-list' },
            { text: 'Kanban', link: '/components/kanban' },
            { text: 'Calendar', link: '/components/calendar' },
            { text: 'Card', link: '/components/card' },
            { text: 'Tag', link: '/components/tag' },
            { text: 'Skeleton', link: '/components/skeleton' },
            { text: 'EmptyState', link: '/components/empty-state' },
          ].map(marked),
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
    // The day only: "Dec 29, 2026". The time of a change says nothing to a reader.
    lastUpdated: { formatOptions: { dateStyle: 'medium' } },
    search: { provider: 'local' },
    footer: {
      message: 'MIT License. In 0.x: the API may change before 1.0.',
      copyright: onlibs,
    },
  },
})
