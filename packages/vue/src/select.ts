/**
 * Choose one item from a list, with the keyboard behaviour of a native `<select>`.
 *
 * @packageDocumentation
 */

import {
  type SelectOptions as CoreSelectOptions,
  connectSelect,
  createMoreLoader,
  type ItemData,
  type ItemValue,
  inField,
  missingRoot,
  type SelectApi,
  type SelectPlacement,
  selectCollection,
  selectMachine,
  selectMachineProps,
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

export type { ItemData, ItemValue, PortalTarget, SelectApi, SelectPlacement }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface SelectOptions<Item extends ItemData = ItemData>
  extends Omit<CoreSelectOptions<Item>, 'readOnly' | 'autoComplete'> {
  /** The value is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
  /** A hint for the browser's autofill, as on `<select>`: `country`, `address-level2`… */
  autocomplete?: string | undefined
}

export interface UseSelectOptions<Item extends ItemData = ItemData> extends SelectOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the selection was cleared, for example by a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * Called for the next page while `has-more`, when the list is scrolled near its end or its last
   * item is highlighted; once per page. The signal ends when the list goes away.
   */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

/** State and attributes of a select, for your own markup. */
export type UseSelectReturn<Item extends ItemData = ItemData> = ComputedRef<
  SelectApi<Item, HTMLAttributes>
>

/** The select without components: bind the attributes to your own elements with `v-bind`. */
export function useSelect<Item extends ItemData>(
  options: MaybeRefOrGetter<UseSelectOptions<Item>>,
): UseSelectReturn<Item> {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const open = useControlled(() => toValue(options).open, false)
  const value = useControlled(() => toValue(options).value, null)
  // Apart from the rest: indexing the items again on every change would be wasted work.
  const items = computed(() => toValue(options).items)
  const collection = computed(() => selectCollection(items.value))
  const texts = useTexts()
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
      return selectMachineProps<Item>(
        id,
        inField(
          {
            ...rest,
            readOnly: readonly,
            autoComplete: autocomplete,
            open: open.value,
            value: value.value,
          },
          control(),
        ),
        collection.value,
        {
          onValueChange: (next, details) => toValue(options).onValueChange?.(next, details),
          onOpenChange: (isOpen) => toValue(options).onOpenChange?.(isOpen),
        },
        control(),
        texts.value.select,
      )
    }),
  )
  // The pages of a long list.
  const more = createMoreLoader()
  more.onLoadMore = (details) => toValue(options).onLoadMore?.(details)
  onBeforeUnmount(() => more.dispose())
  const api = computed(() =>
    connectSelect<Item, HTMLAttributes>(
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

interface SelectContextValue {
  select: UseSelectReturn
  items: () => readonly ItemData[]
}

const selectKey: InjectionKey<SelectContextValue> = /* @__PURE__ */ Symbol('shapeon-select')
const itemKey: InjectionKey<() => ItemData> = /* @__PURE__ */ Symbol('shapeon-select-item')

function useSelectContext(part: string): SelectContextValue {
  const context = inject(selectKey, null)
  if (!context) throw missingRoot(part, 'SelectRoot')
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
  loading: optionalBoolean,
  loadingLabel: anyProp,
  virtual: booleanOrObject,
}

const rootEmits = ['update:modelValue', 'update:open', 'loadMore']

export interface SelectRootOptions<Item extends ItemData>
  extends Omit<SelectOptions<Item>, 'value'>,
    GivenApi<UseSelectReturn<Item>> {
  /** The selected value, for `v-model`. `null` for none. */
  modelValue?: Item['value'] | null | undefined
  /** The second argument has the whole item, with your extra fields. */
  'onUpdate:modelValue'?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
  /** The next page, while `has-more`, near the end of the list. */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

export type SelectRootProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<SelectRootOptions<Item>, UseSelectReturn<Item>>
>

/** Holds the state. Renders a `<div>` around the label and the trigger. */
export const SelectRoot: <Item extends ItemData>(
  props: SelectRootProps<Item>,
) => GenericResult<SelectRootProps<Item>, DefaultSlot> = /* @__PURE__ */ define(
  'SelectRoot',
  rootProps,
  rootEmits,
  (props, { attrs, slots, emit }) => {
    const select = useGiven(
      'SelectRoot',
      props,
      () =>
        useSelect(() => {
          const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
          return {
            ...(options as unknown as SelectOptions),
            value: modelValue as ItemValue | null | undefined,
            onValueChange: (value, details) => emit('update:modelValue', value, details),
            onOpenChange: (open) => emit('update:open', open),
            onLoadMore: (details) => emit('loadMore', details),
          }
        }),
      ['items'],
    )
    provide(selectKey, { select, items: () => itemsOf<ItemData>(select.value) ?? [] })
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

export type SelectLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const SelectLabel: PartComponent<'label'> = /* @__PURE__ */ define(
  'SelectLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectLabel')
    return () =>
      renderPart('label', props.as, attrs, raw(select.value.getLabelProps()), slots.default)
  },
)

export type SelectTriggerProps = PartProps<'button'>

/** The button that shows the value and opens the list. */
export const SelectTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'SelectTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(select.value.getTriggerProps()),
        slots.default ?? (() => h(SelectValue)),
      )
  },
)

