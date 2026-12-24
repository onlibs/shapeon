/**
 * Choose a day, or a range of days, by typing it or from a calendar.
 *
 * @packageDocumentation
 */

import {
  connectDatePicker,
  type DatePickerApi,
  type DatePickerBaseOptions,
  type DatePickerOptions,
  type DateRange,
  type DateRangePickerOptions,
  dateMoment,
  datePickerDays,
  datePickerMachine,
  datePickerMachineProps,
  datePickerOptionKeys,
  datePickerTexts,
  dateRangePickerOptionKeys,
  type GroupReset,
  type IsoDate,
  inField,
  missingRoot,
  restoreDateText,
  splitFocusAttrs,
  splitProps,
  toCalendarDate,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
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
import { type PopupContentOptions, type PortalTarget, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'

export type {
  DatePickerApi,
  DatePickerOptions,
  DateRange,
  DateRangePickerOptions,
  IsoDate,
  PortalTarget,
}

export interface UseDatePickerOptions extends DatePickerOptions {
  /** Called with the chosen day as `2026-12-18`, or `null` when the input is emptied. */
  onValueChange?: ((value: IsoDate | null) => void) | undefined
  /** Called when the calendar opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

export interface UseDateRangePickerOptions extends DateRangePickerOptions {
  /** Called with the chosen range once both of its days are there, or `null` when it is emptied. */
  onValueChange?: ((value: DateRange | null) => void) | undefined
  /** Called when the calendar opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a date picker, for your own markup. */
export type UseDatePickerReturn = DatePickerApi<HTMLAttributes<HTMLElement>, IsoDate>

/** State and attributes of a date range picker, for your own markup. */
export type UseDateRangePickerReturn = DatePickerApi<HTMLAttributes<HTMLElement>, DateRange>

/** Either picker, for the parts, which work in both. */
type Picker = DatePickerApi<HTMLAttributes<HTMLElement>>

type Value = IsoDate | DateRange | null

const same = (a: Value, b: Value) =>
  a === b ||
  (a !== null &&
    b !== null &&
    typeof a === 'object' &&
    typeof b === 'object' &&
    a.start === b.start &&
    a.end === b.end)

/** The value of a list of days: a day, a range once both of its days are there, or `null`. */
const valueOfDays = (range: boolean, days: readonly IsoDate[]): Value | undefined => {
  if (days.length === 0) return null
  if (!range) return days[0] ?? null
  const [start, end] = days
  return start && end ? { start, end } : undefined
}

interface EngineOptions extends DatePickerBaseOptions {
  /** A range only. */
  maxDays?: number | undefined
  value?: Value | undefined
  defaultValue?: Value | undefined
  onValueChange?: ((value: never) => void) | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
}

function useEngine(
  range: boolean,
  options: EngineOptions,
  names: readonly (string | undefined)[],
  labels?: readonly (string | undefined)[],
): Picker {
  const { onValueChange, onOpenChange, defaultValue, ...rest } = options
  const texts = useTexts()
  rest.locale ??= texts.locale
  const pickerTexts = datePickerTexts(texts, rest.locale)
  rest.open = useControlled(rest.open, false)
  const controlled = useControlled(rest.value, null)
  const [own, setOwn] = useState<Value>(() => defaultValue ?? null)
  const value = controlled === undefined ? own : controlled
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  // Half a range while the second day is being chosen: the engine holds it, the app does not.
  const [draft, setDraft] = useState<IsoDate[] | null>(null)
  // A change that the app refused: the text of the inputs goes back after the render.
  const [refused, setRefused] = useState(0)
  const field = useContext(FieldContext)?.api.control
  const control = inField(rest, field)
  const change = (next: Value) => {
    if (same(next, value)) return
    setOwn(next)
    ;(onValueChange as ((value: Value) => void) | undefined)?.(next)
    // Undone by the next render if the app keeps its value.
    setRefused(dateMoment())
  }
  const service = useMachine(
    datePickerMachine,
    datePickerMachineProps(
      useId(),
      range,
      control,
      draft ? draft.map(toCalendarDate).filter((day) => day !== undefined) : datePickerDays(value),
      {
        onDaysChange: (days) => {
          const next = valueOfDays(range, days)
          if (next === undefined) return setDraft(days)
          setDraft(null)
          change(next)
        },
        onOpenChange: (open) => {
          // Closed with half a range: the range stays as it was.
          if (!open) setDraft(null)
          onOpenChange?.(open)
        },
      },
      field,
      pickerTexts,
    ),
  )
  // Only after a change or a reset: on other renders the user may be typing.
  const latest = useRef(service)
  latest.current = service
  useEffect(() => {
    if (refused) restoreDateText(latest.current, refused)
  }, [refused])
  // A value from the app while half a range is chosen: the app's value wins.
  const appValue = JSON.stringify(value)
  const [seen, setSeen] = useState(appValue)
  if (seen !== appValue) {
    setSeen(appValue)
    if (draft) setDraft(null)
  }
  const api = connectDatePicker<HTMLAttributes<HTMLElement>>(
    service,
    normalizeProps,
    field,
    {
      names,
      days: (datePickerDays(value) ?? []).map(String),
      labels,
      format: rest.format,
      maxDays: rest.maxDays,
      isDateUnavailable: rest.isDateUnavailable,
    },
    pickerTexts,
  )
  const reset: GroupReset = {
    rootId: String(api.getRootProps().id),
    form: rest.form,
    onReset: () => {
      setDraft(null)
      change((defaultValue !== undefined ? defaultValue : first) ?? null)
      setRefused(dateMoment())
    },
  }
  const live = useRef(reset)
  useEffect(() => {
    live.current = reset
  })
  // The engine does not follow resets: the inputs and the value come back here.
  useEffect(() => trackGroupReset(() => live.current, { current: false }), [])
  return madeIn(api, field, options)
}

/** The date picker without components: spread the attributes on your own elements. */
export function useDatePicker(options: UseDatePickerOptions): UseDatePickerReturn {
  return useEngine(false, options as EngineOptions, [options.name]) as UseDatePickerReturn
}

/** The date range picker without components: spread the attributes on your own elements. */
export function useDateRangePicker(options: UseDateRangePickerOptions): UseDateRangePickerReturn {
  return useEngine(
    true,
    options as EngineOptions,
    [options.startName, options.endName],
    [options.startLabel, options.endLabel],
  ) as UseDateRangePickerReturn
}

const PickerContext = /* @__PURE__ */ createContext<Picker | null>(null)

function usePicker(part: string): Picker {
  const picker = useContext(PickerContext)
  if (!picker) throw missingRoot(part, 'DatePickerRoot')
  return picker
}

function renderRoot(picker: Picker, attrs: object, ref: never, children: ReactNode) {
  return (
    <PickerContext.Provider value={picker}>
      {renderPart(
        'div',
        attrs as never,
        { ...picker.getRootProps() },
        ref,
        <>
          {children}
          {picker.hiddenInputs.map((input) => (
            <input key={input.name} type="hidden" name={input.name} value={input.value} />
          ))}
        </>,
      )}
    </PickerContext.Provider>
  )
}

export type DatePickerRootProps = UseDatePickerOptions &
  GivenApi<UseDatePickerReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseDatePickerOptions | 'api'>

const rootKeys: Record<keyof UseDatePickerOptions, true> = {
  ...datePickerOptionKeys,
  onValueChange: true,
  onOpenChange: true,
}

/** Holds the state of one day. Renders a `<div>` with the hidden input that sends it. */
export const DatePickerRoot: PartComponent<
  'div',
  UseDatePickerOptions & GivenApi<UseDatePickerReturn>
> = /* @__PURE__ */ definePart('DatePickerRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseDatePickerOptions>(own, rootKeys)
  const { children, ...attrs } = rest as { children?: ReactNode }
  const picker = useGiven('DatePickerRoot', given, useDatePicker, options)
  return renderRoot(picker, attrs, ref as never, children)
}) as never

export type DateRangePickerRootProps = UseDateRangePickerOptions &
  GivenApi<UseDateRangePickerReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseDateRangePickerOptions | 'api'>

const rangeRootKeys: Record<keyof UseDateRangePickerOptions, true> = {
  ...dateRangePickerOptionKeys,
  onValueChange: true,
  onOpenChange: true,
}

/** Holds the state of a range. The parts of DatePicker work inside it. */
export const DateRangePickerRoot: PartComponent<
  'div',
  UseDateRangePickerOptions & GivenApi<UseDateRangePickerReturn>
> = /* @__PURE__ */ definePart('DateRangePickerRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseDateRangePickerOptions>(own, rangeRootKeys)
  const { children, ...attrs } = rest as { children?: ReactNode }
  const picker = useGiven('DateRangePickerRoot', given, useDateRangePicker, options)
  return renderRoot(picker, attrs, ref as never, children)
}) as never

export type DatePickerLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const DatePickerLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'DatePickerLabel',
  (props, ref) =>
    renderPart('label', props, { ...usePicker('DatePickerLabel').getLabelProps() }, ref),
)

