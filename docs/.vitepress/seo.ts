// What search engines and AI search read of a page beyond its text: a title with what it is, the
// page's own description, address and preview, its place in the site, and the library itself as
// structured data. One source for all of it, the page's frontmatter and the frameworks list.
import type { HeadConfig, PageData } from 'vitepress'
import frameworks from '../frameworks.json'

export const site = 'https://shapeon.onlibs.dev'

/** "React and Vue": the adapters there are, as the site says them everywhere. */
export const adapterNames: string = frameworks
  .map((item) => item.label)
  .reduce((all, name, at, list) =>
    at === 0 ? name : `${all}${at === list.length - 1 ? ' and ' : ', '}${name}`,
  )

/** The address of a page without `.md`, and `/` for an index: what `cleanUrls` serves. */
export function pagePath(relativePath: string): string {
  const path = `/${relativePath.replace(/\.md$/, '')}`
  return path.endsWith('/index') ? path.slice(0, -'index'.length) : path
}

/** A component's page, where its title says what it is: "Select: headless React and Vue component". */
export const isComponentPage = (relativePath: string): boolean =>
  relativePath.startsWith('components/') && relativePath !== 'components/index.md'

/** JSON in a `<script>`: a `<` in a text can end the script, so it is escaped. */
const ldJson = (data: object): HeadConfig => [
  'script',
  { type: 'application/ld+json' },
  JSON.stringify(data).replace(/</g, '\\u003c'),
]

const sections: Record<string, { name: string; path: string }> = {
  guide: { name: 'Guide', path: '/guide/getting-started' },
  components: { name: 'Components', path: '/components/' },
}

/** The page's own tags: what it is called, says, and where it is; and the library on the home page. */
export function headOf(
  pageData: PageData,
  options: { title: string; description: string; version: string },
): HeadConfig[] {
  // The page for an address that is not there: no address of its own, and not in search.
  if (pageData.isNotFound || pageData.relativePath === '404.md')
    return [['meta', { name: 'robots', content: 'noindex' }]]
  const path = pagePath(pageData.relativePath)
  const url = `${site}${path}`
  const description =
    (pageData.frontmatter.description as string | undefined) ?? options.description
  const name = pageData.title || options.title
  const title = isComponentPage(pageData.relativePath)
    ? `${name}: headless ${adapterNames} component`
    : name
  const head: HeadConfig[] = [
    ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { name: 'twitter:title', content: title }],
    ['meta', { name: 'twitter:description', content: description }],
  ]
  // Every page but the home page has its text as Markdown too, for AI agents.
  if (pageData.relativePath !== 'index.md')
    head.push([
      'link',
      { rel: 'alternate', type: 'text/markdown', href: `/${pageData.relativePath}` },
    ])
  const section = sections[pageData.relativePath.split('/')[0] ?? '']
  const crumbs = [
    { name: 'Shapeon', url: `${site}/` },
    ...(section && path !== section.path
      ? [{ name: section.name, url: `${site}${section.path}` }]
      : []),
    ...(path === '/' ? [] : [{ name, url }]),
  ]
  if (crumbs.length > 1)
    head.push(
      ldJson({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((crumb, at) => ({
          '@type': 'ListItem',
          position: at + 1,
          name: crumb.name,
          item: crumb.url,
        })),
      }),
    )
  const library = {
    '@type': 'SoftwareSourceCode',
    name: 'Shapeon',
    description: options.description,
    url: `${site}/`,
    codeRepository: 'https://github.com/onlibs/shapeon',
    programmingLanguage: 'TypeScript',
    runtimePlatform: frameworks.map((item) => item.label),
    license: 'https://opensource.org/licenses/MIT',
    version: options.version,
    author: { '@type': 'Organization', name: 'Onlibs', url: 'https://github.com/onlibs' },
  }
  if (path === '/') head.push(ldJson({ '@context': 'https://schema.org', ...library }))
  else
    head.push(
      ldJson({
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: title,
        description,
        url,
        ...(pageData.lastUpdated && { dateModified: new Date(pageData.lastUpdated).toISOString() }),
        about: library,
      }),
    )
  return head
}
