/**
 * The time engine: days, moments and time zones, with the browser's `Intl` and nothing else.
 * The Calendar stands on it, and the resource timeline will.
 *
 * Two kinds of time live here. A day (`2027-01-05`) is the same day everywhere: it is counted as
 * days since 1970-01-01. A moment is one instant for the whole world, counted in milliseconds
 * since 1970-01-01 in UTC; which day and hour it is depends on the zone it is seen from.
 */

import type { IsoDate } from './date-picker'

const msDay = 86_400_000

/** The first and the last year the engine works with: four digits, as ISO writes them. */
const firstYear = 1000
const lastYear = 9999

const isoDay = /^(\d{4})-(\d{2})-(\d{2})$/

/** The number of a day: days since 1970-01-01, the same day in every zone. `undefined` for no day. */
export function dayNumber(date: unknown): number | undefined {
  if (typeof date !== 'string' || date.length !== 10) return undefined
  const match = isoDay.exec(date)
  if (!match) return undefined
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (year < firstYear || month < 1 || month > 12 || day < 1) return undefined
  const ms = Date.UTC(year, month - 1, day)
  // `2027-02-30` would be March 2: not a day of February.
  if (new Date(ms).getUTCDate() !== day) return undefined
  return Math.round(ms / msDay)
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

/** The ISO text of a day by its number: `2027-01-05`. */
export function isoOfDay(day: number): IsoDate {
  const date = new Date(day * msDay)
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

/** The day of the week of a day by its number: 0 for Sunday. 1970-01-01 was a Thursday. */
export const weekdayOfDay = (day: number): number => (((day + 4) % 7) + 7) % 7

/** The year and the month of a day by its number; the month counts from 1. */
export function monthOfDay(day: number): { year: number; month: number; day: number } {
  const date = new Date(day * msDay)
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}

/** The number of the first day of a month; the month counts from 1 and may run past 12 or below 1. */
export const firstOfMonth = (year: number, month: number): number =>
  Math.round(Date.UTC(year, month - 1, 1) / msDay)

/**
 * The same day `count` months later (earlier when below 0), or the month's last day when it is
 * shorter: January 31 and a month is February 28.
 */
export function addMonths(day: number, count: number): number {
  const { year, month, day: date } = monthOfDay(day)
  const first = firstOfMonth(year, month + count)
  const length = firstOfMonth(year, month + count + 1) - first
  return first + Math.min(date, length) - 1
}

/** The first day of the week that holds `day`, for weeks that start on `startOfWeek` (0 for Sunday). */
export const startOfWeekOf = (day: number, startOfWeek: number): number =>
  day - ((weekdayOfDay(day) - startOfWeek + 7) % 7)

/** A moment's wall time in a zone: the numbers a clock on the wall there shows. */
export interface WallTime {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

/** Formats that tell a moment's wall time, one per zone; `null` for a zone the browser does not know. */
const zoneFormats = /* @__PURE__ */ new Map<string, Intl.DateTimeFormat | null>()

/** A zone can come from anywhere: only this many are kept, so that a flood of names costs nothing. */
const zoneLimit = 64

function zoneFormat(zone: string): Intl.DateTimeFormat | null {
  // No zone is this long: such a text is neither read nor kept.
  if (zone.length > 64) return null
  const known = zoneFormats.get(zone)
  if (known !== undefined) return known
  const format = newZoneFormat(zone)
  if (zoneFormats.size >= zoneLimit) zoneFormats.clear()
  zoneFormats.set(zone, format)
  return format
}

/** A format that tells a moment's wall time in a zone; `null` for a zone the browser does not know. */
function newZoneFormat(zone: string): Intl.DateTimeFormat | null {
  let format: Intl.DateTimeFormat | null = null
  try {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      // `hourCycle` is not in the types of the ES2019 target; without it, midnight can be 24.
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    } as Intl.DateTimeFormatOptions)
  } catch {
    // Not a zone: `RangeError`.
  }
  return format
}

/** The zone if the browser knows it, as it names it; else `undefined`. */
export function timeZoneOf(zone: unknown): string | undefined {
  if (typeof zone !== 'string' || zone === '') return undefined
  const format = zoneFormat(zone)
  return format ? format.resolvedOptions().timeZone : undefined
}

/** The zone of the browser, or of the server while it renders; `UTC` when it cannot be told. */
export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

/** The wall time of a moment in a zone the browser knows (see `timeZoneOf`). */
export function wallTimeOf(ms: number, zone: string): WallTime {
  return wallTimeIn(zoneFormat(zone) ?? (zoneFormat('UTC') as Intl.DateTimeFormat), ms)
}

function wallTimeIn(format: Intl.DateTimeFormat, ms: number): WallTime {
  const wall: Record<string, number> = {}
  for (const part of format.formatToParts(ms))
    if (part.type !== 'literal') wall[part.type] = Number(part.value)
  return {
    year: wall.year ?? 1970,
    month: wall.month ?? 1,
    day: wall.day ?? 1,
    // Some engines still write midnight as 24 with `h23`.
    hour: (wall.hour ?? 0) % 24,
    minute: wall.minute ?? 0,
    second: wall.second ?? 0,
  }
}

/** A wall time counted as if it were in UTC: what the offset is measured against. */
const wallMs = (wall: WallTime): number =>
  Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second)

