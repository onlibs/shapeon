/**
 * Shows where the current page is: the way to it from the start.
 *
 * @packageDocumentation
 */

import {
  type BreadcrumbsApi,
  type BreadcrumbsItemData,
  type BreadcrumbsLinkOptions,
  type BreadcrumbsOptions,
  breadcrumbsOptionKeys,
  connectBreadcrumbs,
  keepUserName,
  missingRoot,
  splitProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  createContext,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  useContext,
} from 'react'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { BreadcrumbsApi, BreadcrumbsItemData, BreadcrumbsLinkOptions, BreadcrumbsOptions }

/** Attributes of breadcrumbs, for your own markup. */
export type UseBreadcrumbsReturn = BreadcrumbsApi<HTMLAttributes<HTMLElement>>

/** Breadcrumbs without components: spread the attributes on your own elements. */
export function useBreadcrumbs(options: BreadcrumbsOptions): UseBreadcrumbsReturn {
  return connectBreadcrumbs(options, normalizeProps, useTexts().breadcrumbs)
}

const BreadcrumbsContext = /* @__PURE__ */ createContext<{
  breadcrumbs: UseBreadcrumbsReturn
  linkAs: ElementType | undefined
  separator: ReactNode
} | null>(null)

function useBreadcrumbsContext(part: string) {
  const context = useContext(BreadcrumbsContext)
  if (!context) throw missingRoot(part, 'BreadcrumbsRoot')
  return context
}

export interface BreadcrumbsRootOptions extends BreadcrumbsOptions {
  /** The link of your router, which takes `href`. Default `a`. */
  linkAs?: ElementType | undefined
  /** Drawn between the steps. Default `/`. */
  separator?: ReactNode
}

export type BreadcrumbsRootProps = PartProps<'nav', BreadcrumbsRootOptions>

/**
 * Renders a `<nav>`; without children it shows `items`, the last one as the current page, and
 * nothing when there are none.
 */
export const BreadcrumbsRoot: PartComponent<'nav', BreadcrumbsRootOptions> =
  /* @__PURE__ */ definePart<'nav', BreadcrumbsRootOptions>(
    'BreadcrumbsRoot',
    ({ linkAs, separator, ...props }, ref) => {
      const [options, rest] = splitProps<BreadcrumbsOptions>(props, breadcrumbsOptionKeys)
      const breadcrumbs = useBreadcrumbs(options)
      const { items } = breadcrumbs
      // An empty landmark would still be read out.
      if (rest.children === undefined && items.length === 0) return null
      return (
        <BreadcrumbsContext.Provider
          value={{
            breadcrumbs,
            linkAs: linkAs as ElementType | undefined,
            separator: separator === undefined ? '/' : (separator as ReactNode),
          }}
        >
          {renderPart(
            'nav',
            rest,
            keepUserName(rest, { ...breadcrumbs.getRootProps() }),
            ref,
            <BreadcrumbsList>
              {items.map((item, index) => (
                // The steps do not move: a new page makes new breadcrumbs.
                // biome-ignore lint/suspicious/noArrayIndexKey: two steps can have the same label.
                <BreadcrumbsItem key={index}>
                  <BreadcrumbsLink href={item.href} current={index === items.length - 1}>
                    {item.label}
                  </BreadcrumbsLink>
                  {index < items.length - 1 && <BreadcrumbsSeparator />}
                </BreadcrumbsItem>
              ))}
            </BreadcrumbsList>,
          )}
        </BreadcrumbsContext.Provider>
      )
    },
  )

export type BreadcrumbsListProps = PartProps<'ol'>

/** The list of steps. */
export const BreadcrumbsList: PartComponent<'ol'> = /* @__PURE__ */ definePart<'ol'>(
  'BreadcrumbsList',
  (props, ref) => {
    const { breadcrumbs } = useBreadcrumbsContext('BreadcrumbsList')
    return renderPart('ol', props, { ...breadcrumbs.getListProps() }, ref)
  },
)

export type BreadcrumbsItemProps = PartProps<'li'>

/** One step: a link, and the separator after it. */
export const BreadcrumbsItem: PartComponent<'li'> = /* @__PURE__ */ definePart<'li'>(
  'BreadcrumbsItem',
  (props, ref) => {
    const { breadcrumbs } = useBreadcrumbsContext('BreadcrumbsItem')
    return renderPart('li', props, { ...breadcrumbs.getItemProps() }, ref)
  },
)

export type BreadcrumbsLinkProps = PartProps<'a', BreadcrumbsLinkOptions>

/** A link to a step, `linkAs` of the root. Without `href` it is text. */
export const BreadcrumbsLink: PartComponent<'a', BreadcrumbsLinkOptions> =
  /* @__PURE__ */ definePart<'a', BreadcrumbsLinkOptions>(
    'BreadcrumbsLink',
    ({ href, current, ...props }, ref) => {
      const { breadcrumbs, linkAs } = useBreadcrumbsContext('BreadcrumbsLink')
      const own = breadcrumbs.getLinkProps({
        href: href as string | undefined,
        current: current as boolean | undefined,
      })
      // A router cannot draw a link without an address, nor one that the core took off (`javascript:`).
      const link = !!(own as { href?: unknown }).href
      return renderPart(link ? (linkAs ?? 'a') : 'span', props, { ...own }, ref)
    },
  )

export type BreadcrumbsSeparatorProps = PartProps<'span'>

/** Drawn between the steps and not read. Without children it is `separator` of the root. */
export const BreadcrumbsSeparator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'BreadcrumbsSeparator',
  (props, ref) => {
    const { breadcrumbs, separator } = useBreadcrumbsContext('BreadcrumbsSeparator')
    return renderPart('span', props, { ...breadcrumbs.getSeparatorProps() }, ref, separator)
  },
)

export type BreadcrumbsProps = BreadcrumbsRootProps

/**
 * Whole breadcrumbs in one element.
 *
 * @example
 * ```tsx
 * <Breadcrumbs
 *   items={[{ label: 'Home', href: '/' }, { label: 'Phones', href: '/phones' }, { label: 'A55' }]}
 *   linkAs={Link}
 * />
 * ```
 */
export const Breadcrumbs: PartComponent<'nav', BreadcrumbsRootOptions> = BreadcrumbsRoot
