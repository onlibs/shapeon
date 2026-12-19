/**
 * A number, typed or stepped, written the way people read it; the form gets the plain number.
 *
 * @packageDocumentation
 */

import {
  connectNumberInput,
  createNumberSpinner,
  formatNumber,
  type GroupReset,
  inField,
  missingRoot,
  type NumberInputApi,
  type NumberInputOptions,
  type NumberText,
  numberInputOptionKeys,
  numberText,
  numberWordsFor,
  splitFocusAttrs,
  splitProps,
  toNumber,
  trackGroupReset,
  writeNumberText,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { NumberInputApi, NumberInputOptions }

export interface UseNumberInputOptions extends NumberInputOptions {
  /** Called with the number when it changes, also while typing; `null` when empty. Always in range. */
  onValueChange?: ((value: number | null) => void) | undefined
}

/** State and attributes of a number input, for your own markup. */
export type UseNumberInputReturn = NumberInputApi<HTMLAttributes<HTMLElement>>

/** The number input without components: spread the attributes on your own elements. */
export function useNumberInput(options: UseNumberInputOptions = {}): UseNumberInputReturn {
  const { onValueChange, ...rest } = options
  const texts = useTexts()
  rest.locale ??= texts.locale
  const words = numberWordsFor(texts, rest.locale)
  const controlled = useControlled(rest.value, null)
  const [own, setOwn] = useState(() => toNumber(rest.defaultValue))
  const value = controlled === undefined ? own : toNumber(controlled)
  // What was typed, while it stands for the number; and the text of an unfinished composition.
  const [last, setLast] = useState<NumberText>()
  const [draft, setDraft] = useState<string>()
  const [focused, setFocused] = useState(false)
  // The first number that the app gave: a form reset returns to it, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  const resetting = useRef(false)
  const [spinner] = useState(createNumberSpinner)
  useEffect(() => () => spinner.stop(), [spinner])
  const field = useContext(FieldContext)?.api.control
  const control = inField(rest, field)
  const api = connectNumberInput(
    useId(),
    control,
    { text: draft ?? numberText(value, last, control, words), value, focused },
    {
      onTextChange: (next) => {
        if (resetting.current) return
        setLast(next)
        if (next.value === value) return
        setOwn(next.value)
        onValueChange?.(next.value)
      },
      onFocusChange: setFocused,
      onDraft: setDraft,
    },
    normalizeProps,
    field,
    spinner,
    texts.numberInput,
    words,
  )
  // The app refused a change, or gave another number: what was typed for the old one is gone.
  useEffect(() => {
    if (last && last.value !== value) setLast(undefined)
  })
  const reset: GroupReset = {
    rootId: String(api.getRootProps().id),
    form: rest.form,
    onReset: () => {
      const target = toNumber(rest.defaultValue !== undefined ? rest.defaultValue : first)
      setLast(undefined)
      setDraft(undefined)
      // The browser wrote its own text into the input; with the same number, nothing renders.
      writeNumberText(String(api.getInputProps().id), formatNumber(target, control, words))
      if (target === value) return
      setOwn(target)
      onValueChange?.(target)
    },
  }
  const live = useRef(reset)
  useEffect(() => {
    live.current = reset
  })
  useEffect(() => trackGroupReset(() => live.current, resetting), [])
  return madeIn(api, field, options)
}

const NumberInputContext = /* @__PURE__ */ createContext<UseNumberInputReturn | null>(null)

function useNumberInputContext(part: string): UseNumberInputReturn {
  const context = useContext(NumberInputContext)
  if (!context) throw missingRoot(part, 'NumberInputRoot')
  return context
}

const rootKeys: Record<keyof UseNumberInputOptions, true> = {
  ...numberInputOptionKeys,
  onValueChange: true,
}

export type NumberInputRootProps = PartProps<
  'div',
  UseNumberInputOptions & GivenApi<UseNumberInputReturn>
>

/** Holds the state. Renders a `<div>`, with the hidden input that sends the number. */
export const NumberInputRoot: PartComponent<
  'div',
  UseNumberInputOptions & GivenApi<UseNumberInputReturn>
> = /* @__PURE__ */ definePart<'div', UseNumberInputOptions & GivenApi<UseNumberInputReturn>>(
  'NumberInputRoot',
  (props, ref) => {
    const { api: given, ...own } = props
    const [options, { children, ...rest }] = splitProps<UseNumberInputOptions>(own, rootKeys)
    const api = useGiven('NumberInputRoot', given, useNumberInput, options)
    return (
      <NumberInputContext.Provider value={api}>
        {renderPart(
          'div',
          rest,
          { ...api.getRootProps() },
          ref,
          <>
            {children as ReactNode}
            <input {...api.getHiddenInputProps()} />
          </>,
        )}
      </NumberInputContext.Provider>
    )
  },
)

export type NumberInputLabelProps = PartProps<'label'>

/** The name of the input. Inside a `Field`, use the label of the field instead. */
export const NumberInputLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'NumberInputLabel',
  (props, ref) =>
    renderPart(
      'label',
      props,
      { ...useNumberInputContext('NumberInputLabel').getLabelProps() },
      ref,
    ),
)