export type SelectControlProps = PartProps<'div'>

/** Holds `SelectTrigger` and `SelectClearTrigger`, so the button can sit over the trigger's end. */
export const SelectControl: PartComponent<'div'> = /* @__PURE__ */ define(
  'SelectControl',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectControl')
    return () =>
      renderPart('div', props.as, attrs, raw(select.value.getControlProps()), slots.default)
  },
)

export type SelectClearTriggerProps = PartProps<'button'>

/**
 * The button that empties the choice and gives the focus back to the trigger. Hidden while
 * nothing is selected, and in a disabled or read-only select. Put it next to the trigger, in
 * `SelectControl`: a button cannot be inside another.
 */
export const SelectClearTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'SelectClearTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectClearTrigger')
    return () =>
      renderPart('button', props.as, attrs, raw(select.value.getClearTriggerProps()), slots.default)
  },
)

export interface SelectValueOptions {
  /** Shown while nothing is selected. */
  placeholder?: string | undefined
}

export type SelectValueProps = PartProps<'span', SelectValueOptions>

/** The label of the selected item, or the placeholder. */
export const SelectValue: PartComponent<'span', SelectValueOptions> = /* @__PURE__ */ define(
  'SelectValue',
  { placeholder: anyProp },
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectValue')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(select.value.getValueProps()),
        slots.default ?? (() => select.value.item?.label ?? (props.placeholder as string)),
      )
  },
)

export type SelectContentOptions = PopupContentOptions

export type SelectContentProps = PartProps<'div', SelectContentOptions>

/** The list. On the page only while it is open. Without a slot it shows every item. */
export const SelectContent: PartComponent<'div', SelectContentOptions> = /* @__PURE__ */ define(
  'SelectContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const { select, items } = useSelectContext('SelectContent')
    return usePopup(
      () => select.value.open,
      props,
      attrs,
      () => select.value.getPositionerProps(),
      () => select.value.getContentProps(),
      () => (slots.default ? slots.default() : [h(SelectItems), h(SelectLoading)]),
    )
  },
)

/** The items of the list: all of them, or with `virtual` those in view and space for the rest. */
const SelectItems = /* @__PURE__ */ defineComponent({
  name: 'SelectItems',
  props: {
    render: {
      type: Function as PropType<((item: ItemData) => VNodeChild) | undefined>,
      default: undefined,
    },
  },
  setup(props) {
    const { select, items } = useSelectContext('SelectContent')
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
        h(SelectItem, { key: item.value, item }, render && { default: () => render(item) })
      const entries = drawn.value
      if (!entries) return list.map(one)
      return entries.map((entry) =>
        'index' in entry
          ? one(list[entry.index] as ItemData)
          : h('div', {
              key: `space-${entry.at}`,
              'aria-hidden': 'true',
              'data-shapeon': 'select-space',
              style: { height: `${entry.space}px` },
            }),
      )
    }
  },
})

