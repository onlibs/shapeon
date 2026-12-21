import { type Attrs, type Normalize, partsOf } from './attrs'
import { safeHref } from './safe'
import { en, type Texts } from './texts'

/** One step of the way. The last one is the current page. */
export interface BreadcrumbsItemData {
  label: string
  /** Where it leads. Without it, or empty, the step is text: a section with no page of its own. */
  href?: string | undefined
}

export interface BreadcrumbsOptions {
  /** The way to the current page, from the start. */
  items?: readonly BreadcrumbsItemData[] | undefined
  /** The name of the whole for screen readers. Default: the provider's texts, else `Breadcrumb`. */
  label?: string | undefined
}

export const breadcrumbsOptionKeys: Record<keyof BreadcrumbsOptions, true> = {
  items: true,
  label: true,
}

export interface BreadcrumbsLinkOptions {
  /** Where it leads. Without it the step is plain text. */
  href?: string | undefined
  /** The page that is open now. With `items` it is the last of them. */
  current?: boolean | undefined
}

export interface BreadcrumbsApi<Props = Attrs> {
  /** The steps, from the top of the site to the open page. */
  items: readonly BreadcrumbsItemData[]
  getRootProps(): Props
  getListProps(): Props
  getItemProps(): Props
  /** A link, or text when `href` is empty. */
  getLinkProps(options: BreadcrumbsLinkOptions): Props
  /** Drawn between the steps and not read: the list already says that they are steps. */
  getSeparatorProps(): Props
}

export function connectBreadcrumbs<Props = Attrs>(
  options: BreadcrumbsOptions,
  normalize: Normalize,
  texts: Texts['breadcrumbs'] = en.breadcrumbs,
): BreadcrumbsApi<Props> {
  const part = partsOf<Props>('breadcrumbs', normalize)
  return {
    items: options.items ?? [],
    getRootProps: () => part('root', { 'aria-label': options.label ?? texts.label }),
    getListProps: () => part('list', {}),
    getItemProps: () => part('item', {}),
    getLinkProps: ({ href, current }) =>
      part('link', {
        // An empty address would lead to this page; `javascript:` and the like are no address.
        href: safeHref(href),
        'aria-current': current ? 'page' : undefined,
        'data-state': current ? 'active' : 'inactive',
      }),
    getSeparatorProps: () => part('separator', { 'aria-hidden': true }),
  }
}
