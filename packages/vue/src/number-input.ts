/**
 * A number, typed or stepped, written the way people read it; the form gets the plain number.
 *
 * @packageDocumentation
 */

import {
  type NumberInputOptions as CoreNumberInputOptions,
  connectNumberInput,
  createNumberSpinner,
  formatNumber,
  inField,
  missingRoot,
  type NumberInputApi,
  type NumberText,
  numberText,
  numberWordsFor,
  splitFocusAttrs,
  toNumber,
  trackGroupReset,
  writeNumberText,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  nextTick,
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
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
import { anyProp, define, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { NumberInputApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface NumberInputOptions extends Omit<CoreNumberInputOptions, 'readOnly'> {
  readonly?: boolean | undefined
}

export interface UseNumberInputOptions extends NumberInputOptions {
  /** Called with the number when it changes, also while typing; `null` when empty. Always in range. */
  onValueChange?: ((value: number | null) => void) | undefined
}

/** State and attributes of a number input, for your own markup. */
export type UseNumberInputReturn = ComputedRef<NumberInputApi<HTMLAttributes>>

/** The number input without components: bind the attributes to your own elements with `v-bind`. */
export function useNumberInput(
  options: MaybeRefOrGetter<UseNumberInputOptions> = {},
): UseNumberInputReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const controlled = useControlled(() => toValue(options).value, null)
  const own = shallowRef(toNumber(toValue(options).defaultValue))
  const value = computed(() =>
    controlled.value === undefined ? own.value : toNumber(controlled.value),
  )
  const last = shallowRef<NumberText>()
  // The app refused a change, or gave another number: what was typed for the old one is gone.
  watch(
    [value, last],
    ([now, typed]) => {
      if (typed && typed.value !== now) last.value = undefined
    },
    { flush: 'post' },
  )
  // The first number that the app gave: a form reset returns to it, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (given) => {
      if (first === undefined) first = given
    },
  )
  const resetting = { current: false }
  const texts = useTexts()
  const settings = () => {
    const { onValueChange: _, readonly, ...rest } = toValue(options)
    return inField(
      { ...rest, locale: rest.locale ?? texts.value.locale, readOnly: readonly },
      control(),
    )
  }
  const words = () => numberWordsFor(texts.value, settings().locale)
  // The text of an unfinished composition (IME), and whether the input has the focus.
  const draft = shallowRef<string>()
  const focused = shallowRef(false)
  const spinner = createNumberSpinner()
  onBeforeUnmount(() => spinner.stop())
  const text = () => draft.value ?? numberText(value.value, last.value, settings(), words())
  const api = computed(() =>
    connectNumberInput<HTMLAttributes>(
      id,
      settings(),
      { text: text(), value: value.value, focused: focused.value },
      {
        onTextChange: (next) => {
          if (resetting.current) return
          last.value = next
          if (next.value !== value.value) {
            own.value = next.value
            toValue(options).onValueChange?.(next.value)
          }
          // A refused change renders the same text as before: Vue would leave the typed one.
          nextTick().then(() => writeNumberText(String(api.value.getInputProps().id), text()))
        },
        onFocusChange: (now) => {
          focused.value = now
        },
        onDraft: (now) => {
          draft.value = now
        },
      },
      normalizeProps,
      control(),
      spinner,
      texts.value.numberInput,
      words(),
    ),
  )
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = trackGroupReset(
      () => ({
        rootId: String(api.value.getRootProps().id),
        form: toValue(options).form,
        onReset: () => {
          const { defaultValue } = toValue(options)
          const target = toNumber(defaultValue !== undefined ? defaultValue : first)
          last.value = undefined
          draft.value = undefined
          // The browser wrote its own text into the input; with the same number, nothing renders.
          writeNumberText(
            String(api.value.getInputProps().id),
            formatNumber(target, settings(), words()),
          )
          if (target === value.value) return
          own.value = target
          toValue(options).onValueChange?.(target)
        },
      }),
      resetting,
    )
  })
  onBeforeUnmount(() => stop?.())
  return madeIn(api, field, () => toValue(options))
}

const numberInputKey: InjectionKey<UseNumberInputReturn> =
  /* @__PURE__ */ Symbol('shapeon-number-input')

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  min: anyProp,
  max: anyProp,
  step: anyProp,
  formatOptions: anyProp,
  locale: anyProp,
  placeholder: anyProp,
  incrementLabel: anyProp,
  decrementLabel: anyProp,
}

export interface NumberInputRootOptions
  extends Omit<NumberInputOptions, 'value'>,
    GivenApi<UseNumberInputReturn> {
  /** The number, for `v-model`; `null` is empty. */
  modelValue?: number | null | undefined
  'onUpdate:modelValue'?: ((value: number | null) => void) | undefined
}

export type NumberInputRootProps = PartProps<'div', NumberInputRootOptions>

