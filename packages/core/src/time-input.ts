/**
 * A time typed in its parts, `14:30` or `2:30 PM`, with a list of times to choose from. Own code
 * on the shape of the date picker's typing: the engine's date input always draws a day, a month
 * and a year.
 */

import {
  connect as connectPopoverEngine,
  type Props as PopoverProps,
  type Service as PopoverService,
} from '@zag-js/popover'
import { type Attrs, type Defined, flag, type Normalize, partsOf, plain } from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import { keepOpenForToasts } from './outside'
import { pointerMoved } from './pointer'
import { type Placement, placed, positionerStyle } from './popup'
import type { Texts } from './texts'

/** A time of day: `14:30`, or `14:30:05` with seconds. No day, no time zone. */
export type IsoTime = string

/** How a time is written in a language: the hours, the sign between parts, the day periods. */
export interface TimeShape {
  /** Hours from 1 to 12 with a day period, or from 0 to 23. */
  hour12: boolean
  seconds: boolean
  /** The sign between the parts, `:` in most languages. */
  sign: string
  /** The words of the morning and the afternoon, `AM` and `PM` in English. */
  periods: [string, string]
}

const isoTime = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/

/** A time as `14:30` (or `14:30:05` with seconds) when it is one, else `undefined`. */
export function toIsoTime(value: unknown, seconds = false): IsoTime | undefined {
  if (typeof value !== 'string') return undefined
  const match = isoTime.exec(value.trim())
  if (!match) return undefined
  return seconds ? `${match[1]}:${match[2]}:${match[3] ?? '00'}` : `${match[1]}:${match[2]}`
}

/** The seconds since midnight. */
export const timeSeconds = (time: IsoTime): number => {
  const [hours = 0, minutes = 0, seconds = 0] = time.split(':').map(Number)
  return hours * 3600 + minutes * 60 + seconds
}

const two = (value: number) => String(value).padStart(2, '0')

/** The time `total` seconds after midnight, within one day. */
export function timeOfSeconds(total: number, seconds = false): IsoTime {
  const day = ((Math.floor(total) % 86_400) + 86_400) % 86_400
  const time = `${two(Math.floor(day / 3600))}:${two(Math.floor((day % 3600) / 60))}`
  return seconds ? `${time}:${two(day % 60)}` : time
}

/** The shape of a time in `locale`; `hourCycle` and `seconds` as the app asked. */
export function timeShapeOf(locale: string, hourCycle?: 12 | 24, seconds = false): TimeShape {
  let hour12 = hourCycle === 12
  let sign = ':'
  let periods: [string, string] = ['AM', 'PM']
  try {
    if (hourCycle === undefined) {
      // `hourCycle` is not in the types of the ES2019 target; `hour12` is.
      const resolved = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions() as {
        hourCycle?: string
        hour12?: boolean
      }
      hour12 = resolved.hourCycle
        ? resolved.hourCycle === 'h11' || resolved.hourCycle === 'h12'
        : !!resolved.hour12
    }
    const at = (hours: number) => new Date(Date.UTC(2026, 0, 1, hours, 5))
    const parts = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }).formatToParts(at(9))
    const between = parts.find((part, index) => part.type === 'literal' && index > 0)?.value ?? ''
    // A sign of its own, short and with no digit; else the usual one.
    if (between.trim() && !/\d/.test(between) && between.length <= 2) sign = between
    const period = (hours: number) =>
      new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
        .formatToParts(at(hours))
        .find((part) => part.type === 'dayPeriod')
        ?.value.trim()
    const [morning, afternoon] = [period(9), period(21)]
    if (morning && afternoon && morning !== afternoon) periods = [morning, afternoon]
  } catch {
    // A language the browser does not know: the usual shape.
  }
  return { hour12, seconds, sign, periods }
}

/** The text of a time in a shape: `14:30`, or `02:30 PM` with a 12-hour clock. */
export function formatTime(time: IsoTime, shape: TimeShape): string {
  const total = timeSeconds(time)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const parts = [shape.hour12 ? two(hours % 12 || 12) : two(hours), two(minutes)]
  if (shape.seconds) parts.push(two(total % 60))
  const text = parts.join(shape.sign)
  return shape.hour12 ? `${text} ${shape.periods[hours < 12 ? 0 : 1]}` : text
}

/** Which day period a text asks for, by the words of the shape or by `a` and `p`. */
function periodIn(text: string, shape: TimeShape): 0 | 1 | undefined {
  const letters = text.replace(/[\d\s]/g, '').toLowerCase()
  if (!letters) return undefined
  const [morning, afternoon] = shape.periods.map((word) => word.toLowerCase())
  if (afternoon && letters.includes(afternoon)) return 1
  if (morning && letters.includes(morning)) return 0
  // The first letter is enough, as typed: `p`, or the first of the language's word.
  const last = letters[letters.length - 1] as string
  if (last === 'p' || last === afternoon?.[0]) return 1
  if (last === 'a' || last === morning?.[0]) return 0
  return undefined
}

