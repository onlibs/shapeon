/**
 * Choose any number of items from a list that stays open while you pick.
 *
 * @packageDocumentation
 */

import {
  type MultiSelectOptions as CoreMultiSelectOptions,
  connectMultiSelect,
  createMoreLoader,
  type ItemData,
  type ItemValue,
  inField,
  type MultiSelectApi,
  type MultiSelectPlacement,
  missingRoot,
  multiSelectMachineProps,
  selectCollection,
  selectMachine,
  splitFocusAttrs,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  defineComponent,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  type PropType,
  provide,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, itemsOf, madeIn, type OptionsOrApi, useGiven } from './internal/given'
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

export type { ItemData, ItemValue, MultiSelectApi, MultiSelectPlacement, PortalTarget }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface MultiSelectOptions<Item extends ItemData = ItemData>
  extends Omit<CoreMultiSelectOptions<Item>, 'readOnly' | 'autoComplete'> {
  /** The value is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
  /** A hint for the browser's autofill, as on `<select>`. */
  autocomplete?: string | undefined
}

export interface UseMultiSelectOptions<Item extends ItemData = ItemData>
  extends MultiSelectOptions<Item> {
  /**
   * Called with the new values, in the order of `items`; `details.items` are the whole items,
   * with your extra fields.
   */
  onValueChange?: ((value: Item['value'][], details: { items: Item[] }) => void) | undefined
  /** Called when the list opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * Called for the next page while `has-more`, when the list is scrolled near its end or its last
   * item is highlighted; once per page. The signal ends when the list goes away.
   */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

/** State and attributes of a multi-select, for your own markup. */
export type UseMultiSelectReturn<Item extends ItemData = ItemData> = ComputedRef<
  MultiSelectApi<Item, HTMLAttributes>
>

const none: readonly ItemValue[] = []

/** The multi-select without components: bind the attributes to your own elements with `v-bind`. */
export function useMultiSelect<Item extends ItemData>(
  options: MaybeRefOrGetter<UseMultiSelectOptions<Item>>,
): UseMultiSelectReturn<Item> {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const open = useControlled(() => toValue(options).open, false)
  const value = useControlled(() => toValue(options).value, none)
  // Apart from the rest: indexing the items again on every change would be wasted work.
  const items = computed(() => toValue(options).items)
  const collection = computed(() => selectCollection(items.value, 'MultiSelect'))
  const service = useMachine(
    selectMachine,
    computed(() => {
      const {
        items: _items,
        onValueChange: _onValueChange,
        onOpenChange: _onOpenChange,
        onLoadMore: _onLoadMore,
        readonly,
        autocomplete,
        ...rest
      } = toValue(options)
      return multiSelectMachineProps<Item>(
        id,
        inField(
          {
            ...rest,
            readOnly: readonly,
            autoComplete: autocomplete,
            open: open.value,
            value: value.value as readonly Item['value'][] | undefined,
          },
          control(),
        ),
        collection.value,
        {
          onValueChange: (next, details) => toValue(options).onValueChange?.(next, details),
          onOpenChange: (isOpen) => toValue(options).onOpenChange?.(isOpen),
        },
        control(),
      )
    }),
  )
  // The pages of a long list.
  const more = createMoreLoader()
  more.onLoadMore = (details) => toValue(options).onLoadMore?.(details)
  onBeforeUnmount(() => more.dispose())
  const texts = useTexts()
  const api = computed(() =>
    connectMultiSelect<Item, HTMLAttributes>(
      service,
      normalizeProps,
      control(),
      toValue(options),
      more,
      texts.value.select,
    ),
  )
  // After each change on the page: a short list, or one scrolled to its end, asks for the next page.
  watch(api, () => api.value.checkMore(), { flush: 'post' })
  return madeIn(api, field, () => toValue(options))
}

interface MultiSelectContextValue {
  select: UseMultiSelectReturn
  items: () => readonly ItemData[]
}

const multiSelectKey: InjectionKey<MultiSelectContextValue> =
  /* @__PURE__ */ Symbol('shapeon-multi-select')
const itemKey: InjectionKey<() => ItemData> = /* @__PURE__ */ Symbol('shapeon-multi-select-item')

function useMultiSelectContext(part: string): MultiSelectContextValue {
  const context = inject(multiSelectKey, null)
  if (!context) throw missingRoot(part, 'MultiSelectRoot')
  return context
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
  autocomplete: anyProp,
  placement: anyProp,
  offset: anyProp,
  hasMore: optionalBoolean,
  virtual: booleanOrObject,
  loading: optionalBoolean,
  loadingLabel: anyProp,
}

const rootEmits = ['update:modelValue', 'update:open', 'loadMore']

export interface MultiSelectRootOptions<Item extends ItemData>
  extends Omit<MultiSelectOptions<Item>, 'value'>,
    GivenApi<UseMultiSelectReturn<Item>> {
  /** The selected values, for `v-model`, in the order of `items`. */
  modelValue?: readonly Item['value'][] | undefined
  /** The second argument has the whole items, with your extra fields. */
  'onUpdate:modelValue'?: ((value: Item['value'][], details: { items: Item[] }) => void) | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
  /** The next page, while `has-more`, near the end of the list. */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

export type MultiSelectRootProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<MultiSelectRootOptions<Item>, UseMultiSelectReturn<Item>>
>

/** Holds the state. Renders a `<div>` around the label and the trigger. */
export const MultiSelectRoot: <Item extends ItemData>(
  props: MultiSelectRootProps<Item>,
) => GenericResult<MultiSelectRootProps<Item>, DefaultSlot> = /* @__PURE__ */ define(
  'MultiSelectRoot',
  rootProps,
  rootEmits,
  (props, { attrs, slots, emit }) => {
    const select = useGiven(
      'MultiSelectRoot',
      props,
      () =>
        useMultiSelect(() => {
          const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
          return {
            ...(options as unknown as MultiSelectOptions),
            value: modelValue as readonly ItemValue[] | undefined,
            onValueChange: (value, details) => emit('update:modelValue', value, details),
            onOpenChange: (open) => emit('update:open', open),
            onLoadMore: (details) => emit('loadMore', details),
          }
        }),
      ['items'],
    )
    provide(multiSelectKey, { select, items: () => itemsOf<ItemData>(select.value) ?? [] })
    return () => {
      // The choice stands on the options: a form reset does not look at the <select> itself.
      // `defaultValue` is no property of <select>: Vue would write it as an attribute.
      const {
        value: _,
        defaultValue: _default,
        ...native
      } = raw(select.value.getHiddenSelectProps())
      return renderPart('div', props.as, attrs, raw(select.value.getRootProps()), () => [
        slots.default?.(),
        h(
          'select',
          native,
          select.value.hiddenOptions.map(({ label, ...option }) =>
            h('option', { key: option.value, ...option }, label),
          ),
        ),
        h('span', raw(select.value.getStatusProps()), select.value.statusText),
      ])
    }
  },
)

export type MultiSelectLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const MultiSelectLabel: PartComponent<'label'> = /* @__PURE__ */ define(
  'MultiSelectLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useMultiSelectContext('MultiSelectLabel')
    return () =>
      renderPart('label', props.as, attrs, raw(select.value.getLabelProps()), slots.default)
  },
)

export type MultiSelectTriggerProps = PartProps<'button'>

/** The button that shows the selected labels and opens the list. */
export const MultiSelectTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'MultiSelectTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useMultiSelectContext('MultiSelectTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(select.value.getTriggerProps()),
        slots.default ?? (() => h(MultiSelectValue)),
      )
  },
)

