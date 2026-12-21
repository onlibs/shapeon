/**
 * Choose one item from a list by typing a part of its label.
 *
 * @packageDocumentation
 */

import {
  type ComboboxApi,
  type ComboboxHandlers,
  type ComboboxPlacement,
  type ComboboxOptions as CoreComboboxOptions,
  comboboxCollection,
  comboboxItem,
  comboboxMachine,
  comboboxMachineProps,
  comboboxMatches,
  connectCombobox,
  createMoreLoader,
  type ItemData,
  type ItemValue,
  inField,
  missingRoot,
  resetComboboxText,
  splitFocusAttrs,
  toKey,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
import {
  anyProp,
  booleanOrObject,
  type DefaultSlot,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import {
  type PopupContentOptions,
  type PortalTarget,
  popupContentProps,
  usePopup,
} from './internal/popup'
import { useTexts } from './internal/texts'
import { useVirtualList } from './internal/virtual-list'

export type { ComboboxApi, ComboboxPlacement, ItemData, ItemValue, PortalTarget }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface ComboboxOptions<Item extends ItemData = ItemData>
  extends Omit<CoreComboboxOptions<Item>, 'readOnly'> {
  /** The value is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseComboboxOptions<Item extends ItemData = ItemData>
  extends ComboboxOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the value was cleared: the input emptied, or a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * Called with the text that the user types, and with `''` once typing is over: an item is
   * picked, the list closes or focus leaves. For results from a server: load the items for the
   * text, and set `:filter="false"`. The signal ends when another text comes: stop the old request.
   */
  onSearchChange?: ((search: string, details: { signal: AbortSignal }) => void) | undefined
  /**
   * Called for the next page while `has-more`, when the list is scrolled near its end or its last
   * item is highlighted; once per page. The signal ends with a new search.
   */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

/** State and attributes of a combobox, for your own markup. */
export type UseComboboxReturn<Item extends ItemData = ItemData> = ComputedRef<
  ComboboxApi<Item, HTMLAttributes>
>

/** The combobox without components: bind the attributes to your own elements with `v-bind`. */
export function useCombobox<Item extends ItemData>(
  options: MaybeRefOrGetter<UseComboboxOptions<Item>>,
): UseComboboxReturn<Item> {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const open = useControlled(() => toValue(options).open, false)
  const controlled = useControlled(() => toValue(options).value, null)
  const own = shallowRef<Item['value'] | null>(toValue(options).defaultValue ?? null)
  const value = computed(() => (controlled.value === undefined ? own.value : controlled.value))
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (given) => {
      if (first === undefined) first = given
    },
  )
  // What is typed; `null` while the input shows the label of the value.
  const search = shallowRef<string | null>(null)
  const picked = shallowRef<Item | null>(null)
  // The item that the input showed last: its label stays after a refused pick, and when results
  // from a server leave it out.
  const shown = shallowRef<Item | null>(null)
  // Apart from the rest: indexing the items again on every change would be wasted work.
  const items = computed(() => toValue(options).items)
  const filter = computed(() => toValue(options).filter)
  const matches = computed(() => comboboxMatches(items.value, search.value, filter.value))
  const collection = computed(() => comboboxCollection(matches.value))
  const state = computed(() => {
    const item = comboboxItem(items.value, value.value, [picked.value, shown.value])
    const text = search.value ?? item?.label ?? ''
    return {
      items: items.value,
      matches: matches.value,
      collection: collection.value,
      value: value.value,
      item,
      text,
    }
  })
  watch(
    () => state.value.item,
    (item) => {
      if (item) shown.value = item
    },
    { immediate: true },
  )
  const settings = () => {
    const {
      items: _items,
      onValueChange: _onValueChange,
      onOpenChange: _onOpenChange,
      onSearchChange: _onSearchChange,
      onLoadMore: _onLoadMore,
      readonly,
      ...rest
    } = toValue(options)
    return inField({ ...rest, readOnly: readonly, open: open.value }, control())
  }

  // The pages of a long list, and the request for the newest search: a new search ends both.
  const more = createMoreLoader()
  more.onLoadMore = (details) => toValue(options).onLoadMore?.(details)
  let searching: AbortController | undefined
  const searchChanged = (text: string) => {
    searching?.abort()
    searching = new AbortController()
    // The items of the old text are no page of the new one: nothing more until new ones come.
    more.abort(toValue(options).items)
    toValue(options).onSearchChange?.(text, { signal: searching.signal })
  }
  const endSearch = () => {
    const was = search.value
    if (was === null) return
    search.value = null
    if (was !== '') searchChanged('')
  }
  const change: ComboboxHandlers<Item>['onValueChange'] = (next, details) => {
    if (details.item) picked.value = details.item
    if (toKey(next) === toKey(value.value)) return
    own.value = next
    toValue(options).onValueChange?.(next, details)
  }
  const handlers: ComboboxHandlers<Item> = {
    onValueChange: (next, details) => {
      change(next, details)
      endSearch()
    },
    onOpenChange: (isOpen) => {
      toValue(options).onOpenChange?.(isOpen)
      if (!isOpen) endSearch()
    },
    onType: (text) => {
      search.value = text
      searchChanged(text)
      // An empty input is no value: Backspace to the start clears it.
      if (text === '') change(null, { item: null })
    },
    onLeave: endSearch,
  }
  const texts = useTexts()
  const service = useMachine(
    comboboxMachine,
    computed(() =>
      comboboxMachineProps<Item>(
        id,
        settings(),
        state.value,
        handlers,
        control(),
        texts.value.combobox,
      ),
    ),
  )
  const api = computed(() =>
    connectCombobox<Item, HTMLAttributes>(
      service,
      settings(),
      state.value,
      handlers,
      normalizeProps,
      control(),
      texts.value.combobox,
      more,
    ),
  )
  // After each change on the page: a short list, or one scrolled to its end, asks for the next page.
  watch(api, () => api.value.checkMore(), { flush: 'post' })
  onBeforeUnmount(() => {
    more.dispose()
    searching?.abort()
  })
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = trackGroupReset(
      () => ({
        rootId: String(api.value.getRootProps().id),
        form: toValue(options).form,
        onReset: () => {
          const { defaultValue } = toValue(options)
          const back = (defaultValue !== undefined ? defaultValue : first) ?? null
          const backItem = comboboxItem(items.value, back, [picked.value, shown.value])
          endSearch()
          change(back, { item: backItem })
          resetComboboxText(service, backItem?.label ?? '')
        },
      }),
      // The engine does not follow resets, so nothing of its own is left out.
      { current: false },
    )
  })
  onBeforeUnmount(() => stop?.())
  return madeIn(api, field, () => toValue(options))
}

