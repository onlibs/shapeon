import { CalendarDate, type DateValue, parseDate } from '@internationalized/date'
import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/date-picker'
import {
  type Attrs,
  type Defined,
  deprecated,
  joinIds,
  keysOf,
  type Normalize,
  partsOf,
  plain,
  warn,
} from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'
import { keepOpenForToasts } from './outside'
import { type Placement, positionerStyle } from './popup'
import { type CalendarView, en, type Texts, weekStartOf } from './texts'

declare const process: { env: { NODE_ENV?: string } }

/** A day as ISO 8601 text: `2026-12-18`. No time and no time zone: the same day everywhere. */
export type IsoDate = string

/** A range of days. `start` is never after `end`. */
export interface DateRange {
  start: IsoDate
  end: IsoDate
}

export interface DatePickerBaseOptions extends Omit<ControlOptions, 'name'> {
  /** Whether the calendar is open. Set it together with `onOpenChange` to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /** The first day that can be chosen, as `2026-01-31`. */
  min?: IsoDate | undefined
  /** The last day that can be chosen, as `2026-12-31`. */
  max?: IsoDate | undefined
  /** Days that cannot be chosen, such as holidays: gets each day as `2026-12-18`. */
  isDateUnavailable?: ((date: IsoDate) => boolean) | undefined
  /**
   * The language of the text in the input and the calendar, as for `Intl.DateTimeFormat`.
   * Default: the provider's, else `en-US`. Not the browser's: the server and the browser write the same.
   */
  locale?: string | undefined
  /** The first day of a week: 0 for Sunday, 1 for Monday. Default: from `locale`, Monday in `uz` and `ru`. */
  startOfWeek?: number | undefined
  /** Closes the calendar once a day (or a range) is chosen. Default true. */
  closeOnSelect?: boolean | undefined
  /** Shown while the input is empty. Default: the shape of a date in `locale`, `mm/dd/yyyy`. */
  placeholder?: string | undefined
  /** Default `bottom-start`. */
  placement?: Placement | undefined
  /** Space between the input and the calendar, in pixels. Default 8. */
  offset?: number | undefined
  /** The name of the button that opens the calendar. Default: the provider's texts, else `Open calendar`. */
  triggerLabel?: string | undefined
  /** One name of the button to the month, year or decade before. Default: the provider's texts, by view. */
  prevLabel?: string | undefined
  /** One name of the button to the month, year or decade after. Default: the provider's texts, by view. */
  nextLabel?: string | undefined
  /** The name of the button that empties the value. Default: the provider's texts, else `Clear`. */
  clearLabel?: string | undefined
}

export interface DatePickerOptions extends DatePickerBaseOptions {
  /** The chosen day, `null` for none. Set it together with the change handler to control it. */
  value?: IsoDate | null | undefined
  /** Chosen at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: IsoDate | null | undefined
  /** Sends the day with the form under this name, as `2026-12-18`. Nothing while there is none. */
  name?: string | undefined
}

export interface DateRangePickerOptions extends DatePickerBaseOptions {
  /** The chosen range, `null` for none. Set it together with the change handler to control it. */
  value?: DateRange | null | undefined
  /** Chosen at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: DateRange | null | undefined
  /** Sends the first day with the form under this name. */
  startName?: string | undefined
  /** Sends the last day with the form under this name. */
  endName?: string | undefined
  /** The name of the input of the first day. Default: the provider's texts, else `Start date`. */
  startLabel?: string | undefined
  /** The name of the input of the last day. Default: the provider's texts, else `End date`. */
  endLabel?: string | undefined
}

const baseKeys = {
  ...controlOptionKeys,
  open: true,
  defaultOpen: true,
  min: true,
  max: true,
  isDateUnavailable: true,
  locale: true,
  startOfWeek: true,
  closeOnSelect: true,
  placeholder: true,
  placement: true,
  offset: true,
  triggerLabel: true,
  prevLabel: true,
  nextLabel: true,
  clearLabel: true,
} as const

export const datePickerOptionKeys: Record<keyof DatePickerOptions, true> =
  /* @__PURE__ */ keysOf<DatePickerOptions>(() => ({
    ...baseKeys,
    value: true,
    defaultValue: true,
    name: true,
  }))

