import { type Attrs, flag, joinIds, keysOf, type Normalize, partsOf } from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'
import { type NumberShape, type NumberWords, numberShape } from './numbers'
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
  /**
   * The language of the number, as for `Intl.NumberFormat`. Default: the provider's, else `en-US`.
   * Uzbek and Russian are written and read by Shapeon itself, the same in every browser.
   */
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

/** How the input writes and reads numbers: in its language, with its `formatOptions`. */
export function numberInputShape(
  options: Pick<NumberInputOptions, 'locale' | 'formatOptions'>,
  words?: NumberWords,
): NumberShape {
  return numberShape(options.locale ?? 'en-US', options.formatOptions, words)
}

/**
 * The number written for the input. Without `formatOptions`, as JavaScript writes it, the way it is
 * sent (`1234.5`), with the decimal sign of the language's words (`1234,5`).
 */
export function formatNumber(
  value: number | null,
  options: Pick<NumberInputOptions, 'locale' | 'formatOptions'>,
  words?: NumberWords,
): string {
  return value === null ? '' : numberInputShape(options, words).format(value)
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
  words?: NumberWords,
): string {
  return last && last.value === value ? last.text : formatNumber(value, options, words)
}

/**
 * The range. Without a bound, the safe integers: past them a number loses digits. A `max` below
 * `min` counts as `min`.
 */
function rangeOf(options: Pick<NumberInputOptions, 'min' | 'max'>): [min: number, max: number] {
  const min = toNumber(options.min) ?? Number.MIN_SAFE_INTEGER
  return [min, Math.max(toNumber(options.max) ?? Number.MAX_SAFE_INTEGER, min)]
}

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
  options: Pick<NumberInputOptions, 'min' | 'max' | 'locale' | 'formatOptions'>,
  words?: NumberWords,
): number | null {
  const parsed = numberInputShape(options, words).parse(text)
  if (Number.isNaN(parsed)) return null
  const [min, max] = rangeOf(options)
  const inRange = (number: number) => Math.min(Math.max(number, min), max)
  return inRange(roundAsShown(inRange(parsed), options))
}

/** The digits after the point of a number: 2 for `0.25`, 7 for `1e-7`. */
function decimalsOf(number: number): number {
  const [digits = '', exponent = '0'] = String(number).toLowerCase().split('e')
  return Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent))
}

/** Steps while a button is held down: one at once, then on and on, until it is let go. */
export interface NumberSpinner {
  /** Steps once and goes on stepping while `step` says it moved. */
  start(direction: 1 | -1): void
  stop(): void
  /** The step of the newest render: a held button steps from the newest number. */
  step: (direction: 1 | -1) => boolean
  /** The number before the last step of this press. */
  from?: number | null | undefined
}

/** One per input, kept across renders. */
export function createNumberSpinner(): NumberSpinner {
  let timer: ReturnType<typeof setTimeout> | undefined
  const spinner: NumberSpinner = {
    step: () => false,
    start: (direction) => {
      spinner.stop()
      spinner.from = undefined
      if (!spinner.step(direction)) return
      const next = (delay: number) => {
        timer = setTimeout(() => {
          if (spinner.step(direction)) next(60)
          else timer = undefined
        }, delay)
      }
      next(400)
    },
    stop: () => {
      clearTimeout(timer)
      timer = undefined
    },
  }
  return spinner
}

/** What the adapter keeps. */
export interface NumberInputState {
  /** The text in the input. */
  text: string
  /** The number. A number from the app can be out of range: it is not changed, but marked. */
  value: number | null
  focused: boolean
}

/** Told about every change. */
export interface NumberInputHandlers {
  /** A new text, and the number it stands for, always in range. */
  onTextChange(next: NumberText): void
  onFocusChange(focused: boolean): void
  /** The text of an unfinished composition (IME), or `undefined` once it ends. */
  onDraft(text: string | undefined): void
}