/** Hours, minutes and seconds as a time of day, the hours in 12-hour terms with a period. */
function timeOf(
  hours: number,
  minutes: number,
  seconds: number,
  period: 0 | 1 | undefined,
  shape: TimeShape,
): IsoTime | undefined {
  if (minutes > 59 || seconds > 59) return undefined
  let hour = hours
  if (shape.hour12 && hours <= 12) {
    if (hours === 0 || period === undefined) return undefined
    hour = (hours % 12) + (period ? 12 : 0)
  } else if (hours > 23) return undefined
  return timeOfSeconds(hour * 3600 + minutes * 60 + seconds, shape.seconds)
}

/**
 * The time in a text, read loosely, as pasted or typed in full: `14:30`, `9:5`, `0930`, `9.30`,
 * `2:30 pm`; `14:30` in a 12-hour shape too. `undefined` for anything else.
 */
export function parseTime(text: string, shape: TimeShape): IsoTime | undefined {
  const trimmed = text.trim()
  if (!trimmed) return undefined
  const period = periodIn(trimmed, shape)
  const groups = trimmed.match(/\d+/g) ?? []
  const size = shape.seconds ? 3 : 2
  let numbers: number[]
  if (groups.length === 1) {
    // Bare digits: the last two are the minutes (and two before them the hours with seconds).
    const digits = groups[0] as string
    if (digits.length < 3 || digits.length > size * 2) return undefined
    const tail = shape.seconds && digits.length > 4 ? 4 : 2
    const head = digits.slice(0, digits.length - tail)
    const rest = digits.slice(digits.length - tail)
    numbers = [Number(head), ...(rest.match(/\d{2}/g) ?? []).map(Number)]
  } else {
    if (groups.length > size || groups.some((group) => group.length > 2)) return undefined
    numbers = groups.map(Number)
  }
  if (numbers.length < 2) return undefined
  const [hours = 0, minutes = 0, seconds = 0] = numbers
  return timeOf(hours, minutes, seconds, period, shape)
}

/** A step of minutes the clock can take: a whole number from 1 to `most`, 1 for anything else. */
const minutesOf = (step: unknown, most: number) =>
  typeof step === 'number' && Number.isFinite(step)
    ? Math.min(Math.max(1, Math.floor(step)), most)
    : 1

/** The parts of a time that the arrow keys change. */
export type TimePart = 'hour' | 'minute' | 'second' | 'period'

/** The part of a time's text at a place of the caret. */
export function timePartAt(text: string, caret: number, shape: TimeShape): TimePart {
  const parts: TimePart[] = shape.seconds ? ['hour', 'minute', 'second'] : ['hour', 'minute']
  const digits = text.split(' ')[0] ?? ''
  if (shape.hour12 && caret > digits.length) return 'period'
  const signs = digits.slice(0, caret).split(shape.sign).length - 1
  return parts[Math.min(signs, parts.length - 1)] as TimePart
}

/**
 * A time one step on or back in a part, as the arrow keys move it: the hours by one, the
 * minutes by `step` and onto its multiples, the seconds by one, the period by twelve hours. A
 * part goes round on its own, as on a native time input: 59 minutes and one more is 0, with
 * the same hour. With no time, the first allowed one.
 */
export function stepTime(
  time: IsoTime | undefined,
  part: TimePart,
  delta: 1 | -1,
  options: {
    step?: number | undefined
    seconds?: boolean | undefined
    hour12?: boolean | undefined
    min?: IsoTime | undefined
  },
): IsoTime {
  const seconds = !!options.seconds
  if (!time) return toIsoTime(options.min, seconds) ?? timeOfSeconds(0, seconds)
  const total = timeSeconds(time)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = total % 60
  const at = (h: number, m: number, s: number) => timeOfSeconds(h * 3600 + m * 60 + s, seconds)
  if (part === 'period') return at((hours + 12) % 24, minutes, rest)
  if (part === 'second') return at(hours, minutes, (rest + delta + 60) % 60)
  if (part === 'minute') {
    const step = minutesOf(options.step, 60)
    const next =
      delta > 0 ? Math.floor(minutes / step) * step + step : Math.ceil(minutes / step) * step - step
    return at(hours, ((next % 60) + 60) % 60, rest)
  }
  if (options.hour12) {
    // Round the twelve hours of the period, as a native input does: 11 AM and one more is 12 AM.
    const shown = hours % 12 || 12
    const next = ((shown - 1 + delta + 12) % 12) + 1
    return at((next % 12) + (hours < 12 ? 0 : 12), minutes, rest)
  }
  return at((hours + delta + 24) % 24, minutes, rest)
}

