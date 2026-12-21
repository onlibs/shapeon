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
  connectBreadcrumbs,
  keepUserName,
  missingRoot,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  provide,
  toValue,
  type VNodeChild,
} from 'vue'
import {
  type As,
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { BreadcrumbsApi, BreadcrumbsItemData, BreadcrumbsLinkOptions, BreadcrumbsOptions }

/** Attributes of breadcrumbs, for your own markup. */
export type UseBreadcrumbsReturn = ComputedRef<BreadcrumbsApi<HTMLAttributes>>

/** Breadcrumbs without components: bind the attributes to your own elements with `v-bind`. */
export function useBreadcrumbs(
  options: MaybeRefOrGetter<BreadcrumbsOptions>,
): UseBreadcrumbsReturn {
  const texts = useTexts()
  return computed(() =>
    connectBreadcrumbs<HTMLAttributes>(toValue(options), normalizeProps, texts.value.breadcrumbs),
  )
}

const breadcrumbsKey: InjectionKey<{
  breadcrumbs: UseBreadcrumbsReturn
  linkAs: () => As | undefined
  separator: () => VNodeChild
}> = /* @__PURE__ */ Symbol('shapeon-breadcrumbs')

function useBreadcrumbsContext(part: string) {
  const context = inject(breadcrumbsKey, null)
  if (!context) throw missingRoot(part, 'BreadcrumbsRoot')
  return context
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

export interface BreadcrumbsRootOptions extends BreadcrumbsOptions {
  /** The link of your router, which takes `href`, like `NuxtLink`. Default `a`. */
  linkAs?: As | undefined
  /** Drawn between the steps. Default `/`. */
  separator?: string | undefined
}

export type BreadcrumbsRootProps = PartProps<'nav', BreadcrumbsRootOptions>

export interface BreadcrumbsRootSlots {
  /** The list of steps. Default: `items`, the last one as the current page. */
  default?: (() => VNodeChild) | undefined
  /** Drawn between the steps. Default: `separator`. */
  separator?: (() => VNodeChild) | undefined
}

/**
 * Renders a `<nav>`; without a slot it shows `items`, the last one as the current page, and
 * nothing when there are none.
 */
export const BreadcrumbsRoot: PartComponent<'nav', BreadcrumbsRootOptions, BreadcrumbsRootSlots> =
  /* @__PURE__ */ define(
    'BreadcrumbsRoot',
    { items: anyProp, label: anyProp, linkAs: anyProp, separator: anyProp },
    [],
    (props, { attrs, slots }) => {
      const breadcrumbs = useBreadcrumbs(() => props as unknown as BreadcrumbsOptions)
      provide(breadcrumbsKey, {
        breadcrumbs,
        linkAs: () => props.linkAs as As | undefined,
        separator: () =>
          slots.separator?.() ??
          (props.separator === undefined ? '/' : (props.separator as string | null)),
      })
      return () => {
        const { items } = breadcrumbs.value
        // An empty landmark would still be read out.
        if (!slots.default && items.length === 0) return null
        return renderPart(
          'nav',
          props.as,
          attrs,
          keepUserName(attrs, raw(breadcrumbs.value.getRootProps())),
          slots.default ??
            (() =>
              h(BreadcrumbsList, null, () =>
                items.map((item, index) =>
                  // The steps do not move: a new page makes new breadcrumbs.
                  h(BreadcrumbsItem, { key: index }, () => [
                    h(
                      BreadcrumbsLink,
                      { href: item.href, current: index === items.length - 1 },
                      () => item.label,
                    ),
                    ...(index < items.length - 1 ? [h(BreadcrumbsSeparator)] : []),
                  ]),
                ),
              )),
        )
      }
    },
  )

/** Defines a part that only takes the attributes of the root. */
const definePart = <T>(
  name: string,
  tag: string,
  getProps: (api: BreadcrumbsApi<HTMLAttributes>) => HTMLAttributes,
): T =>
  define(name, {}, [], (props, { attrs, slots }) => {
    const { breadcrumbs } = useBreadcrumbsContext(name)
    return () => renderPart(tag, props.as, attrs, raw(getProps(breadcrumbs.value)), slots.default)
  })

export type BreadcrumbsListProps = PartProps<'ol'>

/** The list of steps. */
export const BreadcrumbsList: PartComponent<'ol'> = /* @__PURE__ */ definePart(
  'BreadcrumbsList',
  'ol',
  (api) => api.getListProps(),
)

export type BreadcrumbsItemProps = PartProps<'li'>

/** One step: a link, and the separator after it. */
export const BreadcrumbsItem: PartComponent<'li'> = /* @__PURE__ */ definePart(
  'BreadcrumbsItem',
  'li',
  (api) => api.getItemProps(),
)

export type BreadcrumbsLinkProps = PartProps<'a', BreadcrumbsLinkOptions>

/** A link to a step, `linkAs` of the root. Without `href` it is text. */
export const BreadcrumbsLink: PartComponent<'a', BreadcrumbsLinkOptions> = /* @__PURE__ */ define(
  'BreadcrumbsLink',
  { href: anyProp, current: optionalBoolean },
  [],
  (props, { attrs, slots }) => {
    const { breadcrumbs, linkAs } = useBreadcrumbsContext('BreadcrumbsLink')
    return () => {
      const href = props.href as string | undefined
      const own = breadcrumbs.value.getLinkProps({ href, current: props.current as boolean })
      // A router cannot draw a link without an address, nor one that the core took off (`javascript:`).
      const link = !!(own as { href?: unknown }).href
      return renderPart(
        link ? 'a' : 'span',
        props.as ?? (link ? linkAs() : undefined),
        attrs,
        raw(own),
        slots.default,
      )
    }
  },
)

export type BreadcrumbsSeparatorProps = PartProps<'span'>

/** Drawn between the steps and not read. Without a slot it is `separator` of the root. */
export const BreadcrumbsSeparator: PartComponent<'span'> = /* @__PURE__ */ define(
  'BreadcrumbsSeparator',
  {},
  [],
  (props, { attrs, slots }) => {
    const { breadcrumbs, separator } = useBreadcrumbsContext('BreadcrumbsSeparator')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(breadcrumbs.value.getSeparatorProps()),
        slots.default ?? separator,
      )
  },
)

export type BreadcrumbsProps = BreadcrumbsRootProps

/**
 * Whole breadcrumbs in one element.
 *
 * @example
 * ```vue
 * <Breadcrumbs :items="[{ label: 'Home', href: '/' }, { label: 'A55' }]" :link-as="NuxtLink" />
 * ```
 */
export const Breadcrumbs: PartComponent<'nav', BreadcrumbsRootOptions, BreadcrumbsRootSlots> =
  BreadcrumbsRoot
