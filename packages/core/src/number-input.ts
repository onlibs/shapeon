import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/number-input'
import { type Attrs, type Defined, joinIds, keysOf, type Normalize, partsOf, plain } from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'
import { en, type Texts } from './texts'

export interface NumberInputOptions extends ControlOptions {
  /** The number; `null` is empty. Set it together with the change handler to control it. */
  value?: number | null | undefined
  /** The number at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: number | null | undefined
  /** The value is never below it. The text is brought back into range when the input loses focus. */
  min?: number | undefined
  /** The value is never above it. */
  max?: number | undefined
  /** What the buttons and the arrow keys add. Default 1, for a percent 0.01. */
  step?: number | undefined
  /**
   * How the number is written, as for `Intl.NumberFormat`: a currency, a percent, the digits after
   * the point. The form still gets the plain number.
   */
  formatOptions?: Intl.NumberFormatOptions | undefined
  /** The language of the number, as for `Intl.NumberFormat`. Default `en-US`: the server and the browser write the same. */
  locale?: string | undefined
  /** Shown while the input is empty. */
  placeholder?: string | undefined
  /** Name of the button that adds. Default: the provider's texts, else `Increase`. */
  incrementLabel?: string | undefined
  /** Name of the button that takes away. Default: the provider's texts, else `Decrease`. */
  decrementLabel?: string | undefined
}

export const numberInputOptionKeys: Record<keyof NumberInputOptions, true> =
  /* @__PURE__ */ keysOf<NumberInputOptions>(() => ({
    ...controlOptionKeys,
    value: true,
    defaultValue: true,
    min: true,
    max: true,
    step: true,
    formatOptions: true,
    locale: true,
    placeholder: true,
    incrementLabel: true,
    decrementLabel: true,
  }))

export const numberInputMachine: Machine = machine

/** What the input shows, and the number that it stands for. */
export interface NumberText {
  text: string
  value: number | null
}

/** A number, or `null` for anything else: a Vue prop or data from a server can be a text. */
export function toNumber(value: unknown): number | null {
  const number =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : NaN
  return Number.isFinite(number) ? number : null
}

/** The number written for the input. Without `formatOptions` as JavaScript writes it, as it is sent. */
export function formatNumber(
  value: number | null,
  options: Pick<NumberInputOptions, 'locale' | 'formatOptions'>,
): string {
  if (value === null) return ''
  const { formatOptions } = options
  return formatOptions
    ? new Intl.NumberFormat(options.locale ?? 'en-US', formatOptions).format(value)
    : String(value)
}

/**
 * The text for the input. What was typed stays while it stands for the number that the app has,
 * so `1.`, `-` and `007` are not rewritten under the cursor. Another number is written anew: also
 * the old one, when the app refused a change.
 */
export function numberText(
  value: number | null,
  last: NumberText | undefined,
  options: Pick<NumberInputOptions, 'locale' | 'formatOptions'>,
): string {
  return last && last.value === value ? last.text : formatNumber(value, options)
}

/**
 * The range. Without a bound, the safe integers: past them a number loses digits. A `max` below
 * `min` counts as `min`.
 */
function rangeOf(options: Pick<NumberInputOptions, 'min' | 'max'>): [min: number, max: number] {
  const min = toNumber(options.min) ?? Number.MIN_SAFE_INTEGER
  return [min, Math.max(toNumber(options.max) ?? Number.MAX_SAFE_INTEGER, min)]
}

/** A whole plain number. `parseFloat` alone reads a pasted `12abc` as 12 and `1,000` as 1. */
const plainNumber = /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?\s*$/i

/** Rounded to the digits that the input shows: the form sends the number that is seen. */
function roundAsShown(
  value: number,
  options: Pick<NumberInputOptions, 'locale' | 'formatOptions'>,
): number {
  const { formatOptions } = options
  if (!formatOptions) return value
  const shown = new Intl.NumberFormat(options.locale ?? 'en-US', formatOptions).resolvedOptions()
  const digits = shown.maximumSignificantDigits
  const round = new Intl.NumberFormat(
    'en-US',
    digits
      ? { useGrouping: false, maximumSignificantDigits: digits }
      : {
          useGrouping: false,
          // A percent shows the number times 100.
          maximumFractionDigits: Math.min(
            100,
            (shown.maximumFractionDigits ?? 20) + (shown.style === 'percent' ? 2 : 0),
          ),
        },
  )
  return Number(round.format(value))
}

/**
 * The value of a text: a number only when the whole text is one, rounded as it is shown, and in
 * range, so that the form never sends a number that the field would not show.
 */
export function numberOf(
  text: string,
  parsed: number,
  options: Pick<NumberInputOptions, 'min' | 'max' | 'locale' | 'formatOptions'>,
): number | null {
  if (Number.isNaN(parsed) || (!options.formatOptions && !plainNumber.test(text))) return null
  const [min, max] = rangeOf(options)
  const inRange = (number: number) => Math.min(Math.max(number, min), max)
  return inRange(roundAsShown(inRange(parsed), options))
}