/** The times of the list: every `step` minutes of a day, within `min` and `max`. */
export function timeOptions(
  step: number,
  min?: IsoTime,
  max?: IsoTime,
  seconds = false,
): IsoTime[] {
  const every = minutesOf(step, 720) * 60
  const from = min ? timeSeconds(min) : 0
  const to = max ? timeSeconds(max) : 86_399
  const times: IsoTime[] = []
  for (let at = Math.ceil(from / every) * every; at <= to && at < 86_400; at += every)
    times.push(timeOfSeconds(at, seconds))
  return times
}

/** The day period a typed letter asks for: `a` or `p`, or the first letter of a period's word. */
function periodOfLetter(letter: string, shape: TimeShape): 0 | 1 | undefined {
  const char = letter.toLowerCase()
  const [morning, afternoon] = shape.periods.map((word) => word.toLowerCase())
  if (char === 'p' || char === afternoon?.[0]) return 1
  if (char === 'a' || char === morning?.[0]) return 0
  return undefined
}

const isLetter = (char: string) => /\p{L}/u.test(char)

/**
 * The text of a time input after an edit, and where the caret goes: the text keeps the shape of
 * a time. Each part keeps its place, as in a date input: a digit deleted in the middle leaves a
 * gap to type into, a deleted sign comes back with the caret moved over it, and a digit typed
 * into a full part takes the place of the next one. A first digit that no second digit can
 * follow goes in with its zero and closes the part (`7` is `07:`), and a second digit that makes
 * no hour or minute is not taken (`25`, `61`). With a 12-hour clock, the hours may be typed as
 * on a 24-hour one (`18` is `06 PM`, `00` is `12 AM`); a typed `a` or `p` (or the first letter
 * of the language's word) chooses the period, which shows once the time is whole, the morning
 * at first. Backspace at the end takes the period and the digit before it. A paste or autofill
 * is read loosely (`9:5`, `0930`, `2:30 pm`).
 *
 * @param caretAt Where the caret is in `after`, as the browser left it.
 * @param whole Whether the edit put in a text at once, such as a paste or autofill.
 * @param deleting Whether the edit deleted text, as Backspace does.
 */
