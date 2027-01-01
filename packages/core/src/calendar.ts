/**
 * A calendar of events: the month of a day, with the events on its days. An event of several
 * days runs as one bar across them; the events that do not fit a day are counted in its
 * "+2 more", which shows the whole week.
 */

import { type Attrs, flag, keysOf, type Normalize, partsOf, warn } from './attrs'
import type { IsoDate } from './date-picker'
import { checkItems, type ItemData, type ItemValue, keyOf } from './items'
import { type CalendarWords, type Texts, weekStartOf } from './texts'
import {
  addMonths,
  dayInZone,
  dayNumber,
  firstOfMonth,
  isoOfDay,
  localTimeZone,
  monthOfDay,
  readMoment,
  startOfWeekOf,
  timeOfDayIn,
  timeZoneOf,
  weekdayOfDay,
} from './time'
import { formatTime, type TimeShape, timeShapeOf } from './time-input'

declare const process: { env: { NODE_ENV?: string } }

/** One event. Extra fields are kept and come back in `onEventClick`. */
export interface CalendarEventData<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  /**
   * When it starts. A time with no offset, `2027-01-05T10:00`, is the wall time of its
   * `timeZone`, else of the calendar's; with `Z` or an offset (`2027-01-05T05:00:00Z`,
   * `…T10:00+05:00`) it is one instant; a `Date` is its instant. A day alone, `2027-01-05`,
   * makes an all-day event.
   */
  start: string | Date
  /**
   * When it ends, in the same forms: a moment after `start`, not included (an event of 10:00 to
   * 11:00 ends at 11:00), or for an all-day event its last day, included. Default: `start`.
   */
  end?: string | Date | undefined
  /**
   * An event of whole days, with no time: the same days in every time zone. Default: whether
   * `start` is a day alone.
   */
  allDay?: boolean | undefined
  /** The time zone its times are written in, as `Asia/Tashkent`. Default: the calendar's. */
  timeZone?: string | undefined
  /** Its colour, as a CSS colour: `#2563eb`, `rgb(…)`, `oklch(…)` or `var(--brand)`. */
  color?: string | undefined
}

export interface CalendarOptions<Event extends CalendarEventData = CalendarEventData> {
  /** The events. Each `value` once: it names the event. */
  events?: readonly Event[] | undefined
  /**
   * The day the calendar is on: its month is shown. Set it together with the change handler to
   * control it. Default: today.
   */
  date?: IsoDate | undefined
  /** The day at first, when `date` is not set. */
  defaultDate?: IsoDate | undefined
  /**
   * The time zone the calendar shows the events in, as `Asia/Tashkent`. Default: the browser's,
   * once the calendar is on the page; UTC on the server and in the first render over its HTML.
   * With server rendering, give it: the server and the browser then draw the same times.
   */
  timeZone?: string | undefined
  /**
   * The language of the names of months and days, as for `Intl`. Default: the provider's, else
   * `en-US`.
   */
  locale?: string | undefined
  /** The first day of a week: 0 for Sunday, 1 for Monday. Default: from `locale`. */
  startOfWeek?: number | undefined
  /** A 12-hour clock with AM and PM, or 24 hours. Default: the one of `locale`. */
  hourCycle?: 12 | 24 | undefined
  /**
   * How many events a day shows; past that, the last place says "+2 more". Default 3;
   * `Infinity` shows them all.
   */
  maxEvents?: number | undefined
  /** Called when an event is clicked, or pressed with Enter or Space. */
  onEventClick?: ((event: Event) => void) | undefined
}

export const calendarOptionKeys: Record<keyof CalendarOptions, true> =
  /* @__PURE__ */ keysOf<CalendarOptions>(() => ({
    events: true,
    date: true,
    defaultDate: true,
    timeZone: true,
    locale: true,
    startOfWeek: true,
    hourCycle: true,
    maxEvents: true,
    onEventClick: true,
  }))

/** What a calendar shows, as the adapter keeps it. */
export interface CalendarState<Event extends CalendarEventData = CalendarEventData> {
  /** A name for the ids of the parts. */
  id: string
  /** The day the calendar is on: the app's, or the calendar's own while it is not controlled. */
  date: IsoDate | undefined
  /** The day that the arrow keys move from; `null` for the one the calendar picks. */
  focused: IsoDate | null
  /** An event or a "+2 more" of that day that has the focus, by its id; `null` for the day. */
  item: string | null
  /** The weeks that show all their events, by the month and their first day: `2027-01/2026-12-28`. */
  expanded: readonly string[]
  options: CalendarOptions<Event>
  texts: Texts
  /**
   * Whether the calendar is on a page in the browser: false on the server and in the first
   * render over its HTML. Until then the browser's time zone is not read and today is not
   * marked, so the server's HTML and the browser's first render are the same.
   */
  mounted: boolean
}