export interface NumberInputApi<Props = Attrs> {
  /** The number; `null` when the input is empty or holds no number. */
  value: number | null
  /** The text in the input. */
  text: string
  /** Sets the number, `null` to empty it: the change handler is called. */
  setValue(value: number | null): void
  /** Empties the input: the change handler is called with `null`. */
  clear(): void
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

interface InputEvent {
  key?: string
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  ctrlKey?: boolean
  keyCode?: number
  button?: number
  detail?: number
  data?: string | null
  isComposing?: boolean
  nativeEvent?: { data?: string | null; isComposing?: boolean }
  currentTarget: unknown
  preventDefault(): void
}

/** Safari ends a composition with an Enter whose `isComposing` is false, but its code is 229. */
const composing = (event: InputEvent) =>
  !!(event.nativeEvent ?? event).isComposing || event.keyCode === 229

/** Writes the text into the input at once, before the framework does: for a form sent now. */
export function writeNumberText(id: string, text: string): void {
  const input = document.getElementById(id) as HTMLInputElement | null
  if (input && input.value !== text) input.value = text
}

export function connectNumberInput<Props = Attrs>(
  id: string,
  options: NumberInputOptions,
  state: NumberInputState,
  handlers: NumberInputHandlers,
  normalize: Normalize,
  field: FieldControl | undefined,
  spinner: NumberSpinner,
  texts: Texts['numberInput'] = en.numberInput,
  words?: NumberWords,
): NumberInputApi<Props> {
  const part = partsOf<Props>('number-input', normalize)
  const shape = numberInputShape(options, words)
  const { text, value, focused } = state
  const [min, max] = rangeOf(options)
  const noMin = toNumber(options.min) === null
  const noMax = toNumber(options.max) === null
  const disabled = !!(options.disabled || field?.disabled)
  const readOnly = !!(options.readOnly || field?.readOnly)
  const blocked = disabled || readOnly
  // A number from the app out of range stays as it is, marked.
  const invalid =
    !!(options.invalid || field?.invalid) || (value !== null && (value < min || value > max))
  const inputId = field?.controlId ?? options.id ?? `${id}-input`
  const labelId = field?.labelId ?? `${id}-label`
  const step = toNumber(options.step)
  const size =
    step !== null && step > 0 ? step : options.formatOptions?.style === 'percent' ? 0.01 : 1

  /** A number from a step or from the app's code: rounded as it is shown, and in range. */
  const put = (next: number | null) => {
    const number = next === null ? null : Math.min(Math.max(roundAsShown(next, options), min), max)
    handlers.onTextChange({ text: number === null ? '' : shape.format(number), value: number })
  }
  const setValue = (next: number | null) => {
    put(toNumber(next))
  }
  /** One step; false when it cannot move, at a bound or blocked. */
  const stepBy = (direction: 1 | -1, by = size): boolean => {
    if (blocked) return false
    const from = value === null ? null : Math.min(Math.max(value, min), max)
    const raw =
      from === null
        ? Math.min(Math.max(0, min), max)
        : Number(
            (from + direction * by).toFixed(
              Math.min(100, Math.max(decimalsOf(by), decimalsOf(from))),
            ),
          )
    const next = Math.min(Math.max(raw, min), max)
    if (next === value) return false
    put(next)
    return true
  }
  spinner.step = (direction) => {
    // The app kept its number after the last step: a held button stops asking.
    if (spinner.from === value) return false
    spinner.from = value
    return stepBy(direction)
  }
  const canUp = !blocked && (value === null || value < max)
  const canDown = !blocked && (value === null || value > min)

  const accept = (input: HTMLInputElement) => {
    handlers.onDraft(undefined)
    handlers.onTextChange({ text: input.value, value: numberOf(input.value, options, words) })
  }
  /** The text of the number, in range: on blur and on Enter, written at once for a form sent now. */
  const commit = (input: HTMLInputElement) => {
    const shown = value === null ? '' : shape.format(value)
    if (input.value === shown) return
    input.value = shown
    handlers.onTextChange({ text: shown, value })
  }
  const trigger = (direction: 1 | -1, can: boolean) => ({
    type: 'button',
    id: `${id}-${direction > 0 ? 'increment' : 'decrement'}`,
    tabIndex: -1,
    'aria-label':
      direction > 0
        ? (options.incrementLabel ?? texts.increase)
        : (options.decrementLabel ?? texts.decrease),
    'aria-controls': inputId,
    disabled: !can,
    'data-disabled': flag(!can),
    onPointerDown: (event: InputEvent) => {
      if ((event.button ?? 0) !== 0 || !can) return
      // The focus stays in the input, and no text gets selected.
      event.preventDefault()
      document.getElementById(inputId)?.focus()
      spinner.start(direction)
    },
    onPointerUp: () => spinner.stop(),
    onPointerLeave: () => spinner.stop(),
    onPointerCancel: () => spinner.stop(),
    // A long press on a touch screen would open a menu.
    onContextMenu: (event: InputEvent) => event.preventDefault(),
    // A click from the keyboard or a screen reader, which no pointer pressed.
    onClick: (event: InputEvent) => {
      if (event.detail === 0) stepBy(direction)
    },
  })

  return {
    value,
    text,
    setValue,
    clear: () => setValue(null),
    increment: () => {
      stepBy(1)
    },
    decrement: () => {
      stepBy(-1)
    },
    focus: () => document.getElementById(inputId)?.focus(),
    getRootProps: () =>
      part('root', {
        id: `${id}-root`,
        dir: options.dir,
        'data-disabled': flag(disabled),
        'data-invalid': flag(invalid),
        'data-focus': flag(focused),
      }),
    getLabelProps: () =>
      part('label', {
        id: labelId,
        htmlFor: inputId,
        'data-disabled': flag(disabled),
        'data-invalid': flag(invalid),
        'data-required': flag(options.required || field?.required),
        'data-focus': flag(focused),
      }),
    getControlProps: () =>
      part('control', {
        'data-disabled': flag(disabled),
        'data-invalid': flag(invalid),
        'data-focus': flag(focused),
      }),
    getInputProps: () =>
      part('input', {
        id: inputId,
        type: 'text',
        role: 'spinbutton',
        inputMode: 'decimal',
        autoComplete: 'off',
        autoCorrect: 'off',
        spellCheck: 'false',
        dir: options.dir,
        value: text,
        placeholder: options.placeholder,
        disabled: disabled || undefined,
        readOnly: readOnly || undefined,
        required: options.required || field?.required || undefined,
        'aria-invalid': invalid || undefined,
        'aria-describedby': joinIds(field?.describedBy),
        'aria-valuenow': value ?? undefined,
        'aria-valuetext': value === null ? undefined : shape.format(value),
        // The safe integers are no range to tell.
        'aria-valuemin': noMin ? undefined : min,
        'aria-valuemax': noMax ? undefined : max,
        'data-disabled': flag(disabled),
        'data-invalid': flag(invalid),
        onFocus: () => handlers.onFocusChange(true),
        onBlur: (event: InputEvent) => {
          handlers.onFocusChange(false)
          if (!readOnly) commit(event.currentTarget as HTMLInputElement)
        },
        onBeforeInput: (event: InputEvent) => {
          const native = event.nativeEvent ?? event
          // React 18 in Firefox makes it of a keypress, which has no data of its own.
          const data = event.data ?? native.data
          // A composition and a paste are judged when they are in: they may need their whole text.
          if (native.isComposing || data == null) return
          const input = event.currentTarget as HTMLInputElement
          const at = input.selectionStart ?? input.value.length
          const to = input.selectionEnd ?? at
          const next = input.value.slice(0, at) + data + input.value.slice(to)
          if (!shape.partial(next)) event.preventDefault()
        },
        onChange: (event: InputEvent) => {
          const input = event.currentTarget as HTMLInputElement
          // The text of a composition is the keyboard's: writing it would end the composition.
          if ((event.nativeEvent ?? event).isComposing) handlers.onDraft(input.value)
          else accept(input)
        },
        onCompositionEnd: (event: InputEvent) => accept(event.currentTarget as HTMLInputElement),
        onKeyDown: (event: InputEvent) => {
          if (composing(event) || blocked) return
          const input = event.currentTarget as HTMLInputElement
          const key = event.key
          const by = event.shiftKey ? size * 10 : event.altKey ? size / 10 : size
          if (key === 'ArrowUp' || key === 'ArrowDown') {
            event.preventDefault()
            stepBy(key === 'ArrowUp' ? 1 : -1, by)
          } else if (key === 'PageUp' || key === 'PageDown') {
            event.preventDefault()
            stepBy(key === 'PageUp' ? 1 : -1, size * 10)
          } else if ((key === 'Home' && !noMin) || (key === 'End' && !noMax)) {
            // Without a bound, Home and End move the caret, as in any input.
            event.preventDefault()
            setValue(key === 'Home' ? min : max)
          } else if (key === 'Enter') {
            // Before the form is sent: `abc` and `-` leave the input empty, so `required` counts,
            // and the text shows the number that goes, in range.
            commit(input)
          }
        },
      }),
    getIncrementTriggerProps: () => part('increment-trigger', trigger(1, canUp)),
    getDecrementTriggerProps: () => part('decrement-trigger', trigger(-1, canDown)),
    getHiddenInputProps: () =>
      normalize.input({
        type: 'hidden',
        name: options.name,
        form: options.form,
        value: value === null ? '' : String(value),
        disabled: disabled || undefined,
      }) as Props,
  }
}