const comboboxKey: InjectionKey<UseComboboxReturn> = /* @__PURE__ */ Symbol('shapeon-combobox')
const itemKey: InjectionKey<() => ItemData> = /* @__PURE__ */ Symbol('shapeon-combobox-item')

function useComboboxContext(part: string): UseComboboxReturn {
  const api = inject(comboboxKey, null)
  if (!api) throw missingRoot(part, 'ComboboxRoot')
  return api
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  // Required unless an `api` is given: the types say which.
  items: { type: Array, default: undefined },
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  placeholder: anyProp,
  filter: anyProp,
  loading: optionalBoolean,
  hasMore: optionalBoolean,
  virtual: booleanOrObject,
  openOnClick: optionalBoolean,
  placement: anyProp,
  offset: anyProp,
  triggerLabel: anyProp,
  clearLabel: anyProp,
  emptyLabel: anyProp,
  loadingLabel: anyProp,
  resultsLabel: anyProp,
}

const rootEmits = ['update:modelValue', 'update:open', 'searchChange', 'loadMore']

export interface ComboboxRootOptions<Item extends ItemData>
  extends Omit<ComboboxOptions<Item>, 'value'>,
    GivenApi<UseComboboxReturn<Item>> {
  /** The selected value, for `v-model`. `null` for none. */
  modelValue?: Item['value'] | null | undefined
  /** The second argument has the whole item, with your extra fields. */
  'onUpdate:modelValue'?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
  /**
   * The text that the user types, and `''` once typing is over. For results from a server:
   * load the items for the text, and set `:filter="false"`. The signal ends with the next text.
   */
  onSearchChange?: ((search: string, details: { signal: AbortSignal }) => void) | undefined
  /** The next page, while `has-more`, near the end of the list. The signal ends with a new search. */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

export type ComboboxRootProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<ComboboxRootOptions<Item>, UseComboboxReturn<Item>>
>

/** Holds the state. Renders a `<div>`, with the hidden input that sends the value. */
export const ComboboxRoot: <Item extends ItemData>(
  props: ComboboxRootProps<Item>,
) => GenericResult<ComboboxRootProps<Item>, DefaultSlot> = /* @__PURE__ */ define(
  'ComboboxRoot',
  rootProps,
  rootEmits,
  (props, { attrs, slots, emit }) => {
    const api = useGiven(
      'ComboboxRoot',
      props,
      () =>
        useCombobox(() => {
          const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
          return {
            ...(options as unknown as ComboboxOptions),
            value: modelValue as ItemValue | null | undefined,
            onValueChange: (value, details) => emit('update:modelValue', value, details),
            onOpenChange: (open) => emit('update:open', open),
            onSearchChange: (search, details) => emit('searchChange', search, details),
            onLoadMore: (details) => emit('loadMore', details),
          }
        }),
      ['items'],
    )
    provide(comboboxKey, api)
    return () =>
      renderPart('div', props.as, attrs, raw(api.value.getRootProps()), () => [
        slots.default?.(),
        h('input', raw(api.value.getHiddenInputProps())),
      ])
  },
)

/** Defines a part that only needs its attributes from the combobox. */
function defineComboboxPart<Tag extends 'label' | 'div' | 'input' | 'button'>(
  name: string,
  tag: Tag,
  getProps: (api: ComboboxApi<ItemData, HTMLAttributes>) => HTMLAttributes,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const api = useComboboxContext(name)
    return () =>
      renderPart(
        tag,
        props.as,
        attrs,
        raw(getProps(api.value)),
        tag === 'input' ? undefined : slots.default,
      )
  }) as PartComponent<Tag>
}