/** How the adapter changes what it keeps. */
export interface CalendarActions {
  /** Takes the day the calendar is on. */
  setDate(date: IsoDate): void
  /** Takes the day the keys move from, and which of its events has the focus. */
  setFocused(day: IsoDate | null, item: string | null): void
  setExpanded(weeks: string[]): void
}

/** What a calendar keeps between renders and does not draw. The adapter makes one and keeps it. */
export interface CalendarRuntime {
  /** The element that takes the focus once the calendar is drawn: the day or the event keys went to. */
  focusId?: string | undefined
}

/** A runtime for a new calendar. */
export const createCalendarRuntime = (): CalendarRuntime => ({})

/** One event on the days of one week: a bar across several days, or an event of one. */
export interface CalendarEventView<Event extends CalendarEventData = CalendarEventData> {
  event: Event
  /** Names the event in this week: an event of two weeks has a part in each. */
  key: string
  allDay: boolean
  /** Its row in the week, from 0 at the top. */
  slot: number
  /** How many days of the week it covers, from its own day on. */
  span: number
  /** It began before this week, or before the days the calendar shows. */
  startsBefore: boolean
  /** It goes on after this week. */
  endsAfter: boolean
  /** The time it starts, as `10:00`, for an event of one day with a time; else empty. */
  time: string
  /** The event with its time or its days, for screen readers. */
  label: string
}

/** One day of the month, or of the days of the months around it that fill its first and last weeks. */
export interface CalendarDayView<Event extends CalendarEventData = CalendarEventData> {
  date: IsoDate
  /** The day of the month, from 1. */
  day: number
  /** The day of the week, 0 for Sunday. */
  weekday: number
  /** It is of the month before or after. */
  outside: boolean
  /** It is today; marked in the browser only, once the calendar is on the page. */
  today: boolean
  /** The arrow keys move from it. */
  focused: boolean
  /** The events that are drawn from this day on: those that start here, or start the week here. */
  events: CalendarEventView<Event>[]
  /** How many events are on this day. */
  count: number
  /**
   * How many of them do not fit while the week is closed: its "+2 more" counts them. Once the
   * week is opened they are shown, and the same button says "Show less".
   */
  more: number
  /** The day and its number of events, for screen readers. */
  label: string
}

/** One week of the month: seven days. */
export interface CalendarWeekView<Event extends CalendarEventData = CalendarEventData> {
  /** Its first day. */
  key: IsoDate
  days: CalendarDayView<Event>[]
  /** The rows its days make room for: the kit sets their height by it. */
  slots: number
  /** It shows all its events, after a "+2 more" was pressed. */
  expanded: boolean
}

/** A day of the week, for the head of the month. */
export interface CalendarWeekdayView {
  /** 0 for Sunday. */
  weekday: number
  /** Its short name: `Mon`. */
  short: string
  /** Its whole name: `Monday`. */
  long: string
}

/** What an event part needs: the event in its week. */
export interface CalendarEventProps<Event extends CalendarEventData = CalendarEventData> {
  /** The event in its week, one of the `events` of a day of `weeks`. */
  event: CalendarEventView<Event>
}

/** What a day part needs: the day. */
export interface CalendarDayProps<Event extends CalendarEventData = CalendarEventData> {
  /** The day, one of the `days` of a week of `weeks`. */
  day: CalendarDayView<Event>
}

/** What a week part needs: the week. */
export interface CalendarWeekProps<Event extends CalendarEventData = CalendarEventData> {
  /** The week, one of `weeks`. */
  week: CalendarWeekView<Event>
}

/** What a part of the head of the month needs: a day of the week. */
export interface CalendarWeekdayProps {
  /** The day of the week, one of `weekdays`. */
  weekday: CalendarWeekdayView
}

/** State and attributes of a calendar, for your own markup. */
export interface CalendarApi<Event extends CalendarEventData = CalendarEventData, Props = Attrs> {
  /** The day the calendar is on. */
  date: IsoDate
  /** Today, in the calendar's time zone. */
  today: IsoDate
  /** The time zone the events are shown in. */
  timeZone: string
  /** The month shown: `January 2027`. */
  title: string
  /** The days of the week, in the order of the head of the month. */
  weekdays: CalendarWeekdayView[]
  /** The weeks of the month shown, each with its days and their events. */
  weeks: CalendarWeekView<Event>[]
  /** How the keys work in the calendar, for screen readers. */
  instructions: string
  /** Shows the month of a day. */
  setDate(date: IsoDate): void
  /** Shows the month before. */
  goToPrev(): void
  /** Shows the month after. */
  goToNext(): void
  /** Shows the month of today. */
  goToToday(): void
  /** Puts the focus on the day the keys move from. */
  focus(): void
  /** Called by the adapter once the calendar is drawn: moves the focus where the keys took it. */
  settle(): void
  getRootProps(): Props
  getHeaderProps(): Props
  getTitleProps(): Props
  getPrevTriggerProps(): Props
  getNextTriggerProps(): Props
  getTodayTriggerProps(): Props
  getGridProps(): Props
  getHeadProps(): Props
  getWeekdayProps(weekday: CalendarWeekdayView): Props
  getWeekProps(props: CalendarWeekProps<Event>): Props
  getDayProps(props: CalendarDayProps<Event>): Props
  getDayNumberProps(props: CalendarDayProps<Event>): Props
  getEventProps(props: CalendarEventProps<Event>): Props
  getEventTimeProps(props: CalendarEventProps<Event>): Props
  getEventTitleProps(props: CalendarEventProps<Event>): Props
  getMoreProps(props: CalendarDayProps<Event>): Props
  /** The text of a day's "+2 more": `+2 more`, or `Show less` once its week is opened. */
  moreText(day: CalendarDayView<Event>): string
  getInstructionsProps(): Props
}

