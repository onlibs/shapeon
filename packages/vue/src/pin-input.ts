/**
 * A short code in separate boxes, like one from an SMS. The form gets the whole code.
 *
 * @packageDocumentation
 */

import {
  type PinInputOptions as CorePinInputOptions,
  connectPinInput,
  inField,
  keepUserName,
  missingRoot,
  type PinInputApi,
  pinCells,
  pinCount,
  pinInputMachine,
  pinInputMachineProps,
  resetPinInput,
  restorePinCells,
  splitFocusAttrs,
  submitWhenTyped,
  syncPinCount,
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
import { type GivenApi, madeIn, optionsOf, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
import {
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export type { PinInputApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface PinInputOptions extends Omit<CorePinInputOptions, 'readOnly'> {
  readonly?: boolean | undefined
}

export interface UsePinInputOptions extends PinInputOptions {
  /** Called with the code on every change; `complete` once every box is filled. */
  onValueChange?: ((value: string, details: { complete: boolean }) => void) | undefined
}

/** State and attributes of a pin input, for your own markup. */
export type UsePinInputReturn = ComputedRef<PinInputApi<HTMLAttributes>>

/** The pin input without components: bind the attributes to your own elements with `v-bind`. */
export function usePinInput(options: MaybeRefOrGetter<UsePinInputOptions> = {}): UsePinInputReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const count = () => pinCount(toValue(options).count)
  const controlled = useControlled(() => toValue(options).value, '')
  const own = shallowRef(pinCells(toValue(options).defaultValue, [], count()))
  // The boxes of the last change, and those before it, for a change that the app refused.
  const typed = shallowRef<{ next: string[]; before: string[] }>()
  const cells = computed(() =>
    controlled.value === undefined
      ? pinCells(own.value.join(''), [own.value], count())
      : pinCells(controlled.value, [typed.value?.next, typed.value?.before], count()),
  )
  // The first code that the app gave: a form reset returns to it, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (given) => {
      if (first === undefined) first = given
    },
  )
  const settings = () => {
    const { onValueChange: _, readonly, ...rest } = toValue(options)
    return inField({ ...rest, readOnly: readonly }, control())
  }
  // A reset puts back a code that may be whole: that sends no form.
  let quiet = false
  const service = useMachine(
    pinInputMachine,
    computed(() =>
      pinInputMachineProps(
        id,
        settings(),
        cells.value,
        (next) => {
          // Before the boxes change: they are computed from what is set here.
          const before = cells.value
          typed.value = { next, before }
          own.value = next
          const code = next.join('')
          if (code === before.join('')) return
          const complete = next.every((cell) => cell !== '')
          toValue(options).onValueChange?.(code, { complete })
          if (complete && toValue(options).autoSubmit && !quiet) submitWhenTyped(service)
        },
        control(),
      ),
    ),
  )
  watch(count, (boxes) => syncPinCount(service, boxes))
  // The app refused a change, or gave another code: the boxes show its code.
  watch(
    [controlled, typed],
    ([code, change]) => {
      if (!change || code === undefined || change.next.join('') === code) return
      typed.value = change.before.join('') === code ? { ...change, next: change.before } : undefined
      restorePinCells(service)
    },
    { flush: 'post' },
  )
  const api = computed(() => connectPinInput<HTMLAttributes>(service, normalizeProps, control()))
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = trackGroupReset(
      () => ({
        rootId: String(api.value.getRootProps().id),
        form: toValue(options).form,
        onReset: () => {
          typed.value = undefined
          const { defaultValue } = toValue(options)
          quiet = true
          resetPinInput(service, defaultValue !== undefined ? defaultValue : first)
          setTimeout(() => {
            quiet = false
          })
        },
      }),
      // The engine does not follow resets, so nothing of its own is left out.
      { current: false },
    )
  })
  onBeforeUnmount(() => stop?.())
  return madeIn(api, field, () => toValue(options))
}

const pinInputKey: InjectionKey<UsePinInputReturn> = /* @__PURE__ */ Symbol('shapeon-pin-input')

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

function usePinInputContext(part: string): UsePinInputReturn {
  const api = inject(pinInputKey, null)
  if (!api) throw missingRoot(part, 'PinInputRoot')
  return api
}

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  count: anyProp,
  type: anyProp,
  otp: optionalBoolean,
  mask: optionalBoolean,
  placeholder: anyProp,
  autoSubmit: optionalBoolean,
  inputLabel: anyProp,
}