export type DatePickerControlProps = PartProps<'div'>

/** Around the inputs and the buttons. The calendar lines up with it. */
export const DatePickerControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'DatePickerControl',
  (props, ref) =>
    renderPart('div', props, { ...usePicker('DatePickerControl').getControlProps() }, ref),
)

export interface DatePickerInputOptions {
  /** 1 for the input of the last day of a range. Default 0. */
  index?: number | undefined
}

export type DatePickerInputProps = PartProps<'input', DatePickerInputOptions>

/** The text of a day, in the format of `locale`. */
export const DatePickerInput: PartComponent<'input', DatePickerInputOptions> =
  /* @__PURE__ */ definePart<'input', DatePickerInputOptions>(
    'DatePickerInput',
    ({ index, ...props }, ref) =>
      renderPart(
        'input',
        props,
        { ...usePicker('DatePickerInput').getInputProps(index as number | undefined) },
        ref,
      ),
  )

export type DatePickerTriggerProps = PartProps<'button'>

/** The button that opens the calendar. Named for screen readers; draw an icon with CSS. */
export const DatePickerTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'DatePickerTrigger',
  (props, ref) =>
    renderPart('button', props, { ...usePicker('DatePickerTrigger').getTriggerProps() }, ref),
)

export type DatePickerClearTriggerProps = PartProps<'button'>