export interface MultiSelectValueOptions {
  /** Shown while nothing is selected. */
  placeholder?: string | undefined
}

export type MultiSelectValueProps = PartProps<'span', MultiSelectValueOptions>

/** The labels of the selected items, joined with commas, or the placeholder. */
export const MultiSelectValue: PartComponent<'span', MultiSelectValueOptions> =
  /* @__PURE__ */ define(
    'MultiSelectValue',
    { placeholder: anyProp },
    [],
    (props, { attrs, slots }) => {
      const { select } = useMultiSelectContext('MultiSelectValue')
      return () =>
        renderPart(
          'span',
          props.as,
          attrs,
          raw(select.value.getValueProps()),
          slots.default ??
            (() =>
              select.value.items.map((item) => item.label).join(', ') ||
              (props.placeholder as string)),
        )
    },
  )

export type MultiSelectContentOptions = PopupContentOptions

export type MultiSelectContentProps = PartProps<'div', MultiSelectContentOptions>

/** The list. On the page only while it is open. Without a slot it shows every item. */
export const MultiSelectContent: PartComponent<'div', MultiSelectContentOptions> =
  /* @__PURE__ */ define('MultiSelectContent', popupContentProps, [], (props, { attrs, slots }) => {
    const { select, items } = useMultiSelectContext('MultiSelectContent')
    return usePopup(
      () => select.value.open,
      props,
      attrs,
      () => select.value.getPositionerProps(),
      () => select.value.getContentProps(),
      () => (slots.default ? slots.default() : [h(MultiSelectItems), h(MultiSelectLoading)]),
    )
  })

/** The items of the list: all of them, or with `virtual` those in view and space for the rest. */
const MultiSelectItems = /* @__PURE__ */ defineComponent({
  name: 'MultiSelectItems',
  props: {
    render: {
      type: Function as PropType<((item: ItemData) => VNodeChild) | undefined>,
      default: undefined,
    },
  },
  setup(props) {
    const { select, items } = useMultiSelectContext('MultiSelectContent')
    const drawn = useVirtualList(
      () => select.value.virtual,
      () => select.value.open,
      () => select.value.contentId,
      () => items().length,
      () => select.value.highlightedIndex,
    )
    return () => {
      const list = items()
      const render = props.render
      const one = (item: ItemData) =>
        h(MultiSelectItem, { key: item.value, item }, render && { default: () => render(item) })
      const entries = drawn.value
      if (!entries) return list.map(one)
      return entries.map((entry) =>
        'index' in entry
          ? one(list[entry.index] as ItemData)
          : h('div', {
              key: `space-${entry.at}`,
              'aria-hidden': 'true',
              'data-shapeon': 'multi-select-space',
              style: { height: `${entry.space}px` },
            }),
      )
    }
  },
})