export const dateRangePickerOptionKeys: Record<keyof DateRangePickerOptions, true> =
  /* @__PURE__ */ keysOf<DateRangePickerOptions>(() => {
    const { name: _name, ...keys } = baseKeys as typeof baseKeys & { name?: true }
    return {
      ...keys,
      value: true,
      defaultValue: true,
      startName: true,
      endName: true,
      startLabel: true,
      endLabel: true,
    }
  })

const isoShape = /^\d{4}-\d{2}-\d{2}$/

/** A day from ISO text; `undefined` for anything that is not one (a Vue prop can be anything). */
export function toCalendarDate(value: unknown): CalendarDate | undefined {
  if (typeof value !== 'string' || !isoShape.test(value)) return undefined
  try {
    const date = parseDate(value)
    // `parseDate` takes 2026-02-31 as March 3; the text must name a real day.
    return date.toString() === value ? date : undefined
  } catch {
    return undefined
  }
}

/** The ISO text of a day; the time of a date with one is left out. */
export const toIsoDate = (date: DateValue): IsoDate =>
  new CalendarDate(date.year, date.month, date.day).toString()

const formatters = /* @__PURE__ */ new Map<string, Intl.DateTimeFormat>()

/** The Gregorian calendar with Latin digits, in the order and with the signs of `locale`. */
function formatterOf(locale: string): Intl.DateTimeFormat {
  let formatter = formatters.get(locale)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      calendar: 'gregory',
      numberingSystem: 'latn',
      timeZone: 'UTC',
      // Not in the types of ES2019, which this package is built against.
    } as Intl.DateTimeFormatOptions)
    formatters.set(locale, formatter)
  }
  return formatter
}

const utc = (day: IsoDate) => {
  const [year, month, date] = day.split('-').map(Number)
  const at = new Date(Date.UTC(2000, (month ?? 1) - 1, date ?? 1))
  at.setUTCFullYear(year ?? 2000)
  return at
}

type ShapePart = { type: 'day' | 'month' | 'year' | 'literal'; value: string }

/**
 * The shape of a day: from `format` (`dd.mm.yyyy`) when there is one, else from `locale`, as the
 * browser writes it.
 */
function shapeOf(locale: string, format: string | undefined): ShapePart[] {
  if (format)
    return format
      .split(/(dd|mm|yyyy)/)
      .filter(Boolean)
      .map((piece) =>
        piece === 'dd'
          ? { type: 'day', value: piece }
          : piece === 'mm'
            ? { type: 'month', value: piece }
            : piece === 'yyyy'
              ? { type: 'year', value: piece }
              : { type: 'literal', value: piece },
      )
  return formatterOf(locale)
    .formatToParts(utc('2026-12-18'))
    .map((part) =>
      part.type === 'day' || part.type === 'month' || part.type === 'year'
        ? { type: part.type, value: part.value }
        : { type: 'literal', value: part.value },
    )
}

/** The shape of a day in letters: `mm/dd/yyyy`, `kk.oo.yyyy` in Uzbek. */
function placeholderOf(
  locale: string,
  format: string | undefined,
  letters: Texts['datePicker']['placeholder'],
): string {
  return shapeOf(locale, format)
    .map((part) => (part.type === 'literal' ? part.value : letters[part.type]))
    .join('')
}

/**
 * The text of a day: `12/18/2026` in en-US, `18.12.2026` in de-DE, or in the shape of `format`
 * (`dd.mm.yyyy`) when it is given.
 */
export function formatIsoDate(day: IsoDate, locale: string, format?: string): string {
  if (!format) return formatterOf(locale).format(utc(day))
  const [year = '', month = '', date = ''] = day.split('-')
  return shapeOf(locale, format)
    .map((part) =>
      part.type === 'day'
        ? date
        : part.type === 'month'
          ? month
          : part.type === 'year'
            ? year
            : part.value,
    )
    .join('')
}