/** Where an event falls, read once from what the app gave. */
interface Placed<Event extends CalendarEventData> {
  event: Event
  key: string
  /** Its place in `events`: the last thing that orders events. */
  index: number
  allDay: boolean
  /** Its start and end as moments; an all-day event's are those of its days in its zone. */
  start: number
  end: number
  /** Its first and last day, as day numbers, in the calendar's zone (an all-day event's own). */
  first: number
  last: number
}

type Where = Omit<Placed<CalendarEventData>, 'event' | 'key' | 'index'>

/** Where each event fell the last time, with what it was read from: events come again and again. */
const placements = /* @__PURE__ */ new WeakMap<object, { from: string; where: Where | null }>()

const said = /* @__PURE__ */ new Set<string>()

/** Each mistake once: a calendar renders again and again. */
function once(message: string): void {
  if (process.env.NODE_ENV === 'production' || said.has(message)) return
  said.add(message)
  warn(message)
}

/** A value the app gave, as text for a key or a warning: it never throws, whatever it is. */
function textOf(value: unknown): string {
  if (value instanceof Date) return `@${Date.prototype.getTime.call(value)}`
  // An object may have no `toString`, or one that throws: it is no moment, a zone or a colour.
  if (typeof value === 'object' && value !== null) return '[object]'
  if (typeof value === 'function') return '[function]'
  return String(value)
}

/** Where an event falls in `zone`, or `null` when its start cannot be read. */
function place(event: CalendarEventData, zone: string): Where | null {
  const from = [
    zone,
    textOf(event.start),
    textOf(event.end),
    textOf(event.allDay),
    textOf(event.timeZone),
  ].join('\u0000')
  const known = placements.get(event)
  if (known && known.from === from) return known.where
  const where = placeNew(event, zone)
  placements.set(event, { from, where })
  return where
}

function placeNew(event: CalendarEventData, zone: string): Where | null {
  const name = `Calendar: the event "${keyOf(event)}"`
  let own = zone
  if (event.timeZone !== undefined) {
    const known = timeZoneOf(event.timeZone)
    if (known) own = known
    else once(`${name} has a time zone the browser does not know: "${textOf(event.timeZone)}".`)
  }
  const start = readMoment(event.start, own)
  if (!start) {
    once(`${name} has no start that can be read, and is not shown: "${textOf(event.start)}".`)
    return null
  }
  const end = event.end === undefined ? undefined : readMoment(event.end, own)
  if (event.end !== undefined && !end)
    once(`${name} has an end that cannot be read: "${textOf(event.end)}". It ends as it starts.`)
  // Only a yes or a no: anything else the app gives is as if it gave none.
  const allDay = typeof event.allDay === 'boolean' ? event.allDay : start.dateOnly
  if (allDay) {
    // Whole days are the same days everywhere: the ones the event has in its own zone.
    const first = dayInZone(start.ms, own)
    let last = end ? dayInZone(end.ms, own) : first
    if (last < first) {
      once(`${name} ends before it starts. It is shown on its first day.`)
      last = first
    }
    return { allDay, start: start.ms, end: end?.ms ?? start.ms, first, last }
  }
  let stop = end?.ms ?? start.ms
  if (stop < start.ms) {
    once(`${name} ends before it starts. It ends as it starts.`)
    stop = start.ms
  }
  const first = dayInZone(start.ms, zone)
  // The end is not included: an event until midnight is on its own day only.
  const last = stop > start.ms ? dayInZone(stop - 1, zone) : first
  return { allDay, start: start.ms, end: stop, first, last }
}

/** The events that fall on the days from `from` to `to`, where the calendar's zone puts them. */
export function calendarPlaced<Event extends CalendarEventData>(
  events: readonly Event[],
  zone: string,
  from: number,
  to: number,
): Placed<Event>[] {
  const out: Placed<Event>[] = []
  events.forEach((event, index) => {
    if (!event || typeof event !== 'object') return
    const where = place(event, zone)
    if (where && where.first <= to && where.last >= from)
      out.push({ ...where, event, key: keyOf(event), index })
  })
  return out
}