export type NumberInputControlProps = PartProps<'div'>

/** Around the input and its buttons. */
export const NumberInputControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'NumberInputControl',
  (props, ref) =>
    renderPart(
      'div',
      props,
      { ...useNumberInputContext('NumberInputControl').getControlProps() },
      ref,
    ),
)

export type NumberInputInputProps = PartProps<'input'>

/** The text input. The arrow keys step, Page Up and Page Down step by ten, Home and End go to the ends. */
export const NumberInputInput: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'NumberInputInput',
  (props, ref) =>
    renderPart(
      'input',
      props,
      { ...useNumberInputContext('NumberInputInput').getInputProps() },
      ref,
    ),
)

export type NumberInputIncrementProps = PartProps<'button'>

/** Adds a step; held down, it goes on. Default content `+`. */
export const NumberInputIncrement: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'NumberInputIncrement',
  ({ children, ...props }, ref) =>
    renderPart(
      'button',
      props,
      { ...useNumberInputContext('NumberInputIncrement').getIncrementTriggerProps() },
      ref,
      // `null` shows nothing, as in the other parts.
      children === undefined ? '+' : children,
    ),
)

export type NumberInputDecrementProps = PartProps<'button'>

/** Takes away a step; held down, it goes on. Default content `−`. */
export const NumberInputDecrement: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'NumberInputDecrement',
  ({ children, ...props }, ref) =>
    renderPart(
      'button',
      props,
      { ...useNumberInputContext('NumberInputDecrement').getDecrementTriggerProps() },
      ref,
      children === undefined ? '−' : children,
    ),
)

export interface NumberInputProps extends NumberInputRootProps {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
}

/**
 * A whole number input in one element. ARIA attributes, `tabIndex`, `autoFocus` and focus
 * handlers go to the input.
 *
 * @example
 * ```tsx
 * <NumberInput label="Guests" name="guests" min={1} max={10} value={guests} onValueChange={setGuests} />
 * ```
 */
export const NumberInput: PartComponent<
  'div',
  UseNumberInputOptions &
    GivenApi<UseNumberInputReturn> & {
      /** Leave it out inside a `Field`, which has its own. */
      label?: ReactNode
      /** What the button that adds a step shows, such as an icon: `+` when left out. */
      increment?: ReactNode
      /** What the button that takes a step away shows: `−` when left out. */
      decrement?: ReactNode
    }
> = /* @__PURE__ */ definePart<
  'div',
  UseNumberInputOptions &
    GivenApi<UseNumberInputReturn> & {
      label?: ReactNode
      increment?: ReactNode
      decrement?: ReactNode
    }
>('NumberInput', ({ label, increment, decrement, ...props }, ref) => {
  const [options, attrs] = splitProps<UseNumberInputOptions>(props, rootKeys)
  const [focus, rest] = splitFocusAttrs(attrs)
  return (
    <NumberInputRoot {...options} {...rest} ref={ref as never}>
      {isShown(label as ReactNode) && <NumberInputLabel>{label as ReactNode}</NumberInputLabel>}
      <NumberInputControl>
        <NumberInputDecrement>{decrement as ReactNode}</NumberInputDecrement>
        <NumberInputInput {...focus} />
        <NumberInputIncrement>{increment as ReactNode}</NumberInputIncrement>
      </NumberInputControl>
    </NumberInputRoot>
  )
})