/**
 * The day that typed text names, read strictly: the day, month and year in the order of
 * `format`, or of `locale`, with a year of four digits, or ISO text. A day that does not exist
 * (`02/31/2026`), a part of a date (`12/18`) or any other text is no day. No guessing, no clock,
 * no time zone.
 */
export function parseTypedDate(text: string, locale: string, format?: string): IsoDate | undefined {
  const typed = text.trim()
  if (isoShape.test(typed)) return toCalendarDate(typed) ? typed : undefined
  if (/[^\d\s./-]/.test(typed)) return undefined
  const numbers = typed.match(/\d+/g)
  if (!numbers || numbers.length !== 3) return undefined
  const order = shapeOf(locale, format)
    .map((part) => part.type)
    .filter((type) => type !== 'literal')
  const parts: Record<string, string> = {}
  order.forEach((type, index) => {
    parts[type] = numbers[index] ?? ''
  })
  const { year = '', month = '', day = '' } = parts
  if (year.length !== 4 || month.length > 2 || day.length > 2) return undefined
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  return toCalendarDate(iso) ? iso : undefined
}

/**
 * The words of a date picker in `locale`: the calendar's own words only when they are of the
 * same language, so that `locale="de"` inside Uzbek texts still gets German from the browser.
 *
 * @internal
 */
export function datePickerTexts(texts: Texts, locale: string | undefined): Texts['datePicker'] {
  const { words } = texts.datePicker
  const language = (tag: string) => tag.split('-')[0]?.toLowerCase()
  if (!words || language(locale ?? texts.locale) === language(words.language))
    return texts.datePicker
  // Another language: its dates come from the browser, with the letters of its shape in English.
  return { ...texts.datePicker, words: undefined, placeholder: en.datePicker.placeholder }
}

/** What may be typed in a date: digits and the signs between them. */
const typedSigns = /^[\d\s./-]*$/

interface TypedEvent {
  data?: string | null
  nativeEvent?: { data?: string | null }
  currentTarget: { value: string }
  preventDefault(): void
}

/** The weekday of a day, from Sunday as 0. */
const weekdayOf = (year: number, month: number, day: number) => {
  const at = new Date(Date.UTC(2000, month - 1, day))
  at.setUTCFullYear(year)
  return at.getUTCDay()
}

/** Days in the engine's terms: one for a single date, two for a range, none for nothing. */
export function datePickerDays(
  value: IsoDate | DateRange | null | undefined,
): CalendarDate[] | undefined {
  if (value === undefined) return undefined
  if (value === null) return []
  if (typeof value === 'string') {
    const day = toCalendarDate(value)
    return day ? [day] : []
  }
  const start = toCalendarDate(value.start)
  const end = toCalendarDate(value.end)
  return start && end ? (start.compare(end) <= 0 ? [start, end] : [end, start]) : []
}

/** What the engine knows of one day of the calendar. */
interface DayCell {
  value: { year: number; month: number; day: number }
  valueText: string
  selected: boolean
  unavailable: boolean
  inRange: boolean
  firstInRange: boolean
  lastInRange: boolean
}

/** Told about every change. `days` are ISO texts: one, two for a range, or none. */
export interface DatePickerHandlers {
  onDaysChange(days: IsoDate[]): void
  onOpenChange(open: boolean): void
}

export const datePickerMachine: Machine = machine as Machine

/** The time zone of the browser, for "today"; on the server it is not drawn. */
const localZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return 'UTC'
  }
}