/** How far ahead of UTC a zone's clocks are at a moment, in milliseconds: +5 hours in Tashkent. */
export function offsetAt(ms: number, zone: string): number {
  const second = Math.floor(ms / 1000) * 1000
  return wallMs(wallTimeOf(second, zone)) - second
}

/**
 * A zone read once, as in a list of every zone: the name the browser gives it, and its offset at
 * a moment, as `offsetAt` gives it. Its format is not kept, so that four hundred zones do not push
 * out the few a calendar reads again and again. `undefined` for a zone the browser does not know.
 */
export function readZoneOnce(
  zone: string,
  ms: number,
): { timeZone: string; offset: number } | undefined {
  const format = zone.length > 64 ? null : newZoneFormat(zone)
  if (!format) return undefined
  const second = Math.floor(ms / 1000) * 1000
  return {
    timeZone: format.resolvedOptions().timeZone,
    offset: wallMs(wallTimeIn(format, second)) - second,
  }
}

/** A change of a zone's clocks: summer time starts or ends. */
export interface ClockChange {
  /** The first moment of the new offset, in milliseconds since 1970-01-01 in UTC. */
  ms: number
  /** The offsets before and after it, in milliseconds, as `offsetAt` gives them. */
  before: number
  after: number
}

/** The changes already found, by zone and year: they stay the same while the page is open. */
const clockChanges = /* @__PURE__ */ new Map<string, readonly ClockChange[]>()
const clockChangeLimit = 200

/**
 * The changes of a zone's clocks in a year, counted in UTC: from its first moment on, to the next
 * year's. The offset is read every five days; where two readings differ, the moment of the change
 * is looked for between them, to the second. No two changes of a zone are closer: from 1000 to
 * 2400 the nearest are 6.96 days apart (Boa Vista in 2000, Gaza in 2040), and from 1850 to 2037
 * readings every six hours find the same changes in every zone. 74 readings and about 20 for each
 * change, once per zone and year.
 */
export function clockChangesIn(year: number, zone: string): readonly ClockChange[] {
  const key = `${zone}\u0000${year}`
  const known = clockChanges.get(key)
  if (known) return known
  const found: ClockChange[] = []
  // From the last second before the year: a change is found at the first second of its offset,
  // so one at the very start of the year is this year's, and one at the start of the next is not.
  const end = Date.UTC(year + 1, 0, 1) - 1000
  let at = Date.UTC(year, 0, 1) - 1000
  let offset = offsetAt(at, zone)
  while (at < end) {
    const next = Math.min(at + 5 * msDay, end)
    const then = offsetAt(next, zone)
    if (then !== offset) {
      // The last second of the old offset and the first of another close in on each other.
      let low = at
      let high = next
      while (high - low > 1000) {
        const middle = low + Math.floor((high - low) / 2000) * 1000
        if (offsetAt(middle, zone) === offset) low = middle
        else high = middle
      }
      found.push({ ms: high, before: offset, after: then })
    }
    at = next
    offset = then
  }
  if (clockChanges.size >= clockChangeLimit) clockChanges.clear()
  clockChanges.set(key, found)
  return found
}

/**
 * The moment of a wall time in a zone. A time that clocks skip when they go forward (02:30 on
 * the night summer time starts) is taken after the jump, 03:30; a time they pass twice when they
 * go back is the first of the two. This is what `Temporal` calls `compatible`, and what people
 * mean: the meeting still happens, in the same hour of the clock.
 */