export function editTimeText(
  shape: TimeShape,
  after: string,
  caretAt: number = after.length,
  whole = false,
  deleting = false,
): { text: string; caret: number } {
  const size = shape.seconds ? 3 : 2
  if (whole) {
    const time = parseTime(after, shape)
    if (time) {
      const text = formatTime(time, shape)
      return { text, caret: text.length }
    }
  }
  let period = shape.hour12 ? periodIn(after, shape) : undefined
  const typed = !whole && !deleting ? after[caretAt - 1] : undefined
  if (shape.hour12 && typed && isLetter(typed)) period = periodOfLetter(typed, shape) ?? period
  // The digits and signs without the words of the period, and the caret among them.
  // The words of the period go with the spaces around them: they are no sign between parts.
  const word = [...after].map(isLetter)
  for (let index = 0; index < after.length; index++) {
    if (!/\s/.test(after[index] as string)) continue
    let end = index
    while (end < after.length && /\s/.test(after[end] as string)) end++
    if (word[index - 1] || word[end])
      for (let space = index; space < end; space++) word[space] = true
    index = end - 1
  }
  let input = ''
  let at = 0
  let caretInPeriod = false
  let digitsEnd = 0
  for (let index = 0; index < after.length; index++) {
    const char = after[index] as string
    if (word[index]) {
      if (index < caretAt && isLetter(char)) caretInPeriod = true
      continue
    }
    if (index < caretAt) at++
    input += char
    if (/\d/.test(char)) digitsEnd = index + 1
  }
  if (caretAt <= digitsEnd) caretInPeriod = false
  // The space between the time and its period is no sign of a part.
  const trimmed = input.replace(/\s+$/, '')
  at = Math.min(at, trimmed.length)
  input = trimmed
  // Backspace in the period, or at the end after it: the period goes, and the digit before it.
  if (shape.hour12 && deleting && (caretInPeriod || caretAt > digitsEnd) && period !== undefined) {
    period = undefined
    input = input.replace(/\d(\D*)$/, '$1').replace(/\D+$/, '')
    at = input.length
  }
  if (!/\d/.test(input)) return { text: '', caret: 0 }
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
  const groups = ['']
  let caretGroup = -1
  let caretOffset = 0
  let afterSign = false
  for (let index = 0; index < input.length; index++) {
    if (caretGroup < 0 && index >= at) {
      caretGroup = groups.length - 1
      caretOffset = (groups[caretGroup] as string).length
    }
    const char = input[index] as string
    if (/\d/.test(char)) {
      groups[groups.length - 1] += char
      afterSign = false
      continue
    }
    // In a paste, signs in a row end one part; at the start, none.
    if (whole && (afterSign || (groups.length === 1 && !groups[0]))) continue
    groups.push('')
    afterSign = true
  }
  if (caretGroup < 0) {
    caretGroup = groups.length - 1
    caretOffset = (groups[caretGroup] as string).length
  }
  // A sign at the end closes the part before it; signs past the last part are dropped.
  let closed = false
  while (groups.length > size && groups[groups.length - 1] === '') {
    groups.pop()
    closed = true
  }
  if (groups.length > 1 && groups[groups.length - 1] === '' && caretGroup === groups.length - 1) {
    groups.pop()
    closed = true
    caretGroup = Math.min(caretGroup, groups.length - 1)
    caretOffset = (groups[caretGroup] as string).length
  }
  const maxOf = (index: number) => (index === 0 ? 23 : 59)
  if (closeHere) {
    const value = groups[caretGroup] ?? ''
    if (value.length === 1) groups[caretGroup] = `0${value}`
    if (caretGroup + 1 < groups.length) {
      caretGroup++
      caretOffset = 0
    }
  }
  if (!whole) {
    // A digit typed into a full part takes the place of the next digit, or of the first digit
    // of the next part when it was typed at the end.
    const value = groups[caretGroup] ?? ''
    if (value.length === 3) {
      if (caretOffset < value.length) {
        groups[caretGroup] = value.slice(0, caretOffset) + value.slice(caretOffset + 1)
      } else if (caretGroup + 1 < size) {
        const next = groups[caretGroup + 1]
        groups[caretGroup] = value.slice(0, 2)
        groups[caretGroup + 1] = (value[2] as string) + (next === undefined ? '' : next.slice(1))
        if (next === undefined) closed = false
        caretGroup++
        caretOffset = 1
      } else {
        groups[caretGroup] = value.slice(0, 2)
        caretOffset = Math.min(caretOffset, 2)
      }
    }
    // The part being typed stays a real hour or minute.
    const typedPart = groups[caretGroup] ?? ''
    const max = maxOf(caretGroup)
    if (caretOffset > 0 && /^\d{1,2}$/.test(typedPart)) {
      if (typedPart.length === 1 && Number(typedPart) > Math.floor(max / 10)) {
        groups[caretGroup] = `0${typedPart}`
        caretOffset = 2
        if (caretGroup === groups.length - 1 && caretGroup < size - 1) closed = true
      } else if (typedPart.length === 2 && Number(typedPart) > max) {
        groups[caretGroup] = typedPart.slice(0, caretOffset - 1) + typedPart.slice(caretOffset)
        caretOffset--
      }
    }
  }
  const fits = groups.length <= size && groups.every((group) => group.length <= 2)
  if (!fits) {
    // Digits with no place of their own: they fill the parts in turn, the caret after as many
    // digits as stood before it (a deleted sign only moves it).
    const digits = input.replace(/\D/g, '').slice(0, size * 2)
    const filled = digits.match(/\d{1,2}/g) ?? []
    groups.splice(0, groups.length, ...filled)
    const count = Math.min(input.slice(0, at).replace(/\D/g, '').length, digits.length)
    caretGroup = Math.min(count ? Math.ceil(count / 2) - 1 : 0, Math.max(0, groups.length - 1))
    caretOffset = count - caretGroup * 2
    closed = false
  }
  // Hours of a 24-hour clock in a 12-hour shape: those of the period they belong to.
  if (shape.hour12 && groups[0]?.length === 2) {
    const hours = Number(groups[0])
    if (hours === 0) {
      groups[0] = '12'
      period = 0
    } else if (hours > 12) {
      groups[0] = two(hours - 12)
      period = 1
    } else if (hours === 12 && period === undefined) period = 1
  }
  let text = ''
  let caret = -1
  groups.forEach((value, index) => {
    const isLast = index === groups.length - 1
    const pad = value.length === 1 && (!isLast || closed) && (whole || (isLast && atEnd))
    const shown = pad ? `0${value}` : value
    if (index === caretGroup)
      caret = text.length + Math.min(caretOffset + (pad ? 1 : 0), shown.length)
    text += shown
    if (!isLast || (closed && value && index < size - 1)) text += shape.sign
  })
  const whole_ = groups.length === size && groups.every((group) => group.length === 2)
  if (shape.hour12 && (whole_ || period !== undefined)) text += ` ${shape.periods[period ?? 0]}`
  if (atEnd || caret < 0 || caretInPeriod) caret = text.length
  return { text, caret }
}