/** The button that empties the value. */
export const DatePickerClearTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'DatePickerClearTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...usePicker('DatePickerClearTrigger').getClearTriggerProps() },
      ref,
    ),
)

export type DatePickerContentOptions = PopupContentOptions

export type DatePickerContentProps = PartProps<'div', DatePickerContentOptions>

/** The popup. On the page only while it is open. Without children it shows the calendar. */
export const DatePickerContent: PartComponent<'div', DatePickerContentOptions> =
  /* @__PURE__ */ definePart<'div', DatePickerContentOptions>('DatePickerContent', (props, ref) => {
    const picker = usePicker('DatePickerContent')
    // Drawn in the browser only: "today" there is the day of the user, not of the server.
    const [mounted, setMounted] = useState(false)
    useEffect(() => setMounted(true), [])
    return usePopup(
      picker.open && mounted,
      props,
      ref,
      picker.getPositionerProps,
      picker.getContentProps,
      () => <DatePickerCalendar />,
    )
  })

type View = ReturnType<Picker['calendar']>

const ViewContext = /* @__PURE__ */ createContext<View | null>(null)

function useView(part: string): View {
  const view = useContext(ViewContext)
  if (!view) throw missingRoot(part, 'DatePickerCalendar')
  return view
}

function viewPart<Tag extends 'div' | 'button' | 'table'>(
  name: string,
  tag: Tag,
  own: (view: View) => object,
  fallback: (view: View) => ReactNode,
): PartComponent<Tag> {
  return definePart<Tag>(name, (props, ref) => {
    const view = useView(name)
    // Built only when it is drawn: children of the app replace it.
    const drawn = props.children === undefined ? fallback(view) : undefined
    return renderPart(tag, props as never, { ...own(view) }, ref, drawn)
  })
}

export type DatePickerPrevTriggerProps = PartProps<'button'>

/** The button to the month, year or decade before. Named for screen readers; `‹` without children. */
export const DatePickerPrevTrigger: PartComponent<'button'> = /* @__PURE__ */ viewPart(
  'DatePickerPrevTrigger',
  'button',
  (view) => view.getPrevProps(),
  () => '‹',
)

export type DatePickerNextTriggerProps = PartProps<'button'>

/** The button to the month, year or decade after. Named for screen readers; `›` without children. */
export const DatePickerNextTrigger: PartComponent<'button'> = /* @__PURE__ */ viewPart(
  'DatePickerNextTrigger',
  'button',
  (view) => view.getNextProps(),
  () => '›',
)

export type DatePickerViewTriggerProps = PartProps<'button'>

/** The title of the calendar (`December 2026`), a button to the months, then to the years. */
export const DatePickerViewTrigger: PartComponent<'button'> = /* @__PURE__ */ viewPart(
  'DatePickerViewTrigger',
  'button',
  (view) => view.getViewTriggerProps(),
  (view) => view.title,
)

export type DatePickerViewControlProps = PartProps<'div'>

/**
 * The header of the calendar. Without children: `DatePickerPrevTrigger`, `DatePickerViewTrigger`,
 * `DatePickerNextTrigger`.
 */
export const DatePickerViewControl: PartComponent<'div'> = /* @__PURE__ */ viewPart(
  'DatePickerViewControl',
  'div',
  (view) => view.getControlProps(),
  () => (
    <>
      <DatePickerPrevTrigger />
      <DatePickerViewTrigger />
      <DatePickerNextTrigger />
    </>
  ),
)

export type DatePickerTableProps = PartProps<'table'>