export interface MultiSelectItemOptions {
  /** The item from `items` that this element shows. */
  item: ItemData
}

export type MultiSelectItemProps = PartProps<'div', MultiSelectItemOptions>

/** One choice. Without a slot it shows the label of its item. */
export const MultiSelectItem: PartComponent<'div', MultiSelectItemOptions> = /* @__PURE__ */ define(
  'MultiSelectItem',
  { item: { type: Object, required: true } },
  [],
  (props, { attrs, slots }) => {
    const { select } = useMultiSelectContext('MultiSelectItem')
    provide(itemKey, () => props.item as ItemData)
    return () => {
      const item = props.item as ItemData
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(select.value.getItemProps(item)),
        slots.default ?? (() => item.label),
      )
    }
  },
)

export type MultiSelectItemIndicatorProps = PartProps<'span'>

/** A mark inside each selected item. Hidden in the others. */
export const MultiSelectItemIndicator: PartComponent<'span'> = /* @__PURE__ */ define(
  'MultiSelectItemIndicator',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useMultiSelectContext('MultiSelectItemIndicator')
    const item = inject(itemKey, null)
    if (!item) throw missingRoot('MultiSelectItemIndicator', 'MultiSelectItem')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(select.value.getItemIndicatorProps(item())),
        slots.default,
      )
  },
)

/**
 * Shown in the list while more items load: put your spinner in its slot. Without one it shows
 * `loadingLabel`. Screen readers hear `loadingLabel` from the select's own status instead.
 */
export const MultiSelectLoading: PartComponent<'div'> = /* @__PURE__ */ define(
  'MultiSelectLoading',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useMultiSelectContext('MultiSelectLoading')
    return () =>
      select.value.loading
        ? renderPart(
            'div',
            props.as,
            attrs,
            raw(select.value.getLoadingProps()),
            slots.default ?? (() => select.value.loadingLabel),
          )
        : null
  },
)

export type MultiSelectProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<MultiSelectRootOptions<Item>, UseMultiSelectReturn<Item>> & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: string | undefined
    /** Shown while nothing is selected. */
    placeholder?: string | undefined
    /** Focuses the trigger when the page opens. */
    autofocus?: boolean | undefined
  }
>

export interface MultiSelectSlots<Item extends ItemData = ItemData> {
  label?: (() => VNodeChild) | undefined
  /** Content of an item. Default: its label. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
  /** Shown in the list while more items load, such as your spinner. Default: `loadingLabel`. */
  loading?: (() => VNodeChild) | undefined
}

/**
 * A whole multi-select in one element. ARIA attributes, `tabindex`, `autofocus`, `@focus` and
 * `@blur` go to the trigger, the rest to the element around it.
 *
 * @example
 * ```vue
 * <MultiSelect v-model="picked" label="Days" :items="days" />
 * ```
 */
export const MultiSelect: <Item extends ItemData>(
  props: MultiSelectProps<Item>,
) => GenericResult<MultiSelectProps<Item>, MultiSelectSlots<Item>> = /* @__PURE__ */ define(
  'MultiSelect',
  { ...rootProps, label: anyProp, placeholder: anyProp },
  rootEmits,
  (props, { attrs, slots, emit }) =>
    () => {
      const {
        label,
        placeholder,
        modelModifiers: _,
        ...root
      } = props as unknown as MultiSelectProps & {
        modelModifiers?: unknown
      }
      const labelSlot = shownSlot(slots.label, label)
      const itemSlot = slots.item
      const loadingSlot = slots.loading
      const [focus, rest] = splitFocusAttrs(attrs)
      return h(
        MultiSelectRoot as never,
        {
          ...root,
          ...rest,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
          'onUpdate:open': (open: boolean) => emit('update:open', open),
          onLoadMore: (details: unknown) => emit('loadMore', details),
        },
        {
          default: () => [
            labelSlot && h(MultiSelectLabel, null, { default: labelSlot }),
            h(MultiSelectTrigger, focus, { default: () => h(MultiSelectValue, { placeholder }) }),
            h(
              MultiSelectContent,
              null,
              (itemSlot || loadingSlot) && {
                default: () => [
                  h(MultiSelectItems, {
                    render: itemSlot && ((item: ItemData) => itemSlot({ item })),
                  }),
                  h(MultiSelectLoading, null, loadingSlot && { default: loadingSlot }),
                ],
              },
            ),
          ],
        },
      )
    },
)
