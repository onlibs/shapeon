import { CalendarDate, type DateValue, parseDate } from '@internationalized/date'
import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/date-picker'
import { raf, setElementValue } from '@zag-js/dom-query'
import {
  type Attrs,
  type Defined,
  joinIds,
  keysOf,
  type Normalize,
  partsOf,
  plain,
  renamedOption,
  warn,
} from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'
import { formatMask, type Mask, maskValue, readMask } from './mask-input'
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
  /**
   * The shape of the text: `dd`, `mm` and `yyyy` once each, with any signs between them, such
   * as `dd/mm/yyyy`, `yyyy-mm-dd` or `dd | mm | yyyy`. Typing, the placeholder and the reading of
   * typed text follow it; the value and the form stay ISO. Default: the shape of `locale`.
   */
  format?: string | undefined
  /** Shown while the input is empty. Default: the shape of a date in `locale`, `mm/dd/yyyy`. */
  placeholder?: string | undefined
  /** Default `bottom-start`. */
  placement?: Placement | undefined
  /** Space between the input and the calendar, in pixels. Default 8. */
  offset?: number | undefined
  /** The name of the button that opens the calendar. Default: the provider's texts, else `Open calendar`. */
  triggerLabel?: string | undefined
  /** One name of the button to the month, year or decade before. Default: the provider's texts, by view. */
  previousLabel?: string | undefined
  /**
   * The old name of `previousLabel`, which goes in 1.0.
   *
   * @deprecated Use `previousLabel`, as in Pagination.
   */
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
  /**
   * The longest range, in days with both ends counted: 7 lets a week be chosen. Once the first
   * day is chosen in the calendar, the days farther from it cannot be; a longer typed range is not
   * taken. The app's own value is not checked.
   */
  maxDays?: number | undefined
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
  format: true,
  placeholder: true,
  placement: true,
  offset: true,
  triggerLabel: true,
  previousLabel: true,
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
      maxDays: true,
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

/**
 * A `format` that the app gave, if it has `dd`, `mm` and `yyyy` once each and no digit; else,
 * after a warning in development, none: the shape of the locale then.
 *
 * @internal
 */
export function dateFormatOf(format: string | undefined): string | undefined {
  if (format === undefined) return undefined
  const tokens = format.match(/dd|mm|yyyy/g) ?? []
  const signs = format.replace(/dd|mm|yyyy/g, '')
  const each = ['dd', 'mm', 'yyyy'].every(
    (token) => tokens.filter((one) => one === token).length === 1,
  )
  // No digit, and no letter of a part left over: `ddd` or `yyyyy` is no format.
  if (tokens.length === 3 && each && !/[\ddmy]/.test(signs)) return format
  if (process.env.NODE_ENV !== 'production' && !wrongFormats.has(format)) {
    wrongFormats.add(format)
    warn(
      `DatePicker: \`format\` must have dd, mm and yyyy once each, not ${JSON.stringify(format)}.`,
    )
  }
  return undefined
}

/** Formats already warned about: once each, not on every render. */
const wrongFormats = /* @__PURE__ */ new Set<string>()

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
  // A day is a few characters: a long text is none, and is not read.
  if (typeof text !== 'string' || text.length > 64) return undefined
  const typed = text.trim()
  // The shape's own reading first: in a `yyyy-dd-mm` format, `2026-03-12` is the 3rd of December.
  const own = readByShape(typed, locale, format)
  if (own) return own
  return isoShape.test(typed) && toCalendarDate(typed) ? typed : undefined
}

