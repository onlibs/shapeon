/**
 * A time typed in its parts, `14:30` or `02:30 PM`, with a list of times to choose from.
 *
 * @packageDocumentation
 */

import {
  connectTimeInput,
  firstHighlighted,
  type IsoTime,
  inField,
  missingRoot,
  popoverMachine,
  revealTime,
  splitProps,
  type TimeInputApi,
  type TimeInputOptions,
  timeInputOptionKeys,
  timeListMachineProps,
  toIsoTime,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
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
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { type PopupContentOptions, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'

export type { IsoTime, TimeInputApi, TimeInputOptions }

export interface UseTimeInputOptions extends TimeInputOptions {
  /** Called with the time, as `14:30`, or `null` when there is none. */
  onValueChange?: ((value: IsoTime | null) => void) | undefined
  /** Called when the list opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

export type UseTimeInputReturn = TimeInputApi<HTMLAttributes<HTMLElement>>

/** The time input without components: spread the attributes on your own elements. */
export function useTimeInput(options: UseTimeInputOptions = {}): UseTimeInputReturn {
  const { onValueChange, onOpenChange, ...given } = options
  const field = useContext(FieldContext)?.api.control
  const rest = inField(given, field)
  const texts = useTexts()
  const ownId = useId()
  const id = `${ownId}-time`
  const inputId = field?.controlId ?? rest.id ?? `${ownId}-input`
  const seconds = !!rest.seconds
  const controlled = useControlled(rest.value, null)
  const [own, setOwn] = useState<IsoTime | null>(
    () => toIsoTime(rest.defaultValue, seconds) ?? null,
  )
  const value = controlled === undefined ? own : (toIsoTime(controlled, seconds) ?? null)
  const [wrong, setWrong] = useState(false)
  const [text, setText] = useState<string | undefined>(undefined)
  const openControlled = useControlled(rest.open, false)
  const [ownOpen, setOwnOpen] = useState(!!rest.defaultOpen)
  const open = openControlled ?? ownOpen
  const [highlighted, setHighlighted] = useState<IsoTime | null>(null)
  // The value as typing left it, before the next render: two edits in a row see the first.
  const current = useRef(value)
  current.current = value
  const emitted = useRef(value)
  // The app's time when a change was last told, and a count of the changes told: an app that
  // keeps its own time is seen even when its time does not change.
  const askedFrom = useRef(value)
  const [told, setTold] = useState(0)
  const setOpen = (next: boolean) => {
    setOwnOpen(next)
    if (next !== open) onOpenChange?.(next)
  }
  const service = useMachine(
    popoverMachine,
    timeListMachineProps(id, rest, open && !!rest.list, setOpen, () =>
      typeof document === 'undefined' ? null : document.getElementById(`${id}-root`),
    ),
  )
  const api = connectTimeInput<HTMLAttributes<HTMLElement>>(
    {
      id,
      inputId,
      value,
      text,
      wrong,
      open,
      highlighted,
      options: rest,
      locale: rest.locale ?? texts.locale,
      texts,
      describedBy: field?.describedBy,
    },
    {
      setValue: (next) => {
        if (next === current.current) return
        askedFrom.current = current.current
        current.current = next
        emitted.current = next
        setOwn(next)
        setTold((count) => count + 1)
        onValueChange?.(next)
      },
      setText,
      setWrong,
      setOpen,
      setHighlighted,
    },
    service,
    normalizeProps,
  )
  const latest = useRef(api)
  latest.current = api
  // A time from the app, not from typing, or one it keeps over a change: the input shows it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `told` runs it for a change not taken.
  useEffect(() => {
    if (value === emitted.current) return
    const input = document.getElementById(inputId) as HTMLInputElement | null
    // A time being typed that the app keeps its own over: shown back when typing is over, as the
    // focus leaves or on Enter, which marks a part of a time.
    const typing =
      !!input && input.ownerDocument.activeElement === input && !!input.value.trim() && !wrong
    if (value === askedFrom.current && emitted.current === null && typing) return
    emitted.current = value
    const shown = value ? latest.current.format(value) : ''
    if (input && input.value !== shown) input.value = shown
    input?.setCustomValidity('')
    setText(shown)
    setWrong(false)
  }, [value, inputId, told, wrong])
  // The keys start on the value's time, or the next one after it, in view.
  useEffect(() => {
    setHighlighted(open ? firstHighlighted(latest.current.times, current.current) : null)
  }, [open])
  useEffect(() => {
    if (open) revealTime(id, highlighted)
  }, [open, highlighted, id])
  // A form reset brings the first time back.
  const first = useRef(rest.defaultValue)
  useEffect(() => {
    const input = document.getElementById(inputId) as HTMLInputElement | null
    const form = input?.form
    if (!form) return
    const reset = () =>
      setTimeout(() => {
        const back = toIsoTime(first.current, seconds) ?? null
        latest.current.setValue(back)
      })
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [inputId, seconds])
  return madeIn(api, field, options)
}

const TimeInputContext = /* @__PURE__ */ createContext<UseTimeInputReturn | null>(null)

function useTimeInputContext(part: string): UseTimeInputReturn {
  const context = useContext(TimeInputContext)
  if (!context) throw missingRoot(part, 'TimeInputRoot')
  return context
}

const rootKeys: Record<keyof UseTimeInputOptions, true> = {
  ...timeInputOptionKeys,
  onValueChange: true,
  onOpenChange: true,
}

export type TimeInputRootProps = PartProps<
  'div',
  UseTimeInputOptions & GivenApi<UseTimeInputReturn>
>

/** Holds the state. Renders a `<div>` around the parts, and the hidden input of a form. */
export const TimeInputRoot: PartComponent<
  'div',
  UseTimeInputOptions & GivenApi<UseTimeInputReturn>
> = /* @__PURE__ */ definePart<'div', UseTimeInputOptions & GivenApi<UseTimeInputReturn>>(
  'TimeInputRoot',
  (props, ref) => {
    const { api: given, children, ...own } = props
    const [options, rest] = splitProps<UseTimeInputOptions>(own, rootKeys)
    const api = useGiven('TimeInputRoot', given, useTimeInput, options)
    return (
      <TimeInputContext.Provider value={api}>
        {renderPart(
          'div',
          rest,
          { ...api.getRootProps() },
          ref,
          <>
            {children as ReactNode}
            {options.name ? <input {...(api.getHiddenInputProps() as object)} /> : null}
          </>,
        )}
      </TimeInputContext.Provider>
    )
  },
)

export type TimeInputControlProps = PartProps<'div'>

/** Around the input and its buttons; the list stands by it. */
export const TimeInputControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'TimeInputControl',
  (props, ref) =>
    renderPart('div', props, { ...useTimeInputContext('TimeInputControl').getControlProps() }, ref),
)

export type TimeInputInputProps = PartProps<'input'>

/** The input. Its text keeps the shape of a time while it is typed. */
export const TimeInputInput: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'TimeInputInput',
  (props, ref) =>
    renderPart('input', props, { ...useTimeInputContext('TimeInputInput').getInputProps() }, ref),
)

export type TimeInputTriggerProps = PartProps<'button'>

/** Opens the list. Only with `list`. Empty, the kit draws a clock. */
export const TimeInputTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'TimeInputTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useTimeInputContext('TimeInputTrigger').getTriggerProps() },
      ref,
    ),
)

