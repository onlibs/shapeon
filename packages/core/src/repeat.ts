/**
 * Repeating events: a part of the iCalendar rule (RFC 5545 `RRULE`) and its exceptions (`EXDATE`),
 * read by our own parser, so that the rules Google Calendar and Outlook give work as they come.
 *
 * The rule works on days: it says on which days an event happens again, counted from the day it
 * starts. The time of day and the time zone are the Calendar's. Everything a hostile rule could
 * make long is bounded: the text, its lists, and the days a rule is checked on.
 */

import { firstOfMonth, monthOfDay, type WallTime, weekdayOfDay } from './time'

export type RepeatFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

/** One weekday of `BYDAY`: 0 for Sunday; `nth` 2 is its second in the month or year, -1 its last, 0 each. */
export interface RepeatWeekday {
  weekday: number
  nth: number
}

/** A day (`20270105`), a moment (`20270105T050000Z`), or a wall time of a zone (`20270105T100000`). */
export type RepeatTime =
  | { day: number }
  | { ms: number }
  | { wall: WallTime; zone?: string | undefined }

/** A rule, as read. */
export interface RepeatRule {
  frequency: RepeatFrequency
  interval: number
  count?: number | undefined
  until?: RepeatTime | undefined
  byDay?: readonly RepeatWeekday[] | undefined
  byMonthDay?: readonly number[] | undefined
  byMonth?: readonly number[] | undefined
  bySetPos?: readonly number[] | undefined
  /** The first day of a week, for `WEEKLY` with an interval: 1 for Monday, as iCalendar has it. */
  weekStart: number
}

/** A rule and the starts it leaves out. */
export interface Repeat {
  rule: RepeatRule
  except: readonly RepeatTime[]
  /** What was left out of the text, said once to the developer. */
  notes: readonly string[]
}

/** The longest text read: a real rule with its exceptions is far shorter. */
const textLimit = 8000
const lineLimit = 100
const listLimit = 60
const exceptLimit = 1000
/** The days a rule with `COUNT` is checked on, at most: about four hundred years of days. */
export const repeatScanLimit = 150_000
/** The last day the engine knows: 9999-12-31. */
const lastDay = 2_932_896

const weekdays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const frequencies: Record<string, RepeatFrequency> = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
}

/** A whole number in a range, or `undefined`: no `1e3`, no `0x10`, no spaces. */
function whole(text: string, min: number, max: number): number | undefined {
  if (!/^[+-]?\d{1,6}$/u.test(text)) return undefined
  const value = Number(text)
  return value >= min && value <= max ? value : undefined
}

/** A list of numbers, none of them 0 unless `zero`; `undefined` if one cannot be read. */
function numbers(text: string, min: number, max: number, zero = false): number[] | undefined {
  const parts = text.split(',')
  if (parts.length > listLimit) return undefined
  const out: number[] = []
  for (const part of parts) {
    const value = whole(part, min, max)
    if (value === undefined || (value === 0 && !zero)) return undefined
    out.push(value)
  }
  return out
}

/** `20270105`, `20270105T100000` or `20270105T050000Z`; `undefined` for anything else. */
export function readRepeatTime(text: string, zone?: string): RepeatTime | undefined {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/u.exec(text)
  if (!match) return undefined
  const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (year < 1000 || month < 1 || month > 12 || date < 1) return undefined
  const day = firstOfMonth(year, month) + date - 1
  if (monthOfDay(day).month !== month) return undefined
  if (match[4] === undefined) return { day }
  const [hour, minute] = [Number(match[4]), Number(match[5])]
  // A leap second is read as the second before it.
  const second = Math.min(Number(match[6]), 59)
  if (hour > 23 || minute > 59 || Number(match[6]) > 60) return undefined
  if (match[7]) return { ms: Date.UTC(year, month - 1, date, hour, minute, second) }
  return { wall: { year, month, day: date, hour, minute, second }, ...(zone && { zone }) }
}