/** Options for the engine. The names of the engine stay in this file. */
export function numberInputMachineProps(
  id: string,
  options: NumberInputOptions,
  /** The text that the input shows now. */
  text: string,
  onTextChange: (next: NumberText) => void,
  field: FieldControl | undefined,
  texts: Texts['numberInput'] = en.numberInput,
): Defined<EngineProps> {
  const {
    id: ownId,
    value: _value,
    defaultValue: _defaultValue,
    // The hidden input sends the plain number.
    name: _name,
    placeholder: _placeholder,
    incrementLabel,
    decrementLabel,
    min: _min,
    max: _max,
    step,
    ...rest
  } = options
  const [min, max] = rangeOf(options)
  const by = toNumber(step)
  return {
    ...rest,
    id,
    ids: { input: field?.controlId ?? ownId },
    min,
    max,
    step: by !== null && by > 0 ? by : undefined,
    // `false` from a field would hide a number out of range.
    invalid: rest.invalid || undefined,
    value: text,
    translations: {
      incrementLabel: incrementLabel ?? texts.increase,
      decrementLabel: decrementLabel ?? texts.decrease,
    },
    onValueChange: (details) =>
      onTextChange({
        text: details.value,
        value: numberOf(details.value, details.valueAsNumber, options),
      }),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface NumberInputApi<Props = Attrs> {
  /** The number; `null` when the input is empty or holds no number. */
  value: number | null
  /** The text in the input. */
  text: string
  /** Sets the number, `null` to empty it: the change handler is called. */
  setValue(value: number | null): void
  /** Adds a step, unless the input is disabled or read only. */
  increment(): void
  /** Takes a step away, unless the input is disabled or read only. */
  decrement(): void
  /** Moves the focus to the input. */
  focus(): void
  getRootProps(): Props
  getLabelProps(): Props
  /** Around the input and its buttons. */
  getControlProps(): Props
  getInputProps(): Props
  getIncrementTriggerProps(): Props
  getDecrementTriggerProps(): Props
  /** Sends the plain number with a form. Render it inside the root. */
  getHiddenInputProps(): Props
}

/** A click from the keyboard or a screen reader, which the engine does not hear. */
const fromKeyboard = (run: () => void) => (event: { detail: number }) => {
  if (event.detail === 0) run()
}

interface KeyEvent {
  key: string
  keyCode?: number
  isComposing?: boolean
  nativeEvent?: { isComposing?: boolean }
}

/** Safari ends a composition with an Enter whose `isComposing` is false, but its code is 229. */
const composing = (event: KeyEvent) =>
  !!(event.nativeEvent ?? event).isComposing || event.keyCode === 229

const inputOf = (service: Service) =>
  service.scope.getById<HTMLInputElement>(
    service.prop('ids')?.input ?? `number-input:${service.prop('id')}:input`,
  )

/** Puts a number into the engine and, at once, into the input: the engine writes it a frame later. */
function putNumber(service: Service, value: number | null, options: NumberInputOptions): void {
  const input = inputOf(service)
  if (input) input.value = formatNumber(value, options)
  const api = connect(service, plain)
  if (value === null) api.clearValue()
  else api.setValue(value)
}

export function connectNumberInput<Props = Attrs>(
  service: Service,
  options: NumberInputOptions,
  value: number | null,
  normalize: Normalize,
  field: FieldControl | undefined,
): NumberInputApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('number-input', normalize)
  const text = service.prop('value') ?? ''
  const blocked = service.computed('isDisabled') || !!service.prop('readOnly')
  const step = (run: () => void) => () => {
    if (!blocked) run()
  }
  const increment = step(api.increment)
  const decrement = step(api.decrement)
  const noMin = toNumber(options.min) === null
  const noMax = toNumber(options.max) === null
  return {
    value,
    text,
    setValue: (next) => {
      const number = toNumber(next)
      if (number === null) api.clearValue()
      else api.setValue(number)
    },
    increment,
    decrement,
    focus: api.focus,
    getRootProps: () => part('root', api.getRootProps()),
    getLabelProps: () => part('label', api.getLabelProps()),
    getControlProps: () => part('control', api.getControlProps()),
    getInputProps: () => {
      const input = api.getInputProps() as Attrs & { onKeyDown?: (event: KeyEvent) => void }
      return part('input', input, {
        // Not the engine's own text, which drops what does not change the number, like `1.`. Vue
        // binds it as the value; React leaves the input to the engine (see `restoreNumberText()`).
        defaultValue: text,
        placeholder: options.placeholder,
        'aria-describedby': joinIds(field?.describedBy),
        // The safe integers are no range to tell.
        'aria-valuemin': noMin ? undefined : input['aria-valuemin'],
        'aria-valuemax': noMax ? undefined : input['aria-valuemax'],
        onKeyDown: (event: KeyEvent) => {
          // Without a bound, Home and End move the caret, as in any input.
          if ((event.key === 'Home' && noMin) || (event.key === 'End' && noMax)) return
          input.onKeyDown?.(event)
          // Before the form is sent: `abc` and `-` leave the input empty, so `required` counts,
          // and the text shows the number that goes, in range.
          if (event.key === 'Enter' && !blocked && !composing(event))
            putNumber(service, value, options)
        },
      })
    },
    getIncrementTriggerProps: () =>
      part('increment-trigger', api.getIncrementTriggerProps(), {
        onClick: fromKeyboard(increment),
      }),
    getDecrementTriggerProps: () =>
      part('decrement-trigger', api.getDecrementTriggerProps(), {
        onClick: fromKeyboard(decrement),
      }),
    getHiddenInputProps: () =>
      normalize.input({
        type: 'hidden',
        name: options.name,
        form: options.form,
        value: value === null ? '' : String(value),
        disabled: options.disabled,
      }) as Props,
  }
}

/**
 * Writes the text into the input. The engine does it only when its text changes, which it does
 * not when the app refuses a change: then the input keeps what was typed. Vue writes the value on
 * every render; React, which leaves the input to the engine, calls this after a refusal.
 */
export function restoreNumberText(service: Service): void {
  const input = inputOf(service)
  const text = service.prop('value') ?? ''
  if (input && input.value !== text) input.value = text
}

/**
 * After a form reset: the first number back. The engine would go back to its text at mount, and
 * in Vue the browser empties an input that was not touched.
 */
export function resetNumberInput(
  service: Service,
  value: number | null,
  options: NumberInputOptions,
): void {
  putNumber(service, value, options)
}