export type ComboboxLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const ComboboxLabel: PartComponent<'label'> = /* @__PURE__ */ defineComboboxPart(
  'ComboboxLabel',
  'label',
  (api) => api.getLabelProps(),
)

export type ComboboxControlProps = PartProps<'div'>

/** Around the input and its buttons. The list lines up with it. */
export const ComboboxControl: PartComponent<'div'> = /* @__PURE__ */ defineComboboxPart(
  'ComboboxControl',
  'div',
  (api) => api.getControlProps(),
)

export type ComboboxInputProps = PartProps<'input'>

/** The input to type into. It shows the label of the selected item. */
export const ComboboxInput: PartComponent<'input'> = /* @__PURE__ */ defineComboboxPart(
  'ComboboxInput',
  'input',
  (api) => api.getInputProps(),
)

export type ComboboxTriggerProps = PartProps<'button'>

/** The button that opens and closes the list. Tab skips it: the arrow keys open the list. */
export const ComboboxTrigger: PartComponent<'button'> = /* @__PURE__ */ defineComboboxPart(
  'ComboboxTrigger',
  'button',
  (api) => api.getTriggerProps(),
)

export type ComboboxClearTriggerProps = PartProps<'button'>

/** The button that clears the value. Hidden while nothing is selected. */
export const ComboboxClearTrigger: PartComponent<'button'> = /* @__PURE__ */ defineComboboxPart(
  'ComboboxClearTrigger',
  'button',
  (api) => api.getClearTriggerProps(),
)

export type ComboboxContentOptions = PopupContentOptions

export type ComboboxContentProps = PartProps<'div', ComboboxContentOptions>

/**
 * The list. On the page only while it is open. Without a slot it shows the matching items,
 * and the empty part when there are none.
 */
export const ComboboxContent: PartComponent<'div', ComboboxContentOptions> = /* @__PURE__ */ define(
  'ComboboxContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const api = useComboboxContext('ComboboxContent')
    return usePopup(
      () => api.value.open,
      props,
      attrs,
      () => api.value.getPositionerProps(),
      () => api.value.getContentProps(),
      () =>
        slots.default ? slots.default() : [h(ComboboxItems), h(ComboboxLoading), h(ComboboxEmpty)],
    )
  },
)

export interface ComboboxItemOptions {
  item: ItemData
}

export type ComboboxItemProps = PartProps<'div', ComboboxItemOptions>

/** One choice. Without a slot it shows the label of its item. */
export const ComboboxItem: PartComponent<'div', ComboboxItemOptions> = /* @__PURE__ */ define(
  'ComboboxItem',
  { item: { type: Object, required: true } },
  [],
  (props, { attrs, slots }) => {
    const api = useComboboxContext('ComboboxItem')
    provide(itemKey, () => props.item as ItemData)
    return () => {
      const item = props.item as ItemData
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getItemProps(item)),
        slots.default ?? (() => item.label),
      )
    }
  },
)

export type ComboboxItemIndicatorProps = PartProps<'span'>

/** A mark inside the selected item. Hidden in the others. */
export const ComboboxItemIndicator: PartComponent<'span'> = /* @__PURE__ */ define(
  'ComboboxItemIndicator',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useComboboxContext('ComboboxItemIndicator')
    const item = inject(itemKey, null)
    if (!item) throw missingRoot('ComboboxItemIndicator', 'ComboboxItem')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(api.value.getItemIndicatorProps(item())),
        slots.default,
      )
  },
)

export type ComboboxEmptyProps = PartProps<'div'>

/**
 * Shown in the list when no item matches, and none is loading. Without a slot it shows
 * `emptyLabel`.
 */