/** One event on one week, as the layout of the week places it. */
interface Segment<Event extends CalendarEventData> {
  placed: Placed<Event>
  /** Its first day in the week, from 0, and how many days it covers. */
  column: number
  span: number
  slot: number
  hidden: boolean
}

/** Bars first, then the events of one day: bars run across the top of the week, as people expect. */
const isBar = (one: Placed<CalendarEventData>) => one.allDay || one.last > one.first

/**
 * The layout of one week: each event in the first row where none of its days is taken, bars
 * first (earlier, then longer first), then the events of one day by their time. With a limit, a
 * day with more events than it shows keeps its last row for "+2 more", and an event is shown
 * only if its row fits on every day it covers.
 */
export function calendarWeekLayout<Event extends CalendarEventData>(
  placed: readonly Placed<Event>[],
  weekStart: number,
  limit: number,
): { segments: Segment<Event>[]; rows: number; counts: number[]; more: number[] } {
  const weekEnd = weekStart + 6
  const segments: Segment<Event>[] = placed
    .filter((one) => one.first <= weekEnd && one.last >= weekStart)
    .map((one) => {
      const column = Math.max(one.first, weekStart) - weekStart
      const span = Math.min(one.last, weekEnd) - weekStart - column + 1
      return { placed: one, column, span, slot: 0, hidden: false }
    })
  segments.sort((a, b) => {
    const bars = Number(isBar(b.placed)) - Number(isBar(a.placed))
    if (bars !== 0) return bars
    if (a.column !== b.column) return a.column - b.column
    if (isBar(a.placed)) {
      if (a.span !== b.span) return b.span - a.span
      if (a.placed.allDay !== b.placed.allDay) return a.placed.allDay ? -1 : 1
    }
    if (a.placed.start !== b.placed.start) return a.placed.start - b.placed.start
    return a.placed.index - b.placed.index
  })
  const taken: boolean[][] = []
  for (const segment of segments) {
    let slot = 0
    const free = (row: boolean[] | undefined) => {
      for (let day = segment.column; day < segment.column + segment.span; day++)
        if (row?.[day]) return false
      return true
    }
    while (!free(taken[slot])) slot++
    const row = taken[slot] ?? []
    taken[slot] = row
    for (let day = segment.column; day < segment.column + segment.span; day++) row[day] = true
    segment.slot = slot
  }
  const counts = Array.from({ length: 7 }, () => 0)
  for (const segment of segments)
    for (let day = segment.column; day < segment.column + segment.span; day++)
      counts[day] = (counts[day] ?? 0) + 1
  const more = Array.from({ length: 7 }, () => 0)
  if (Number.isFinite(limit)) {
    const fits = counts.map((count) => (count > limit ? limit - 1 : limit))
    for (const segment of segments) {
      let room = Number.POSITIVE_INFINITY
      for (let day = segment.column; day < segment.column + segment.span; day++)
        room = Math.min(room, fits[day] ?? 0)
      segment.hidden = segment.slot >= room
      if (segment.hidden)
        for (let day = segment.column; day < segment.column + segment.span; day++)
          more[day] = (more[day] ?? 0) + 1
    }
  }
  return { segments, rows: taken.length, counts, more }
}

/** The number of events a day shows: a whole number from 1, or `Infinity`. */
function limitOf(max: unknown): number {
  if (max === Number.POSITIVE_INFINITY) return max
  if (typeof max === 'number' && Number.isFinite(max) && max >= 1) return Math.floor(max)
  if (max !== undefined) once(`Calendar: \`maxEvents\` is a whole number from 1, or Infinity.`)
  return 3
}

const weekStartFrom = (value: unknown, locale: string): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6
    ? value
    : weekStartOf(locale)

