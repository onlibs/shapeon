/**
 * Turns one thing on or off, at once.
 *
 * @packageDocumentation
 */

import {
  type SwitchOptions as CoreSwitchOptions,
  connectSwitch,
  inField,
  missingRoot,
  type SwitchApi,
  splitFocusAttrs,
  switchMachine,
  switchMachineProps,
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
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { controlProps, hiddenInput, shownSlot } from './internal/input'
import {
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export type { SwitchApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface SwitchOptions extends Omit<CoreSwitchOptions, 'readOnly'> {
  readonly?: boolean | undefined
}

export interface UseSwitchOptions extends SwitchOptions {
  onCheckedChange?: ((checked: boolean) => void) | undefined
}

/** State and attributes of a switch, for your own markup. */
export type UseSwitchReturn = ComputedRef<SwitchApi<HTMLAttributes>>

/** The switch without components: bind the attributes to your own elements with `v-bind`. */
export function useSwitch(options: MaybeRefOrGetter<UseSwitchOptions> = {}): UseSwitchReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const checked = useControlled(() => toValue(options).checked, false)
  const service = useMachine(
    switchMachine,
    computed(() => {
      const { onCheckedChange: _, readonly, ...rest } = toValue(options)
      return switchMachineProps(
        id,
        inField({ ...rest, readOnly: readonly, checked: checked.value }, control()),
        (next) => toValue(options).onCheckedChange?.(next),
        control(),
      )
    }),
  )
  return madeIn(
    computed(() => connectSwitch<HTMLAttributes>(service, normalizeProps, control())),
    field,
    () => toValue(options),
  )
}

const switchKey: InjectionKey<UseSwitchReturn> = /* @__PURE__ */ Symbol('shapeon-switch')

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: optionalBoolean,
  modelModifiers: anyProp,
  defaultChecked: optionalBoolean,

  value: anyProp,
}

export interface SwitchRootOptions
  extends Omit<SwitchOptions, 'checked'>,
    GivenApi<UseSwitchReturn> {
  /** Whether it is on, for `v-model`. */
  modelValue?: boolean | undefined
  autofocus?: boolean | undefined
  'onUpdate:modelValue'?: ((checked: boolean) => void) | undefined
}

export type SwitchRootProps = PartProps<'label', SwitchRootOptions>

/**
 * Holds the state. Renders a `<label>`, so a click anywhere in it counts.
 * ARIA attributes, `tabindex`, `autofocus`, `@focus` and `@blur` go to the native input.
 */
export const SwitchRoot: PartComponent<'label', SwitchRootOptions> = /* @__PURE__ */ define(
  'SwitchRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const control = useGiven('SwitchRoot', props, () =>
      useSwitch(() => {
        const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
        return {
          ...options,
          checked: modelValue as boolean | undefined,
          onCheckedChange: (checked) => emit('update:modelValue', checked),
        }
      }),
    )
    provide(switchKey, control)
    return () => {
      const [focus, rest] = splitFocusAttrs(attrs)
      return renderPart('label', props.as, rest, raw(control.value.getRootProps()), () => [
        slots.default?.(),
        hiddenInput(focus, control.value.getInputProps()),
      ])
    }
  },
)

/** Defines a part that only needs its attributes from the switch. */
function defineSwitchPart(
  name: string,
  getProps: (api: SwitchApi<HTMLAttributes>) => HTMLAttributes,
): PartComponent<'span'> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const control = inject(switchKey, null)
    if (!control) throw missingRoot(name, 'SwitchRoot')
    return () => renderPart('span', props.as, attrs, raw(getProps(control.value)), slots.default)
  })
}

export type SwitchControlProps = PartProps<'span'>

/** The track. Draw it with `data-state`: `checked` or `unchecked`. */
export const SwitchControl: PartComponent<'span'> = /* @__PURE__ */ defineSwitchPart(
  'SwitchControl',
  (api) => api.getControlProps(),
)

export type SwitchThumbProps = PartProps<'span'>

/** The part that moves. */
export const SwitchThumb: PartComponent<'span'> = /* @__PURE__ */ defineSwitchPart(
  'SwitchThumb',
  (api) => api.getThumbProps(),
)

export type SwitchLabelProps = PartProps<'span'>

/** The text next to the control. Without it, give the root an `aria-label`. */
export const SwitchLabel: PartComponent<'span'> = /* @__PURE__ */ defineSwitchPart(
  'SwitchLabel',
  (api) => api.getLabelProps(),
)

export type SwitchProps = SwitchRootProps

/**
 * A whole switch in one element; the slot is its label.
 *
 * @example
 * ```vue
 * <Switch v-model="on">Notifications</Switch>
 * ```
 */
export const Switch: PartComponent<'label', SwitchRootOptions> = /* @__PURE__ */ define(
  'Switch',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) =>
    () => {
      const label = shownSlot(slots.default)
      return h(
        SwitchRoot,
        {
          ...props,
          ...attrs,
          'onUpdate:modelValue': (checked: boolean) => emit('update:modelValue', checked),
        } as never,
        {
          default: () => [
            h(SwitchControl, null, { default: () => h(SwitchThumb) }),
            label && h(SwitchLabel, null, { default: label }),
          ],
        },
      )
    },
)