export interface SelectItemOptions {
  /** The item from `items` that this element shows. */
  item: ItemData
}

export type SelectItemProps = PartProps<'div', SelectItemOptions>

/** One choice. Without a slot it shows the label of its item. */
export const SelectItem: PartComponent<'div', SelectItemOptions> = /* @__PURE__ */ define(
  'SelectItem',
  { item: { type: Object, required: true } },
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectItem')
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

export type SelectItemIndicatorProps = PartProps<'span'>

/** A mark inside the selected item. Hidden in the others. */
export const SelectItemIndicator: PartComponent<'span'> = /* @__PURE__ */ define(
  'SelectItemIndicator',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectItemIndicator')
    const item = inject(itemKey, null)
    if (!item) throw missingRoot('SelectItemIndicator', 'SelectItem')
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
export const SelectLoading: PartComponent<'div'> = /* @__PURE__ */ define(
  'SelectLoading',
  {},
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectLoading')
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

export type SelectProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<SelectRootOptions<Item>, UseSelectReturn<Item>> & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: string | undefined
    /** Shown while nothing is selected. */
    placeholder?: string | undefined
    /** Shows a button that empties the choice, while something is selected. Its name is `clearLabel`. */
    clearable?: boolean | undefined
    /** Focuses the trigger when the page opens. */
    autofocus?: boolean | undefined
  }
>

export interface SelectSlots<Item extends ItemData = ItemData> {
  label?: (() => VNodeChild) | undefined
  /** Content of an item. Default: its label. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
  /** Shown in the list while more items load, such as your spinner. Default: `loadingLabel`. */
  loading?: (() => VNodeChild) | undefined
}

/**
 * A whole select in one element. ARIA attributes, `tabindex`, `autofocus`, `@focus` and `@blur`
 * go to the trigger, the rest to the element around it.
 *
 * @example
 * ```vue
 * <Select v-model="city" label="City" :items="cities" />
 * ```
 */
export const Select: <Item extends ItemData>(
  props: SelectProps<Item>,
) => GenericResult<SelectProps<Item>, SelectSlots<Item>> = /* @__PURE__ */ define(
  'Select',
  { ...rootProps, label: anyProp, placeholder: anyProp, clearable: Boolean },
  rootEmits,
  (props, { attrs, slots, emit }) =>
    () => {
      const {
        label,
        placeholder,
        clearable,
        modelModifiers: _,
        ...root
      } = props as unknown as SelectProps & {
        modelModifiers?: unknown
      }
      const labelSlot = shownSlot(slots.label, label)
      const itemSlot = slots.item
      const loadingSlot = slots.loading
      const [focus, rest] = splitFocusAttrs(attrs)
      return h(
        SelectRoot as never,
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
            labelSlot && h(SelectLabel, null, { default: labelSlot }),
            clearable
              ? h(SelectControl, null, {
                  default: () => [
                    h(SelectTrigger, focus, { default: () => h(SelectValue, { placeholder }) }),
                    h(SelectClearTrigger),
                  ],
                })
              : h(SelectTrigger, focus, { default: () => h(SelectValue, { placeholder }) }),
            h(
              SelectContent,
              null,
              (itemSlot || loadingSlot) && {
                default: () => [
                  h(SelectItems, {
                    render: itemSlot && ((item: ItemData) => itemSlot({ item })),
                  }),
                  h(SelectLoading, null, loadingSlot && { default: loadingSlot }),
                ],
              },
            ),
          ],
        },
      )
    },
)
