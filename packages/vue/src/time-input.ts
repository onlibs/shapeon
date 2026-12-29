/**
 * A time typed in its parts, `14:30` or `02:30 PM`, with a list of times to choose from.
 *
 * @packageDocumentation
 */

import {
  type TimeInputOptions as CoreTimeInputOptions,
  connectTimeInput,
  firstHighlighted,
  type IsoTime,
  inField,
  missingRoot,
  popoverMachine,
  revealTime,
  type TimeInputApi,
  timeListMachineProps,
  toIsoTime,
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
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  toValue,
  useId,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { controlProps } from './internal/input'
import {
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { type PopupContentOptions, popupContentProps, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'

export type { IsoTime, TimeInputApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface TimeInputOptions extends Omit<CoreTimeInputOptions, 'readOnly'> {
  /** The time is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseTimeInputOptions extends TimeInputOptions {
  /** Called with the time, as `14:30`, or `null` when there is none. */
  onValueChange?: ((value: IsoTime | null) => void) | undefined
  /** Called when the list opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

export type UseTimeInputReturn = ComputedRef<TimeInputApi<HTMLAttributes>>

/** The time input without components: bind the attributes on your own elements. */
export function useTimeInput(
  options: MaybeRefOrGetter<UseTimeInputOptions> = {},
): UseTimeInputReturn {
  const ownId = useId()
  const id = `${ownId}-time`
  const field = inject(fieldKey, null)
  const texts = useTexts()
  const seconds = () => !!toValue(options).seconds
  const controlled = useControlled(() => toValue(options).value, null)
  const own = shallowRef<IsoTime | null>(
    toIsoTime(toValue(options).defaultValue, seconds()) ?? null,
  )
  const value = computed(() =>
    controlled.value === undefined ? own.value : (toIsoTime(controlled.value, seconds()) ?? null),
  )
  const wrong = shallowRef(false)
  const text = shallowRef<string | undefined>(undefined)
  const openControlled = useControlled(() => toValue(options).open, false)
  const ownOpen = shallowRef(!!toValue(options).defaultOpen)
  const open = computed(() => openControlled.value ?? ownOpen.value)
  const highlighted = shallowRef<IsoTime | null>(null)
  // The value as typing left it, before Vue renders again: two edits in a row see the first.
  let current = value.value
  let emitted = value.value
  // The app's time when a change was last told, and a count of the changes told: an app that
  // keeps its own time is seen even when its time does not change.
  let askedFrom = value.value
  const told = shallowRef(0)
  const inputId = () =>
    field?.api.value.control.controlId ?? toValue(options).id ?? `${ownId}-input`
  const setOpen = (next: boolean) => {
    ownOpen.value = next
    if (next !== open.value) toValue(options).onOpenChange?.(next)
  }
  const service = useMachine(
    popoverMachine,
    computed(() =>
      timeListMachineProps(
        id,
        toValue(options),
        open.value && !!toValue(options).list,
        setOpen,
        () => (typeof document === 'undefined' ? null : document.getElementById(`${id}-root`)),
      ),
    ),
  )
  const api = computed(() => {
    const { onValueChange, onOpenChange: _, readonly, ...given } = toValue(options)
    const control = field?.api.value.control
    const rest = inField({ ...given, readOnly: readonly }, control)
    return connectTimeInput<HTMLAttributes>(
      {
        id,
        inputId: inputId(),
        value: value.value,
        text: text.value,
        wrong: wrong.value,
        open: open.value,
        highlighted: highlighted.value,
        options: rest,
        locale: rest.locale ?? texts.value.locale,
        texts: texts.value,
        describedBy: control?.describedBy,
      },
      {
        setValue: (next) => {
          if (next === current) return
          askedFrom = current
          current = next
          emitted = next
          own.value = next
          told.value++
          onValueChange?.(next)
        },
        setText: (next) => {
          text.value = next
        },
        setWrong: (next) => {
          wrong.value = next
        },
        setOpen,
        setHighlighted: (time) => {
          highlighted.value = time
        },
      },
      service,
      normalizeProps,
    )
  })
  // A time from the app, not from typing, or one it keeps over a change: the input shows it.
  watch([value, told], ([next]) => {
    current = next
    if (next === emitted) return
    const input = document.getElementById(inputId()) as HTMLInputElement | null
    // A time being typed that the app keeps its own over: shown back when typing is over, as the
    // focus leaves or on Enter, which marks a part of a time.
    const typing =
      !!input && input.ownerDocument.activeElement === input && !!input.value.trim() && !wrong.value
    if (next === askedFrom && emitted === null && typing) return
    emitted = next
    const shown = next ? api.value.format(next) : ''
    if (input && input.value !== shown) input.value = shown
    input?.setCustomValidity('')
    text.value = shown
    wrong.value = false
  })
  // The keys start on the value's time, or the next one after it, in view.
  watch(open, (isOpen) => {
    highlighted.value = isOpen ? firstHighlighted(api.value.times, current) : null
  })
  watch(
    [open, highlighted],
    async () => {
      if (!open.value) return
      await nextTick()
      revealTime(id, highlighted.value)
    },
    { flush: 'post' },
  )
  // A form reset brings the first time back.
  const first = toValue(options).defaultValue
  let stop = () => {}
  onMounted(() => {
    const form = (document.getElementById(inputId()) as HTMLInputElement | null)?.form
    if (!form) return
    const reset = () => setTimeout(() => api.value.setValue(toIsoTime(first, seconds()) ?? null))
    form.addEventListener('reset', reset)
    stop = () => form.removeEventListener('reset', reset)
  })
  onBeforeUnmount(() => stop())
  return madeIn(api, field, () => toValue(options))
}

const timeInputKey: InjectionKey<UseTimeInputReturn> = /* @__PURE__ */ Symbol('shapeon-time-input')

function useTimeInputContext(part: string): UseTimeInputReturn {
  const api = inject(timeInputKey, null)
  if (!api) throw missingRoot(part, 'TimeInputRoot')
  return api
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: anyProp,
  defaultValue: anyProp,
  min: anyProp,
  max: anyProp,
  step: anyProp,
  seconds: optionalBoolean,
  hourCycle: anyProp,
  locale: anyProp,
  placeholder: anyProp,
  list: optionalBoolean,
  times: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  placement: anyProp,
  offset: anyProp,
  clearable: optionalBoolean,
}

const rootEmits = ['update:modelValue', 'update:open']

export interface TimeInputRootOptions
  extends Omit<TimeInputOptions, 'value'>,
    GivenApi<UseTimeInputReturn> {
  /** The time as `14:30`, for `v-model`. `null` for none. */
  modelValue?: IsoTime | null | undefined
  /** Called with the time, or `null` when there is none. */
  'onUpdate:modelValue'?: ((value: IsoTime | null) => void) | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

export type TimeInputRootProps = PartProps<'div', TimeInputRootOptions>

/** The options of the root from its props, with the events of `v-model`. */
const optionsOf = (
  props: Record<string, unknown>,
  emit: (event: string, value: unknown) => void,
) => {
  const { as: _as, api: _api, modelValue, ...rest } = props
  return {
    ...(rest as TimeInputOptions),
    value: modelValue as IsoTime | null | undefined,
    onValueChange: (value: IsoTime | null) => emit('update:modelValue', value),
    onOpenChange: (open: boolean) => emit('update:open', open),
  }
}

/** Holds the state. Renders a `<div>` around the parts, and the hidden input of a form. */
export const TimeInputRoot: PartComponent<'div', TimeInputRootOptions> = /* @__PURE__ */ define(
  'TimeInputRoot',
  rootProps,
  rootEmits,
  (props, { attrs, slots, emit }) => {
    const api = useGiven('TimeInputRoot', props, () =>
      useTimeInput(() => optionsOf(props, emit as never)),
    )
    provide(timeInputKey, api)
    return () =>
      renderPart('div', props.as, attrs, raw(api.value.getRootProps()), () => [
        slots.default?.(),
        props.name ? h('input', raw(api.value.getHiddenInputProps())) : null,
      ])
  },
)

export type TimeInputControlProps = PartProps<'div'>

/** Around the input and its buttons; the list stands by it. */
export const TimeInputControl: PartComponent<'div'> = /* @__PURE__ */ define(
  'TimeInputControl',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useTimeInputContext('TimeInputControl')
    return () => renderPart('div', props.as, attrs, raw(api.value.getControlProps()), slots.default)
  },
)

export type TimeInputInputProps = PartProps<'input'>

/** The input. Its text keeps the shape of a time while it is typed. */
export const TimeInputInput: PartComponent<'input'> = /* @__PURE__ */ define(
  'TimeInputInput',
  {},
  [],
  (props, { attrs }) => {
    const api = useTimeInputContext('TimeInputInput')
    return () => renderPart('input', props.as, attrs, raw(api.value.getInputProps()))
  },
)

export type TimeInputTriggerProps = PartProps<'button'>

/** Opens the list. Only with `list`. Empty, the kit draws a clock. */
export const TimeInputTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'TimeInputTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useTimeInputContext('TimeInputTrigger')
    return () =>
      renderPart('button', props.as, attrs, raw(api.value.getTriggerProps()), slots.default)
  },
)

export type TimeInputClearTriggerProps = PartProps<'button'>

/** Empties the time. Only with `clearable`, while there is something to empty. */
export const TimeInputClearTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'TimeInputClearTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useTimeInputContext('TimeInputClearTrigger')
    return () =>
      renderPart('button', props.as, attrs, raw(api.value.getClearTriggerProps()), slots.default)
  },
)

export type TimeInputContentProps = PartProps<'div', PopupContentOptions>

/** The list. On the page only while it is open. Without a slot it shows every time. */
export const TimeInputContent: PartComponent<'div', PopupContentOptions> = /* @__PURE__ */ define(
  'TimeInputContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const api = useTimeInputContext('TimeInputContent')
    return usePopup(
      () => api.value.open,
      props,
      attrs,
      () => api.value.getPositionerProps(),
      () => api.value.getContentProps(),
      () =>
        slots.default
          ? slots.default()
          : api.value.times.map((time) => h(TimeInputItem, { key: time, time })),
    )
  },
)

