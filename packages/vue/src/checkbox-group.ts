/**
 * Tick any number of items, under one name.
 *
 * @packageDocumentation
 */

import {
  type CheckboxGroupApi,
  type CheckboxGroupOptions as CoreCheckboxGroupOptions,
  connectCheckboxGroup,
  type ItemData,
  type ItemValue,
  inField,
  keepUserName,
  missingRoot,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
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
import { Checkbox } from './checkbox'
import { checkboxGroupKey } from './internal/checkbox-group-context'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, itemsOf, madeIn, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
import {
  anyProp,
  type DefaultSlot,
  define,
  type GenericResult,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export type { CheckboxGroupApi, ItemData, ItemValue }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface CheckboxGroupOptions<Item extends ItemData = ItemData>
  extends Omit<CoreCheckboxGroupOptions<Item>, 'readOnly'> {
  /** The value is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseCheckboxGroupOptions<Item extends ItemData = ItemData>
  extends CheckboxGroupOptions<Item> {
  /** Called with the ticked values; `details.items` are the ticked items, with your extra fields. */
  onValueChange?: ((value: Item['value'][], details: { items: Item[] }) => void) | undefined
}

/** State and attributes of a checkbox group, for your own markup. */
export type UseCheckboxGroupReturn<Item extends ItemData = ItemData> = ComputedRef<
  CheckboxGroupApi<Item, HTMLAttributes>
>

/** The checkbox group without components: bind the attributes to your own elements with `v-bind`. */
export function useCheckboxGroup<Item extends ItemData>(
  options: MaybeRefOrGetter<UseCheckboxGroupOptions<Item>>,
): UseCheckboxGroupReturn<Item> {
  const id = useId()
  const field = inject(fieldKey, null)
  const controlled = useControlled(() => toValue(options).value, [])
  const own = shallowRef(toValue(options).defaultValue)
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (value) => {
      if (first === undefined) first = value
    },
  )
  const resetting = { current: false }
  const group = computed(() => {
    const { onValueChange, readonly, ...rest } = toValue(options)
    const control = field?.api.value.control
    return connectCheckboxGroup<Item, HTMLAttributes>(
      id,
      inField({ ...rest, readOnly: readonly }, control),
      controlled.value ?? own.value,
      (value) => {
        own.value = value
        onValueChange?.(value, {
          items: (rest.items ?? []).filter((item) =>
            value.some((one) => String(one) === String(item.value)),
          ),
        })
      },
      normalizeProps,
      control,
      resetting,
    )
  })
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = trackGroupReset(
      () => ({
        rootId: String(group.value.getRootProps().id),
        form: group.value.state.form,
        onReset: () => group.value.setValue([...(toValue(options).defaultValue ?? first ?? [])]),
      }),
      resetting,
    )
  })
  onBeforeUnmount(() => stop?.())
  return madeIn(group, field, () => toValue(options))
}

function useCheckboxGroupContext(part: string): UseCheckboxGroupReturn {
  const group = inject(checkboxGroupKey, null)
  if (!group) throw missingRoot(part, 'CheckboxGroupRoot')
  return group
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  items: anyProp,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  orientation: anyProp,
}

export interface CheckboxGroupRootOptions<Item extends ItemData>
  extends Omit<CheckboxGroupOptions<Item>, 'value'>,
    GivenApi<UseCheckboxGroupReturn<Item>> {
  /** The ticked values, for `v-model`. */
  modelValue?: readonly Item['value'][] | undefined
  /** The second argument has the ticked items, with your extra fields. */
  'onUpdate:modelValue'?: ((value: Item['value'][], details: { items: Item[] }) => void) | undefined
}

export type CheckboxGroupRootProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  CheckboxGroupRootOptions<Item>
>

/** A `Checkbox` for one item, with its label. */
const item = (one: ItemData, label?: () => VNodeChild) =>
  h(
    Checkbox,
    // Not `disabled: false`: it would win over a disabled group.
    { key: one.value, value: one.value, disabled: one.disabled || undefined },
    { default: label ?? (() => one.label) },
  )

/**
 * Holds the state. Renders a `<div>`; without a slot it shows a `Checkbox` for every item.
 * A `Checkbox` with a `value` inside it belongs to the group.
 */
export const CheckboxGroupRoot: <Item extends ItemData>(
  props: CheckboxGroupRootProps<Item>,
) => GenericResult<CheckboxGroupRootProps<Item>, DefaultSlot> = /* @__PURE__ */ define(
  'CheckboxGroupRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const group = useGiven('CheckboxGroupRoot', props, () =>
      useCheckboxGroup(() => {
        const { as: _, api: _api, modelValue, modelModifiers: _m, ...options } = props
        return {
          ...(options as unknown as CheckboxGroupOptions),
          value: modelValue as ItemValue[] | undefined,
          onValueChange: (value, details) => emit('update:modelValue', value, details),
        }
      }),
    )
    provide(checkboxGroupKey, group)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        keepUserName(attrs, raw(group.value.getRootProps())),
        slots.default ?? (() => (itemsOf<ItemData>(group.value) ?? []).map((one) => item(one))),
      )
  },
)

export type CheckboxGroupLabelProps = PartProps<'div'>

/** The name of the group. Inside a `Field`, use the label of the field instead. */
export const CheckboxGroupLabel: PartComponent<'div'> = /* @__PURE__ */ define(
  'CheckboxGroupLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const group = useCheckboxGroupContext('CheckboxGroupLabel')
    return () => renderPart('div', props.as, attrs, raw(group.value.getLabelProps()), slots.default)
  },
)

export type CheckboxGroupProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  Omit<CheckboxGroupRootOptions<Item>, 'api'> &
    // The items, or the api of a hook that has them.
    (
      | { items: readonly Item[]; api?: undefined }
      | {
          /**
           * The return of the component's hook (`useSelect`, `useDatePicker`…). The component
           * then works on that state, and the app reads it and calls its actions anywhere on the
           * page: give the options to the hook, not here. Give it from the start, or never.
           */
          api: UseCheckboxGroupReturn<Item> | UseCheckboxGroupReturn<Item>['value']
        }
    ) & {
      /** Leave it out inside a `Field`, which has its own. */
      label?: string | undefined
    }
>

export interface CheckboxGroupSlots<Item extends ItemData = ItemData> {
  label?: (() => VNodeChild) | undefined
  /** Content of the label of an item. Default: its text. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
}

/**
 * A whole checkbox group in one element.
 *
 * @example
 * ```vue
 * <CheckboxGroup v-model="picked" label="Days" :items="days" name="days" />
 * ```
 */
export const CheckboxGroup: <Item extends ItemData>(
  props: CheckboxGroupProps<Item>,
) => GenericResult<CheckboxGroupProps<Item>, CheckboxGroupSlots<Item>> = /* @__PURE__ */ define(
  'CheckboxGroup',
  { ...rootProps, label: anyProp },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) =>
    () => {
      const { label, ...root } = props as unknown as CheckboxGroupProps
      const labelSlot = shownSlot(slots.label, label)
      const itemSlot = slots.item
      return h(
        CheckboxGroupRoot as never,
        {
          ...root,
          ...attrs,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
        },
        {
          default: () => [
            labelSlot && h(CheckboxGroupLabel, null, { default: labelSlot }),
            (itemsOf<ItemData>(root.api) ?? root.items ?? []).map((one) =>
              item(one, itemSlot && (() => itemSlot({ item: one }))),
            ),
          ],
        },
      )
    },
)
