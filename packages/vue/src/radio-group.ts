/**
 * Choose one item when all of them are in view.
 *
 * @packageDocumentation
 */

import {
  type RadioGroupOptions as CoreRadioGroupOptions,
  connectRadioGroup,
  type ItemData,
  type ItemValue,
  inField,
  keepOutOfForms,
  missingRoot,
  type RadioGroupApi,
  radioGroupMachine,
  radioGroupMachineProps,
  radioGroupName,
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
  onMounted,
  provide,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, itemsOf, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { controlProps, hiddenInput, shownSlot } from './internal/input'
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

export type { ItemData, ItemValue, RadioGroupApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface RadioGroupOptions<Item extends ItemData = ItemData>
  extends Omit<CoreRadioGroupOptions<Item>, 'readOnly'> {
  /** The value is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseRadioGroupOptions<Item extends ItemData = ItemData>
  extends RadioGroupOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the selection was cleared, for example by a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
}

/** State and attributes of a radio group, for your own markup. */
export type UseRadioGroupReturn<Item extends ItemData = ItemData> = ComputedRef<
  RadioGroupApi<Item, HTMLAttributes>
>

/** The radio group without components: bind the attributes to your own elements with `v-bind`. */
export function useRadioGroup<Item extends ItemData>(
  options: MaybeRefOrGetter<UseRadioGroupOptions<Item>>,
): UseRadioGroupReturn<Item> {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const value = useControlled(() => toValue(options).value, null)
  const service = useMachine(
    radioGroupMachine,
    computed(() => {
      const { onValueChange: _, readonly, ...rest } = toValue(options)
      return radioGroupMachineProps<Item>(
        id,
        inField({ ...rest, readOnly: readonly, value: value.value }, control()),
        (next, details) => toValue(options).onValueChange?.(next, details),
        control(),
      )
    }),
  )
  onMounted(() => {
    watch(
      () => Boolean(toValue(options).name),
      (named, _, onCleanup) => {
        if (!named) onCleanup(keepOutOfForms(radioGroupName(id)))
      },
      { immediate: true },
    )
  })
  return madeIn(
    computed(() =>
      connectRadioGroup<Item, HTMLAttributes>(
        service,
        toValue(options).items,
        normalizeProps,
        control(),
      ),
    ),
    field,
    () => toValue(options),
  )
}

const radioGroupKey: InjectionKey<UseRadioGroupReturn> =
  /* @__PURE__ */ Symbol('shapeon-radio-group')
const itemKey: InjectionKey<() => ItemData> = /* @__PURE__ */ Symbol('shapeon-radio-group-item')

function useRadioGroupContext(part: string): UseRadioGroupReturn {
  const group = inject(radioGroupKey, null)
  if (!group) throw missingRoot(part, 'RadioGroupRoot')
  return group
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
  orientation: anyProp,
  autofocus: optionalBoolean,
}

export interface RadioGroupRootOptions<Item extends ItemData>
  extends Omit<RadioGroupOptions<Item>, 'value'>,
    GivenApi<UseRadioGroupReturn<Item>> {
  /** The selected value, for `v-model`. `null` for none. */
  modelValue?: Item['value'] | null | undefined
  /** Moves the focus at first to the selected item, or to the first one. */
  autofocus?: boolean | undefined
  /** The second argument has the whole item, with your extra fields. */
  'onUpdate:modelValue'?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
}

export type RadioGroupRootProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<RadioGroupRootOptions<Item>, UseRadioGroupReturn<Item>>
>

/** Focus events of the radios reach the root only under these names. */
const bubbling = ({ onFocus, onBlur, ...attrs }: Record<string, unknown>) => ({
  ...attrs,
  onFocusin: onFocus,
  onFocusout: onBlur,
})

/** Holds the state. Renders a `<div>`; without a slot it shows every item. */
export const RadioGroupRoot: <Item extends ItemData>(
  props: RadioGroupRootProps<Item>,
) => GenericResult<RadioGroupRootProps<Item>, DefaultSlot> = /* @__PURE__ */ define(
  'RadioGroupRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const group = useGiven(
      'RadioGroupRoot',
      props,
      () =>
        useRadioGroup(() => {
          const {
            as: _,
            api: _api,
            modelValue,
            modelModifiers: _m,
            autofocus: _a,
            ...options
          } = props
          return {
            ...(options as unknown as RadioGroupOptions),
            value: modelValue as ItemValue | null | undefined,
            onValueChange: (value, details) => emit('update:modelValue', value, details),
          }
        }),
      ['items'],
    )
    provide(radioGroupKey, group)
    onMounted(() => {
      if (props.autofocus) group.value.focus()
    })
    return () =>
      renderPart(
        'div',
        props.as,
        bubbling(attrs),
        raw(group.value.getRootProps()),
        slots.default ??
          (() =>
            (itemsOf<ItemData>(group.value) ?? []).map((item) =>
              h(RadioGroupItem, { key: item.value, item }),
            )),
      )
  },
)

export type RadioGroupLabelProps = PartProps<'div'>

/** The name of the group. Inside a `Field`, use the label of the field instead. */
export const RadioGroupLabel: PartComponent<'div'> = /* @__PURE__ */ define(
  'RadioGroupLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const group = useRadioGroupContext('RadioGroupLabel')
    return () => renderPart('div', props.as, attrs, raw(group.value.getLabelProps()), slots.default)
  },
)

