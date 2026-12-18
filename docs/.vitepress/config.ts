import { defineConfig } from 'vitepress'

const site = 'https://shapeon.onlibs.dev'

/** The chosen framework, before the page paints: the other one's blocks never flash. */
const frameworkScript = `try{var f=localStorage.getItem('shapeon-framework');if(f==='vue')document.documentElement.dataset.framework='vue'}catch(e){}`

export default defineConfig({
  title: 'Shapeon',
  description: 'Headless, accessible UI components for React and Vue, with one core.',
  lang: 'en-US',
  cleanUrls: true,
  sitemap: { hostname: site },
  head: [
    ['script', {}, frameworkScript],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Shapeon' }],
  ],
  // Run the packages from source, as the playground does: no build before the docs.
  vite: {
    resolve: { conditions: ['@shapeon/source', 'module', 'browser', 'development|production'] },
    ssr: {
      resolve: { conditions: ['@shapeon/source', 'module', 'node', 'development|production'] },
    },
  },
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '^/guide/' },
      { text: 'Components', link: '/components/', activeMatch: '^/components/' },
      { text: 'Roadmap', link: '/roadmap' },
      { text: 'Releases', link: '/releases' },
    ],
    sidebar: {
      '/': [
        {
          text: 'Guide',
          items: [
            { text: 'Getting started', link: '/guide/getting-started' },
            { text: 'Core concepts', link: '/guide/concepts' },
            { text: 'Forms', link: '/guide/forms' },
            { text: 'Styling', link: '/guide/styling' },
            { text: 'Server rendering', link: '/guide/ssr' },
            { text: 'Accessibility', link: '/guide/accessibility' },
            { text: 'Working with AI', link: '/guide/ai' },
          ],
        },
        {
          text: 'Components',
          items: [
            { text: 'Overview', link: '/components/' },
            { text: 'Button', link: '/components/button' },
            { text: 'Field', link: '/components/field' },
            { text: 'Input', link: '/components/input' },
            { text: 'Select', link: '/components/select' },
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
      message: 'MIT License. Not on npm yet: everything may change before 1.0.',
    },
  },
})
