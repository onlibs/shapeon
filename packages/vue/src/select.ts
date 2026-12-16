/**
 * Choose one item from a list, with the keyboard behaviour of a native `<select>`.
 *
 * @packageDocumentation
 */

import {
  type SelectOptions as CoreSelectOptions,
  connectSelect,
  missingRoot,
  type SelectApi,
  type SelectItemData,
  type SelectItemValue,
  type SelectPlacement,
  selectCollection,
  selectInField,
  selectMachine,
  selectMachineProps,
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
  provide,
  toValue,
  useId,
  type VNodeChild,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import {
  anyProp,
  type DefaultSlot,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { type PortalTarget, renderPortal, useMounted, usePresence } from './internal/popup'

export type { PortalTarget, SelectApi, SelectItemData, SelectItemValue, SelectPlacement }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface SelectOptions<Item extends SelectItemData = SelectItemData>
  extends Omit<CoreSelectOptions<Item>, 'readOnly' | 'autoComplete'> {
  readonly?: boolean | undefined
  autocomplete?: string | undefined
}

export interface UseSelectOptions<Item extends SelectItemData = SelectItemData>
  extends SelectOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the selection was cleared, for example by a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a select, for your own markup. */
export type UseSelectReturn<Item extends SelectItemData = SelectItemData> = ComputedRef<
  SelectApi<Item, HTMLAttributes>
>

/** The select without components: bind the attributes to your own elements with `v-bind`. */
export function useSelect<Item extends SelectItemData>(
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
  const service = useMachine(
    selectMachine,
    computed(() => {
      const {
        items: _items,
        onValueChange: _onValueChange,
        onOpenChange: _onOpenChange,
        readonly,
        autocomplete,
        ...rest
      } = toValue(options)
      return selectMachineProps<Item>(
        id,
        selectInField(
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
      )
    }),
  )
  return computed(() => connectSelect<Item, HTMLAttributes>(service, normalizeProps, control()))
}

interface SelectContextValue {
  select: UseSelectReturn
  items: () => readonly SelectItemData[]
}

const selectKey: InjectionKey<SelectContextValue> = /* @__PURE__ */ Symbol('shapeon-select')

function useSelectContext(part: string): SelectContextValue {
  const context = inject(selectKey, null)
  if (!context) throw missingRoot(part, 'SelectRoot')
  return context
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  items: { type: Array, required: true },
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  disabled: optionalBoolean,
  readonly: optionalBoolean,
  required: optionalBoolean,
  invalid: optionalBoolean,
  name: anyProp,
  form: anyProp,
  autocomplete: anyProp,
  placement: anyProp,
  offset: anyProp,
  dir: anyProp,
}

const rootEmits = ['update:modelValue', 'update:open']

export interface SelectRootOptions<Item extends SelectItemData>
  extends Omit<SelectOptions<Item>, 'value'> {
  /** The selected value, for `v-model`. `null` for none. */
  modelValue?: Item['value'] | null | undefined
  /** The second argument has the whole item, with your extra fields. */
  'onUpdate:modelValue'?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

export type SelectRootProps<Item extends SelectItemData = SelectItemData> = PartProps<
  'div',
  SelectRootOptions<Item>
>

/** Holds the state. Renders a `<div>` around the label and the trigger. */
export const SelectRoot: <Item extends SelectItemData>(
  props: SelectRootProps<Item>,
) => GenericResult<SelectRootProps<Item>, DefaultSlot> = /* @__PURE__ */ define(
  'SelectRoot',
  rootProps,
  rootEmits,
  (props, { attrs, slots, emit }) => {
    const select = useSelect(() => {
      const { as: _as, modelValue, modelModifiers: _modifiers, ...options } = props
      return {
        ...(options as unknown as SelectOptions),
        value: modelValue as SelectItemValue | null | undefined,
        onValueChange: (value, details) => emit('update:modelValue', value, details),
        onOpenChange: (open) => emit('update:open', open),
      }
    })
    provide(selectKey, { select, items: () => props.items as SelectItemData[] })
    return () => {
      // The choice stands on the options: a form reset does not look at the <select> itself.
      const { value: _, ...native } = raw(select.value.getHiddenSelectProps())
      return renderPart('div', props.as, attrs, raw(select.value.getRootProps()), () => [
        slots.default?.(),
        h(
          'select',
          native,
          select.value.hiddenOptions.map(({ label, ...option }) =>
            h('option', { key: option.value, ...option }, label),
          ),
        ),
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

export interface SelectContentOptions {
  /** Default true: rendered at the end of `<body>`, so no container cuts it off. */
  portal?: PortalTarget | undefined
  /** Attributes of the element around the list, which is placed next to the trigger. */
  positionerProps?: HTMLAttributes | undefined
}

export type SelectContentProps = PartProps<'div', SelectContentOptions>

/** The list. On the page only while it is open. Without a slot it shows every item. */
export const SelectContent: PartComponent<'div', SelectContentOptions> = /* @__PURE__ */ define(
  'SelectContent',
  { portal: anyProp, positionerProps: anyProp },
  [],
  (props, { attrs, slots }) => {
    const { select, items } = useSelectContext('SelectContent')
    const presence = usePresence(() => select.value.open)
    const mounted = useMounted()
    const content = () =>
      renderPart(
        'div',
        props.as,
        attrs,
        { ...raw(select.value.getContentProps()), hidden: false, ref: presence.setElement },
        slots.default ?? (() => items().map((item) => h(SelectItem, { key: item.value, item }))),
      )
    return () =>
      presence.present.value
        ? renderPortal(props.portal as PortalTarget | undefined, mounted.value, () =>
            renderPart(
              'div',
              undefined,
              raw((props.positionerProps as HTMLAttributes | undefined) ?? {}),
              raw(select.value.getPositionerProps()),
              content,
            ),
          )
        : null
  },
)

export interface SelectItemOptions {
  item: SelectItemData
}

export type SelectItemProps = PartProps<'div', SelectItemOptions>

/** One choice. Without a slot it shows the label of its item. */
export const SelectItem: PartComponent<'div', SelectItemOptions> = /* @__PURE__ */ define(
  'SelectItem',
  { item: { type: Object, required: true } },
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectItem')
    return () => {
      const item = props.item as SelectItemData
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

export type SelectItemIndicatorProps = PartProps<'span', SelectItemOptions>

/** A mark inside the selected item. Hidden in the others. */
export const SelectItemIndicator: PartComponent<'span', SelectItemOptions> = /* @__PURE__ */ define(
  'SelectItemIndicator',
  { item: { type: Object, required: true } },
  [],
  (props, { attrs, slots }) => {
    const { select } = useSelectContext('SelectItemIndicator')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(select.value.getItemIndicatorProps(props.item as SelectItemData)),
        slots.default,
      )
  },
)

export type SelectProps<Item extends SelectItemData = SelectItemData> = PartProps<
  'div',
  SelectRootOptions<Item> & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: string | undefined
    placeholder?: string | undefined
  }
>

export interface SelectSlots<Item extends SelectItemData = SelectItemData> {
  label?: (() => VNodeChild) | undefined
  /** Content of an item. Default: its label. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
}

/**
 * A whole select in one element.
 *
 * @example
 * ```vue
 * <Select v-model="city" label="City" :items="cities" />
 * ```
 */
export const Select: <Item extends SelectItemData>(
  props: SelectProps<Item>,
) => GenericResult<SelectProps<Item>, SelectSlots<Item>> = /* @__PURE__ */ define(
  'Select',
  { ...rootProps, label: anyProp, placeholder: anyProp },
  rootEmits,
  (props, { attrs, slots, emit }) =>
    () => {
      const {
        label,
        placeholder,
        modelModifiers: _,
        ...root
      } = props as unknown as SelectProps & {
        modelModifiers?: unknown
      }
      const labelSlot = slots.label ?? (label == null ? undefined : () => label)
      const itemSlot = slots.item
      return h(
        SelectRoot as never,
        {
          ...root,
          ...attrs,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
          'onUpdate:open': (open: boolean) => emit('update:open', open),
        },
        {
          default: () => [
            labelSlot && h(SelectLabel, null, { default: labelSlot }),
            h(SelectTrigger, null, { default: () => h(SelectValue, { placeholder }) }),
            h(
              SelectContent,
              null,
              itemSlot && {
                default: () =>
                  root.items.map((item) =>
                    h(SelectItem, { key: item.value, item }, { default: () => itemSlot({ item }) }),
                  ),
              },
            ),
          ],
        },
      )
    },
)
