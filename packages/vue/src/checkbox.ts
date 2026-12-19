/**
 * A box to tick, with the behaviour of a native checkbox.
 *
 * @packageDocumentation
 */

import {
  type CheckboxApi,
  type CheckboxOptions as CoreCheckboxOptions,
  checkboxMachine,
  checkboxMachineProps,
  connectCheckbox,
  inField,
  inGroup,
  missingRoot,
  splitFocusAttrs,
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
import { checkboxGroupKey } from './internal/checkbox-group-context'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { controlProps, hiddenInput, shownSlot } from './internal/input'
import {
  anyProp,
  type DefaultSlot,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export type { CheckboxApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface CheckboxOptions extends Omit<CoreCheckboxOptions, 'readOnly'> {
  readonly?: boolean | undefined
}

export interface UseCheckboxOptions extends CheckboxOptions {
  onCheckedChange?: ((checked: boolean) => void) | undefined
}

/** State and attributes of a checkbox, for your own markup. */
export type UseCheckboxReturn = ComputedRef<CheckboxApi<HTMLAttributes>>

/** The checkbox without components: bind the attributes to your own elements with `v-bind`. */
export function useCheckbox(options: MaybeRefOrGetter<UseCheckboxOptions> = {}): UseCheckboxReturn {
  const id = useId()
  const group = inject(checkboxGroupKey, null)
  const field = inject(fieldKey, null)
  // In a group the field labels the group, not each box.
  const control = () => (group ? undefined : field?.api.value.control)
  const own = () => {
    const { readonly, ...rest } = toValue(options)
    return inGroup({ ...rest, readOnly: readonly }, group?.value.state)
  }
  const checked = useControlled(() => own().checked, false)
  const service = useMachine(
    checkboxMachine,
    computed(() => {
      const { onCheckedChange, ...rest } = own()
      return checkboxMachineProps(
        id,
        inField({ ...rest, checked: checked.value }, control()),
        (next) => onCheckedChange?.(next),
        control(),
      )
    }),
  )
  return madeIn(
    computed(() => connectCheckbox<HTMLAttributes>(service, normalizeProps, control())),
    field,
    () => toValue(options),
  )
}

const checkboxKey: InjectionKey<UseCheckboxReturn> = /* @__PURE__ */ Symbol('shapeon-checkbox')

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: optionalBoolean,
  modelModifiers: anyProp,
  defaultChecked: optionalBoolean,
  indeterminate: optionalBoolean,
  value: anyProp,
}

export interface CheckboxRootOptions
  extends Omit<CheckboxOptions, 'checked'>,
    GivenApi<UseCheckboxReturn> {
  /** Whether it is on, for `v-model`. */
  modelValue?: boolean | undefined
  autofocus?: boolean | undefined
  'onUpdate:modelValue'?: ((checked: boolean) => void) | undefined
}

export type CheckboxRootProps = PartProps<'label', CheckboxRootOptions>

/**
 * Holds the state. Renders a `<label>`, so a click anywhere in it counts.
 * ARIA attributes, `tabindex`, `autofocus`, `@focus` and `@blur` go to the native input.
 */
export const CheckboxRoot: PartComponent<'label', CheckboxRootOptions> = /* @__PURE__ */ define(
  'CheckboxRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const checkbox = useGiven('CheckboxRoot', props, () =>
      useCheckbox(() => {
        const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
        return {
          ...options,
          checked: modelValue as boolean | undefined,
          onCheckedChange: (checked) => emit('update:modelValue', checked),
        }
      }),
    )
    provide(checkboxKey, checkbox)
    return () => {
      const [focus, rest] = splitFocusAttrs(attrs)
      return renderPart('label', props.as, rest, raw(checkbox.value.getRootProps()), () => [
        slots.default?.(),
        hiddenInput(focus, checkbox.value.getInputProps()),
      ])
    }
  },
)

/** Defines a part that only needs its attributes from the checkbox. */
function defineCheckboxPart(
  name: string,
  getProps: (api: CheckboxApi<HTMLAttributes>) => HTMLAttributes,
): PartComponent<'span'> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const checkbox = inject(checkboxKey, null)
    if (!checkbox) throw missingRoot(name, 'CheckboxRoot')
    return () => renderPart('span', props.as, attrs, raw(getProps(checkbox.value)), slots.default)
  })
}

export type CheckboxControlProps = PartProps<'span'>

/** The box. Draw it with `data-state`: `checked`, `unchecked` or `indeterminate`. */
export const CheckboxControl: PartComponent<'span'> = /* @__PURE__ */ defineCheckboxPart(
  'CheckboxControl',
  (api) => api.getControlProps(),
)

export type CheckboxIndicatorProps = PartProps<'span'>

/** The mark in the box. Hidden while the checkbox is off. */
export const CheckboxIndicator: PartComponent<'span'> = /* @__PURE__ */ defineCheckboxPart(
  'CheckboxIndicator',
  (api) => api.getIndicatorProps(),
)

export type CheckboxLabelProps = PartProps<'span'>

/** The text next to the control. Without it, give the root an `aria-label`. */
export const CheckboxLabel: PartComponent<'span'> = /* @__PURE__ */ defineCheckboxPart(
  'CheckboxLabel',
  (api) => api.getLabelProps(),
)

export type CheckboxProps = CheckboxRootProps

export interface CheckboxSlots extends DefaultSlot {
  /** The mark in the box, for example an icon. Without it, draw one with CSS. */
  indicator?: (() => VNodeChild) | undefined
}

/**
 * A whole checkbox in one element; the slot is its label.
 *
 * @example
 * ```vue
 * <Checkbox v-model="terms" name="terms" required>I agree</Checkbox>
 * <Checkbox v-model="all" :indeterminate="some" aria-label="Select all" />
 * ```
 */
export const Checkbox: PartComponent<'label', CheckboxRootOptions, CheckboxSlots> =
  /* @__PURE__ */ define(
    'Checkbox',
    rootProps,
    ['update:modelValue'],
    (props, { attrs, slots, emit }) =>
      () => {
        const label = shownSlot(slots.default)
        return h(
          CheckboxRoot,
          {
            ...props,
            ...attrs,
            'onUpdate:modelValue': (checked: boolean) => emit('update:modelValue', checked),
          } as never,
          {
            default: () => [
              h(CheckboxControl, null, {
                default: () =>
                  h(CheckboxIndicator, null, slots.indicator && { default: slots.indicator }),
              }),
              label && h(CheckboxLabel, null, { default: label }),
            ],
          },
        )
      },
  )