export interface PinInputRootOptions
  extends Omit<PinInputOptions, 'value'>,
    GivenApi<UsePinInputReturn> {
  /** The code, for `v-model`; `null` is empty. */
  modelValue?: string | null | undefined
  'onUpdate:modelValue'?: ((value: string, details: { complete: boolean }) => void) | undefined
}

export type PinInputRootProps = PartProps<'div', PinInputRootOptions>

/** Holds the state. Renders a `<div>`, with the hidden input that sends the code. */
export const PinInputRoot: PartComponent<'div', PinInputRootOptions> = /* @__PURE__ */ define(
  'PinInputRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('PinInputRoot', props, () =>
      usePinInput(() => {
        const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
        return {
          ...(options as PinInputOptions),
          value: modelValue as string | null | undefined,
          onValueChange: (value, details) => emit('update:modelValue', value, details),
        }
      }),
    )
    provide(pinInputKey, api)
    return () =>
      renderPart('div', props.as, attrs, raw(api.value.getRootProps()), () => [
        slots.default?.(),
        h('input', raw(api.value.getHiddenInputProps())),
      ])
  },
)

export type PinInputLabelProps = PartProps<'label'>

/** The name of the code. Inside a `Field`, use the label of the field instead. */
export const PinInputLabel: PartComponent<'label'> = /* @__PURE__ */ define(
  'PinInputLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = usePinInputContext('PinInputLabel')
    return () => renderPart('label', props.as, attrs, raw(api.value.getLabelProps()), slots.default)
  },
)

export type PinInputControlProps = PartProps<'div'>

/** Around the boxes. */
export const PinInputControl: PartComponent<'div'> = /* @__PURE__ */ define(
  'PinInputControl',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = usePinInputContext('PinInputControl')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        // A name that the user gives counts more than the label's.
        keepUserName(attrs, raw(api.value.getControlProps())),
        slots.default,
      )
  },
)

export interface PinInputInputOptions {
  /** Which box, from 0. */
  index: number
}

export type PinInputInputProps = PartProps<'input', PinInputInputOptions>

/** One box. The arrow keys move between boxes, Backspace goes back, a paste fills them all. */
export const PinInputInput: PartComponent<'input', PinInputInputOptions> = /* @__PURE__ */ define(
  'PinInputInput',
  { index: anyProp },
  [],
  (props, { attrs }) => {
    const api = usePinInputContext('PinInputInput')
    return () =>
      renderPart('input', props.as, attrs, raw(api.value.getInputProps(props.index as number)))
  },
)

export type PinInputProps = PartProps<
  'div',
  PinInputRootOptions & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: string | undefined
  }
>

export interface PinInputSlots {
  label?: (() => VNodeChild) | undefined
}

/**
 * A whole pin input in one element.
 *
 * @example
 * ```vue
 * <PinInput v-model="code" label="Code" :count="6" otp name="code" />
 * ```
 */
export const PinInput: PartComponent<'div', PinInputRootOptions & { label?: string | undefined }> =
  /* @__PURE__ */ define(
    'PinInput',
    { ...rootProps, label: anyProp },
    ['update:modelValue'],
    (props, { attrs, slots, emit }) =>
      () => {
        const { label, ...root } = props as Record<string, unknown>
        const labelSlot = shownSlot(slots.label, label as string | undefined)
        // ARIA names the group of boxes, not the element around it.
        const [focus, rest] = splitFocusAttrs(attrs)
        const aria = Object.entries(focus).filter(([key]) => key.startsWith('aria-'))
        const others = Object.entries(focus).filter(([key]) => !key.startsWith('aria-'))
        return h(
          PinInputRoot as never,
          {
            ...root,
            ...rest,
            ...Object.fromEntries(others),
            'onUpdate:modelValue': (value: string, details: unknown) =>
              emit('update:modelValue', value, details),
          },
          {
            default: () => [
              labelSlot && h(PinInputLabel, null, { default: labelSlot }),
              h(PinInputControl, Object.fromEntries(aria), {
                default: () =>
                  Array.from(
                    // With an `api`, its hook has the count.
                    { length: pinCount(optionsOf<PinInputOptions>(root.api)?.count ?? root.count) },
                    (_, index) => h(PinInputInput, { key: index, index }),
                  ),
              }),
            ],
          },
        )
      },
  )