export function momentOfWall(wall: WallTime, zone: string): number {
  const local = wallMs(wall)
  // The offsets on either side of any change near this time: changes are months apart.
  const before = offsetAt(local - msDay, zone)
  const after = offsetAt(local + msDay, zone)
  const early = local - before
  const late = local - after
  const fits = (moment: number, offset: number) => offsetAt(moment, zone) === offset
  const earlyFits = fits(early, before)
  const lateFits = fits(late, after)
  if (earlyFits && lateFits) return Math.min(early, late)
  if (earlyFits) return early
  if (lateFits) return late
  // A time the clocks skip: with the offset from before the jump, it lands after it.
  return early
}

const isoMoment =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?(Z|[+-]\d{2}(?::?\d{2})?)?$/i

/** What a moment was written as: a day with no time, or a time with or without its offset. */
export interface MomentText {
  /** The moment, in milliseconds since 1970-01-01 in UTC. */
  ms: number
  /** It was a day alone: `2027-01-05`. */
  dateOnly: boolean
}

/** Moments already read, by their text and zone: an app gives the same events again and again. */
const moments = /* @__PURE__ */ new Map<string, MomentText | null>()
const momentLimit = 20_000

/**
 * Reads a moment: ISO text with `Z` or an offset (`2027-01-05T05:00:00Z`, `…T10:00+05:00`) is one
 * instant; without one (`2027-01-05T10:00`, or the day alone) it is a wall time in `zone`. A `Date`
 * is its instant. `undefined` for anything else, a year outside 1000 to 9999 included.
 */
export function readMoment(value: unknown, zone: string): MomentText | undefined {
  if (value instanceof Date) {
    const ms = value.getTime()
    return Number.isFinite(ms) && inYears(ms) ? { ms, dateOnly: false } : undefined
  }
  if (typeof value !== 'string' || value.length > 40) return undefined
  const key = `${zone}\u0000${value}`
  const known = moments.get(key)
  if (known !== undefined) return known ?? undefined
  const read = parseMoment(value.trim(), zone)
  if (moments.size >= momentLimit) moments.clear()
  moments.set(key, read ?? null)
  return read
}

const inYears = (ms: number) => {
  const year = new Date(ms).getUTCFullYear()
  return year >= firstYear && year <= lastYear
}

function parseMoment(text: string, zone: string): MomentText | undefined {
  const match = isoMoment.exec(text)
  if (!match) return undefined
  const date = dayNumber(`${match[1]}-${match[2]}-${match[3]}`)
  if (date === undefined) return undefined
  const dateOnly = match[4] === undefined
  const hour = Number(match[4] ?? 0)
  const minute = Number(match[5] ?? 0)
  const second = Number(match[6] ?? 0)
  // `24:00` is not read: ISO allows it, but it is the next day's 00:00.
  if (hour > 23 || minute > 59 || second > 59) return undefined
  const fraction = match[7] ? Math.floor(Number(`0.${match[7]}`) * 1000) : 0
  const sign = match[8]
  const { year, month, day } = monthOfDay(date)
  const wall: WallTime = { year, month, day, hour, minute, second }
  let ms: number
  if (sign === undefined) ms = momentOfWall(wall, zone)
  else if (sign === 'Z' || sign === 'z') ms = wallMs(wall)
  else {
    const digits = sign.slice(1).replace(':', '')
    const hours = Number(digits.slice(0, 2))
    const minutes = Number(digits.slice(2) || 0)
    if (hours > 23 || minutes > 59) return undefined
    const offset = (hours * 60 + minutes) * 60_000 * (sign[0] === '-' ? -1 : 1)
    ms = wallMs(wall) - offset
  }
  ms += fraction
  return inYears(ms) ? { ms, dateOnly } : undefined
}

/** The number of the day a moment falls on in a zone. */
export function dayInZone(ms: number, zone: string): number {
  const wall = wallTimeOf(ms, zone)
  return Math.round(Date.UTC(wall.year, wall.month - 1, wall.day) / msDay)
}

/**
 * The first moment of a day in a zone: its midnight, or the first time its clocks show where
 * they skip midnight (in some zones summer time starts at 00:00).
 */
export function startOfDayIn(day: number, zone: string): number {
  const { year, month, day: date } = monthOfDay(day)
  return momentOfWall({ year, month, day: date, hour: 0, minute: 0, second: 0 }, zone)
}

/** The time of day a moment shows in a zone, as `14:30`. */
export function timeOfDayIn(ms: number, zone: string): string {
  const wall = wallTimeOf(ms, zone)
  return `${pad(wall.hour)}:${pad(wall.minute)}`
}
