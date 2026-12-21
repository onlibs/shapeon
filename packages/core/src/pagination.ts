import { type Attrs, flag, type Normalize, partsOf } from './attrs'
import { safeHref } from './safe'
import { en, type Texts } from './texts'

export interface PaginationOptions {
  /** How many pages there are: `Math.ceil(total / pageSize)`. Without any, one is shown. */
  pageCount: number
  /** The current page, from 1. Set it together with the change handler to control it. */
  page?: number | undefined
  /** The page at first, when `page` is not set. Default 1. */
  defaultPage?: number | undefined
  /** How many pages are shown on each side of the current one. Default 1. */
  siblings?: number | undefined
  /** How many pages are always shown at the start and at the end. Default 1. */
  boundaries?: number | undefined
  /**
   * Makes links instead of buttons, which search engines follow: `href="?page={page}"`, or a
   * function. The address then decides the page: give it back as `page`.
   */
  href?: string | ((page: number) => string) | undefined
  /** Nothing can be pressed, for example while a page loads. The focus stays. */
  disabled?: boolean | undefined
  /** The name of the whole for screen readers. Default: the provider's texts, else `Pagination`. */
  label?: string | undefined
  /** Default: the provider's texts, else `Previous page`. */
  previousLabel?: string | undefined
  /** Default: the provider's texts, else `Next page`. */
  nextLabel?: string | undefined
  /** The name of one page. Default: the provider's texts, else `Page {page}`. */
  pageLabel?: string | undefined
}

export const paginationOptionKeys: Record<keyof PaginationOptions, true> = {
  pageCount: true,
  page: true,
  defaultPage: true,
  siblings: true,
  boundaries: true,
  href: true,
  disabled: true,
  label: true,
  previousLabel: true,
  nextLabel: true,
  pageLabel: true,
}

/** A page, or a place where some are left out. Each of them can be a key. */
export type PaginationItem = number | 'ellipsis-start' | 'ellipsis-end'

/** A whole number that is at least `min`; `fallback` for what is no finite number. */
const whole = (value: unknown, min: number, fallback: number) => {
  // Text too: a Vue prop is often read from the address, as `?page=abc` or `?page=3`.
  const number = value == null || value === '' ? Number.NaN : Number(value)
  return Number.isFinite(number) ? Math.max(min, Math.floor(number)) : fallback
}

const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index)

/**
 * The pages to show. Their number stays the same on every page, so that nothing moves under
 * the pointer, and a gap is never in the place of a single page.
 */
export function pageItems(
  page: number,
  count: number,
  siblings: number,
  boundaries: number,
): PaginationItem[] {
  // Both edges, the current page with its neighbours, and two gaps.
  if (count <= 2 * boundaries + 2 * siblings + 3) return range(1, count)
  const start = Math.max(
    Math.min(page - siblings, count - boundaries - 2 * siblings - 1),
    boundaries + 2,
  )
  const end = Math.min(
    Math.max(page + siblings, boundaries + 2 * siblings + 2),
    count - boundaries - 1,
  )
  return [
    ...range(1, boundaries),
    start > boundaries + 2 ? ('ellipsis-start' as const) : boundaries + 1,
    ...range(start, end),
    end < count - boundaries - 1 ? ('ellipsis-end' as const) : count - boundaries,
    ...range(count - boundaries + 1, count),
  ]
}

export interface PaginationApi<Props = Attrs> {
  /** The current page, always one that exists. */
  page: number
  /** How many pages there are, at least 1. */
  pageCount: number
  /** The pages to show and the gaps between them. */
  items: PaginationItem[]
  /** Goes to a page: the change handler is called. */
  setPage(page: number): void
  getRootProps(): Props
  getPreviousProps(): Props
  getNextProps(): Props
  getPageProps(page: number): Props
  getEllipsisProps(): Props
}

export function connectPagination<Props = Attrs>(
  options: PaginationOptions,
  /** The page now, as it was set. */
  current: number | undefined,
  onPageChange: (page: number) => void,
  normalize: Normalize,
  texts: Texts['pagination'] = en.pagination,
): PaginationApi<Props> {
  const { href, disabled: off, pageLabel } = options
  const pageCount = whole(options.pageCount, 1, 1)
  const clamp = (value: number | undefined) => Math.min(whole(value, 1, 1), pageCount)
  const page = clamp(current)
  const part = partsOf<Props>('pagination', normalize)
  const withPage = (text: string, target: number) => text.split('{page}').join(String(target))
  const setPage = (target: number) => {
    const next = clamp(target)
    if (next !== page) onPageChange(next)
  }
  /** `disabled` would lose the focus on the last page, where the next one ends. */
  const control = (target: number, disabled: boolean | undefined, attrs: Attrs): Attrs => ({
    ...attrs,
    'aria-disabled': disabled || undefined,
    'data-disabled': flag(disabled),
    ...(href === undefined
      ? {
          type: 'button',
          onClick: (event: Event) => {
            if (!event.defaultPrevented && !disabled) setPage(target)
          },
        }
      : disabled
        ? // A link without an address, which is still said to be one.
          { role: 'link' }
        : {
            // `javascript:` and the like are no address: such a link opens nothing.
            href: safeHref(typeof href === 'function' ? href(target) : withPage(href, target)),
          }),
  })
  return {
    page,
    pageCount,
    items: pageItems(
      page,
      pageCount,
      whole(options.siblings, 0, 1),
      whole(options.boundaries, 0, 1),
    ),
    setPage,
    getRootProps: () => part('root', { 'aria-label': options.label ?? texts.label }),
    getPreviousProps: () =>
      part(
        'previous',
        control(page - 1, off || page === 1, {
          'aria-label': options.previousLabel ?? texts.previous,
          rel: href !== undefined ? 'prev' : undefined,
        }),
      ),
    getNextProps: () =>
      part(
        'next',
        control(page + 1, off || page === pageCount, {
          'aria-label': options.nextLabel ?? texts.next,
          rel: href !== undefined ? 'next' : undefined,
        }),
      ),
    getPageProps: (target) =>
      part(
        'page',
        control(target, off, {
          'aria-label': pageLabel !== undefined ? withPage(pageLabel, target) : texts.page(target),
          'aria-current': target === page ? 'page' : undefined,
          'data-state': target === page ? 'active' : 'inactive',
        }),
      ),
    getEllipsisProps: () => part('ellipsis', { 'aria-hidden': true }),
  }
}