export interface TimeInputItemOptions {
  /** The time it stands for, as `14:30`. */
  time: IsoTime
}

export type TimeInputItemProps = PartProps<'div', TimeInputItemOptions>

/** A time of the list. Without a slot it shows the time in the shape of the input. */
export const TimeInputItem: PartComponent<'div', TimeInputItemOptions> = /* @__PURE__ */ define(
  'TimeInputItem',
  { time: anyProp },
  [],
  (props, { attrs, slots }) => {
    const api = useTimeInputContext('TimeInputItem')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getItemProps(props.time as IsoTime)),
        slots.default ?? (() => api.value.format(props.time as IsoTime)),
      )
  },
)

export type TimeInputProps = PartProps<'input', TimeInputRootOptions>

/**
 * A whole time input in one element, written as its input: every other attribute goes to the
 * `<input>`. Its name comes from a `Field`; outside one, give it an `aria-label`.
 *
 * @example
 * ```vue
 * <Field label="Start">
 *   <TimeInput v-model="start" name="start" :step="15" list />
 * </Field>
 * ```
 */
export const TimeInput: PartComponent<'input', TimeInputRootOptions> = /* @__PURE__ */ define(
  'TimeInput',
  rootProps,
  rootEmits,
  (props, { attrs, emit }) => {
    const api = useGiven('TimeInput', props, () =>
      useTimeInput(() => optionsOf(props, emit as never)),
    )
    provide(timeInputKey, api)
    return () =>
      renderPart('div', undefined, {}, raw(api.value.getRootProps()), () => [
        h(TimeInputControl, null, () => [
          h(TimeInputInput, attrs),
          h(TimeInputClearTrigger),
          h(TimeInputTrigger),
        ]),
        h(TimeInputContent),
        props.name ? h('input', raw(api.value.getHiddenInputProps())) : null,
      ])
  },
)