export interface TimeInputOptions extends ControlOptions {
  /** The time, as `14:30`; `null` for none. Set it together with the change handler to control it. */
  value?: IsoTime | null | undefined
  /** The time at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: IsoTime | null | undefined
  /** The earliest time that can be chosen, as `09:00`. An earlier one typed stays, marked wrong. */
  min?: IsoTime | undefined
  /** The latest time that can be chosen, as `18:00`. A later one typed stays, marked wrong. */
  max?: IsoTime | undefined
  /** Minutes the arrow keys move the minutes by, and between the times of the list. Default 1 (the list: 30). */
  step?: number | undefined
  /** Seconds as a third part. The value is then `14:30:05`. */
  seconds?: boolean | undefined
  /** A 12-hour clock with its day period, or a 24-hour one. Default: that of `locale`. */
  hourCycle?: 12 | 24 | undefined
  /** The language of the clock and its words. Default: the provider's, else `en-US`. */
  locale?: string | undefined
  /** Shown while the input is empty. Default `--:--`. */
  placeholder?: string | undefined
  /** A list of times under the input to choose from, every `step` minutes (30 with no step). */
  list?: boolean | undefined
  /** The times of the list instead, as `08:00`, in their order. Ones outside `min` and `max` are left out. */
  times?: readonly IsoTime[] | undefined
  /** Whether the list is open. Set it together with `onOpenChange` to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /** Where the list stands. Default `bottom-start`. */
  placement?: Placement | undefined
  /** Space between the input and the list, in pixels. Default 8. */
  offset?: number | undefined
  /** A button that empties the time. */
  clearable?: boolean | undefined
}

export const timeInputOptionKeys: Record<keyof TimeInputOptions, true> = {
  ...controlOptionKeys,
  value: true,
  defaultValue: true,
  min: true,
  max: true,
  step: true,
  seconds: true,
  hourCycle: true,
  locale: true,
  placeholder: true,
  list: true,
  times: true,
  open: true,
  defaultOpen: true,
  placement: true,
  offset: true,
  clearable: true,
}

/** What a time input shows, as the adapter keeps it. */
export interface TimeInputState {
  /** A name for the ids of the parts. */
  id: string
  /** The id that the input has on the page. */
  inputId: string
  value: IsoTime | null
  /** The text the input holds, as last written; `undefined` for that of the value. */
  text?: string | undefined
  /** Whether the input holds a text that is no time that can be chosen. */
  wrong: boolean
  open: boolean
  /** The time of the list the keys are on. */
  highlighted: IsoTime | null
  options: TimeInputOptions
  locale: string
  texts: Texts
  /** Ids of the field's description and error, for `aria-describedby`. */
  describedBy?: string | undefined
}

/** How the adapter changes what it keeps. */
export interface TimeInputActions {
  setValue(value: IsoTime | null): void
  /** Keeps the text of the input: Vue writes the text it is given at every render. */
  setText(text: string): void
  setWrong(wrong: boolean): void
  setOpen(open: boolean): void
  setHighlighted(time: IsoTime | null): void
}

export interface TimeInputApi<Props = Attrs> {
  /** The time, as `14:30`; `null` for none. */
  value: IsoTime | null
  /** The text of the time, as the input shows it: `14:30`, or `02:30 PM`. */
  text: string
  /** Whether the list is open. */
  open: boolean
  /** Whether the input holds a text that is no time that can be chosen. */
  invalid: boolean
  /** The times of the list. */
  times: IsoTime[]
  /** The text of a time in the shape of the input. */
  format(time: IsoTime): string
  /** Sets the time, `null` for none; a time that cannot be chosen is not taken. */
  setValue(value: IsoTime | null): void
  /** Opens or closes the list. */
  setOpen(open: boolean): void
  /** Empties the time. */
  clear(): void
  /** Moves the focus into the input. */
  focus(): void
  getRootProps(): Props
  getControlProps(): Props
  getInputProps(): Props
  getTriggerProps(): Props
  getClearTriggerProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getItemProps(time: IsoTime): Props
  /** The hidden input that sends the time with a form, as `14:30`. */
  getHiddenInputProps(): Props
}

/** The shape, the step and the limits of a time input. */
export interface TimeInputBounds {
  shape: TimeShape
  /** Minutes the arrow keys move the minutes by. */
  step: number
  min: IsoTime | undefined
  max: IsoTime | undefined
  /** Minutes between the times of the list. */
  listStep: number
}

/** The shape, the step and the limits of a time input, whatever the app gives. */
export function timeInputBounds(options: TimeInputOptions, locale: string): TimeInputBounds {
  const seconds = !!options.seconds
  const shape = timeShapeOf(
    locale,
    options.hourCycle === 12 || options.hourCycle === 24 ? options.hourCycle : undefined,
    seconds,
  )
  const step = minutesOf(options.step, 60)
  const min = toIsoTime(options.min, seconds)
  const max = toIsoTime(options.max, seconds)
  return { shape, step, min, max, listStep: step > 1 ? step : 30 }
}

/** The text shown while a time input is empty. */
export const timePlaceholder = (shape: TimeShape): string =>
  `--${shape.sign}--${shape.seconds ? `${shape.sign}--` : ''}${shape.hour12 ? ' --' : ''}`

/** The id of a time of the list: digits only, so no other part's id can be the same. */
const optionId = (id: string, time: IsoTime) => `${id}-${time.replace(/:/g, '')}`