/** Options for the engine. The names of the engine stay in this file. */
export function datePickerMachineProps(
  id: string,
  range: boolean,
  options: DatePickerBaseOptions,
  days: CalendarDate[] | undefined,
  handlers: DatePickerHandlers,
  field: FieldControl | undefined,
  texts: Texts['datePicker'] = en.datePicker,
): Defined<EngineProps> {
  const {
    id: ownId,
    min,
    max,
    isDateUnavailable,
    placement,
    offset,
    open,
    defaultOpen,
    // The hidden inputs send the days; the text of the inputs stays out of the form.
    name: _name,
    startName: _start,
    endName: _end,
    startLabel: _startLabel,
    endLabel: _endLabel,
    triggerLabel,
    prevLabel,
    nextLabel,
    clearLabel,
    ...rest
  } = options as DatePickerBaseOptions & Partial<DateRangePickerOptions> & { name?: string }
  const locale = rest.locale ?? 'en-US'
  const { words } = texts
  if (process.env.NODE_ENV !== 'production')
    for (const [key, day] of [
      ['min', min],
      ['max', max],
    ] as const)
      if (day !== undefined && !toCalendarDate(day))
        warn(`DatePicker: \`${key}\` must be a day as 2026-12-31, not ${JSON.stringify(day)}.`)
  return {
    ...rest,
    id,
    open,
    defaultOpen,
    selectionMode: range ? 'range' : 'single',
    // A label points at the first input.
    ids: {
      ...(ownId !== undefined && { input: (index: number) => (index ? `${ownId}-end` : ownId) }),
      ...(field && {
        label: () => field.labelId,
        input: (index: number) => (index ? `${field.controlId}-end` : field.controlId),
      }),
    },
    value: days,
    locale,
    timeZone: localZone(),
    // Read and written the same way as the inputs: strictly, in the Gregorian calendar.
    format: (date: DateValue) => formatIsoDate(toIsoDate(date), locale, words?.format),
    parse: (text: string) => toCalendarDate(parseTypedDate(text, locale, words?.format)),
    startOfWeek: rest.startOfWeek ?? weekStartOf(locale),
    // The shape of the text that the input writes and reads, not the engine's own.
    placeholder: rest.placeholder ?? placeholderOf(locale, words?.format, texts.placeholder),
    translations: {
      trigger: (open: boolean) => triggerLabel ?? texts.trigger(open),
      prevTrigger: (view: CalendarView) => prevLabel ?? texts.prev(view),
      nextTrigger: (view: CalendarView) => nextLabel ?? texts.next(view),
      viewTrigger: (view: CalendarView, next?: CalendarView) => texts.view(next ?? view),
      dayCell: (day: DayCell) =>
        texts.day({
          date: words
            ? words.date(
                day.value.day,
                day.value.month,
                day.value.year,
                weekdayOf(day.value.year, day.value.month, day.value.day),
              )
            : day.valueText,
          selected: day.selected,
          unavailable: day.unavailable,
          inRange: day.inRange,
          rangeStart: day.firstInRange,
          rangeEnd: day.lastInRange,
        }),
      content: texts.calendar,
      clearTrigger: clearLabel ?? texts.clear,
      placeholder: () => texts.placeholder,
    },
    min: toCalendarDate(min),
    max: toCalendarDate(max),
    isDateUnavailable:
      isDateUnavailable && ((date: DateValue) => isDateUnavailable(toIsoDate(date))),
    positioning: { placement: placement ?? 'bottom-start', gutter: offset ?? 8 },
    onValueChange: (details: { value: DateValue[] }) =>
      handlers.onDaysChange(details.value.map(toIsoDate)),
    onOpenChange: (details: { open: boolean }) => handlers.onOpenChange(details.open),
    onInteractOutside: keepOpenForToasts,
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as unknown as Defined<EngineProps>
}

/** One cell of a calendar table: a day, a month or a year. */
export interface DatePickerCell<Props = Attrs> {
  key: string
  /** What the cell shows: `18`, `Dec`, `2026`. */
  label: string
  getProps(): Props
  getTriggerProps(): Props
}

/** One view of the calendar, as data: render it with the markup of any framework. */
export interface DatePickerView<Props = Attrs> {
  view: 'day' | 'month' | 'year'
  getViewProps(): Props
  getControlProps(): Props
  getPrevProps(): Props
  getNextProps(): Props
  getViewTriggerProps(): Props
  /** The heading: `December 2026`, `2026`, `2020 – 2029`. */
  title: string
  getTableProps(): Props
  getHeadProps(): Props
  getHeadRowProps(): Props
  /** The names of the week days, for the day view; empty for the others. */
  head: { key: string; label: string; getProps(): Props }[]
  getBodyProps(): Props
  rows: { key: string; getProps(): Props; cells: DatePickerCell<Props>[] }[]
}

export interface DatePickerApi<
  Props = Attrs,
  Value extends IsoDate | DateRange = IsoDate | DateRange,
> {
  /** Whether the calendar is open. */
  open: boolean
  /** Opens or closes the calendar. */
  setOpen(open: boolean): void
  /** The value, as the change handler gets it: a day, a whole range, or `null`. */
  value: Value | null
  /** Chooses a day or a range, as the calendar would: the change handler is called. */
  setValue(value: Value | null): void
  /** Empties the value: the change handler is called with `null`. */
  clear(): void
  /** Moves the focus to the (first) input. */
  focus(): void
  /** Shows the month before (or the year, or the decade, in those views). */
  goToPrev(): void
  /** Shows the month after (or the year, or the decade). */
  goToNext(): void
  /** Whether there is a month (year, decade) before to show, within `min`: as the button has it. */
  canGoPrev: boolean
  /** Whether there is a month (year, decade) after to show, within `max`: as the button has it. */
  canGoNext: boolean
  /**
   * Old: the days as ISO text, one, two for a range, or none. Goes in 0.3.
   * @deprecated Use `value`.
   */
  days: IsoDate[]
  /**
   * Old name of `setValue`, with a list of days. Goes in 0.3.
   * @deprecated Use `setValue`.
   */
  setDays(days: readonly IsoDate[]): void
  getRootProps(): Props
  getLabelProps(): Props
  getControlProps(): Props
  /** `index` 1 is the input of the last day of a range. */
  getInputProps(index?: number): Props
  getTriggerProps(): Props
  getClearTriggerProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  /** The calendar as it is now: the day, month or year view. */
  calendar(): DatePickerView<Props>
  /** Hidden inputs that send the days with a form. Render them inside the root. */
  hiddenInputs: { name: string; value: IsoDate }[]
}

interface TextEvent {
  currentTarget: { value: string }
  key?: string
  defaultPrevented?: boolean
  isComposing?: boolean
  nativeEvent?: { isComposing?: boolean }
}

/** What the adapter knows beyond the engine: the form's names and the app's value. */
export interface DatePickerForm {
  /** The names to send the days under: one, or two for a range. */
  names: readonly (string | undefined)[]
  /** The app's days: while half a range is chosen, the form still sends these. */
  days: readonly IsoDate[]
  /** The names of the two inputs of a range. */
  labels?: readonly (string | undefined)[] | undefined
}

export function connectDatePicker<Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
  form: DatePickerForm,
  texts: Texts['datePicker'] = en.datePicker,
): DatePickerApi<Props> {
  const api = connect(service, plain)
  const { words } = texts
  const part = partsOf<Props>('date-picker', normalize)
  const days = api.value.map(toIsoDate)
  const range = api.selectionMode === 'range'
  const complete = range ? days.length === 2 : days.length === 1
  const set = (next: readonly IsoDate[]) =>
    api.setValue(next.map(toCalendarDate).filter((day): day is CalendarDate => day !== undefined))

  /** The input of a day: 0 for a single date or the start of a range, 1 for its end. */
  const inputOf = (index: number) =>
    service.scope.getById<HTMLInputElement>(
      service.prop('ids')?.input?.(index) ?? `datepicker:${service.prop('id')}:input:${index}`,
    )

  /** The day that a text names: ISO text, `''` for an empty text, `undefined` for neither. */
  const dayOf = (text: string): IsoDate | '' | undefined => {
    if (text.trim() === '') return ''
    const parsed = parseTypedDate(text, service.prop('locale'), texts.words?.format)
    if (!parsed) return undefined
    // Into the range first: the engine counts a day outside it as unavailable.
    const min = service.prop('min')
    const max = service.prop('max')
    let day = parsed
    if (min && day < toIsoDate(min)) day = toIsoDate(min)
    if (max && day > toIsoDate(max)) day = toIsoDate(max)
    const date = toCalendarDate(day)
    return date && !api.isUnavailable(date) ? day : undefined
  }

  /**
   * The text of an input, read when typing is over. A day is chosen; an empty input clears the
   * value; anything else goes back to the text of the value, where the engine would choose the
   * focused day (today) instead. A range waits until both of its inputs name a day.
   */
  const commit = (index: number, input: { value: string }) => {
    const day = dayOf(input.value)
    const restore = () => {
      input.value = complete ? (api.valueAsString[index] ?? '') : ''
    }
    if (day === undefined) return restore()
    if (day === '') {
      if (days.length > 0) set([])
      return
    }
    if (!range) {
      if (day !== days[0]) set([day])
      else restore()
      return
    }
    const other = dayOf(inputOf(1 - index)?.value ?? '')
    if (!other) return
    const next = (index === 0 ? [day, other] : [other, day]).sort()
    if (next[0] !== days[0] || next[1] !== days[1]) set(next)
    else restore()
  }

  const cell = (
    key: string,
    label: string,
    props: () => Attrs,
    trigger: () => Attrs,
  ): DatePickerCell<Props> => ({
    key,
    label,
    getProps: () => part('table-cell', props()),
    getTriggerProps: () => part('table-cell-trigger', trigger()),
  })

  const calendar = (): DatePickerView<Props> => {
    const view = api.view as 'day' | 'month' | 'year'
    const at = { view }
    const common = {
      view,
      getViewProps: () => part('view', api.getViewProps(at)),
      getControlProps: () => part('view-control', api.getViewControlProps(at)),
      getPrevProps: () => part('prev-trigger', api.getPrevTriggerProps(at)),
      getNextProps: () => part('next-trigger', api.getNextTriggerProps(at)),
      getViewTriggerProps: () => part('view-trigger', api.getViewTriggerProps(at)),
      getTableProps: () => part('table', api.getTableProps(at)),
      getHeadProps: () => part('table-head', api.getTableHeadProps(at)),
      getHeadRowProps: () => part('table-row', api.getTableRowProps(at)),
      getBodyProps: () => part('table-body', api.getTableBodyProps(at)),
    }
    if (view === 'day') {
      return {
        ...common,
        title: words
          ? words.title(api.visibleRange.start.month, api.visibleRange.start.year)
          : api.visibleRangeText.start,
        head: api.weekDays.map((day, index) => {
          const weekday = (Number(service.prop('startOfWeek') ?? 0) + index) % 7
          return {
            key: String(index),
            label: words ? (words.weekdaysShort[weekday] ?? day.narrow) : day.narrow,
            getProps: () =>
              part('table-header', {
                ...api.getTableHeaderProps(at),
                'aria-label': words ? (words.weekdays[weekday] ?? day.long) : day.long,
              }),
          }
        }),
        rows: api.weeks.map((week, index) => ({
          key: String(index),
          getProps: () => part('table-row', api.getTableRowProps(at)),
          cells: week.map((value) =>
            cell(
              value.toString(),
              String(value.day),
              () => api.getDayTableCellProps({ value }),
              () => api.getDayTableCellTriggerProps({ value }),
            ),
          ),
        })),
      }
    }
    if (view === 'month') {
      const columns = 4
      return {
        ...common,
        title: String(api.visibleRange.start.year),
        head: [],
        rows: api.getMonthsGrid({ columns, format: 'short' }).map((months, index) => ({
          key: String(index),
          getProps: () => part('table-row', api.getTableRowProps(at)),
          cells: months.map((month) =>
            cell(
              String(month.value),
              words ? (words.monthsShort[month.value - 1] ?? month.label) : month.label,
              () => api.getMonthTableCellProps({ ...month, columns }),
              () => ({
                ...api.getMonthTableCellTriggerProps({ ...month, columns }),
                ...(words && {
                  'aria-label': words.title(month.value, api.visibleRange.start.year),
                }),
              }),
            ),
          ),
        })),
      }
    }
    const columns = 4
    const decade = api.getDecade()
    return {
      ...common,
      title: `${decade.start} – ${decade.end}`,
      head: [],
      rows: api.getYearsGrid({ columns }).map((years, index) => ({
        key: String(index),
        getProps: () => part('table-row', api.getTableRowProps(at)),
        cells: years.map((year) =>
          cell(
            String(year.value),
            year.label,
            () => api.getYearTableCellProps({ ...year, columns }),
            () => api.getYearTableCellTriggerProps({ ...year, columns }),
          ),
        ),
      })),
    }
  }

  return {
    open: api.open,
    setOpen: api.setOpen,
    value: !complete
      ? null
      : range
        ? { start: days[0] as IsoDate, end: days[1] as IsoDate }
        : (days[0] as IsoDate),
    setValue: (value) =>
      // ISO days sort as text: a range given backwards is the same range.
      set(
        value === null ? [] : typeof value === 'string' ? [value] : [value.start, value.end].sort(),
      ),
    clear: () => set([]),
    focus: () => inputOf(0)?.focus(),
    goToPrev: api.goToPrev,
    goToNext: api.goToNext,
    // As the buttons of the calendar have it, in every view.
    canGoPrev: !(api.getPrevTriggerProps() as { disabled?: boolean }).disabled,
    canGoNext: !(api.getNextTriggerProps() as { disabled?: boolean }).disabled,
    days: complete ? days : [],
    setDays: deprecated('setDays', 'setValue', set),
    getRootProps: () => part('root', api.getRootProps()),
    getLabelProps: () => part('label', api.getLabelProps()),
    // The two inputs of a range are a group, named by the label.
    getControlProps: () =>
      part(
        'control',
        api.getControlProps(),
        range
          ? { role: 'group', 'aria-labelledby': String((api.getLabelProps() as Attrs).id) }
          : undefined,
      ),
    getInputProps: (index = 0) => {
      const input = api.getInputProps({ index, fixOnBlur: false }) as Attrs & {
        onBlur: (event: unknown) => void
        onKeyDown: (event: unknown) => void
      }
      return part('input', input, {
        'aria-describedby': joinIds(field?.describedBy),
        'aria-label': range
          ? (form.labels?.[index] ?? (index ? texts.end : texts.start))
          : undefined,
        onBlur: (event: TextEvent) => {
          input.onBlur(event)
          commit(index, event.currentTarget)
        },
        onKeyDown: (event: TextEvent & { altKey?: boolean; preventDefault(): void }) => {
          const composing = !!(event.nativeEvent ?? event).isComposing
          if (event.defaultPrevented || composing) return input.onKeyDown(event)
          if (event.key === 'Enter') return commit(index, event.currentTarget)
          // As on a native date input: Alt+ArrowDown opens the calendar.
          if (event.key === 'ArrowDown' && event.altKey && !api.open) {
            event.preventDefault()
            return api.setOpen(true)
          }
          input.onKeyDown(event)
        },
        // The engine lets through only the signs that the browser writes in this language,
        // and some browsers do not know it: with the calendar's own words, these signs go.
        ...(words && {
          onBeforeInput: (event: TypedEvent) => {
            const { data } = event.nativeEvent ?? event
            if (data && !typedSigns.test(data)) event.preventDefault()
          },
          onInput: (event: TypedEvent) =>
            service.send({
              type: 'INPUT.CHANGE',
              value: event.currentTarget.value.replace(/[^\d\s./-]/g, ''),
              index,
            }),
        }),
      })
    },
    getTriggerProps: () => part('trigger', api.getTriggerProps()),
    getClearTriggerProps: () => part('clear-trigger', api.getClearTriggerProps()),
    getPositionerProps: () => {
      const attrs = api.getPositionerProps() as Attrs
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () => part('content', api.getContentProps()),
    calendar,
    hiddenInputs: form.names.flatMap((name, index) => {
      const value = form.days[index]
      return name && value ? [{ name, value }] : []
    }),
  }
}

/**
 * Puts the text of the value back in the inputs: after a change that the app refused, or a
 * form reset, which the engine does not follow.
 */
export function restoreDateText(service: Service): void {
  const api = connect(service, plain)
  const complete = api.selectionMode === 'range' ? api.value.length === 2 : api.value.length === 1
  for (const index of api.selectionMode === 'range' ? [0, 1] : [0]) {
    const input = service.scope.getById<HTMLInputElement>(
      service.prop('ids')?.input?.(index) ?? `datepicker:${service.prop('id')}:input:${index}`,
    )
    if (input) input.value = complete ? (api.valueAsString[index] ?? '') : ''
  }
}