export const ComboboxEmpty: PartComponent<'div'> = /* @__PURE__ */ define(
  'ComboboxEmpty',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useComboboxContext('ComboboxEmpty')
    return () =>
      api.value.empty
        ? renderPart(
            'div',
            props.as,
            attrs,
            raw(api.value.getEmptyProps()),
            slots.default ?? (() => api.value.emptyLabel),
          )
        : null
  },
)

/**
 * Shown in the list while results load: put your spinner in its slot. Without one it shows
 * `loadingLabel`. Screen readers hear `loadingLabel` from the list itself.
 */
export const ComboboxLoading: PartComponent<'div'> = /* @__PURE__ */ define(
  'ComboboxLoading',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useComboboxContext('ComboboxLoading')
    return () =>
      api.value.loading
        ? renderPart(
            'div',
            props.as,
            attrs,
            raw(api.value.getLoadingProps()),
            slots.default ?? (() => api.value.loadingLabel),
          )
        : null
  },
)

export type ComboboxProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<ComboboxRootOptions<Item>, UseComboboxReturn<Item>> & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: string | undefined
    /** Focuses the input when the page opens. */
    autofocus?: boolean | undefined
  }
>

export interface ComboboxSlots<Item extends ItemData = ItemData> {
  label?: (() => VNodeChild) | undefined
  /** Content of an item. Default: its label. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
  /** Shown in the list while results load, such as your spinner. Default: `loadingLabel`. */
  loading?: (() => VNodeChild) | undefined
}

/**
 * A whole combobox in one element. ARIA attributes, `tabindex`, `autofocus`, `@focus` and
 * `@blur` go to the input, the rest to the element around it.
 *
 * @example
 * ```vue
 * <Combobox v-model="city" label="City" :items="cities" />
 * ```
 */
export const Combobox: <Item extends ItemData>(
  props: ComboboxProps<Item>,
) => GenericResult<ComboboxProps<Item>, ComboboxSlots<Item>> = /* @__PURE__ */ define(
  'Combobox',
  { ...rootProps, label: anyProp },
  rootEmits,
  (props, { attrs, slots, emit }) =>
    () => {
      const {
        label,
        modelModifiers: _,
        ...root
      } = props as unknown as ComboboxProps & { modelModifiers?: unknown }
      const labelSlot = shownSlot(slots.label, label)
      const itemSlot = slots.item
      const loadingSlot = slots.loading
      const [focus, rest] = splitFocusAttrs(attrs)
      return h(
        ComboboxRoot as never,
        {
          ...root,
          ...rest,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
          'onUpdate:open': (open: boolean) => emit('update:open', open),
          onSearchChange: (search: string, details: unknown) =>
            emit('searchChange', search, details),
          onLoadMore: (details: unknown) => emit('loadMore', details),
        },
        {
          default: () => [
            labelSlot && h(ComboboxLabel, null, { default: labelSlot }),
            h(ComboboxControl, null, {
              default: () => [h(ComboboxInput, focus), h(ComboboxTrigger)],
            }),
            h(
              ComboboxContent,
              null,
              (itemSlot || loadingSlot) && {
                default: () => [
                  h(
                    ComboboxItems,
                    null,
                    itemSlot && { default: (item: ItemData) => itemSlot({ item } as never) },
                  ),
                  h(ComboboxLoading, null, loadingSlot && { default: loadingSlot }),
                  h(ComboboxEmpty),
                ],
              },
            ),
          ],
        },
      )
    },
)

/**
 * The matching items, each with the slot's content, or its label: all of them, or with `virtual`
 * those in view and space for the rest.
 */
const ComboboxItems = /* @__PURE__ */ define('ComboboxItems', {}, [], (_props, { slots }) => {
  const api = useComboboxContext('ComboboxContent')
  const drawn = useVirtualList(
    () => api.value.virtual,
    () => api.value.open,
    () => api.value.contentId,
    () => api.value.matches.length,
    () => api.value.highlightedIndex,
  )
  return () => {
    const matches = api.value.matches
    const one = (item: ItemData) =>
      h(
        ComboboxItem,
        { key: item.value, item },
        // Without the slot, an item shows its label.
        slots.default && {
          default: () => (slots.default as unknown as (item: ItemData) => VNodeChild)(item),
        },
      )
    const entries = drawn.value
    if (!entries) return matches.map(one)
    return entries.map((entry) =>
      'index' in entry
        ? one(matches[entry.index] as ItemData)
        : h('div', {
            key: `space-${entry.at}`,
            'aria-hidden': 'true',
            'data-shapeon': 'combobox-space',
            style: { height: `${entry.space}px` },
          }),
    )
  }
}) as PartComponent<'div'>