/** The days, months or years of the calendar, in rows. */
export const DatePickerTable: PartComponent<'table'> = /* @__PURE__ */ viewPart(
  'DatePickerTable',
  'table',
  (view) => view.getTableProps(),
  (view) => (
    <>
      {view.head.length > 0 && (
        <thead {...view.getHeadProps()}>
          <tr {...view.getHeadRowProps()}>
            {view.head.map((day) => (
              <th key={day.key} {...day.getProps()}>
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody {...view.getBodyProps()}>
        {view.rows.map((row) => (
          <tr key={row.key} {...row.getProps()}>
            {row.cells.map((cell) => (
              <td key={cell.key} {...cell.getProps()}>
                <div {...cell.getTriggerProps()}>{cell.label}</div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </>
  ),
)

export type DatePickerCalendarProps = PartProps<'div'>

/**
 * The calendar: the days of a month, or the months of a year, or the years of a decade. Without
 * children: `DatePickerViewControl` and `DatePickerTable`.
 */
export const DatePickerCalendar: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'DatePickerCalendar',
  (props, ref) => {
    const view = usePicker('DatePickerCalendar').calendar()
    return (
      <ViewContext.Provider value={view}>
        {renderPart(
          'div',
          props,
          { ...view.getViewProps() },
          ref,
          <>
            <DatePickerViewControl />
            <DatePickerTable />
          </>,
        )}
      </ViewContext.Provider>
    )
  },
)

interface SimpleTexts {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
  /** What the button to the month before shows, such as an icon: `‹` when left out, nothing with `null`. */
  prevTrigger?: ReactNode
  /** What the button to the month after shows, such as an icon: `›` when left out, nothing with `null`. */
  nextTrigger?: ReactNode
}

/** The calendar of the simple forms, with their own buttons. */
function SimpleContent({ prevTrigger, nextTrigger }: SimpleTexts): ReactNode {
  return (
    <DatePickerContent>
      <DatePickerCalendar>
        <DatePickerViewControl>
          <DatePickerPrevTrigger>{prevTrigger}</DatePickerPrevTrigger>
          <DatePickerViewTrigger />
          <DatePickerNextTrigger>{nextTrigger}</DatePickerNextTrigger>
        </DatePickerViewControl>
        <DatePickerTable />
      </DatePickerCalendar>
    </DatePickerContent>
  )
}

/** What the simple forms add to the root's options. */
interface SimpleOptions extends SimpleTexts {
  /** Shows a button that empties the value, while there is one. Its name is `clearLabel`. */
  clearable?: boolean | undefined
}

export type DatePickerProps = DatePickerRootProps & SimpleOptions

/**
 * A whole date picker in one element: a label, an input, a button and the calendar. ARIA
 * attributes, `tabIndex`, `autoFocus` and focus handlers go to the input.
 *
 * @example
 * ```tsx
 * <DatePicker label="Delivery" name="delivery" value={day} onValueChange={setDay} />
 * ```
 */
export function DatePicker({
  label,
  prevTrigger,
  nextTrigger,
  clearable,
  ...root
}: DatePickerProps): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  return (
    <DatePickerRoot {...(rest as DatePickerRootProps)}>
      {isShown(label) && <DatePickerLabel>{label}</DatePickerLabel>}
      <DatePickerControl>
        <DatePickerInput {...focus} />
        {clearable && <DatePickerClearTrigger />}
        <DatePickerTrigger />
      </DatePickerControl>
      <SimpleContent prevTrigger={prevTrigger} nextTrigger={nextTrigger} />
    </DatePickerRoot>
  )
}

export type DateRangePickerProps = DateRangePickerRootProps &
  SimpleOptions & {
    /** What stands between the two inputs: `–` when left out. Not read aloud. */
    separator?: ReactNode
  }

/**
 * A whole date range picker in one element: a label, two inputs, a button and the calendar.
 * ARIA attributes, `tabIndex`, `autoFocus` and focus handlers go to the first input.
 *
 * @example
 * ```tsx
 * <DateRangePicker label="Stay" startName="from" endName="to" value={stay} onValueChange={setStay} />
 * ```
 */
export function DateRangePicker({
  label,
  prevTrigger,
  nextTrigger,
  separator,
  clearable,
  ...root
}: DateRangePickerProps): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  return (
    <DateRangePickerRoot {...(rest as DateRangePickerRootProps)}>
      {isShown(label) && <DatePickerLabel>{label}</DatePickerLabel>}
      <DatePickerControl>
        <DatePickerInput {...focus} index={0} />
        <span aria-hidden="true" data-shapeon="date-picker-separator">
          {separator === undefined ? '–' : separator}
        </span>
        <DatePickerInput index={1} />
        {clearable && <DatePickerClearTrigger />}
        <DatePickerTrigger />
      </DatePickerControl>
      <SimpleContent prevTrigger={prevTrigger} nextTrigger={nextTrigger} />
    </DateRangePickerRoot>
  )
}