/** Holds the state. Renders a `<div>`, with the hidden input that sends the number. */
export const NumberInputRoot: PartComponent<'div', NumberInputRootOptions> = /* @__PURE__ */ define(
  'NumberInputRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('NumberInputRoot', props, () =>
      useNumberInput(() => {
        const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
        return {
          ...(options as NumberInputOptions),
          value: modelValue as number | null | undefined,
          onValueChange: (value) => emit('update:modelValue', value),
        }
      }),
    )
    provide(numberInputKey, api)
    return () =>
      renderPart('div', props.as, attrs, raw(api.value.getRootProps()), () => [
        slots.default?.(),
        h('input', raw(api.value.getHiddenInputProps())),
      ])
  },
)

/** Defines a part that only needs its attributes from the number input. */
function defineNumberInputPart<Tag extends 'label' | 'div' | 'input' | 'button'>(
  name: string,
  tag: Tag,
  getProps: (api: NumberInputApi<HTMLAttributes>) => HTMLAttributes,
  content?: string,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const api = inject(numberInputKey, null)
    if (!api) throw missingRoot(name, 'NumberInputRoot')
    return () =>
      renderPart(
        tag,
        props.as,
        attrs,
        raw(getProps(api.value)),
        tag === 'input' ? undefined : (slots.default ?? (content ? () => content : undefined)),
      )
  }) as PartComponent<Tag>
}

export type NumberInputLabelProps = PartProps<'label'>

/** The name of the input. Inside a `Field`, use the label of the field instead. */
export const NumberInputLabel: PartComponent<'label'> = /* @__PURE__ */ defineNumberInputPart(
  'NumberInputLabel',
  'label',
  (api) => api.getLabelProps(),
)

export type NumberInputControlProps = PartProps<'div'>

/** Around the input and its buttons. */
export const NumberInputControl: PartComponent<'div'> = /* @__PURE__ */ defineNumberInputPart(
  'NumberInputControl',
  'div',
  (api) => api.getControlProps(),
)

export type NumberInputInputProps = PartProps<'input'>

/** The text input. The arrow keys step, Page Up and Page Down step by ten, Home and End go to the ends. */
export const NumberInputInput: PartComponent<'input'> = /* @__PURE__ */ defineNumberInputPart(
  'NumberInputInput',
  'input',
  (api) => api.getInputProps(),
)

export type NumberInputIncrementProps = PartProps<'button'>

/** Adds a step; held down, it goes on. Default content `+`. */
export const NumberInputIncrement: PartComponent<'button'> = /* @__PURE__ */ defineNumberInputPart(
  'NumberInputIncrement',
  'button',
  (api) => api.getIncrementTriggerProps(),
  '+',
)

export type NumberInputDecrementProps = PartProps<'button'>

/** Takes away a step; held down, it goes on. Default content `−`. */
export const NumberInputDecrement: PartComponent<'button'> = /* @__PURE__ */ defineNumberInputPart(
  'NumberInputDecrement',
  'button',
  (api) => api.getDecrementTriggerProps(),
  '−',
)

export type NumberInputProps = PartProps<
  'div',
  NumberInputRootOptions & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: string | undefined
  }
>

export interface NumberInputSlots {
  label?: (() => VNodeChild) | undefined
  /** What the button that adds a step shows, such as an icon: `+` when left out. */
  increment?: (() => VNodeChild) | undefined
  /** What the button that takes a step away shows: `−` when left out. */
  decrement?: (() => VNodeChild) | undefined
}

/**
 * A whole number input in one element. ARIA attributes, `tabindex`, `autofocus`, `@focus` and
 * `@blur` go to the input.
 *
 * @example
 * ```vue
 * <NumberInput v-model="guests" label="Guests" name="guests" :min="1" :max="10" />
 * ```
 */
export const NumberInput: PartComponent<
  'div',
  NumberInputRootOptions & { label?: string | undefined }
> = /* @__PURE__ */ define(
  'NumberInput',
  { ...rootProps, label: anyProp },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) =>
    () => {
      const { label, ...root } = props as Record<string, unknown>
      const labelSlot = shownSlot(slots.label, label as string | undefined)
      const [focus, rest] = splitFocusAttrs(attrs)
      return h(
        NumberInputRoot as never,
        {
          ...root,
          ...rest,
          'onUpdate:modelValue': (value: number | null) => emit('update:modelValue', value),
        },
        {
          default: () => [
            labelSlot && h(NumberInputLabel, null, { default: labelSlot }),
            h(NumberInputControl, null, {
              default: () => [
                h(NumberInputDecrement, null, slots.decrement && { default: slots.decrement }),
                h(NumberInputInput, focus),
                h(NumberInputIncrement, null, slots.increment && { default: slots.increment }),
              ],
            }),
          ],
        },
      )
    },
)