/** A CSS colour that can only be a colour: no `url()`, nothing that ends the declaration. */
const safeColor =
  /^(?:#[\da-f]{3,8}|[a-z]{3,30}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([\w\s.,%/+-]{1,80}\)|var\(--[\w-]{1,60}\))$/i

/** The colour of an event, if it is one that is safe to set. */
export function calendarColor(color: unknown): string | undefined {
  if (typeof color !== 'string' || !safeColor.test(color.trim())) {
    if (color !== undefined) once(`Calendar: "${textOf(color)}" is not a colour an event can have.`)
    return undefined
  }
  return color.trim()
}

/** The calendar's own words, only when they are of the language asked for. */
function wordsFor(texts: Texts, locale: string): CalendarWords | undefined {
  const words = texts.datePicker.words
  const language = (tag: string) => tag.split('-')[0]?.toLowerCase()
  return words && language(locale) === language(words.language) ? words : undefined
}

const formats = /* @__PURE__ */ new Map<string, Intl.DateTimeFormat>()

/** A format of days in the Gregorian calendar with Latin digits, one per language and shape. */
function formatOf(locale: string, shape: 'title' | 'date' | 'short' | 'long'): Intl.DateTimeFormat {
  const key = `${locale}\u0000${shape}`
  let format = formats.get(key)
  if (!format) {
    const parts: Intl.DateTimeFormatOptions =
      shape === 'title'
        ? { month: 'long', year: 'numeric' }
        : shape === 'date'
          ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
          : { weekday: shape }
    try {
      format = new Intl.DateTimeFormat(locale, {
        ...parts,
        calendar: 'gregory',
        numberingSystem: 'latn',
        timeZone: 'UTC',
        // `calendar` and `numberingSystem` are not in the types of the ES2019 target.
      } as Intl.DateTimeFormatOptions)
    } catch {
      format = new Intl.DateTimeFormat('en-US', { ...parts, timeZone: 'UTC' })
    }
    if (formats.size > 64) formats.clear()
    formats.set(key, format)
  }
  return format
}

const shapes = /* @__PURE__ */ new Map<string, TimeShape>()

function timeShape(locale: string, hourCycle: 12 | 24 | undefined): TimeShape {
  const key = `${locale}\u0000${hourCycle}`
  let shape = shapes.get(key)
  if (!shape) {
    shape = timeShapeOf(locale, hourCycle === 12 || hourCycle === 24 ? hourCycle : undefined)
    if (shapes.size > 64) shapes.clear()
    shapes.set(key, shape)
  }
  return shape
}

const msDay = 86_400_000

/** A key as a part of an id: letters, digits and `-` stay, the rest is spelled out, `_` too. */
const idPart = (key: string): string =>
  key.replace(/[^A-Za-z0-9-]/gu, (sign) => `_${sign.codePointAt(0)?.toString(16)}_`)

/** The keys that move between days, and how many days each goes. */
const dayKeys: Record<string, number> = { ArrowUp: -7, ArrowDown: 7 }

export function connectCalendar<Event extends CalendarEventData = CalendarEventData, Props = Attrs>(
  state: CalendarState<Event>,
  actions: CalendarActions,
  runtime: CalendarRuntime,
  normalize: Normalize,
): CalendarApi<Event, Props> {
  const part = partsOf<Props>('calendar', normalize)
  const { options, texts, id } = state
  const words = texts.calendar
  const events = Array.isArray(options.events) ? options.events : []
  checkItems('Calendar events', events)
  let zone = timeZoneOf(options.timeZone)
  if (!zone) {
    if (options.timeZone !== undefined)
      once(`Calendar: the browser does not know the time zone "${textOf(options.timeZone)}".`)
    zone = (state.mounted && timeZoneOf(localTimeZone())) || 'UTC'
  }
  if (typeof document === 'undefined') {
    if (options.timeZone === undefined)
      once(
        'Calendar: on the server, give it `timeZone`: until the page runs, its times are in UTC.',
      )
    if (state.date === undefined)
      once(
        'Calendar: on the server, give it `date` or `defaultDate`: the month of today may differ in the browser.',
      )
  }
  const locale =
    typeof options.locale === 'string' && options.locale ? options.locale : texts.locale
  const own = wordsFor(texts, locale)
  const weekStart = weekStartFrom(options.startOfWeek, locale)
  const limit = limitOf(options.maxEvents)
  const shape = timeShape(locale, options.hourCycle)
  const today = dayInZone(Date.now(), zone)
  // Today is marked in the browser only: the server's day may not be the reader's.
  const marked = state.mounted ? today : undefined
  const given = state.date === undefined ? undefined : dayNumber(state.date)
  if (state.date !== undefined && given === undefined)
    once(`Calendar: \`date\` is a day as \`2027-01-05\`, not "${textOf(state.date)}".`)
  const date = given ?? today
  const { year, month } = monthOfDay(date)
  const monthKey = isoOfDay(firstOfMonth(year, month)).slice(0, 7)
  const firstDay = firstOfMonth(year, month)
  const lastDay = firstOfMonth(year, month + 1) - 1
  const gridStart = startOfWeekOf(firstDay, weekStart)
  const weekCount = (startOfWeekOf(lastDay, weekStart) - gridStart) / 7 + 1
  const gridEnd = gridStart + weekCount * 7 - 1
  const inGrid = (day: number) => day >= gridStart && day <= gridEnd
  const focusedGiven = state.focused === null ? undefined : dayNumber(state.focused)
  // The keys start on the day the calendar is on, or the first of the month it shows.
  const focused =
    focusedGiven !== undefined && inGrid(focusedGiven)
      ? focusedGiven
      : date >= firstDay && date <= lastDay
        ? date
        : firstDay

  const dateText = (day: number) => {
    const { year: y, month: m, day: d } = monthOfDay(day)
    return own
      ? own.date(d, m, y, weekdayOfDay(day))
      : formatOf(locale, 'date').format(new Date(day * msDay))
  }
  const title = own ? own.title(month, year) : formatOf(locale, 'title').format(firstDay * msDay)
  const weekdays: CalendarWeekdayView[] = Array.from({ length: 7 }, (_, at) => {
    const weekday = (weekStart + at) % 7
    // 1970-01-04 was a Sunday.
    const sample = new Date((3 + weekday) * msDay)
    return {
      weekday,
      short: own?.weekdaysShort[weekday] ?? formatOf(locale, 'short').format(sample),
      long: own?.weekdays[weekday] ?? formatOf(locale, 'long').format(sample),
    }
  })

  const ids = {
    title: `${id}-title`,
    grid: `${id}-grid`,
    instructions: `${id}-instructions`,
  }
  const dayId = (day: IsoDate) => `${id}-day-${day}`
  const moreId = (day: IsoDate) => `${id}-more-${day}`
  const time = (ms: number) => formatTime(timeOfDayIn(ms, zone), shape)
  const whenOf = (placed: Placed<Event>) => {
    if (placed.allDay)
      return placed.last === placed.first
        ? words.allDay
        : words.range(dateText(placed.first), dateText(placed.last))
    if (placed.last === placed.first)
      return placed.end === placed.start
        ? time(placed.start)
        : words.range(time(placed.start), time(placed.end))
    return words.range(
      words.at(dateText(placed.first), time(placed.start)),
      words.at(dateText(dayInZone(placed.end, zone)), time(placed.end)),
    )
  }

  const placed = calendarPlaced(events, zone, gridStart, gridEnd)
  const expanded = new Set(state.expanded)
  /** The ids of the events and the "+2 more" of each shown day, top to bottom: the keys go through them. */
  const itemsOfDay = new Map<IsoDate, string[]>()
  // The number of each day drawn: the grid of December 9999 goes on into a year with no ISO day.
  const numberOf = new Map<IsoDate, number>()
  /** The days each event part covers: a click on it puts the keys on the first. */
  const daysOfItem = new Map<string, IsoDate[]>()
  const eventOf = new Map<string, CalendarEventView<Event>>()
  const weeks: CalendarWeekView<Event>[] = []
  for (let week = 0; week < weekCount; week++) {
    const start = gridStart + week * 7
    const key = isoOfDay(start)
    const open = expanded.has(`${monthKey}/${key}`)
    const layout = calendarWeekLayout(placed, start, open ? Number.POSITIVE_INFINITY : limit)
    const closed = open ? calendarWeekLayout(placed, start, limit) : layout
    const overflows = closed.more.some((count) => count > 0)
    const drawn = layout.segments.filter((segment) => !segment.hidden)
    const views = drawn.map((segment): CalendarEventView<Event> => {
      const one = segment.placed
      const single = !isBar(one)
      return {
        event: one.event,
        key: `${id}-event-${idPart(one.key)}-${key}`,
        allDay: one.allDay,
        slot: segment.slot,
        span: segment.span,
        startsBefore: one.first < start + segment.column || one.first < gridStart,
        endsAfter: one.last > start + segment.column + segment.span - 1,
        time: single ? time(one.start) : '',
        label: words.event(one.event.label, whenOf(one)),
      }
    })
    const days = Array.from({ length: 7 }, (_, column): CalendarDayView<Event> => {
      const day = start + column
      const date = isoOfDay(day)
      numberOf.set(date, day)
      const here = drawn
        .map((segment, at) => ({ segment, view: views[at] as CalendarEventView<Event> }))
        .filter(({ segment }) => segment.column <= column && column < segment.column + segment.span)
        .sort((a, b) => a.segment.slot - b.segment.slot)
      const hidden = closed.more[column] ?? 0
      itemsOfDay.set(date, [...here.map(({ view }) => view.key), ...(hidden ? [moreId(date)] : [])])
      const count = layout.counts[column] ?? 0
      return {
        date,
        day: monthOfDay(day).day,
        weekday: weekdayOfDay(day),
        outside: day < firstDay || day > lastDay,
        today: day === marked,
        focused: day === focused,
        events: here.filter(({ segment }) => segment.column === column).map(({ view }) => view),
        count,
        more: hidden,
        label: words.day(dateText(day), count),
      }
    })
    for (const [at, view] of views.entries()) {
      const segment = drawn[at] as Segment<Event>
      eventOf.set(view.key, view)
      daysOfItem.set(
        view.key,
        Array.from({ length: segment.span }, (_, step) => isoOfDay(start + segment.column + step)),
      )
    }
    weeks.push({
      key,
      days,
      // A closed week keeps the same height whatever it holds; an open one holds all, and its "Show less".
      slots: open
        ? layout.rows + (overflows ? 1 : 0)
        : Number.isFinite(limit)
          ? limit
          : layout.rows,
      expanded: open,
    })
    for (const [column, count] of closed.more.entries()) {
      if (count === 0) continue
      daysOfItem.set(moreId(isoOfDay(start + column)), [isoOfDay(start + column)])
    }
  }
  /** Where each day's "+2 more" stands: the last row a closed week shows, or under all of an open one. */
  const moreSlot = (week: CalendarWeekView<Event>) => Math.max(0, week.slots - 1)
  const weekOfDay = new Map<IsoDate, CalendarWeekView<Event>>()
  for (const week of weeks) for (const day of week.days) weekOfDay.set(day.date, week)

  const focusedIso = isoOfDay(focused)
  const focusedItems = itemsOfDay.get(focusedIso) ?? []
  const item = state.item !== null && focusedItems.includes(state.item) ? state.item : null

  // The days the engine takes: the keys and the buttons stop at them.
  const earliest = Math.round(Date.UTC(1000, 0, 1) / msDay)
  const latest = Math.round(Date.UTC(9999, 11, 31) / msDay)
  const within = (day: number) => Math.min(Math.max(day, earliest), latest)

  /** Puts the keys on a day; a day outside the month shown brings its month. */
  const goToDay = (day: number) => {
    const iso = isoOfDay(day)
    if (!inGrid(day)) actions.setDate(iso)
    actions.setFocused(iso, null)
    runtime.focusId = dayId(iso)
  }
  const show = (day: number) => {
    actions.setDate(isoOfDay(within(day)))
    actions.setFocused(null, null)
  }
  const rtl = (element: Element) => getComputedStyle(element).direction === 'rtl'

  const onDayKeyDown = (event: KeyboardEvent, day: number) => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey)
      return
    const side = rtl(event.currentTarget as Element) ? -1 : 1
    let to: number | undefined
    if (event.key === 'ArrowLeft') to = day - side
    else if (event.key === 'ArrowRight') to = day + side
    else if (dayKeys[event.key] !== undefined) to = day + (dayKeys[event.key] as number)
    else if (event.key === 'Home') to = startOfWeekOf(day, weekStart)
    else if (event.key === 'End') to = startOfWeekOf(day, weekStart) + 6
    else if (event.key === 'PageUp') to = addMonths(day, event.shiftKey ? -12 : -1)
    else if (event.key === 'PageDown') to = addMonths(day, event.shiftKey ? 12 : 1)
    else if (event.key === 'Enter' || event.key === ' ') {
      const first = itemsOfDay.get(isoOfDay(day))?.[0]
      event.preventDefault()
      if (first === undefined) return
      actions.setFocused(isoOfDay(day), first)
      runtime.focusId = first
      return
    }
    if (to === undefined) return
    event.preventDefault()
    to = within(to)
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      actions.setDate(isoOfDay(to))
      actions.setFocused(isoOfDay(to), null)
      runtime.focusId = dayId(isoOfDay(to))
      return
    }
    goToDay(to)
  }

  const onItemKeyDown = (event: KeyboardEvent, key: string) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const list = focusedItems.includes(key) ? focusedItems : (itemsOfDay.get(focusedIso) ?? [])
    const at = list.indexOf(key)
    let to: string | undefined
    if (event.key === 'ArrowDown') to = list[at + 1]
    else if (event.key === 'ArrowUp') to = list[at - 1]
    else if (event.key === 'Home') to = list[0]
    else if (event.key === 'End') to = list[list.length - 1]
    else if (event.key === 'Escape') {
      event.preventDefault()
      actions.setFocused(focusedIso, null)
      runtime.focusId = dayId(focusedIso)
      return
    } else return
    event.preventDefault()
    if (to === undefined || to === key) return
    actions.setFocused(focusedIso, to)
    runtime.focusId = to
  }

  /** An event or a "+2 more" got the focus, by a click or the keys: the keys go on from it. */
  const onItemFocus = (key: string) => {
    if (item === key) return
    const days = daysOfItem.get(key) ?? []
    const day = days.includes(focusedIso) ? focusedIso : (days[0] ?? focusedIso)
    actions.setFocused(day, key)
  }

  const api: CalendarApi<Event, Props> = {
    date: isoOfDay(date),
    today: isoOfDay(today),
    timeZone: zone,
    title,
    weekdays,
    weeks,
    instructions: words.instructions,
    setDate(next) {
      if (dayNumber(next) === undefined) {
        once(`Calendar: setDate takes a day as \`2027-01-05\`, not "${textOf(next)}".`)
        return
      }
      show(dayNumber(next) as number)
    },
    goToPrev: () => show(addMonths(date, -1)),
    goToNext: () => show(addMonths(date, 1)),
    goToToday: () => show(today),
    focus() {
      document.getElementById(item ?? dayId(focusedIso))?.focus()
    },
    settle() {
      const focusId = runtime.focusId
      runtime.focusId = undefined
      if (focusId !== undefined) document.getElementById(focusId)?.focus()
    },
    getRootProps: () => part('root', {}),
    getHeaderProps: () => part('header', {}),
    getTitleProps: () => part('title', { id: ids.title, 'aria-live': 'polite' }),
    getPrevTriggerProps: () =>
      part('prev-trigger', {
        type: 'button',
        'aria-label': words.prev,
        onClick: () => api.goToPrev(),
      }),
    getNextTriggerProps: () =>
      part('next-trigger', {
        type: 'button',
        'aria-label': words.next,
        onClick: () => api.goToNext(),
      }),
    getTodayTriggerProps: () =>
      part('today-trigger', { type: 'button', onClick: () => api.goToToday() }),
    getGridProps: () =>
      part('grid', {
        id: ids.grid,
        role: 'grid',
        'aria-readonly': true,
        'aria-labelledby': ids.title,
        'aria-describedby': ids.instructions,
        // The focus leaves the calendar: the next Tab into it comes to the day again.
        onBlur: (event: FocusEvent) => {
          const grid = event.currentTarget as Element
          if (item !== null && !grid.contains(event.relatedTarget as Node | null))
            actions.setFocused(focusedIso, null)
        },
      }),
    getHeadProps: () => part('head', { role: 'row' }),
    getWeekdayProps: (weekday) =>
      part('weekday', {
        role: 'columnheader',
        'aria-label': weekday.long,
        'data-weekday': weekday.weekday,
      }),
    getWeekProps: ({ week }) =>
      part('week', {
        role: 'row',
        'data-expanded': flag(week.expanded),
        style: { '--shapeon-calendar-slots': week.slots },
      }),
    // The cell holds the events, whose text is not its name: the keys and the name are on its number.
    getDayProps: ({ day }) =>
      part('day', {
        role: 'gridcell',
        'data-date': day.date,
        'data-weekday': day.weekday,
        'data-outside': flag(day.outside),
        'data-today': flag(day.today),
        'data-focused': flag(day.focused),
      }),
    getDayNumberProps: ({ day }) => {
      const number = numberOf.get(day.date) ?? dayNumber(day.date)
      const home = day.focused && item === null
      return part('day-number', {
        id: dayId(day.date),
        type: 'button',
        tabIndex: home ? 0 : -1,
        'aria-label': day.label,
        'aria-current': day.today ? 'date' : undefined,
        'data-date': day.date,
        'data-day': day.day,
        onKeyDown: (event: KeyboardEvent) => {
          if (number !== undefined) onDayKeyDown(event, number)
        },
        onFocus: (event: FocusEvent) => {
          if (event.target !== event.currentTarget) return
          if (!day.focused || item !== null) actions.setFocused(day.date, null)
        },
      })
    },
    getEventProps: ({ event }) => {
      const view = eventOf.get(event.key) ?? event
      const color = calendarColor(view.event.color)
      const disabled = !!view.event.disabled
      return part('event', {
        id: view.key,
        type: 'button',
        tabIndex: item === view.key ? 0 : -1,
        'aria-label': view.label,
        'aria-disabled': disabled || undefined,
        'data-all-day': flag(view.allDay),
        'data-timed': flag(!view.allDay && view.time !== ''),
        'data-starts-before': flag(view.startsBefore),
        'data-ends-after': flag(view.endsAfter),
        'data-disabled': flag(disabled),
        'data-colored': flag(color),
        style: {
          '--shapeon-calendar-slot': view.slot,
          '--shapeon-calendar-span': view.span,
          ...(color && { '--shapeon-calendar-event-color': color }),
        },
        onClick: () => {
          if (!disabled) options.onEventClick?.(view.event)
        },
        onKeyDown: (keyboard: KeyboardEvent) => onItemKeyDown(keyboard, view.key),
        onFocus: () => onItemFocus(view.key),
      })
    },
    getEventTimeProps: () => part('event-time', { 'aria-hidden': true }),
    getEventTitleProps: () => part('event-title', { 'aria-hidden': true }),
    getMoreProps: ({ day }) => {
      const key = moreId(day.date)
      const week = weekOfDay.get(day.date)
      const open = !!week?.expanded
      const count = open ? 0 : day.more
      const weekKey = `${monthKey}/${week?.key ?? ''}`
      return part('more', {
        id: key,
        type: 'button',
        tabIndex: item === key ? 0 : -1,
        'aria-expanded': open,
        'aria-label': open
          ? undefined
          : words.showMore(count, dateText(numberOf.get(day.date) ?? dayNumber(day.date) ?? 0)),
        'data-expanded': flag(open),
        style: { '--shapeon-calendar-slot': week ? moreSlot(week) : 0 },
        onClick: () => {
          const others = state.expanded.filter((one) => one !== weekKey)
          actions.setExpanded(open ? others : [...others, weekKey])
          // The button stays where it was, as "Show less": the keys stay on it.
          actions.setFocused(day.date, key)
          runtime.focusId = key
        },
        onKeyDown: (keyboard: KeyboardEvent) => onItemKeyDown(keyboard, key),
        onFocus: () => onItemFocus(key),
      })
    },
    moreText: (day) => (weekOfDay.get(day.date)?.expanded ? words.less : words.more(day.more)),
    getInstructionsProps: () => part('instructions', { id: ids.instructions, hidden: true }),
  }
  return api
}