export type TimeInputClearTriggerProps = PartProps<'button'>

/** Empties the time. Only with `clearable`, while there is something to empty. */
export const TimeInputClearTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'TimeInputClearTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useTimeInputContext('TimeInputClearTrigger').getClearTriggerProps() },
      ref,
    ),
)

export type TimeInputContentProps = PartProps<'div', PopupContentOptions>

/** The list. On the page only while it is open. Without children it shows every time. */
export const TimeInputContent: PartComponent<'div', PopupContentOptions> =
  /* @__PURE__ */ definePart<'div', PopupContentOptions>('TimeInputContent', (props, ref) => {
    const api = useTimeInputContext('TimeInputContent')
    return usePopup(api.open, props, ref, api.getPositionerProps, api.getContentProps, () =>
      api.times.map((time) => <TimeInputItem key={time} time={time} />),
    )
  })

export interface TimeInputItemOptions {
  /** The time it stands for, as `14:30`. */
  time: IsoTime
}

export type TimeInputItemProps = PartProps<'div', TimeInputItemOptions>

/** A time of the list. Without children it shows the time in the shape of the input. */
export const TimeInputItem: PartComponent<'div', TimeInputItemOptions> = /* @__PURE__ */ definePart<
  'div',
  TimeInputItemOptions
>('TimeInputItem', ({ time, ...props }, ref) => {
  const api = useTimeInputContext('TimeInputItem')
  return renderPart(
    'div',
    props,
    { ...api.getItemProps(time as IsoTime) },
    ref,
    api.format(time as IsoTime),
  )
})

export type TimeInputProps = PartProps<'input', UseTimeInputOptions & GivenApi<UseTimeInputReturn>>

const simpleKeys: Record<keyof UseTimeInputOptions | 'api', true> = { ...rootKeys, api: true }

/**
 * A whole time input in one element, written as its input: every other attribute goes to the
 * `<input>`. Its name comes from a `Field`; outside one, give it an `aria-label`.
 *
 * @example
 * ```tsx
 * <Field label="Start">
 *   <TimeInput name="start" step={15} list />
 * </Field>
 * ```
 */
export const TimeInput: PartComponent<'input', UseTimeInputOptions & GivenApi<UseTimeInputReturn>> =
  /* @__PURE__ */ definePart<'input', UseTimeInputOptions & GivenApi<UseTimeInputReturn>>(
    'TimeInput',
    (props, ref) => {
      const [options, input] = splitProps<UseTimeInputOptions & GivenApi<UseTimeInputReturn>>(
        props,
        simpleKeys,
      )
      return (
        <TimeInputRoot {...options}>
          <TimeInputControl>
            <TimeInputInput {...(input as TimeInputInputProps)} ref={ref as never} />
            <TimeInputClearTrigger />
            <TimeInputTrigger />
          </TimeInputControl>
          <TimeInputContent />
        </TimeInputRoot>
      )
    },
  )
