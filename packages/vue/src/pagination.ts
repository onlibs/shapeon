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
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  Fragment,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  provide,
  shallowRef,
  toValue,
  type VNodeChild,
} from 'vue'
import { useControlled } from './internal/controlled'
import { type GivenApi, type OptionsOrApi, useGiven } from './internal/given'
import {
  type As,
  anyProp,
  type Constructor,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { PaginationApi, PaginationItem, PaginationOptions }

export interface UsePaginationOptions extends PaginationOptions {
  /** Not called for links: there the address changes. */
  onPageChange?: ((page: number) => void) | undefined
}

/** State and attributes of a pagination, for your own markup. */
export type UsePaginationReturn = ComputedRef<PaginationApi<HTMLAttributes>>

/** The pagination without components: bind the attributes to your own elements with `v-bind`. */
export function usePagination(
  options: MaybeRefOrGetter<UsePaginationOptions>,
): UsePaginationReturn {
  const controlled = useControlled(() => toValue(options).page, 1)
  const own = shallowRef(toValue(options).defaultPage)
  const texts = useTexts()
  return computed(() =>
    connectPagination<HTMLAttributes>(
      toValue(options),
      controlled.value ?? own.value,
      (page) => {
        own.value = page
        toValue(options).onPageChange?.(page)
      },
      normalizeProps,
      texts.value.pagination,
    ),
  )
}

const paginationKey: InjectionKey<{
  pagination: UsePaginationReturn
  /** What a page or an arrow is drawn as. */
  tagFor: (attrs: Record<string, unknown>) => As
  /** What the arrows and the gap show, from the slots of the root. */
  shown: PaginationSlots
}> = /* @__PURE__ */ Symbol('shapeon-pagination')

export interface PaginationSlots {
  /** The arrows and the pages. Default: `PaginationPrevious`, `PaginationPages`, `PaginationNext`. */
  default?: (() => VNodeChild) | undefined
  /** What the button to the page before shows, such as an icon: `‹` when left out. */
  previous?: (() => VNodeChild) | undefined
  /** What the button to the page after shows: `›` when left out. */
  next?: (() => VNodeChild) | undefined
  /** What stands for the pages left out: `…` when left out. */
  ellipsis?: (() => VNodeChild) | undefined
}

function usePaginationContext(part: string) {
  const context = inject(paginationKey, null)
  if (!context) throw missingRoot(part, 'PaginationRoot')
  return context
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

export type PaginationRootOptions = OptionsOrApi<
  PaginationOptions & GivenApi<UsePaginationReturn>,
  UsePaginationReturn
> &
  PaginationLinks

interface PaginationLinks {
  /** For `v-model:page`. Not called for links: there the address changes. */
  'onUpdate:page'?: ((page: number) => void) | undefined
  /** With `href`: the link of your router, which takes `href`, like `NuxtLink`. Default `a`. */
  linkAs?: As | undefined
}

export type PaginationRootProps = PartProps<'nav', PaginationRootOptions>

/** Holds the state. Renders a `<nav>`; without a slot it shows the arrows and the pages. */
export const PaginationRoot: PartComponent<'nav', PaginationRootOptions, PaginationSlots> =
  /* @__PURE__ */ define(
    'PaginationRoot',
    {
      api: anyProp,
      // Required unless an `api` is given: the types say which.
      pageCount: { type: Number, default: undefined },
      page: anyProp,
      defaultPage: anyProp,
      siblings: anyProp,
      boundaries: anyProp,
      href: anyProp,
      disabled: optionalBoolean,
      label: anyProp,
      previousLabel: anyProp,
      nextLabel: anyProp,
      pageLabel: anyProp,
      linkAs: anyProp,
    },
    ['update:page'],
    (props, { attrs, slots, emit }) => {
      const pagination = useGiven(
        'PaginationRoot',
        props,
        () =>
          usePagination(() => ({
            ...(props as unknown as PaginationOptions),
            onPageChange: (page) => emit('update:page', page),
          })),
        ['pageCount'],
      )
      provide(paginationKey, {
        pagination,
        shown: slots as PaginationSlots,
        // From the attributes: with an `api`, `href` is on the hook.
        tagFor: (own) =>
          own.type === 'button'
            ? 'button'
            : own.href === undefined
              ? // A router cannot draw a link without an address.
                'a'
              : ((props.linkAs as As | undefined) ?? 'a'),
      })
      return () =>
        renderPart(
          'nav',
          props.as,
          attrs,
          raw(pagination.value.getRootProps()),
          slots.default ?? (() => [h(PaginationPrevious), h(PaginationPages), h(PaginationNext)]),
        )
    },
  )

/** Defines a part that is a button or a link. */
const defineControl = <T>(
  name: string,
  props: Record<string, unknown>,
  getProps: (api: PaginationApi<HTMLAttributes>, props: Record<string, unknown>) => HTMLAttributes,
  content: (props: Record<string, unknown>) => VNodeChild,
  /** The slot of the root that replaces the content. */
  from?: 'previous' | 'next',
): T =>
  define(name, props, [], (props, { attrs, slots }) => {
    const { pagination, tagFor, shown } = usePaginationContext(name)
    return () => {
      const own = raw(getProps(pagination.value, props))
      return renderPart(
        'button',
        props.as ?? tagFor(own),
        attrs,
        own,
        slots.default ?? (from && shown[from]) ?? (() => content(props)),
      )
    }
  })

export type PaginationPreviousProps = PartProps<'button'>

/** One page back. Draws `‹`; its name is `previousLabel`. */
export const PaginationPrevious: PartComponent<'button'> = /* @__PURE__ */ defineControl(
  'PaginationPrevious',
  {},
  (api) => api.getPreviousProps(),
  () => '‹',
  'previous',
)

export type PaginationNextProps = PartProps<'button'>

/** One page on. Draws `›`; its name is `nextLabel`. */
export const PaginationNext: PartComponent<'button'> = /* @__PURE__ */ defineControl(
  'PaginationNext',
  {},
  (api) => api.getNextProps(),
  () => '›',
  'next',
)

export interface PaginationPagesSlots {
  /** Draws a page (a number) or a gap. Default: `PaginationPage` and `PaginationEllipsis`. */
  default?: ((props: { item: PaginationItem }) => VNodeChild) | undefined
}

/** All pages that are shown, and the gaps between them. Renders no element. */
export const PaginationPages: Constructor<{
  $props: object
  $slots: PaginationPagesSlots
}> = /* @__PURE__ */ define('PaginationPages', {}, [], (_, { slots }) => {
  const { pagination } = usePaginationContext('PaginationPages')
  return () =>
    pagination.value.items.map((item) =>
      h(Fragment, { key: item }, [
        slots.default
          ? slots.default({ item })
          : typeof item === 'number'
            ? h(PaginationPage, { page: item })
            : h(PaginationEllipsis),
      ]),
    )
})

export interface PaginationPageOptions {
  page: number
}

export type PaginationPageProps = PartProps<'button', PaginationPageOptions>

/** One page. Without a slot it is its number. */
export const PaginationPage: PartComponent<'button', PaginationPageOptions> =
  /* @__PURE__ */ defineControl(
    'PaginationPage',
    { page: { type: Number, required: true } },
    (api, props) => api.getPageProps(props.page as number),
    (props) => String(props.page),
  )

export type PaginationEllipsisProps = PartProps<'span'>

/** The place of the pages that are left out. */
export const PaginationEllipsis: PartComponent<'span'> = /* @__PURE__ */ define(
  'PaginationEllipsis',
  {},
  [],
  (props, { attrs, slots }) => {
    const { pagination, shown } = usePaginationContext('PaginationEllipsis')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(pagination.value.getEllipsisProps()),
        slots.default ?? shown.ellipsis ?? (() => '…'),
      )
  },
)

export type PaginationProps = PaginationRootProps

/**
 * A whole pagination in one element.
 *
 * @example
 * ```vue
 * <Pagination v-model:page="page" :page-count="Math.ceil(total / 20)" />
 * <Pagination :page="page" :page-count="9" href="?page={page}" :link-as="NuxtLink" />
 * ```
 */
export const Pagination: PartComponent<'nav', PaginationRootOptions> = PaginationRoot