/** Where a part of a time's text starts and ends, for the caret. */
function partRange(text: string, part: TimePart, shape: TimeShape): [number, number] {
  const digits = text.split(' ')[0] ?? ''
  if (part === 'period') return [digits.length + 1, text.length]
  const index = part === 'hour' ? 0 : part === 'minute' ? 1 : 2
  const start =
    digits.split(shape.sign).slice(0, index).join(shape.sign).length +
    (index ? shape.sign.length : 0)
  return [start, start + 2]
}

/** Engine props of the list's popup: it stands by the input, and the focus stays in the input. */
export function timeListMachineProps(
  id: string,
  options: TimeInputOptions,
  open: boolean,
  onOpenChange: (open: boolean) => void,
  root: () => Element | null,
): Defined<PopoverProps> {
  return {
    id: `${id}-list`,
    // The list's id is the engine's own: it finds the list by it, to close it on Escape or a
    // press outside.
    ids: { content: `${id}-list` },
    open,
    modal: false,
    autoFocus: false,
    portalled: true,
    positioning: { placement: options.placement ?? 'bottom-start', gutter: options.offset ?? 8 },
    onOpenChange: (details) => onOpenChange(details.open),
    // The input and its buttons belong to the list: a press or the focus there keeps it open.
    onInteractOutside: (event) => {
      const target = event.detail.originalEvent.target as Node | null
      if (target && root()?.contains(target)) event.preventDefault()
      keepOpenForToasts(event)
    },
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<PopoverProps>
}

/**
 * Shows the time the keys are on, scrolling its list only: the page stays where it is. A list
 * that has just opened is waited for until the engine has placed it and given it its height.
 */
export function revealTime(id: string, time: IsoTime | null, frames = 10): void {
  if (!time || typeof document === 'undefined') return
  const item = document.getElementById(optionId(id, time))
  const list = document.getElementById(`${id}-list`)
  if (!item || !list) return
  if (!placed(list) && frames > 0) {
    requestAnimationFrame(() => revealTime(id, time, frames - 1))
    return
  }
  // Layout places, which the opening animation's scale does not change.
  const top = item.offsetTop - (item.offsetParent === list ? 0 : list.offsetTop + list.clientTop)
  const height = item.offsetHeight
  const bottom = top + height
  const view = list.clientHeight
  // Far away, as when the list opens on its time: in the middle, with times on both sides. A step
  // of the keys only brings it to the edge.
  if (top < list.scrollTop - height || bottom > list.scrollTop + view + height)
    list.scrollTop = top - (view - height) / 2
  else if (top < list.scrollTop) list.scrollTop = top
  else if (bottom > list.scrollTop + view) list.scrollTop = bottom - view
}

export function connectTimeInput<Props = Attrs>(
  state: TimeInputState,
  actions: TimeInputActions,
  popover: PopoverService | undefined,
  normalize: Normalize,
): TimeInputApi<Props> {
  const part = partsOf<Props>('time-input', normalize)
  const { options, texts } = state
  const words = texts.timeInput
  const { shape, step, min, max, listStep } = timeInputBounds(options, state.locale)
  const pop = popover ? connectPopoverEngine(popover, plain) : undefined
  const listId = `${state.id}-list`
  const locked = !!options.disabled || !!options.readOnly
  const allowed = (time: IsoTime) =>
    (!min || timeSeconds(time) >= timeSeconds(min)) &&
    (!max || timeSeconds(time) <= timeSeconds(max))
  /** The app's own times: each once, whole, and one that can be chosen. */
  const listed = (given: readonly unknown[]) => {
    const kept = new Set<IsoTime>()
    for (const each of given) {
      const time = toIsoTime(each, shape.seconds)
      if (time && allowed(time)) kept.add(time)
    }
    return [...kept]
  }
  const times = !options.list
    ? []
    : Array.isArray(options.times)
      ? listed(options.times)
      : timeOptions(listStep, min, max, shape.seconds)
  const inputEl = () =>
    typeof document === 'undefined'
      ? null
      : (document.getElementById(state.inputId) as HTMLInputElement | null)
  /** Writes a time's text, which is taken: no mark of a refused one stays on the input. */
  const write = (input: HTMLInputElement | null, text: string) => {
    if (input && input.value !== text) input.value = text
    input?.setCustomValidity('')
    actions.setText(text)
  }
  /**
   * Reads the text into the value: a whole allowed time, or none; `final` when typing is over. A
   * text that is not taken is marked with why: the form does not go, and the browser says it.
   */
  const settle = (input: HTMLInputElement, final: boolean) => {
    const text = input.value
    if (!text.trim()) {
      input.setCustomValidity('')
      actions.setWrong(false)
      actions.setValue(null)
      return
    }
    const time = parseTime(text, shape)
    const shaped = time ? formatTime(time, shape) : ''
    if (time && allowed(time) && (final || shaped === text)) {
      if (final) write(input, shaped)
      input.setCustomValidity('')
      actions.setWrong(false)
      actions.setValue(time)
      return
    }
    const outside = !!time && !allowed(time)
    const wrong = final || (outside && shaped === text)
    input.setCustomValidity(wrong ? (outside ? words.unavailable : words.incomplete) : '')
    actions.setValue(null)
    actions.setWrong(wrong)
  }
  const pick = (time: IsoTime) => {
    const input = inputEl()
    write(input, formatTime(time, shape))
    actions.setWrong(false)
    actions.setValue(time)
    actions.setOpen(false)
    input?.focus()
  }
  /** Puts the text of the input in the shape of a time, and the caret where it belongs. */
  const shapeText = (input: HTMLInputElement, inputType?: string, data?: string | null) => {
    const next = editTimeText(
      shape,
      input.value,
      input.selectionStart ?? input.value.length,
      !inputType || /^insertFrom|ReplacementText$/.test(inputType) || (data?.length ?? 0) > 1,
      /^delete/.test(inputType ?? ''),
    )
    if (next.text !== input.value) {
      input.value = next.text
      if (input.ownerDocument.activeElement === input)
        input.setSelectionRange(next.caret, next.caret)
    }
    actions.setText(input.value)
  }
  const move = (delta: number) => {
    if (!times.length) return
    const at = state.highlighted ? times.indexOf(state.highlighted) : -1
    const next =
      at < 0
        ? delta > 0
          ? 0
          : times.length - 1
        : Math.min(Math.max(at + delta, 0), times.length - 1)
    actions.setHighlighted(times[next] ?? null)
  }
  const value = state.value
  const invalid = state.wrong || !!options.invalid
  const shown = state.open && !!options.list
  return {
    value,
    text: value ? formatTime(value, shape) : '',
    open: shown,
    invalid,
    times,
    format: (time) => formatTime(time, shape),
    setValue: (next) => {
      const time = next === null ? null : toIsoTime(next, shape.seconds)
      if (next !== null && (!time || !allowed(time))) return
      write(inputEl(), time ? formatTime(time, shape) : '')
      actions.setWrong(false)
      actions.setValue(time ?? null)
    },
    setOpen: (open) => actions.setOpen(open && !!options.list && !locked),
    clear: () => {
      write(inputEl(), '')
      actions.setWrong(false)
      actions.setValue(null)
    },
    focus: () => inputEl()?.focus(),
    getRootProps: () =>
      part('root', {
        id: `${state.id}-root`,
        'data-disabled': flag(options.disabled),
        'data-readonly': flag(options.readOnly),
        'data-invalid': flag(invalid),
        'data-state': shown ? 'open' : 'closed',
      }),
    getControlProps: () =>
      part('control', pop ? (pop.getAnchorProps() as Attrs) : {}, {
        'data-disabled': flag(options.disabled),
        'data-invalid': flag(invalid),
      }),
    getInputProps: () =>
      part('input', {
        id: state.inputId,
        type: 'text',
        // A 12-hour clock needs a letter for its period.
        inputMode: shape.hour12 ? 'text' : 'numeric',
        autoComplete: 'off',
        autoCorrect: 'off',
        spellCheck: false,
        placeholder: options.placeholder ?? timePlaceholder(shape),
        // Vue writes it as the text at every render: the text as typed, not that of the value.
        defaultValue: state.text ?? (value ? formatTime(value, shape) : ''),
        disabled: options.disabled || undefined,
        readOnly: options.readOnly || undefined,
        required: options.required || undefined,
        form: options.form,
        dir: options.dir,
        'aria-invalid': invalid || undefined,
        'aria-describedby': state.describedBy,
        'data-invalid': flag(invalid),
        ...(options.list && {
          role: 'combobox',
          'aria-haspopup': 'listbox',
          'aria-expanded': shown,
          'aria-controls': listId,
          'aria-autocomplete': 'none',
          'aria-activedescendant':
            shown && state.highlighted ? optionId(state.id, state.highlighted) : undefined,
        }),
        onInput: (event: { currentTarget: HTMLInputElement; nativeEvent?: unknown }) => {
          const native = (event.nativeEvent ?? event) as {
            isComposing?: boolean
            inputType?: string
            data?: string | null
          }
          if (native.isComposing) return
          shapeText(event.currentTarget, native.inputType, native.data)
          settle(event.currentTarget, false)
        },
        // What was composed is typed: one digit is checked as a key is, more are read as a paste.
        onCompositionEnd: (event: { currentTarget: HTMLInputElement; data?: string }) => {
          shapeText(event.currentTarget, 'insertCompositionText', event.data)
          settle(event.currentTarget, false)
        },
        onBlur: (event: { currentTarget: HTMLInputElement }) => settle(event.currentTarget, true),
        onKeyDown: (event: {
          key: string
          altKey?: boolean
          defaultPrevented?: boolean
          currentTarget: HTMLInputElement
          nativeEvent?: { isComposing?: boolean }
          isComposing?: boolean
          preventDefault(): void
        }) => {
          if (event.defaultPrevented || (event.nativeEvent ?? event).isComposing) return
          const input = event.currentTarget
          if (options.list && !locked && event.key === 'ArrowDown' && event.altKey) {
            event.preventDefault()
            actions.setOpen(true)
            return
          }
          if (shown) {
            const keys: Record<string, () => void> = {
              ArrowDown: () => move(1),
              ArrowUp: () => move(-1),
              Home: () => actions.setHighlighted(times[0] ?? null),
              End: () => actions.setHighlighted(times[times.length - 1] ?? null),
              Enter: () => {
                if (state.highlighted) pick(state.highlighted)
              },
            }
            const run = keys[event.key]
            if (run && (event.key !== 'Enter' || state.highlighted)) {
              event.preventDefault()
              run()
              return
            }
          }
          if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && !locked) {
            event.preventDefault()
            const partAt = timePartAt(input.value, input.selectionStart ?? 0, shape)
            const current = parseTime(input.value, shape)
            // A part of a time is not thrown away for another one: it is typed on.
            if (!current && input.value.trim()) return
            const next = stepTime(current, partAt, event.key === 'ArrowUp' ? 1 : -1, {
              step,
              seconds: shape.seconds,
              hour12: shape.hour12,
              min,
            })
            write(input, formatTime(next, shape))
            const [from, to] = partRange(input.value, partAt, shape)
            input.setSelectionRange(from, to)
            settle(input, false)
            return
          }
          if (event.key === 'Enter') settle(input, true)
        },
      }),
    getTriggerProps: () =>
      part('trigger', {
        type: 'button',
        'aria-label': words.openList,
        'aria-haspopup': 'listbox',
        'aria-expanded': shown,
        'aria-controls': listId,
        hidden: !options.list || undefined,
        disabled: locked || undefined,
        'data-state': shown ? 'open' : 'closed',
        // With the pointer the focus stays in the input.
        onPointerDown: (event: { button: number; preventDefault(): void }) => {
          if (event.button === 0) event.preventDefault()
        },
        onClick: (event: { defaultPrevented?: boolean }) => {
          if (event.defaultPrevented || locked) return
          actions.setOpen(!shown)
          inputEl()?.focus()
        },
      }),
    getClearTriggerProps: () =>
      part('clear-trigger', {
        type: 'button',
        'aria-label': words.clear,
        'aria-controls': state.inputId,
        hidden: !options.clearable || locked || (value === null && !state.wrong) || undefined,
        onPointerDown: (event: { button: number; preventDefault(): void }) => {
          if (event.button === 0) event.preventDefault()
        },
        onClick: (event: { defaultPrevented?: boolean }) => {
          if (event.defaultPrevented || locked) return
          const input = inputEl()
          write(input, '')
          actions.setWrong(false)
          actions.setValue(null)
          input?.focus()
        },
      }),
    getPositionerProps: () => {
      const attrs = (pop?.getPositionerProps() ?? {}) as Attrs
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () =>
      part('content', (pop?.getContentProps() ?? {}) as Attrs, {
        role: 'listbox',
        'aria-label': words.list,
        'aria-labelledby': undefined,
        tabIndex: -1,
      }),
    getItemProps: (given) => {
      // An item the app draws may name any text: one that is no time that can be chosen is shown
      // as such, and never becomes the value.
      const time = toIsoTime(given, shape.seconds)
      const usable = !!time && allowed(time)
      return part('item', {
        id: time ? optionId(state.id, time) : undefined,
        role: 'option',
        'aria-selected': !!time && time === value,
        'aria-disabled': !usable || undefined,
        'data-value': time,
        'data-state': time && time === value ? 'checked' : 'unchecked',
        'data-highlighted': flag(!!time && time === state.highlighted),
        'data-disabled': flag(!usable),
        // The focus stays in the input, where typing goes on.
        onPointerDown: (event: { preventDefault(): void }) => event.preventDefault(),
        // Only a pointer that moves takes the highlight: not the list scrolling under one at rest.
        onPointerMove: (event: {
          pointerType?: string
          movementX?: number
          movementY?: number
        }) => {
          if (!pointerMoved(event)) return
          if (usable && state.highlighted !== time) actions.setHighlighted(time)
        },
        onClick: () => {
          if (usable) pick(time)
        },
      })
    },
    getHiddenInputProps: () =>
      part('hidden-input', {
        type: 'hidden',
        name: options.name,
        form: options.form,
        value: value ?? '',
        disabled: options.disabled || undefined,
      }),
  }
}

/** The time of the list to put the keys on when it opens: the value's, or the next one after it. */
export function firstHighlighted(times: IsoTime[], value: IsoTime | null): IsoTime | null {
  if (!times.length) return null
  if (!value) return times[0] ?? null
  const at = timeSeconds(value)
  return times.find((time) => timeSeconds(time) >= at) ?? times[times.length - 1] ?? null
}