export interface RadioGroupItemOptions {
  item: ItemData
}

export type RadioGroupItemProps = PartProps<'label', RadioGroupItemOptions>

/** One choice. Without a slot it shows the circle and the label of its item. */
export const RadioGroupItem: PartComponent<'label', RadioGroupItemOptions> = /* @__PURE__ */ define(
  'RadioGroupItem',
  { item: { type: Object, required: true } },
  [],
  (props, { attrs, slots }) => {
    const group = useRadioGroupContext('RadioGroupItem')
    const item = () => props.item as ItemData
    provide(itemKey, item)
    return () =>
      renderPart('label', props.as, attrs, raw(group.value.getItemProps(item())), () => [
        slots.default ? slots.default() : [h(RadioGroupItemControl), h(RadioGroupItemLabel)],
        hiddenInput({}, group.value.getItemInputProps(item())),
      ])
  },
)

/** Defines a part that belongs to one item. */
function defineItemPart(
  name: string,
  getProps: (group: RadioGroupApi<ItemData, HTMLAttributes>, item: ItemData) => HTMLAttributes,
  content?: (item: ItemData) => VNodeChild,
): PartComponent<'span'> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const group = useRadioGroupContext(name)
    const item = inject(itemKey, null)
    if (!item) throw missingRoot(name, 'RadioGroupItem')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(getProps(group.value, item())),
        slots.default ?? (content && (() => content(item()))),
      )
  })
}

export type RadioGroupItemControlProps = PartProps<'span'>

/** The circle. Draw it with `data-state`: `checked` or `unchecked`. */
export const RadioGroupItemControl: PartComponent<'span'> = /* @__PURE__ */ defineItemPart(
  'RadioGroupItemControl',
  (group, item) => group.getItemControlProps(item),
)

export type RadioGroupItemLabelProps = PartProps<'span'>

/** The text of the item. Without a slot it is the label of the item. */
export const RadioGroupItemLabel: PartComponent<'span'> = /* @__PURE__ */ defineItemPart(
  'RadioGroupItemLabel',
  (group, item) => group.getItemLabelProps(item),
  (item) => item.label,
)

export type RadioGroupProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<RadioGroupRootOptions<Item>, UseRadioGroupReturn<Item>> & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: string | undefined
  }
>

export interface RadioGroupSlots<Item extends ItemData = ItemData> {
  label?: (() => VNodeChild) | undefined
  /** Content of the label of an item. Default: its text. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
}

/**
 * A whole radio group in one element.
 *
 * @example
 * ```vue
 * <RadioGroup v-model="plan" label="Plan" :items="plans" />
 * ```
 */
export const RadioGroup: <Item extends ItemData>(
  props: RadioGroupProps<Item>,
) => GenericResult<RadioGroupProps<Item>, RadioGroupSlots<Item>> = /* @__PURE__ */ define(
  'RadioGroup',
  { ...rootProps, label: anyProp },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) =>
    () => {
      const { label, ...root } = props as unknown as RadioGroupProps
      const labelSlot = shownSlot(slots.label, label)
      const itemSlot = slots.item
      return h(
        RadioGroupRoot as never,
        {
          ...root,
          ...attrs,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
        },
        {
          default: () => [
            labelSlot && h(RadioGroupLabel, null, { default: labelSlot }),
            (itemsOf<ItemData>(root.api) ?? root.items ?? []).map((item) =>
              h(
                RadioGroupItem,
                { key: item.value, item },
                {
                  default: () => [
                    h(RadioGroupItemControl),
                    h(RadioGroupItemLabel, null, itemSlot && { default: () => itemSlot({ item }) }),
                  ],
                },
              ),
            ),
          ],
        },
      )
    },
)