/** The parts of one `RRULE`, or what is wrong with it. */
function readRule(text: string): RepeatRule | string {
  const parts = text.split(';')
  if (parts.length > 16) return 'it has too many parts'
  const seen = new Map<string, string>()
  for (const part of parts) {
    const at = part.indexOf('=')
    if (at < 1) return `"${part.slice(0, 40)}" is not a part of a rule`
    const name = part.slice(0, at).toUpperCase()
    if (seen.has(name)) return `${name} comes twice`
    seen.set(name, part.slice(at + 1).toUpperCase())
  }
  const known = ['FREQ', 'INTERVAL', 'COUNT', 'UNTIL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'BYSETPOS']
  for (const name of seen.keys())
    if (!known.includes(name) && name !== 'WKST') return `${name} is not supported`
  const frequency = frequencies[seen.get('FREQ') ?? '']
  if (!frequency) return `FREQ=${seen.get('FREQ') ?? ''} is not supported`
  const rule: RepeatRule = { frequency, interval: 1, weekStart: 1 }
  const interval = seen.get('INTERVAL')
  if (interval !== undefined) {
    const value = whole(interval, 1, 10_000)
    if (value === undefined) return `INTERVAL=${interval} is not a number from 1 to 10000`
    rule.interval = value
  }
  const count = seen.get('COUNT')
  const until = seen.get('UNTIL')
  if (count !== undefined && until !== undefined) return 'it has both COUNT and UNTIL'
  if (count !== undefined) {
    const value = whole(count, 1, 100_000)
    if (value === undefined) return `COUNT=${count} is not a number from 1 to 100000`
    rule.count = value
  }
  if (until !== undefined) {
    const value = readRepeatTime(until)
    if (!value) return `UNTIL=${until.slice(0, 40)} is not a date`
    rule.until = value
  }
  const byDay = seen.get('BYDAY')
  if (byDay !== undefined) {
    const list = byDay.split(',')
    if (list.length > listLimit) return 'BYDAY has too many days'
    const out: RepeatWeekday[] = []
    for (const one of list) {
      const match = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/u.exec(one)
      const nth = match?.[1] === undefined ? 0 : whole(match[1], -53, 53)
      if (!match || nth === undefined) return `BYDAY=${one.slice(0, 20)} is not a day`
      // A number goes with a month or a year only, as RFC 5545 says.
      if (nth !== 0 && frequency !== 'monthly' && frequency !== 'yearly')
        return `BYDAY=${one} has a number, which only a monthly or yearly rule may have`
      if (nth !== 0 && frequency === 'monthly' && Math.abs(nth) > 5)
        return `BYDAY=${one}: a month has no more than 5 of a day`
      if (match[1] !== undefined && nth === 0) return `BYDAY=${one}: 0 is not a place`
      out.push({ weekday: weekdays.indexOf(match[2] as string), nth })
    }
    rule.byDay = out
  }
  const byMonthDay = seen.get('BYMONTHDAY')
  if (byMonthDay !== undefined) {
    if (frequency === 'weekly') return 'BYMONTHDAY does not go with a weekly rule'
    const list = numbers(byMonthDay, -31, 31)
    if (!list) return `BYMONTHDAY=${byMonthDay.slice(0, 40)} is not a list of days of a month`
    rule.byMonthDay = list
  }
  const byMonth = seen.get('BYMONTH')
  if (byMonth !== undefined) {
    const list = numbers(byMonth, 1, 12)
    if (!list) return `BYMONTH=${byMonth.slice(0, 40)} is not a list of months`
    rule.byMonth = list
  }
  const bySetPos = seen.get('BYSETPOS')
  if (bySetPos !== undefined) {
    const list = numbers(bySetPos, -366, 366)
    if (!list) return `BYSETPOS=${bySetPos.slice(0, 40)} is not a list of places`
    rule.bySetPos = list
  }
  const weekStart = seen.get('WKST')
  if (weekStart !== undefined) {
    const at = weekdays.indexOf(weekStart)
    if (at < 0) return `WKST=${weekStart.slice(0, 20)} is not a day`
    rule.weekStart = at
  }
  return rule
}

/** The values of one `EXDATE` line: `EXDATE;TZID=Asia/Tashkent:20270105T100000,20270112T100000`. */
function readExcept(line: string, out: RepeatTime[]): string | undefined {
  const colon = line.indexOf(':')
  if (colon < 0) return 'an EXDATE line has no values'
  const params = line.slice(0, colon).split(';').slice(1)
  let zone: string | undefined
  for (const param of params) {
    const [name, value = ''] = param.split('=')
    if (name?.toUpperCase() === 'TZID') zone = value.replace(/^"|"$/gu, '')
  }
  for (const text of line.slice(colon + 1).split(',')) {
    if (out.length >= exceptLimit) return `only the first ${exceptLimit} exceptions are read`
    const value = readRepeatTime(text.trim().toUpperCase(), zone)
    if (!value) return `EXDATE value "${text.slice(0, 40)}" is not a date`
    out.push(value)
  }
  return undefined
}

/** The lines of a repeat as the app gives it, unfolded and trimmed, or what is wrong with it. */
export function repeatLines(value: unknown): string[] | { error: string } {
  let lines: string[]
  if (typeof value === 'string') lines = [value]
  else if (Array.isArray(value)) {
    if (value.length > lineLimit) return { error: `it has more than ${lineLimit} lines` }
    lines = []
    for (const line of value) {
      if (typeof line !== 'string') return { error: 'a line is not a text' }
      lines.push(line)
    }
  } else return { error: 'it is not a text or a list of texts' }
  let length = 0
  for (const line of lines) length += line.length
  if (length > textLimit) return { error: `it is longer than ${textLimit} characters` }
  // One text may hold several lines; a line that starts with a space goes on the one before.
  const unfolded = lines
    .join('\n')
    .replace(/\r?\n[ \t]/gu, '')
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
  if (unfolded.length > lineLimit) return { error: `it has more than ${lineLimit} lines` }
  return unfolded
}

/** Whether a line is the rule: `RRULE:…`, `RRULE;X-NAME=1:…`, or a bare `FREQ=…`. */
export const isRuleLine = (line: string): boolean => /^(?:RRULE[;:]|FREQ=)/iu.test(line)

/**
 * A repeat as the app gives it: one rule, `FREQ=WEEKLY;BYDAY=MO`, with or without `RRULE:`, or the
 * lines of an iCalendar event's recurrence, as Google Calendar gives them:
 * `['RRULE:FREQ=WEEKLY;BYDAY=MO', 'EXDATE;TZID=Asia/Tashkent:20270105T100000']`. A text with no
 * rule that can be read is an error: the event is then shown once.
 */
export function readRepeat(value: unknown): Repeat | { error: string } {
  const unfolded = repeatLines(value)
  if (!Array.isArray(unfolded)) return unfolded
  let rule: RepeatRule | undefined
  const except: RepeatTime[] = []
  const notes: string[] = []
  for (const line of unfolded) {
    const upper = line.toUpperCase()
    const name = /^[A-Z-]+/u.exec(upper)?.[0] ?? ''
    if (name === 'RRULE' || name === 'FREQ') {
      if (rule) {
        notes.push('only its first RRULE is read')
        continue
      }
      // `RRULE:…`, or with parameters of its own, `RRULE;X-NAME=1:…`.
      if (name === 'RRULE' && (!/^RRULE[;:]/u.test(upper) || !line.includes(':')))
        return { error: 'its RRULE has no ":"' }
      const text = name === 'RRULE' ? line.slice(line.indexOf(':') + 1) : line
      const read = readRule(text)
      if (typeof read === 'string') return { error: read }
      rule = read
    } else if (name === 'EXDATE') {
      const note = readExcept(line, except)
      if (note) notes.push(note)
    } else if (name === 'DTSTART' || name === 'DTEND') {
      // The event's own `start` and `end` say when it is.
    } else notes.push(`${name || line.slice(0, 20)} is not supported and is left out`)
  }
  if (!rule) return { error: 'it has no RRULE' }
  return { rule, except, notes }
}

/** The candidate days of one period, filtered by the rule, in order, before `BYSETPOS`. */
function periodDays(
  rule: RepeatRule,
  first: number,
  last: number,
  defaults: {
    byDay?: readonly RepeatWeekday[]
    byMonthDay?: readonly number[]
    byMonth?: readonly number[]
  },
): number[] {
  const byDay = rule.byDay ?? defaults.byDay
  const byMonthDay = rule.byMonthDay ?? defaults.byMonthDay
  const byMonth = rule.byMonth ?? defaults.byMonth
  // A place of a weekday counts in its month, or, in a yearly rule with no months, in its year.
  const inYear = rule.frequency === 'yearly' && !rule.byMonth
  const out: number[] = []
  // A month at a time: its numbers are worked out once, not for each of its days.
  let { year, month } = monthOfDay(first)
  for (let monthStart = firstOfMonth(year, month); monthStart <= last; ) {
    const next = firstOfMonth(year, month + 1)
    if (!byMonth || byMonth.includes(month)) {
      const length = next - monthStart
      const yearStart = firstOfMonth(year, 1)
      const yearEnd = firstOfMonth(year + 1, 1) - 1
      for (let day = Math.max(first, monthStart); day <= Math.min(last, next - 1); day++) {
        const date = day - monthStart + 1
        if (
          byMonthDay &&
          !byMonthDay.some((one) => (one > 0 ? one === date : length + one + 1 === date))
        )
          continue
        if (byDay) {
          const weekday = weekdayOfDay(day)
          const from = inYear ? yearStart : monthStart
          const to = inYear ? yearEnd : next - 1
          const matches = byDay.some(
            (one) =>
              one.weekday === weekday &&
              (one.nth === 0 ||
                (one.nth > 0
                  ? Math.floor((day - from) / 7) + 1 === one.nth
                  : -(Math.floor((to - day) / 7) + 1) === one.nth)),
          )
          if (!matches) continue
        }
        out.push(day)
      }
    }
    monthStart = next
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
  if (!rule.bySetPos) return out
  const picked = new Set<number>()
  for (const place of rule.bySetPos) {
    const day = place > 0 ? out[place - 1] : out[out.length + place]
    if (day !== undefined) picked.add(day)
  }
  return [...picked].sort((a, b) => a - b)
}

/** The period a number of steps from the start: its first and last day. */
function period(rule: RepeatRule, start: number, step: number): [number, number] {
  const { year, month } = monthOfDay(start)
  switch (rule.frequency) {
    case 'daily': {
      const day = start + step
      return [day, day]
    }
    case 'weekly': {
      const week = start - ((weekdayOfDay(start) - rule.weekStart + 7) % 7) + step * 7
      return [week, week + 6]
    }
    case 'monthly':
      return [firstOfMonth(year, month + step), firstOfMonth(year, month + step + 1) - 1]
    default:
      return [firstOfMonth(year + step, 1), firstOfMonth(year + step + 1, 1) - 1]
  }
}

/** The first step of the rule whose period may reach `from`. */
function firstStep(rule: RepeatRule, start: number, from: number): number {
  if (from <= start) return 0
  const { year, month } = monthOfDay(start)
  const to = monthOfDay(from)
  let periods: number
  if (rule.frequency === 'daily') periods = from - start
  else if (rule.frequency === 'weekly')
    periods = Math.floor((from - (start - ((weekdayOfDay(start) - rule.weekStart + 7) % 7))) / 7)
  else if (rule.frequency === 'monthly') periods = (to.year - year) * 12 + to.month - month
  else periods = to.year - year
  return Math.max(0, Math.floor(periods / rule.interval)) * rule.interval
}

/**
 * The days an event that starts on `start` happens, from `from` to `to`, by `rule`: its first day
 * always, as RFC 5545 counts it, and no day after `until`. With `COUNT`, the days before `from`
 * are counted too; a rule that finds too few days is checked on `repeatScanLimit` days at most.
 */
export function repeatDays(
  rule: RepeatRule,
  start: number,
  from: number,
  to: number,
  until: number = lastDay,
): number[] {
  const { month, day: date } = monthOfDay(start)
  const defaults =
    rule.byDay || rule.byMonthDay
      ? {}
      : rule.frequency === 'weekly'
        ? { byDay: [{ weekday: weekdayOfDay(start), nth: 0 }] }
        : rule.frequency === 'monthly'
          ? { byMonthDay: [date] }
          : rule.frequency === 'yearly'
            ? { byMonthDay: [date], byMonth: [month] }
            : {}
  const end = Math.min(to, until, lastDay)
  const out: number[] = []
  // With a count, every day from the start counts; without one, the periods before `from` are skipped.
  const counted = rule.count !== undefined
  let count = 0
  let scanned = 0
  if (start >= from && start <= end) out.push(start)
  if (counted) count = 1
  if (counted && count >= (rule.count as number)) return out
  for (let step = counted ? 0 : firstStep(rule, start, from); ; step += rule.interval) {
    const [first, last] = period(rule, start, step)
    if (first > end) break
    scanned += last - first + 1
    if (counted && scanned > repeatScanLimit) break
    for (const day of periodDays(rule, first, last, defaults)) {
      if (day <= start || day > end) continue
      if (counted && ++count > (rule.count as number)) return out
      if (day >= from) out.push(day)
    }
    if (counted && count >= (rule.count as number)) break
  }
  return out
}

const two = (value: number) => String(value).padStart(2, '0')

/** A time of a rule as iCalendar writes it: `20270105`, `20270105T050000Z`, `20270105T100000`. */
export function writeRepeatTime(time: RepeatTime): string {
  if ('day' in time) {
    const { year, month, day } = monthOfDay(time.day)
    return `${year}${two(month)}${two(day)}`
  }
  if ('ms' in time) {
    const at = new Date(time.ms)
    return `${at.getUTCFullYear()}${two(at.getUTCMonth() + 1)}${two(at.getUTCDate())}T${two(at.getUTCHours())}${two(at.getUTCMinutes())}${two(at.getUTCSeconds())}Z`
  }
  const { year, month, day, hour, minute, second } = time.wall
  return `${year}${two(month)}${two(day)}T${two(hour)}${two(minute)}${two(second)}`
}

/** A rule as iCalendar writes it, without `RRULE:`: `FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE`. */
export function writeRule(rule: RepeatRule): string {
  const parts = [`FREQ=${rule.frequency.toUpperCase()}`]
  if (rule.interval !== 1) parts.push(`INTERVAL=${rule.interval}`)
  if (rule.count !== undefined) parts.push(`COUNT=${rule.count}`)
  else if (rule.until) parts.push(`UNTIL=${writeRepeatTime(rule.until)}`)
  if (rule.byMonth) parts.push(`BYMONTH=${rule.byMonth.join(',')}`)
  if (rule.byMonthDay) parts.push(`BYMONTHDAY=${rule.byMonthDay.join(',')}`)
  if (rule.byDay)
    parts.push(
      `BYDAY=${rule.byDay.map((one) => `${one.nth || ''}${weekdays[one.weekday]}`).join(',')}`,
    )
  if (rule.bySetPos) parts.push(`BYSETPOS=${rule.bySetPos.join(',')}`)
  if (rule.weekStart !== 1) parts.push(`WKST=${weekdays[rule.weekStart]}`)
  return parts.join(';')
}

/**
 * The rule of an event moved by `days`: its weekdays and its days of the month move with it;
 * its place in the month or year, its months and its places in the set stay. `undefined` when a
 * day of the month would leave the month: the 31st a day later.
 */
export function shiftRule(rule: RepeatRule, days: number): RepeatRule | undefined {
  if (days === 0) return rule
  const out: RepeatRule = { ...rule }
  if (rule.byDay)
    out.byDay = rule.byDay.map((one) => ({
      weekday: (((one.weekday + days) % 7) + 7) % 7,
      nth: one.nth,
    }))
  if (rule.byMonthDay) {
    const moved = rule.byMonthDay.map((one) => one + days)
    if (moved.some((one, at) => Math.sign(one) !== Math.sign(rule.byMonthDay?.[at] ?? 0)))
      return undefined
    if (moved.some((one) => Math.abs(one) > 31)) return undefined
    out.byMonthDay = moved
  }
  return out
}
