/**
 * Moves between the pages of a long list.
 *
 * @packageDocumentation
 */

import {
  connectPagination,
  missingRoot,
  type PaginationApi,
  type PaginationItem,
  type PaginationOptions,
  paginationOptionKeys,
  splitProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  createContext,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { type OptionsOrApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { PaginationApi, PaginationItem, PaginationOptions }

export interface UsePaginationOptions extends PaginationOptions {
  /** Not called for links: there the address changes. */
  onPageChange?: ((page: number) => void) | undefined
}

/** State and attributes of a pagination, for your own markup. */
export type UsePaginationReturn = PaginationApi<HTMLAttributes<HTMLElement>>

/** The pagination without components: spread the attributes on your own elements. */
export function usePagination(options: UsePaginationOptions): UsePaginationReturn {
  const controlled = useControlled(options.page, 1)
  const [own, setOwn] = useState(options.defaultPage)
  const texts = useTexts()
  return connectPagination(
    options,
    controlled ?? own,
    (page) => {
      setOwn(page)
      options.onPageChange?.(page)
    },
    normalizeProps,
    texts.pagination,
  )
}

const PaginationContext = /* @__PURE__ */ createContext<{
  pagination: UsePaginationReturn
  /** What a page or an arrow is drawn as. */
  tagFor: (attrs: object) => ElementType
  /** What the arrows and the gap show, from the root. */
  shown: PaginationShown
} | null>(null)

/** What the arrows and the gap of the pages show. */
export interface PaginationShown {
  /** What the button to the page before shows, such as an icon: `‹` when left out. */
  previous?: ReactNode
  /** What the button to the page after shows: `›` when left out. */
  next?: ReactNode
  /** What stands for the pages left out: `…` when left out. */
  ellipsis?: ReactNode
}

/** `null` shows nothing; left out, the default. */
const orDefault = (node: ReactNode, fallback: string): ReactNode =>
  node === undefined ? fallback : node

function usePaginationContext(part: string) {
  const context = useContext(PaginationContext)
  if (!context) throw missingRoot(part, 'PaginationRoot')
  return context
}

export type PaginationRootOptions = OptionsOrApi<UsePaginationOptions, UsePaginationReturn> & {
  /** With `href`: the link of your router, which takes `href`. Default `a`. */
  linkAs?: ElementType | undefined
} & PaginationShown

export type PaginationRootProps = PartProps<'nav', PaginationRootOptions>

const rootKeys: Record<keyof UsePaginationOptions, true> = {
  ...paginationOptionKeys,
  onPageChange: true,
}

/** Holds the state. Renders a `<nav>`; without children it shows the arrows and the pages. */
export const PaginationRoot: PartComponent<'nav', PaginationRootOptions> =
  /* @__PURE__ */ definePart<'nav', PaginationRootOptions>(
    'PaginationRoot',
    ({ linkAs, previous, next, ellipsis, ...props }, ref) => {
      const { api: given, ...own } = props
      const [options, rest] = splitProps<UsePaginationOptions>(own, rootKeys)
      const pagination = useGiven('PaginationRoot', given, usePagination, options)
      // From the attributes: with an `api`, `href` is on the hook.
      const tagFor = (attrs: { href?: unknown; type?: unknown }) =>
        attrs.type === 'button'
          ? 'button'
          : attrs.href === undefined
            ? // A router cannot draw a link without an address.
              'a'
            : ((linkAs as ElementType | undefined) ?? 'a')
      return (
        <PaginationContext.Provider
          value={{ pagination, tagFor, shown: { previous, next, ellipsis } as PaginationShown }}
        >
          {renderPart(
            'nav',
            rest,
            { ...pagination.getRootProps() },
            ref,
            <>
              <PaginationPrevious />
              <PaginationPages />
              <PaginationNext />
            </>,
          )}
        </PaginationContext.Provider>
      )
    },
  )

export type PaginationPreviousProps = PartProps<'button'>

/** One page back. Draws `‹`; its name is `previousLabel`. */
export const PaginationPrevious: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'PaginationPrevious',
  (props, ref) => {
    const { pagination, tagFor, shown } = usePaginationContext('PaginationPrevious')
    const own = { ...pagination.getPreviousProps() }
    return renderPart(tagFor(own), props, own, ref, orDefault(shown.previous, '‹'))
  },
)

export type PaginationNextProps = PartProps<'button'>

/** One page on. Draws `›`; its name is `nextLabel`. */
export const PaginationNext: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'PaginationNext',
  (props, ref) => {
    const { pagination, tagFor, shown } = usePaginationContext('PaginationNext')
    const own = { ...pagination.getNextProps() }
    return renderPart(tagFor(own), props, own, ref, orDefault(shown.next, '›'))
  },
)

export interface PaginationPagesProps {
  /** Draws a page (a number) or a gap. Default: `PaginationPage` and `PaginationEllipsis`. */
  children?: ((item: PaginationItem) => ReactNode) | undefined
}

/** All pages that are shown, and the gaps between them. Renders no element. */
export function PaginationPages({ children }: PaginationPagesProps): ReactNode {
  return usePaginationContext('PaginationPages').pagination.items.map((item) => (
    <PaginationItemScope key={item}>
      {children ? (
        children(item)
      ) : typeof item === 'number' ? (
        <PaginationPage page={item} />
      ) : (
        <PaginationEllipsis />
      )}
    </PaginationItemScope>
  ))
}

/** Holds a key, so that the function given to `PaginationPages` needs none. */
const PaginationItemScope = (props: { children: ReactNode }): ReactNode => props.children

export interface PaginationPageOptions {
  /** The number of the page that this element leads to. */
  page: number
}

export type PaginationPageProps = PartProps<'button', PaginationPageOptions>

/** One page. Without children it is its number. */
export const PaginationPage: PartComponent<'button', PaginationPageOptions> =
  /* @__PURE__ */ definePart<'button', PaginationPageOptions>(
    'PaginationPage',
    ({ page, ...props }, ref) => {
      const { pagination, tagFor } = usePaginationContext('PaginationPage')
      const own = { ...pagination.getPageProps(page as number) }
      return renderPart(tagFor(own), props, own, ref, page as number)
    },
  )

export type PaginationEllipsisProps = PartProps<'span'>

/** The place of the pages that are left out. */
export const PaginationEllipsis: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'PaginationEllipsis',
  (props, ref) => {
    const { pagination, shown } = usePaginationContext('PaginationEllipsis')
    const own = { ...pagination.getEllipsisProps() }
    return renderPart('span', props, own, ref, orDefault(shown.ellipsis, '…'))
  },
)

export type PaginationProps = PaginationRootProps

/**
 * A whole pagination in one element.
 *
 * @example
 * ```tsx
 * <Pagination pageCount={Math.ceil(total / 20)} page={page} onPageChange={setPage} />
 * <Pagination pageCount={9} page={page} href="?page={page}" linkAs={Link} />
 * ```
 */
export const Pagination: PartComponent<'nav', PaginationRootOptions> = PaginationRoot