/** The day that typed text names in the order and signs of the shape, if any. */
function readByShape(typed: string, locale: string, format?: string): IsoDate | undefined {
  // The signs of `format`, such as `|`, count as the usual ones.
  const signs = format ? [...new Set(format.replace(/dd|mm|yyyy/g, ''))] : []
  if ([...typed].some((char) => !/[\d\s./-]/.test(char) && !signs.includes(char))) return undefined
  const numbers = typed.match(/\d+/g)
  // Not `numbers?.length`: the build target spells that out longer.
  // biome-ignore lint/complexity/useOptionalChain: shorter once built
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

/** The parts of the text of a day in its order, and the signs around and between them. */
interface DateShape {
  parts: { type: 'day' | 'month' | 'year'; size: number }[]
  /** Before the first part, between each two, and after the last: one more than the parts. */
  signs: string[]
  /** For text of digits only, as a server or autofill may give it. */
  mask: Mask
}

const dateShapes = /* @__PURE__ */ new Map<string, DateShape>()

/** The shape of the text of a day: `mm/dd/yyyy` in en-US, `dd.mm.yyyy` in Uzbek. */
function dateShapeOf(locale: string, format: string | undefined): DateShape {
  const key = `${locale}|${format ?? ''}`
  let found = dateShapes.get(key)
  if (!found) {
    const parts: DateShape['parts'] = []
    const signs = ['']
    let mask = ''
    for (const part of shapeOf(locale, format)) {
      if (part.type === 'literal') {
        signs[signs.length - 1] += part.value
        mask += part.value.replace(/[#A*\\]/g, '\\$&')
      } else {
        parts.push({ type: part.type, size: part.value.length })
        signs.push('')
        mask += '#'.repeat(part.value.length)
      }
    }
    found = { parts, signs, mask: readMask(mask) }
    dateShapes.set(key, found)
  }
  return found
}

/** The days of each month, February with the 29th of a leap year. */
const monthDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

/** The last day a day part may take: of its month when the month comes first and is whole. */
function daysUpTo(parts: DateShape['parts'], groups: string[], day: number): number {
  const month = parts.findIndex((part) => part.type === 'month')
  const typed = groups[month] ?? ''
  return month < day && typed.length === 2 ? (monthDays[Number(typed) - 1] ?? 31) : 31
}

/**
 * The parts of a typed text, and the part and place of the caret. A sign of the shape, or any
 * other sign, ends a part; in a paste, signs in a row end only one.
 */
function readParts(after: string, caretAt: number, shape: DateShape, whole: boolean) {
  const groups = ['']
  let caretGroup = -1
  let caretOffset = 0
  // The longest first: in `dd.mm. yyyy`, `. ` is one sign, not `.` and a space.
  const signs = shape.signs.filter(Boolean).sort((a, b) => b.length - a.length)
  const lead = shape.signs[0] ?? ''
  let at = lead && after.startsWith(lead) ? lead.length : 0
  let afterSign = false
  while (at < after.length) {
    if (caretGroup < 0 && at >= caretAt) {
      caretGroup = groups.length - 1
      caretOffset = (groups[caretGroup] as string).length
    }
    const char = after[at] as string
    if (/\d/.test(char)) {
      groups[groups.length - 1] += char
      afterSign = false
      at++
      continue
    }
    const sign = signs.find((one) => after.startsWith(one, at))
    at += sign ? sign.length : 1
    if (whole && (afterSign || (groups.length === 1 && !groups[0]))) continue
    groups.push('')
    afterSign = true
  }
  if (caretGroup < 0) {
    caretGroup = groups.length - 1
    caretOffset = (groups[caretGroup] as string).length
  }
  return { groups, caretGroup, caretOffset }
}

/**
 * The text of a date input after an edit, and where the caret goes: the text keeps the shape of
 * a day. Each part keeps its place: a digit deleted in the middle leaves a gap to type into, a
 * deleted sign comes back with the caret moved over it, and a digit typed into a full part takes
 * the place of the next one. A sign typed after one digit of a day or a month closes that part
 * (`1/` is `01/`), and so does each sign of pasted text (`1/5/2026` is `01/05/2026`). Nothing
 * goes past the last part. ISO text becomes the text of its day.
 *
 * @param caretAt Where the caret is in `after`, as the browser left it.
 * @param whole Whether the edit put in a text at once, such as a paste or autofill.
 */
export function editDateText(
  locale: string,
  format: string | undefined,
  after: string,
  caretAt: number = after.length,
  whole = false,
  /** Whether the edit deleted text, as Backspace does. */
  deleting = false,
): { text: string; caret: number } {
  // An ISO day, also with a time after it, as copied from elsewhere; not a day that the shape
  // reads itself, as `2026-03-12` in a `yyyy-dd-mm` format.
  const iso = /^(\d{4}-\d{2}-\d{2})(?:[T\s].*)?$/.exec(after.trim())?.[1]
  if (iso && toCalendarDate(iso) && !readByShape(iso, locale, format)) {
    const text = formatIsoDate(iso, locale, format)
    return { text, caret: text.length }
  }
  // Signs alone are no start of a day.
  if (!/\d/.test(after)) return { text: '', caret: 0 }
  const shape = dateShapeOf(locale, format)
  const { parts, signs } = shape
  let input = after
  let at = Math.min(caretAt, after.length)
  // Backspace into the signs after the last part, such as ` г.`, takes the digit before them:
  // the signs alone would only come back.
  const trailing = signs[parts.length] ?? ''
  if (deleting && trailing && at >= input.length) {
    let cut = false
    for (let size = trailing.length - 1; size > 0 && !cut; size--) {
      if (input.endsWith(trailing.slice(0, size))) {
        input = input.slice(0, -size)
        cut = true
      }
    }
    const total = parts.reduce((sum, part) => sum + part.size, 0)
    if (cut || input.replace(/\D/g, '').length === total) input = input.replace(/\d(\D*)$/, '$1')
    at = input.length
  }
  // A sign typed in front of a sign that is there already: one sign, which closes the part.
  let closeHere = false
  if (!whole && !deleting && at > 0 && at < input.length) {
    if (/\D/.test(input[at - 1] as string) && /\D/.test(input[at] as string)) {
      input = input.slice(0, at - 1) + input.slice(at)
      at--
      closeHere = true
    }
  }
  const atEnd = at >= input.length
  const read = readParts(input, at, shape, whole)
  const { groups } = read
  let { caretGroup, caretOffset } = read
  // A sign at the end closes the part before it; signs past the last part are dropped.
  let closed = false
  while (groups.length > parts.length && groups[groups.length - 1] === '') {
    groups.pop()
    closed = true
  }
  if (groups.length > 1 && groups[groups.length - 1] === '' && caretGroup === groups.length - 1) {
    groups.pop()
    closed = true
  }
  if (closeHere) {
    const part = parts[caretGroup]
    const value = groups[caretGroup] ?? ''
    if (part && part.type !== 'year' && value.length === 1) groups[caretGroup] = `0${value}`
    if (caretGroup + 1 < groups.length) {
      caretGroup++
      caretOffset = 0
    }
  }
  // A paste: a time or more after the day goes, and pasted digits take the place of the ones
  // after them, as typed digits do. Bare digits with no sign fill the parts in turn, below.
  if (whole && groups.length > 1) {
    groups.length = Math.min(groups.length, parts.length)
    groups.forEach((value, index) => {
      const size = parts[index]?.size ?? 0
      if (value.length <= size) return
      if (index !== caretGroup) {
        groups[index] = value.slice(0, size)
        return
      }
      const over = value.length - size
      const next = Math.min(over, value.length - caretOffset)
      let kept = value.slice(0, caretOffset) + value.slice(caretOffset + next)
      if (over > next) {
        kept = kept.slice(0, caretOffset - (over - next)) + kept.slice(caretOffset)
        caretOffset -= over - next
      }
      groups[index] = kept
    })
  }
  // A digit typed into a full part takes the place of the next digit, or of the first digit of
  // the next part when it was typed at the end.
  if (!whole) {
    const value = groups[caretGroup] ?? ''
    const size = parts[caretGroup]?.size ?? 0
    if (value.length === size + 1) {
      if (caretOffset < value.length) {
        groups[caretGroup] = value.slice(0, caretOffset) + value.slice(caretOffset + 1)
      } else if (caretGroup + 1 < parts.length) {
        const next = groups[caretGroup + 1]
        groups[caretGroup] = value.slice(0, size)
        groups[caretGroup + 1] = (value[size] as string) + (next === undefined ? '' : next.slice(1))
        if (next === undefined) closed = false
        caretGroup++
        caretOffset = 1
      }
    }
    // The part being typed stays a real month or day: a first digit that no second digit can
    // follow goes in with its zero and closes the part (`7` is `07/`), a second digit that
    // makes no month or day is not taken (`13`, `00`, `32`; `30` after February).
    const part = parts[caretGroup]
    const typed = groups[caretGroup] ?? ''
    if (part && part.type !== 'year' && caretOffset > 0 && /^\d{1,2}$/.test(typed)) {
      const max = part.type === 'month' ? 12 : daysUpTo(parts, groups, caretGroup)
      if (typed.length === 1 && Number(typed) > Math.floor(max / 10)) {
        groups[caretGroup] = `0${typed}`
        caretOffset = 2
        if (caretGroup === groups.length - 1 && caretGroup < parts.length - 1) closed = true
      } else if (typed.length === 2 && (Number(typed) > max || typed === '00')) {
        groups[caretGroup] = typed.slice(0, caretOffset - 1) + typed.slice(caretOffset)
        caretOffset--
      }
    }
  }
  const fits =
    groups.length <= parts.length &&
    groups.every((group, index) => group.length <= (parts[index]?.size ?? 0))
  if (!fits) {
    // Digits with no place of their own, as a paste of bare digits: they fill the parts in turn.
    const text = formatMask(shape.mask, maskValue(shape.mask, input.replace(/\D/g, '')))
    if (atEnd) return { text, caret: text.length }
    // The caret after as many digits as stood before it: a deleted sign only moves it.
    let count = input.slice(0, at).replace(/\D/g, '').length
    let caret = count ? 0 : (signs[0] ?? '').length
    while (count && caret < text.length) if (/\d/.test(text[caret++] as string)) count--
    return { text, caret }
  }
  let text = signs[0] ?? ''
  let caret = -1
  groups.forEach((value, index) => {
    const part = parts[index] as DateShape['parts'][number]
    const isLast = index === groups.length - 1
    const closes = !isLast || closed
    const pad = part.type !== 'year' && value.length === 1 && closes && (whole || (isLast && atEnd))
    const shown = pad ? `0${value}` : value
    if (index === caretGroup)
      caret = text.length + Math.min(caretOffset + (pad ? 1 : 0), shown.length)
    text += shown
    if (!isLast || (closed && value && index < parts.length - 1)) text += signs[index + 1] ?? ''
    // The sign after the last part, such as ` г.`, once the day is whole.
    else if (index === parts.length - 1 && shown.length === part.size)
      text += signs[index + 1] ?? ''
  })
  if (atEnd || caret < 0) caret = text.length
  return { text, caret }
}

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

/**
 * When the value changes, the engine writes its text into the inputs a moment later. An input
 * whose typed day was refused keeps its text instead: the mark says why the form will not go.
 * A day typed and refused right after another was chosen was written over by the text of that
 * other day.
 */
function keepRefusedText({ implementations, ...rest }: Machine): Machine {
  type Action = NonNullable<NonNullable<typeof implementations>['actions']>[string]
  type Params = Parameters<Action>[0]
  const inputOf = ({ scope, prop }: Params, index: number) =>
    scope.getById<HTMLInputElement>(
      prop('ids')?.input?.(index) ?? `datepicker:${scope.id}:input:${index}`,
    )
  /**
   * Whether the user's text stays: a refused one, or one typed since the day that the engine
   * writes was chosen. A day that the app sets on its own is always written.
   */
  const keeps = (params: Params, input: HTMLInputElement) => {
    if (refusals.has(input)) return true
    const told = lastTold.get(String(params.scope.id))
    const days = (params.context.get('value') as DateValue[]).map(toIsoDate).join(',')
    return !!told && told.days === days && (typedAt.get(input) ?? 0) > told.at
  }
  const syncInputElement: Action = (params) => {
    // Another day than the one told: the app set it, and the user's text does not keep it out.
    const told = lastTold.get(String(params.scope.id))
    const days = (params.context.get('value') as DateValue[]).map(toIsoDate).join(',')
    if (told && told.days !== days) lastTold.delete(String(params.scope.id))
    raf(() => {
      for (const index of [0, 1]) {
        const input = inputOf(params, index)
        if (!input || keeps(params, input)) continue
        setElementValue(input, params.computed('valueAsString')[index] || '')
      }
      // Written, or kept out by the user's text: that day is done with.
      if (lastTold.get(String(params.scope.id))?.days === days)
        lastTold.delete(String(params.scope.id))
    })
  }
  // The text being typed, written back a moment later (Vue renders the value's text over it in
  // between): not over a refused text.
  const syncInputValue: Action = (params) => {
    const { index, value } = params.context.get('inputValue') as { index: number; value: string }
    queueMicrotask(() => {
      const input = inputOf(params, index)
      if (input && !refusals.has(input)) setElementValue(input, value)
    })
  }
  return {
    ...rest,
    implementations: {
      ...implementations,
      actions: { ...implementations?.actions, syncInputElement, syncInputValue },
    },
  } as Machine
}

export const datePickerMachine: Machine = /* @__PURE__ */ keepRefusedText(machine as Machine)

/** `maxDays` when it is a whole number of days, one or more; else none, with a word in development. */
function dayLimitOf(maxDays: number | undefined): number | undefined {
  if (maxDays === undefined) return undefined
  if (Number.isInteger(maxDays) && maxDays >= 1) return maxDays
  warn(`DateRangePicker: \`maxDays\` must be a whole number of days, 1 or more, not ${maxDays}.`)
  return undefined
}

/** The days of a range, with both ends counted. */
const spanOf = (start: IsoDate, end: IsoDate) => {
  const from = toCalendarDate(start)
  const to = toCalendarDate(end)
  return from && to ? Math.abs(to.compare(from)) + 1 : 0
}

/**
 * Inputs whose typed day was not taken: before `min`, after `max`, unavailable, or a range longer
 * than `maxDays`. Their text stays, marked invalid, until it changes or the value does.
 */
const refusals = /* @__PURE__ */ new WeakMap<
  HTMLInputElement,
  { shown: string; text: string; at: number }
>()

/**
 * Counts what happens to the inputs: a refusal, a change told to the app. A step that comes from
 * a change leaves a refusal made after it alone. With React the change arrives a render later,
 * and a day typed and refused in between used to lose its mark when it did.
 */
let moments = 0

/** A new moment, for an adapter that tells of a change: give it to `restoreDateText`. */
export function dateMoment(): number {
  moments += 1
  return moments
}

/**
 * The last change told to the app, by the id of its picker, until the app's answer is rendered.
 * By id, not by element: the engine finds its inputs in its own root, a shadow root too.
 */
const asked = /* @__PURE__ */ new Map<string, { days: string; at: number }>()

/** The same, until the engine has written the text of that day, a frame after it. */
const lastTold = /* @__PURE__ */ new Map<string, { days: string; at: number }>()

/** When the user last typed in an input. */
const typedAt = /* @__PURE__ */ new WeakMap<HTMLInputElement, number>()

/** Takes the mark of a refused text off an input: its text changed, or the value did. */
function clearRefusal(service: Service, input: HTMLInputElement): void {
  if (!refusals.delete(input)) return
  input.setCustomValidity('')
  // The app's own `invalid` stays.
  if (!service.prop('invalid')) input.removeAttribute('aria-invalid')
}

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
    maxDays,
    triggerLabel,
    previousLabel: previousGiven,
    prevLabel,
    nextLabel,
    clearLabel,
    ...rest
  } = options as DatePickerBaseOptions & Partial<DateRangePickerOptions> & { name?: string }
  if (prevLabel !== undefined) renamedOption('prevLabel', 'previousLabel')
  const previousLabel = previousGiven ?? prevLabel
  const locale = rest.locale ?? 'en-US'
  const { words } = texts
  const format = dateFormatOf(rest.format) ?? words?.format
  if (process.env.NODE_ENV !== 'production')
    for (const [key, day] of [
      ['min', min],
      ['max', max],
    ] as const)
      if (day !== undefined && !toCalendarDate(day))
        warn(`DatePicker: \`${key}\` must be a day as 2026-12-31, not ${JSON.stringify(day)}.`)
  const limit = range ? dayLimitOf(maxDays) : undefined
  // Half a range is chosen: the days too far from its first day cannot be its last.
  const first = limit !== undefined && days?.length === 1 ? days[0] : undefined
  const tooFar = (date: DateValue) =>
    first !== undefined && Math.abs(date.compare(first)) >= (limit as number)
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
    format: (date: DateValue) => formatIsoDate(toIsoDate(date), locale, format),
    parse: (text: string) => toCalendarDate(parseTypedDate(text, locale, format)),
    startOfWeek: rest.startOfWeek ?? weekStartOf(locale),
    // The shape of the text that the input writes and reads, not the engine's own.
    placeholder: rest.placeholder ?? placeholderOf(locale, format, texts.placeholder),
    translations: {
      trigger: (open: boolean) => triggerLabel ?? texts.trigger(open),
      prevTrigger: (view: CalendarView) => previousLabel ?? texts.prev(view),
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
      (isDateUnavailable || first) &&
      ((date: DateValue) => tooFar(date) || !!isDateUnavailable?.(toIsoDate(date))),
    positioning: { placement: placement ?? 'bottom-start', gutter: offset ?? 8 },
    onValueChange: (details: { value: DateValue[] }) => {
      const told = details.value.map(toIsoDate)
      // Half a range goes to the adapter's draft, not to the app: nothing to wait for.
      if (!range || told.length !== 1) {
        const change = { days: told.join(','), at: dateMoment() }
        asked.set(id, change)
        lastTold.set(id, change)
      }
      handlers.onDaysChange(told)
    },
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
  /** The app's `format`, as it gave it. */
  format?: string | undefined
  /** The app's `maxDays` of a range, as it gave it. */
  maxDays?: number | undefined
  /** The app's own `isDateUnavailable`: a typed day is checked against it, not against `maxDays`. */
  isDateUnavailable?: ((date: IsoDate) => boolean) | undefined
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
  const format = dateFormatOf(form.format) ?? words?.format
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

  /**
   * The day that a text names: ISO text, `''` for an empty text, `undefined` for no day, `false`
   * for a day that cannot be chosen (outside `min` and `max`, or unavailable). Such a day is not
   * moved to the nearest one that can be: the text says what was meant.
   */
  const dayOf = (text: string): IsoDate | '' | false | undefined => {
    if (text.trim() === '') return ''
    const day = parseTypedDate(text, service.prop('locale'), format)
    const date = day && toCalendarDate(day)
    if (!day || !date) return undefined
    // Not the engine's own check: half a range chosen in the calendar makes the days far from it
    // unavailable there, and a typed range is measured as a whole, with its own reason.
    const min = service.prop('min') as CalendarDate | undefined
    const max = service.prop('max') as CalendarDate | undefined
    const outside = (!!min && date.compare(min) < 0) || (!!max && date.compare(max) > 0)
    return outside || form.isDateUnavailable?.(day) ? false : day
  }
  const limit = range ? dayLimitOf(form.maxDays) : undefined
  const shown = days.join(',')
  /** Keeps the text of an input, marked invalid with the value it had: the form will not go, and says why. */
  const refuse = (input: HTMLInputElement, why: string) => {
    refusals.set(input, { shown, text: input.value, at: dateMoment() })
    input.setCustomValidity(why)
    input.setAttribute('aria-invalid', 'true')
  }

  /**
   * The text of an input, read when typing is over. A day is chosen; an empty input clears the
   * value; anything else goes back to the text of the value, where the engine would choose the
   * focused day (today) instead. A range waits until both of its inputs name a day.
   */
  const commit = (index: number, input: HTMLInputElement) => {
    const day = dayOf(input.value)
    const restore = () => {
      input.value = complete ? (api.valueAsString[index] ?? '') : ''
    }
    if (day !== false) clearRefusal(service, input)
    // A whole `Texts` of the app's own, from before these words: English then.
    if (day === false) return refuse(input, texts.unavailable ?? en.datePicker.unavailable)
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
    const otherInput = inputOf(1 - index)
    const other = dayOf(otherInput?.value ?? '')
    if (!other) return
    const next = (index === 0 ? [day, other] : [other, day]).sort() as [IsoDate, IsoDate]
    if (limit !== undefined && spanOf(next[0], next[1]) > limit)
      return refuse(input, (texts.tooLong ?? en.datePicker.tooLong)(limit))
    // The other input may have been refused for the length of the range: it is fine now.
    if (otherInput) clearRefusal(service, otherInput)
    if (next[0] !== days[0] || next[1] !== days[1]) set(next)
    else restore()
  }

  /**
   * After a day is picked in the calendar: a refused text goes, for the text of the value. The
   * engine writes the text only when the value changes, and a pick of the same day does not.
   */
  const afterPick = () => {
    for (const index of range ? [0, 1] : [0]) {
      const input = inputOf(index)
      if (!input || !refusals.has(input)) continue
      clearRefusal(service, input)
      input.value = connect(service, plain).valueAsString[index] ?? ''
    }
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
      getTableProps: () => {
        const attrs = api.getTableProps(at) as Attrs
        if (view !== 'day') return part('table', attrs)
        const keyDown = attrs.onKeyDown as ((event: { key: string }) => void) | undefined
        return part('table', attrs, {
          onKeyDown: (event: { key: string }) => {
            keyDown?.(event)
            if (event.key === 'Enter' || event.key === ' ') afterPick()
          },
        })
      },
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
              () => {
                const attrs = api.getDayTableCellTriggerProps({ value }) as Attrs
                const click = attrs.onClick as ((event: unknown) => void) | undefined
                return {
                  ...attrs,
                  onClick: (event: unknown) => {
                    click?.(event)
                    afterPick()
                  },
                }
              },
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
      /** Puts the text of the input in the shape of a day, and the caret where it belongs. */
      const shapeText = (target: HTMLInputElement, inputType?: string, data?: string | null) => {
        const next = editDateText(
          service.prop('locale'),
          format,
          target.value,
          target.selectionStart ?? target.value.length,
          // A paste, a drop, autofill, more than one sign typed at once: a text at once.
          !inputType || /^insertFrom|ReplacementText$/.test(inputType) || (data?.length ?? 0) > 1,
          /^delete/.test(inputType ?? ''),
        )
        if (next.text === target.value) return
        target.value = next.text
        if (target.ownerDocument.activeElement === target)
          target.setSelectionRange(next.caret, next.caret)
      }
      const input = api.getInputProps({ index, fixOnBlur: false }) as Attrs & {
        onBlur: (event: unknown) => void
        onKeyDown: (event: unknown) => void
        onBeforeInput: (event: unknown) => void
      }
      // A refused text, and since then the value changed (a pick, the app, a reset) or the text
      // did (a pick of the same day writes it again): no longer wrong. Marks are in the browser only.
      const element = typeof document === 'undefined' ? null : inputOf(index)
      const mark = element ? refusals.get(element) : undefined
      // A change asked for before the refusal has arrived: the refused text still stands.
      const before = element ? asked.get(String(service.prop('id'))) : undefined
      if (mark && before && mark.shown !== shown && before.at < mark.at && before.days === shown)
        mark.shown = shown
      if (element && mark && (mark.shown !== shown || element.value !== mark.text))
        clearRefusal(service, element)
      const refusal = element ? refusals.get(element) : undefined
      const refused = !!refusal
      return part('input', input, {
        // Vue writes the text it is given: a refused one, not that of the value.
        ...(refusal && { defaultValue: refusal.text }),
        'aria-describedby': joinIds(field?.describedBy),
        'aria-invalid': refused || input['aria-invalid'] ? true : undefined,
        'aria-label': range
          ? (form.labels?.[index] ?? (index ? texts.end : texts.start))
          : undefined,
        onBlur: (event: TextEvent) => {
          input.onBlur(event)
          commit(index, event.currentTarget as HTMLInputElement)
        },
        onKeyDown: (event: TextEvent & { altKey?: boolean; preventDefault(): void }) => {
          const composing = !!(event.nativeEvent ?? event).isComposing
          if (event.defaultPrevented || composing) return input.onKeyDown(event)
          if (event.key === 'Enter') return commit(index, event.currentTarget as HTMLInputElement)
          // As on a native date input: Alt+ArrowDown opens the calendar.
          if (event.key === 'ArrowDown' && event.altKey && !api.open) {
            event.preventDefault()
            return api.setOpen(true)
          }
          input.onKeyDown(event)
        },
        onBeforeInput: (event: TypedEvent) => {
          // The engine lets through only the signs that the browser writes in this language,
          // and some browsers do not know it: with the calendar's own words, these signs go,
          // and with a format of the app, its signs too.
          if (!words && !dateFormatOf(form.format)) return input.onBeforeInput(event)
          const { data } = event.nativeEvent ?? event
          const signs = format?.replace(/dd|mm|yyyy/g, '') ?? ''
          if (data && [...data].some((char) => !typedSigns.test(char) && !signs.includes(char)))
            event.preventDefault()
        },
        onInput: (event: TypedEvent & { currentTarget: HTMLInputElement }) => {
          const native = (event.nativeEvent ?? event) as {
            isComposing?: boolean
            inputType?: string
            data?: string | null
          }
          // Another text: it is read again when typing is over.
          clearRefusal(service, event.currentTarget)
          typedAt.set(event.currentTarget, dateMoment())
          // The keyboard writes a composition itself: it is put in shape when it ends.
          if (!native.isComposing) shapeText(event.currentTarget, native.inputType, native.data)
          service.send({ type: 'INPUT.CHANGE', value: event.currentTarget.value, index })
        },
        onCompositionEnd: (event: { currentTarget: HTMLInputElement }) => {
          shapeText(event.currentTarget)
          service.send({ type: 'INPUT.CHANGE', value: event.currentTarget.value, index })
        },
      })
    },
    getTriggerProps: () => part('trigger', api.getTriggerProps()),
    getClearTriggerProps: () => {
      const attrs = api.getClearTriggerProps() as Attrs
      // The engine shows it in a disabled or read-only picker too, where a click does nothing.
      const locked = !!service.prop('disabled') || !!service.prop('readOnly')
      return part('clear-trigger', attrs, { hidden: locked || attrs.hidden })
    },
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
export function restoreDateText(service: Service, since: number = Number.POSITIVE_INFINITY): void {
  const api = connect(service, plain)
  // The app has answered the change: it no longer waits to be shown, and a day it refused is
  // not the one the engine writes next.
  const key = String(service.prop('id'))
  asked.delete(key)
  if (lastTold.get(key)?.days !== api.value.map(toIsoDate).join(',')) lastTold.delete(key)
  const complete = api.selectionMode === 'range' ? api.value.length === 2 : api.value.length === 1
  for (const index of api.selectionMode === 'range' ? [0, 1] : [0]) {
    const input = service.scope.getById<HTMLInputElement>(
      service.prop('ids')?.input?.(index) ?? `datepicker:${service.prop('id')}:input:${index}`,
    )
    // A day typed and refused after the change keeps its text and its mark; so does text typed
    // since then.
    if (!input || (refusals.get(input)?.at ?? 0) > since || (typedAt.get(input) ?? 0) > since)
      continue
    input.value = complete ? (api.valueAsString[index] ?? '') : ''
    clearRefusal(service, input)
  }
}
