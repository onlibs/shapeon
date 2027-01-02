/**
 * A calendar of events: the month, the week or the day of a day, with its events. In a month, an
 * event of several days runs as one bar across them, and the events that do not fit a day are
 * counted in its "+2 more", which shows the whole week. A week or a day has the times of its days,
 * with the events that overlap side by side, and its events of whole days in a row above them.
 * With the handlers of changes, a drag or the keys move an event or change its end, and a drag
 * over empty times makes the times of a new one.
 */

import { type Attrs, flag, keysOf, type Normalize, partsOf, visuallyHidden, warn } from './attrs'
import type { IsoDate } from './date-picker'
import {
  type DragPoint,
  dragFollow,
  dragRtl,
  dragScrollBox,
  dragScrollEdge,
  dragStartsFrom,
} from './drag'
import { checkItems, type ItemData, type ItemValue, keyOf } from './items'
import {
  isRuleLine,
  type Repeat,
  type RepeatRule,
  type RepeatTime,
  readRepeat,
  repeatDays,
  repeatLines,
  shiftRule,
  writeRule,
} from './repeat'
import { visibleText } from './safe'
import { type CalendarWords, type Texts, weekStartOf } from './texts'
import {
  addMonths,
  clockChangesIn,
  dayInZone,
  dayNumber,
  firstOfMonth,
  isoOfDay,
  localTimeZone,
  momentOfWall,
  monthOfDay,
  offsetAt,
  readMoment,
  readZoneOnce,
  startOfDayIn,
  startOfWeekOf,
  timeOfDayIn,
  timeZoneOf,
  wallTimeOf,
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
  /**
   * It happens again, by an iCalendar rule: `FREQ=WEEKLY;BYDAY=MO,WE`, with or without `RRULE:`;
   * or the lines of its recurrence as Google Calendar gives them, with `EXDATE` lines:
   * `['RRULE:FREQ=WEEKLY;BYDAY=MO', 'EXDATE;TZID=Asia/Tashkent:20270111T100000']`. Each time is
   * at the wall time of its start, in its zone. A rule has `FREQ` (`DAILY`, `WEEKLY`, `MONTHLY` or
   * `YEARLY`), and may have `INTERVAL`, `COUNT` or `UNTIL`, `BYDAY`, `BYMONTHDAY`, `BYMONTH`,
   * `BYSETPOS` and `WKST`. A rule with anything else is not read: the event is then shown once.
   */
  repeat?: string | readonly string[] | undefined
  /**
   * The starts at which an event that repeats does not happen, in the forms of `start`:
   * `2027-01-12T10:00`. A day alone leaves out that day.
   */
  except?: readonly (string | Date)[] | undefined
  /** Its colour, as a CSS colour: `#2563eb`, `rgb(…)`, `oklch(…)` or `var(--brand)`. */
  color?: string | undefined
  /**
   * With `onEventChange`: `false` keeps it where it is, neither moved nor made longer; with
   * `onEventDelete`, not deleted either.
   */
  editable?: boolean | undefined
}

/** One time of an event that repeats: when it starts and ends, in the forms of `start` and `end`. */
export interface CalendarOccurrence {
  start: string
  end: string
  allDay: boolean
}

/** Where an event is: its moments, and its first and last day in the calendar's time zone. */
export interface CalendarPlace {
  allDay: boolean
  /** Its start and end as moments; an all-day event's are those of its days in its own zone. */
  start: number
  end: number
  /** Its first and last day, as day numbers: days since 1970-01-01. */
  first: number
  last: number
}

/** A drag going on, drawn where it puts the event: a move, a new end, or the times of a new event. */
export interface CalendarDrag extends CalendarPlace {
  type: 'move' | 'resize' | 'create'
  /** The event, by its value as text; empty for a new one. */
  key: string
  /** By the pointer or the keys. */
  by: 'pointer' | 'keyboard'
}

/** An event moved, or made to end earlier or later: its new times, for the app to give it. */
export interface CalendarEventChange<Event extends CalendarEventData = CalendarEventData> {
  /** It was moved, or only its end changed. */
  type: 'move' | 'resize'
  event: Event
  /**
   * Its new start and end, in the forms of `start` and `end`. An event of whole days has its first
   * and its last day, `2027-01-05`. A time the app wrote with no offset stays a wall time of the
   * event's zone, `2027-01-05T10:30`; one written with an offset, or a `Date`, comes with the
   * offset of the event's zone, `2027-01-05T10:30+05:00`, as does a wall time that the clocks of the
   * zone pass twice, the night they go back.
   */
  start: string
  end: string
  allDay: boolean
  /**
   * For a time of an event that repeats: which of its times change, and the changes ready to make.
   * `start` and `end` are then the new times of the time moved.
   */
  recurrence?: CalendarRecurrenceChange | undefined
}

/**
 * Which times of an event that repeats a change is for: the one moved, it and those after it,
 * or all of them.
 */
export type CalendarRepeatScope = 'this' | 'following' | 'all'

/** Fields to set on an event, or to make a new one with: `{ ...event, ...fields }`. */
export interface CalendarRepeatFields {
  start?: string
  end?: string
  allDay?: boolean
  /** For a new name: on all the times, or on the new event of those renamed. */
  label?: string
  repeat?: string | string[] | undefined
  except?: (string | Date)[] | undefined
}

/** A change of a time of an event that repeats, worked out for the app. */
export interface CalendarRecurrenceChange {
  scope: CalendarRepeatScope
  /** The time that was moved, where it was. */
  occurrence: CalendarOccurrence
  /**
   * What to set on the event that repeats, `{ ...event, ...update }`: for `this`, its `except`
   * with the time moved; for `following`, its `repeat`, which ends before it; for `all`, its new
   * `start`, `end`, `repeat` and `except`.
   */
  update: CalendarRepeatFields
  /**
   * A new event to add, with a `value` of the app's own, `{ ...event, ...add, value }`: for
   * `this`, the time moved, alone; for `following`, the times from it on, a repeat of their own.
   * None for `all`.
   */
  add?: CalendarRepeatFields | undefined
}

/**
 * The question of which times to change, when a time of an event that repeats is moved or
 * renamed, or which to delete, when one is deleted.
 */
export interface CalendarRepeatQuestion<Event extends CalendarEventData = CalendarEventData> {
  type: 'move' | 'resize' | 'update' | 'delete'
  event: Event
  /** For `update`, the new name. */
  label?: string | undefined
  /** The time moved, where it was; or the time deleted. */
  occurrence: CalendarOccurrence
  /** Its new times; for `delete`, its times. */
  start: string
  end: string
  allDay: boolean
  /**
   * The answers there are: `this` always; `following` when it is not the first time; `following`
   * and `all` only when the rule can follow the move (the 31st does not move to a day later).
   */
  scopes: CalendarRepeatScope[]
}

/**
 * An event deleted, for the app to take out of `events`; for a time of one that repeats, which
 * of its times go.
 */
export interface CalendarEventDeletion<Event extends CalendarEventData = CalendarEventData> {
  event: Event
  recurrence?: CalendarRecurrenceDeletion | undefined
}

/** Which times of an event that repeats are deleted, worked out for the app. */
export interface CalendarRecurrenceDeletion {
  scope: CalendarRepeatScope
  /** The time deleted. */
  occurrence: CalendarOccurrence
  /**
   * For `this` and `following` the event stays, with this set on it, `{ ...event, ...update }`:
   * its `except` with the time, or its `repeat`, which ends before it. None for `all`: the whole
   * event goes.
   */
  update?: CalendarRepeatFields | undefined
}

/**
 * An event given a new name in the calendar's editor, for the app to set: `{ ...event, label }`;
 * for a time of one that repeats, which of its times take it.
 */
export interface CalendarEventUpdate<Event extends CalendarEventData = CalendarEventData> {
  event: Event
  /** The new name, without the spaces around it, never empty. */
  label: string
  /**
   * For a time of an event that repeats, as for a move: set `{ ...event, ...update }`, and add
   * `{ ...event, ...add, value }` when there is `add`. The new name is in them: on all the times
   * for `all`, on the new event for `this` and `following`.
   */
  recurrence?: CalendarRecurrenceChange | undefined
}

/** The times a drag made for a new event. */
export interface CalendarRange {
  /**
   * When it starts and ends: wall times of `timeZone`, `2027-01-05T10:00`; for whole days, the
   * first and the last day, `2027-01-05`.
   */
  start: string
  end: string
  allDay: boolean
  /** The calendar's time zone, which the times are in. */
  timeZone: string
}

/** A new event: its times, and the name typed for it, as an event takes them. */
export interface CalendarNewEventData extends CalendarRange {
  /** The name, without the spaces around it, never empty. */
  label: string
}

/**
 * What a calendar shows: the weeks of a month, the days of a week with their times, one day, or
 * the months of a year.
 */
export type CalendarViewName = 'month' | 'week' | 'day' | 'year'

/** The hours of work, shaded around in a week and a day. */
export interface CalendarWorkingHours {
  /** When work starts, as `09:00`. */
  start: string
  /** When it ends, as `18:00`: after `start`. */
  end: string
  /** The days of the week with work, 0 for Sunday. Default: Monday to Friday. */
  days?: readonly number[] | undefined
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
  /** The time zone at first, when `timeZone` is not set. Default: the browser's. */
  defaultTimeZone?: string | undefined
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
  /**
   * Called when an event is clicked, or pressed with Enter or Space. For an event that repeats,
   * the time of it that was clicked comes second.
   */
  onEventClick?: ((event: Event, occurrence?: CalendarOccurrence) => void) | undefined
  /**
   * What the calendar shows: a month, a week with the times of its days, a day, or a year with
   * how busy each of its days is. Set it together with the change handler to control it.
   * Default: the first of `views`.
   */
  view?: CalendarViewName | undefined
  /** The view at first, when `view` is not set. */
  defaultView?: CalendarViewName | undefined
  /**
   * The views the header offers, in their order. Default: month, week, day and year; with one,
   * none.
   * A `view` it does not offer is shown all the same, with no button pressed.
   */
  views?: readonly CalendarViewName[] | undefined
  /**
   * The hours of work: in a week and a day, the times around them are shaded, and the times open
   * at their start (else at 08:00).
   */
  workingHours?: CalendarWorkingHours | undefined
  /**
   * More time zones at the side of the times of a week or a day, up to three, as the browser
   * knows them: each hour is also shown in them, and their offsets in the corner.
   * `['America/New_York']`.
   */
  secondaryTimeZones?: readonly string[] | undefined
  /**
   * A button in the header with the calendar's time zone, which opens a list to choose another,
   * searched by city or offset: `true` for every zone the browser knows, or the ones to offer,
   * `['Asia/Tashkent', 'Europe/Moscow']`. The calendar's own zone is always among them. The zone
   * chosen is the calendar's `timeZone`: set it together with the change handler to control it.
   */
  timeZonePicker?: boolean | readonly string[] | undefined
  /**
   * Called when an event is moved, or made to end earlier or later, by a drag or the keys: give
   * the event its new `start` and `end`. With it, the events can be moved. A promise it gives back
   * keeps the event at its new place until it settles: if it fails, the event is back where it
   * was, and the calendar says so. Until then, the event is not moved again.
   */
  onEventChange?: ((change: CalendarEventChange<Event>) => unknown) | undefined
  /**
   * When a time of an event that repeats is moved or deleted, which times change or go. `'ask'`,
   * the default: the calendar asks, with the answers there are. `'this'`, `'following'` or `'all'`:
   * always those; a move they cannot take goes back, and the first time is not deleted with
   * `'following'`. Or a function that asks in the app's own way, of a question of the `type`
   * `move`, `resize` or `delete`: it gives the answer, `null` to call it off, or a promise of one;
   * until then the time stays where it went, or waits to be deleted.
   */
  repeatScope?:
    | 'ask'
    | CalendarRepeatScope
    | ((
        question: CalendarRepeatQuestion<Event>,
      ) =>
        | CalendarRepeatScope
        | null
        | undefined
        | PromiseLike<CalendarRepeatScope | null | undefined>)
    | undefined
  /**
   * Called with a new event: a drag over the empty times of a day, or across days, makes its
   * times, and the calendar then asks its name in a dialog over the grid. With it, such a drag
   * makes them. A promise keeps the dialog waiting, the name in its field, until it settles.
   */
  onEventCreate?: ((event: CalendarNewEventData) => unknown) | undefined
  /**
   * Called when an event is deleted: by the button on it, or by Delete or Backspace on it. With
   * it, they delete. A time of an event that repeats asks first which of its times go, as a move
   * does (`repeatScope` answers in the app's own way). A promise keeps the event, faded, until it
   * settles; if it fails, the event stays and the calendar says so.
   */
  onEventDelete?: ((deletion: CalendarEventDeletion<Event>) => unknown) | undefined
  /**
   * Called when an event is given a new name. With it, a click on an event, or Enter on it, opens
   * the calendar's editor: its name in a field, its times, Save, Delete with `onEventDelete`, and
   * Cancel; `onEventClick` is still called. A time of an event that repeats asks first which of
   * its times take the name (`repeatScope` answers in the app's own way). A promise keeps the event
   * faded until it settles; if it fails, the event keeps its name and the calendar says so.
   */
  onEventUpdate?: ((update: CalendarEventUpdate<Event>) => unknown) | undefined
  /**
   * The minutes a drag or a key moves an event by in the times, and the minutes the times of a new
   * event snap to: a whole number from 1 to 60. Default 15.
   */
  snap?: number | undefined
}

export const calendarOptionKeys: Record<keyof CalendarOptions, true> =
  /* @__PURE__ */ keysOf<CalendarOptions>(() => ({
    events: true,
    date: true,
    defaultDate: true,
    timeZone: true,
    defaultTimeZone: true,
    locale: true,
    startOfWeek: true,
    hourCycle: true,
    maxEvents: true,
    onEventClick: true,
    view: true,
    defaultView: true,
    views: true,
    workingHours: true,
    secondaryTimeZones: true,
    timeZonePicker: true,
    onEventChange: true,
    repeatScope: true,
    onEventCreate: true,
    onEventDelete: true,
    onEventUpdate: true,
    snap: true,
  }))

/** What a calendar shows, as the adapter keeps it. */
export interface CalendarState<Event extends CalendarEventData = CalendarEventData> {
  /** A name for the ids of the parts. */
  id: string
  /** The day the calendar is on: the app's, or the calendar's own while it is not controlled. */
  date: IsoDate | undefined
  /** What the calendar shows: the app's, or the calendar's own while it is not controlled. */
  view: CalendarViewName | undefined
  /** The day that the arrow keys move from; `null` for the one the calendar picks. */
  focused: IsoDate | null
  /** An event or a "+2 more" of that day that has the focus, by its id; `null` for the day. */
  item: string | null
  /**
   * The weeks that show all their events, by the month (or the view) and their first day:
   * `2027-01/2026-12-28`, `week/2027-01-04`.
   */
  expanded: readonly string[]
  options: CalendarOptions<Event>
  texts: Texts
  /**
   * Whether the calendar is on a page in the browser: false on the server and in the first
   * render over its HTML. Until then the browser's time zone is not read and today is not
   * marked, so the server's HTML and the browser's first render are the same.
   */
  mounted: boolean
  /** The drag going on, drawn where it puts the event; `null` for none. */
  drag: CalendarDrag | null
  /** The events whose change the app has not answered yet, by key, drawn at their new place. */
  pending: ReadonlyMap<string, CalendarPlace>
  /** The question asked of a moved time of an event that repeats; `null` for none. */
  question: CalendarQuestion | null
  /** The new event whose name the calendar asks; `null` for none. */
  creating: CalendarCreating | null
  /** The event whose editor is open, by the key of its time; `null` for none. */
  editing: string | null
  /** The time zone picker while it is open; `null` when it is not. */
  zonePicker: CalendarZonePicking | null
  /** The words of the status part: what the calendar last said. */
  announcement: string
}

/** The time zone picker while it is open: the text searched, and the zone the keys are on. */
export interface CalendarZonePicking {
  query: string
  /** The zone the keys are on, as the browser names it; `null` for none. */
  active: string | null
}

/** The question the calendar asks of a moved time of an event that repeats: where it went. */
export interface CalendarQuestion extends CalendarPlace {
  type: 'move' | 'resize' | 'update' | 'delete'
  /** The time, by its key. */
  key: string
  /** For `update`, the new name. */
  label?: string | undefined
  by: 'pointer' | 'keyboard'
  scopes: CalendarRepeatScope[]
}

/** The new event whose name the calendar asks: its times, and whether the app is adding it. */
export interface CalendarCreating extends CalendarPlace {
  waiting: boolean
}

/** How the adapter changes what it keeps. */
export interface CalendarActions {
  /** Takes the day the calendar is on. */
  setDate(date: IsoDate): void
  /** Takes what the calendar shows. */
  setView(view: CalendarViewName): void
  /** Takes the day the keys move from, and which of its events has the focus. */
  setFocused(day: IsoDate | null, item: string | null): void
  setExpanded(weeks: string[]): void
  setDrag(drag: CalendarDrag | null): void
  setPending(pending: ReadonlyMap<string, CalendarPlace>): void
  setQuestion(question: CalendarQuestion | null): void
  setCreating(creating: CalendarCreating | null): void
  setEditing(editing: string | null): void
  setZonePicker(picker: CalendarZonePicking | null): void
  /** Takes the time zone chosen in the picker, or given to `setTimeZone`. */
  setTimeZone(zone: string): void
  announce(text: string): void
}

/** What a calendar keeps between renders and does not draw. The adapter makes one and keeps it. */
export interface CalendarRuntime {
  /** The element that takes the focus once the calendar is drawn: the day or the event keys went to. */
  focusId?: string | undefined
  /** The view whose times were opened at the start of work: they open so again when the view changes. */
  scrolled?: CalendarViewName | undefined
  /** A view whose times were drawn hidden, with no size yet: they open once they are seen. */
  hidden?: CalendarViewName | undefined
  /** The latest state and actions: handlers that live across renders, as a drag's, read them. */
  latest?: { state: CalendarState; actions: CalendarActions } | undefined
  /** Stops following the pointer. */
  stop?: (() => void) | undefined
  /** The frame that scrolls at an edge during a drag, and where the pointer last was. */
  frame?: number | undefined
  point?: DragPoint | undefined
  /** The drag as events have left it: several pointer moves can come before the adapter draws. */
  drag?: CalendarDrag | null | undefined
  /** The words last said, for the same reason. */
  said?: string | undefined
  /** The changes the app has not answered yet, as in the state. */
  pending?: Map<string, CalendarPlace> | undefined
  /** A click to pass over: the one that ends a drag, or the Space that put an event down. */
  quiet?: boolean | undefined
  /** Stops listening for a press elsewhere, which ends a drag by the keys. */
  outside?: (() => void) | undefined
  /** The event, by key, whose first part takes the focus once the calendar is drawn. */
  focusEvent?: string | undefined
  /**
   * The dialog of a new event as it was opened, and whether the app is adding it: an answer that
   * comes once it has closed, or once another has opened, leaves the dialog alone.
   */
  creating?: { waiting: boolean } | undefined
  /** The event whose editor is open, by key, until it is saved or closed: it is saved once. */
  editing?: string | undefined
  /** The name the editor's field gets once it is drawn. */
  editorFill?: string | undefined
  /** The zone of the picker's list that was last scrolled into its view. */
  zoneShown?: string | null | undefined
  /**
   * A zone chosen in the picker, from the zone shown then: it is said once the calendar shows it,
   * not before, as an app that keeps `timeZone` may not take it.
   */
  zoneChosen?: { from: string; to: string } | undefined
}

/** A runtime for a new calendar. */
export const createCalendarRuntime = (): CalendarRuntime => ({})

/** Ends a drag and all it listens to: the adapter calls it when the calendar leaves the page. */
export function stopCalendar(runtime: CalendarRuntime): void {
  runtime.stop?.()
  runtime.stop = undefined
  runtime.outside?.()
  runtime.outside = undefined
  if (runtime.frame !== undefined) cancelAnimationFrame(runtime.frame)
  runtime.frame = undefined
  runtime.drag = null
}

/**
 * One event where it is drawn: on the days of a week, as a bar across several days or an event of
 * one; or in the times of one day of a week or a day view.
 */
export interface CalendarEventView<Event extends CalendarEventData = CalendarEventData> {
  event: Event
  /** Names the event in this week, or this day: an event of two weeks has a part in each. */
  key: string
  allDay: boolean
  /**
   * Where it is drawn: on the days, in a row of a week (a month, or the row of whole days above
   * the times); or in the times of a day.
   */
  area: 'days' | 'times'
  /** Its row in the week, from 0 at the top. */
  slot: number
  /** How many days of the week it covers, from its own day on. */
  span: number
  /** In the times: where it starts and ends, in minutes from the start of its day (0 to 1440). */
  from: number
  to: number
  /** In the times: its place side by side with the events it overlaps, from 0, of `lanes`. */
  lane: number
  lanes: number
  /** It began before this week or this day, or before the days the calendar shows. */
  startsBefore: boolean
  /** It goes on after this week, or this day. */
  endsAfter: boolean
  /**
   * The time it shows: on the days, when it starts, `10:00`, for an event of one day with a time;
   * in the times, from when to when, `10:00 – 11:00`, when it is all in its day. Else empty.
   */
  time: string
  /** The event with its time or its days, for screen readers. */
  label: string
  /**
   * In the times, for an event in a time zone of its own whose clock is not the calendar's: when
   * it is there, `09:00 to 10:00 in New York`, when all of it is in its day. Else empty.
   */
  zoneTime: string
  /** With `onEventChange`: a drag or the keys can move it now. */
  movable: boolean
  /**
   * And make it end earlier or later: in the times, its part with its end; on the days, an event
   * of whole days, its part with its last day.
   */
  resizable: boolean
  /** With `onEventDelete`: its button, or Delete or Backspace, can delete it now. */
  deletable: boolean
  /** With `onEventUpdate`: a click, or Enter, opens its editor now. */
  updatable: boolean
  /** It is being dragged: drawn where the drag puts it. */
  dragging: boolean
  /** Its change waits for the app's answer. */
  pending: boolean
  /** It is the new event a drag is making: not one of the app's events yet. */
  draft: boolean
  /** For an event that repeats: this time of it. */
  occurrence?: CalendarOccurrence | undefined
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
  /** In a week or a day: the events in the times of this day, by when they start. */
  timed: CalendarEventView<Event>[]
  /** How many events are on this day. */
  count: number
  /**
   * How many of them do not fit while the week is closed: its "+2 more" counts them. Once the
   * week is opened they are shown, and the same button says "Show less".
   */
  more: number
  /**
   * The day and its number of events, for screen readers; on a day the clocks change, what they
   * do, after it.
   */
  label: string
  /** On a day the clocks of the calendar's time zone change: how; else `null`. */
  clockChange: CalendarClockChangeView | null
}

/**
 * A change of the clocks of the calendar's time zone, on the day it is seen on: summer time starts
 * and the clocks skip a time, or it ends and they pass a time twice.
 */
export interface CalendarClockChangeView {
  /** `forward` skips the times from `from` to `to`; `back` passes them twice. */
  direction: 'forward' | 'back'
  /** The time the clocks show just before they change, and right after, as `02:00` and `03:00`. */
  before: string
  after: string
  /** The times skipped, or passed twice, in minutes from the day's midnight: 120 to 180. */
  from: number
  to: number
  /**
   * What its mark shows, `02:00 → 03:00`: each time kept on one line, so a narrow column puts the
   * one after on the next.
   */
  text: string
  /** What is said of it: "Clocks go forward 1 hour at 02:00". */
  label: string
}

/** One week of the month, seven days; in a week or a day, its row of whole days. */
export interface CalendarWeekView<Event extends CalendarEventData = CalendarEventData> {
  /** Its first day. */
  key: IsoDate
  days: CalendarDayView<Event>[]
  /** The rows its days make room for: the kit sets their height by it. */
  slots: number
  /** It shows all its events, after a "+2 more" was pressed. */
  expanded: boolean
}

/**
 * One month of a year: six weeks, with the days of the months around it marked `outside`. Its
 * days have their `count` of events, and none drawn.
 */
export interface CalendarMonthView<Event extends CalendarEventData = CalendarEventData> {
  /** The month, as `2027-01`. */
  key: string
  /** Its name: `January`. */
  title: string
  weeks: CalendarWeekView<Event>[]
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

/** What a month of a year needs: the month. */
export interface CalendarMonthProps<Event extends CalendarEventData = CalendarEventData> {
  /** The month, one of `months`. */
  month: CalendarMonthView<Event>
}

/** An hour on the side of the times of a week or a day. */
export interface CalendarHourView {
  /** From 0 to 23. */
  hour: number
  /** The hour in the clock of the calendar: `09:00`, `09:00 AM`. */
  label: string
  /**
   * The same moment in each of `zones`, on the first day shown: `23:00`; empty labels for an hour
   * the clocks skip that day.
   */
  zones: CalendarHourZoneView[]
}

/** An hour at the side of the times, in one of the other time zones. */
export interface CalendarHourZoneView {
  /** One of `zones`. */
  timeZone: string
  /** The time there, in the clock of the calendar: `23:00`. */
  label: string
}

/** A time zone at the side of the times, besides the calendar's. */
export interface CalendarZoneView {
  /** As the browser names it: `America/New_York`. */
  timeZone: string
  /** Its name in `zoneNames` of the texts, else the city of its name: `New York`. */
  name: string
  /** Its offset from UTC on the first day shown: `UTC-5`. */
  offset: string
}

/** What a time zone in the corner needs: the zone. */
export interface CalendarZoneProps {
  /** One of `zones`. */
  zone: CalendarZoneView
}

/** What an hour in another time zone needs: the hour there. */
export interface CalendarHourZoneProps {
  /** One of an hour's `zones`. */
  zone: CalendarHourZoneView
}

/** What a button of the views needs: its view. */
export interface CalendarViewTriggerProps {
  /** The view it shows, one of `views`. */
  view: CalendarViewName
}

/** What an answer of the question needs: which times it changes. */
export interface CalendarQuestionChoiceProps {
  /** The times it changes, one of the question's `choices`. */
  scope: CalendarRepeatScope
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
  /** What it shows. */
  view: CalendarViewName
  /** The views the header offers. */
  views: CalendarViewName[]
  /** Today, in the calendar's time zone. */
  today: IsoDate
  /** The time zone the events are shown in. */
  timeZone: string
  /** What is shown: the month, `January 2027`; the months of a week; the day; or the year. */
  title: string
  /** The days of the week, in the order of the head of the month. */
  weekdays: CalendarWeekdayView[]
  /**
   * The weeks of the month shown, each with its days and their events; in a week or a day, one,
   * with its days and the row of their whole-day events.
   */
  weeks: CalendarWeekView<Event>[]
  /** In a year: its twelve months; else none. */
  months: CalendarMonthView<Event>[]
  /** In a week or a day: the hours at the side of the times; else none. */
  hours: CalendarHourView[]
  /** In a week or a day: the offset of the time zone on the first day, as `UTC+5`; else empty. */
  offset: string
  /** In a week or a day: the zones of `secondaryTimeZones` the browser knows; else none. */
  zones: CalendarZoneView[]
  /** How the keys work in the calendar, for screen readers. */
  instructions: string
  /** What the calendar last said of a drag, for the status part. */
  announcement: string
  /**
   * While it asks which times of a moved event that repeats to change: its title, its answers,
   * and the words of the button that calls the move off; else `null`.
   */
  question: CalendarQuestionView | null
  /**
   * While it asks the name of a new event: its title, its times, the name of its field, and the
   * words of its buttons; else `null`.
   */
  newEvent: CalendarNewEventView | null
  /** The editor of an event, while it is open; `null` when it is not. */
  editor: CalendarEditorView | null
  /** With `timeZonePicker`: its button, with the calendar's time zone; else `null`. */
  zoneTrigger: CalendarZoneTriggerView | null
  /** The time zone picker, while it is open; `null` when it is not. */
  zonePicker: CalendarZonePickerView | null
  /** Shows the events in another time zone, one the browser knows, as the picker does. */
  setTimeZone(zone: string): void
  /** Shows the month, the week, the day or the year of a day. */
  setDate(date: IsoDate): void
  /** Shows a month, a week, a day or a year: of the day the keys are on. */
  setView(view: CalendarViewName): void
  /** Shows the month, the week, the day or the year before. */
  goToPrev(): void
  /** Shows the month, the week, the day or the year after. */
  goToNext(): void
  /** Shows today. */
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
  getViewsProps(): Props
  getViewTriggerProps(props: CalendarViewTriggerProps): Props
  getGridProps(): Props
  getHeadProps(): Props
  getWeekdayProps(weekday: CalendarWeekdayView): Props
  /** In a week or a day: the corner of the head, with `offset`. */
  getCornerProps(): Props
  /** In a week or a day: the head of a day's column, with its name and its number. */
  getDayHeaderProps(props: CalendarDayProps<Event>): Props
  getDayNameProps(props: CalendarDayProps<Event>): Props
  /** In a week or a day: the words at the side of the row of whole days. */
  getAllDayLabelProps(): Props
  /** In a week or a day: the row of the times, the hours at its side, and a day's column. */
  getTimesProps(): Props
  getAxisProps(): Props
  getHourProps(hour: CalendarHourView): Props
  /** A time zone in the corner, with its offset in it. */
  getZoneProps(props: CalendarZoneProps): Props
  /** An hour in another time zone, in the hour, with its label in it. */
  getHourZoneProps(props: CalendarHourZoneProps): Props
  getColumnProps(props: CalendarDayProps<Event>): Props
  /** The line of now, in the column of today. */
  getNowProps(): Props
  /** On a day the clocks change, the times they skip or pass twice, in its column. */
  getClockChangeProps(props: CalendarDayProps<Event>): Props
  getWeekProps(props: CalendarWeekProps<Event>): Props
  getDayProps(props: CalendarDayProps<Event>): Props
  getDayNumberProps(props: CalendarDayProps<Event>): Props
  getEventProps(props: CalendarEventProps<Event>): Props
  getEventTimeProps(props: CalendarEventProps<Event>): Props
  /** The time of an event in its own time zone, after its time, with `zoneTime` in it. */
  getEventZoneProps(props: CalendarEventProps<Event>): Props
  getEventTitleProps(props: CalendarEventProps<Event>): Props
  /** The edge that a drag makes an event end earlier or later by: in a `resizable` event. */
  getEventResizeProps(props: CalendarEventProps<Event>): Props
  /**
   * The button that deletes a `deletable` event: a `<span>` in it, seen only (the keys delete with
   * Delete or Backspace).
   */
  getEventDeleteProps(props: CalendarEventProps<Event>): Props
  getMoreProps(props: CalendarDayProps<Event>): Props
  /** In a year: a month, its name, and the grid of its days, which its name names. */
  getMonthProps(props: CalendarMonthProps<Event>): Props
  getMonthTitleProps(props: CalendarMonthProps<Event>): Props
  getMonthGridProps(props: CalendarMonthProps<Event>): Props
  /** The text of a day's "+2 more": `+2 more`, or `Show less` once its week is opened. */
  moreText(day: CalendarDayView<Event>): string
  getInstructionsProps(): Props
  /** Says what a drag does, for screen readers: hidden. */
  getStatusProps(): Props
  /** The question of which times to change: a dialog named by its title, with its buttons. */
  getQuestionProps(): Props
  getQuestionTitleProps(): Props
  getQuestionChoiceProps(props: CalendarQuestionChoiceProps): Props
  getQuestionCancelProps(): Props
  /**
   * The dialog that asks the name of a new event, named by its title and described by its times;
   * in it a form with the field and its buttons.
   */
  getNewEventProps(): Props
  getNewEventTitleProps(): Props
  getNewEventWhenProps(): Props
  getNewEventFormProps(): Props
  /** The field of the name: an `<input>` that keeps its own text. */
  getNewEventInputProps(): Props
  getNewEventSubmitProps(): Props
  getNewEventCancelProps(): Props
  /** The editor of an event: a `dialog` named by its title and described by its times. */
  getEditorProps(): Props
  getEditorTitleProps(): Props
  getEditorWhenProps(): Props
  /** A `<form>`: Enter in the field, or Save, gives the app the new name. */
  getEditorFormProps(): Props
  /** An `<input>` that keeps its own text: give it no `value`. It opens with the name, selected. */
  getEditorInputProps(): Props
  getEditorSubmitProps(): Props
  /** Drawn when `editor.deletable`: it deletes the event, as its delete button does. */
  getEditorDeleteProps(): Props
  getEditorCancelProps(): Props
  /** With `timeZonePicker`: the button that opens the time zone picker. */
  getZoneTriggerProps(): Props
  /** The time zone picker: a `dialog` named by its title. */
  getZonePickerProps(): Props
  getZonePickerTitleProps(): Props
  /** Its search field: a `combobox` whose list is the zones that match. */
  getZonePickerInputProps(): Props
  /** The zones that match: a `listbox`. */
  getZonePickerListProps(): Props
  /** A zone of the list: an `option`, with its name and its offset in it. A click chooses it. */
  getZoneOptionProps(props: CalendarZoneOptionProps): Props
  getZoneOptionNameProps(): Props
  getZoneOptionOffsetProps(): Props
  /** Drawn instead of the zones when none matches. */
  getZonePickerEmptyProps(): Props
  getZonePickerCancelProps(): Props
}

/** The dialog that asks the name of a new event, as it is drawn. */
export interface CalendarNewEventView {
  title: string
  /** Its day and times: `Wednesday 6 January, 10:00 to 11:00`. */
  when: string
  /** The name of the field. */
  name: string
  submit: string
  cancel: string
  /** While the app adds it: the field is read-only and a press adds nothing. */
  waiting: boolean
}

/** The editor of an event, as it is drawn. */
export interface CalendarEditorView {
  title: string
  /** Its day and times, as a new event's are said. */
  when: string
  /** Its name now, which the field opens with. */
  label: string
  /** The name of the field. */
  name: string
  submit: string
  delete: string
  /** With `onEventDelete`, the editor has the button that deletes it. */
  deletable: boolean
  cancel: string
}

/** The button of the time zone picker: the calendar's zone. */
export interface CalendarZoneTriggerView extends CalendarZoneView {
  /** What it shows: `Tashkent (UTC+5)`; the name alone when it says the offset, as `UTC`. */
  text: string
  /** Its name for screen readers, with what it shows: `Time zone: Tashkent (UTC+5)`. */
  label: string
}

/** A time zone of the picker's list, with its offset on the first day shown. */
export interface CalendarZoneChoice extends CalendarZoneView {
  /** The id of its option. */
  id: string
  /** It is the calendar's zone now. */
  current: boolean
  /** The keys are on it: Enter chooses it. */
  active: boolean
}

/** What a part of a zone of the picker's list needs: the zone. */
export interface CalendarZoneOptionProps {
  /** One of `zonePicker.choices`. */
  choice: CalendarZoneChoice
}

/** The time zone picker, as it is drawn. */
export interface CalendarZonePickerView {
  title: string
  /** The name of the search field. */
  search: string
  /** The zones that match what is typed, by their offset and then their name. */
  choices: CalendarZoneChoice[]
  /** Shown when no zone matches. */
  empty: string
  cancel: string
}

/** The question of which times of a moved event that repeats to change, as it is drawn. */
export interface CalendarQuestionView {
  title: string
  choices: { scope: CalendarRepeatScope; label: string }[]
  cancel: string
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
  /** It is drawn where a drag puts it, or a change waits, or it is the new event of a drag. */
  dragging?: boolean
  pending?: boolean
  draft?: boolean
  /** It is one time of an event that repeats. */
  repeats?: boolean
}

type Where = CalendarPlace

/** Where each event fell the last time, with what it was read from: events come again and again. */
const placements = /* @__PURE__ */ new WeakMap<object, { from: string; where: Where | null }>()

const said = /* @__PURE__ */ new Set<string>()

/** Each mistake once: a calendar renders again and again. */
function once(message: string): void {
  if (process.env.NODE_ENV === 'production') return
  // Bounded: a huge value is cut, and an app that gives new wrong values on each render does not
  // fill the memory.
  const text = message.length > 400 ? `${message.slice(0, 400)}…` : message
  if (said.has(text)) return
  if (said.size >= 200) said.clear()
  said.add(text)
  warn(text)
}

/** A value the app gave, as text for a key or a warning: it never throws, whatever it is. */
function textOf(value: unknown): string {
  if (value instanceof Date) return `@${Date.prototype.getTime.call(value)}`
  // An object may have no `toString`, or one that throws: it is no moment, a zone or a colour.
  if (typeof value === 'object' && value !== null) return '[object]'
  if (typeof value === 'function') return '[function]'
  return String(value)
}

const ownKey = Object.prototype.hasOwnProperty

/**
 * Cities some browsers still name as they were, as `Asia/Calcutta` in Chrome: by their names now,
 * so that they read, and are found, as people name them.
 */
const renamedCities: Readonly<Record<string, string>> = {
  Asmera: 'Asmara',
  Calcutta: 'Kolkata',
  'Coral Harbour': 'Atikokan',
  Enderbury: 'Kanton',
  Faeroe: 'Faroe',
  Godthab: 'Nuuk',
  Katmandu: 'Kathmandu',
  Kiev: 'Kyiv',
  Ponape: 'Pohnpei',
  Rangoon: 'Yangon',
  Saigon: 'Ho Chi Minh',
  Truk: 'Chuuk',
}

/** The city of a zone's name: `America/New_York` is `New York`; a zone with no city keeps its name. */
function cityOf(zone: string): string {
  const at = zone.lastIndexOf('/')
  if (at < 0 || zone.startsWith('Etc/')) return zone
  const city = zone.slice(at + 1).replace(/_/g, ' ')
  return ownKey.call(renamedCities, city) ? (renamedCities[city] as string) : city
}

/** The zones shown besides the calendar's: known to the browser, each once, at most three. */
function zonesOf(given: unknown, main: string): string[] {
  if (given === undefined) return []
  if (!Array.isArray(given)) {
    once("Calendar: `secondaryTimeZones` is a list of time zones, as `['America/New_York']`.")
    return []
  }
  const out: string[] = []
  // A few more than are shown are read, so that the warning below can come.
  for (const one of given.slice(0, 8)) {
    const known = timeZoneOf(one)
    if (!known) {
      once(`Calendar: the browser does not know the time zone "${textOf(one)}".`)
      continue
    }
    if (known !== main && !out.includes(known)) out.push(known)
  }
  if (out.length > 3 || given.length > 8)
    once('Calendar: it shows three of `secondaryTimeZones` at most.')
  return out.slice(0, 3)
}

/** Every zone the browser knows, read once; none where it cannot tell them. */
let knownZones: readonly string[] | undefined

function everyZone(): readonly string[] {
  if (knownZones === undefined) {
    let list: unknown
    try {
      list = (Intl as { supportedValuesOf?: (key: string) => unknown }).supportedValuesOf?.(
        'timeZone',
      )
    } catch {
      list = undefined
    }
    knownZones = Array.isArray(list)
      ? list.filter((one): one is string => typeof one === 'string')
      : []
  }
  return knownZones
}

/** The most zones of a list of `timeZonePicker` read: more than there are. */
const pickerZoneLimit = 600

/** A zone of the picker, as the browser names it, with its offset in milliseconds. */
interface OfferedZone {
  timeZone: string
  offset: number
}

/**
 * The zones of the picker at a moment, kept for the last few lists and moments: they are read as
 * they are typed, and calendars side by side each have theirs.
 */
const offered = /* @__PURE__ */ new Map<string, OfferedZone[]>()

/**
 * The zones `timeZonePicker` offers, with the calendar's own, each once, with their offsets at a
 * moment: every zone the browser knows for `true`.
 */
function offeredZones(given: unknown, main: string, moment: number): OfferedZone[] {
  const names =
    given === true ? everyZone() : Array.isArray(given) ? given.slice(0, pickerZoneLimit) : []
  const key = `${given === true ? '*' : names.map(textOf).join('\n')}\n${main}\n${moment}`
  const kept = offered.get(key)
  if (kept) return kept
  const seen = new Set<string>()
  const list: OfferedZone[] = []
  for (const one of [main, ...names]) {
    const read = typeof one === 'string' ? readZoneOnce(one, moment) : undefined
    if (!read) {
      once(`Calendar: the browser does not know the time zone "${textOf(one)}".`)
      continue
    }
    if (seen.has(read.timeZone)) continue
    seen.add(read.timeZone)
    list.push(read)
  }
  if (offered.size >= 4) offered.clear()
  offered.set(key, list)
  return list
}

/** Text as the picker's search compares it: no case, no apostrophes, spaces for underscores. */
const folded = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bb\u02bc'`]/g, '')
    .replace(/_/g, ' ')

/** The words of a search of the picker, a few, of a short text: `GMT` is read as `UTC`. */
const searchWords = (query: string): string[] =>
  folded(query.slice(0, 100))
    .replace(/gmt/g, 'utc')
    .replace(/\u2212/g, '-')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 10)

/** An offset searched, as `utc+5`, `+05:30` or `utc-3`: its sign, its hours and the minutes typed. */
const offsetSearched = /^(?:utc)?([+-])(\d{1,2})(?::(\d{0,2}))?$/

/**
 * Whether a zone `minutes` from UTC has the offset of a word of a search, by its hours and the
 * minutes typed: `utc+5` is UTC+5, UTC+5:30 and UTC+5:45, not UTC+15; `undefined` for another word.
 */
function offsetMatches(word: string, minutes: number): boolean | undefined {
  const found = offsetSearched.exec(word)
  if (!found) return undefined
  const size = Math.abs(minutes)
  if (minutes !== 0 && minutes < 0 !== (found[1] === '-')) return false
  return Math.floor(size / 60) === Number(found[2]) && two(size % 60).startsWith(found[3] ?? '')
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

/** The last day the engine knows: 9999-12-31. */
const lastDayNumber = 2_932_896
/** The times of one event drawn at most, in the days shown. */
const occurrenceLimit = 1000

/** A repeat, read once: its rule, and its exceptions and its end in the event's own zone. */
interface Repeating {
  repeat: Repeat
  own: string
  exceptMs: Set<number>
  exceptDays: Set<number>
  /**
   * The last day it may happen in its zone, and for a timed event the last moment it may start.
   * A rule with a count ends on the day of its last time, worked out once: the count is then done.
   */
  untilDay: number
  untilMs: number
  /** The times it had in the days asked for last: a calendar asks for the same days again and again. */
  last?: { from: number; to: number; out: Where[] }
}

/**
 * The repeats read last, by what they were read from: not by the event, which an app may make
 * anew on each render. The oldest go first, so a huge list of events keeps no more than this.
 */
const repeatings = /* @__PURE__ */ new Map<string, Repeating | null>()
const repeatingsKept = 1000

/** What an event repeats by, as text for a key. */
function repeatText(event: CalendarEventData): string {
  const { repeat, except } = event
  const rule = Array.isArray(repeat)
    ? repeat
        .slice(0, 101)
        .map((line) => (typeof line === 'string' ? line : textOf(line)))
        .join('\n')
    : typeof repeat === 'string'
      ? repeat
      : textOf(repeat)
  const left = Array.isArray(except)
    ? except.slice(0, 1000).map(textOf).join('\u0001')
    : textOf(except)
  return `${rule}\u0000${left}`
}

/** The repeat of an event, or `null` when it does not repeat or its rule cannot be read. */
function repeatingOf(event: CalendarEventData, zone: string, where: Where): Repeating | null {
  if (event.repeat === undefined) return null
  const from = [
    keyOf(event),
    zone,
    textOf(event.start),
    textOf(event.end),
    textOf(event.allDay),
    textOf(event.timeZone),
    repeatText(event),
  ].join('\u0000')
  const known = repeatings.get(from)
  if (known !== undefined) {
    // The last used goes to the end, so it is kept the longest.
    repeatings.delete(from)
    repeatings.set(from, known)
    return known
  }
  const repeating = readRepeating(event, zone, where)
  if (repeatings.size >= repeatingsKept) repeatings.delete(repeatings.keys().next().value as string)
  repeatings.set(from, repeating)
  return repeating
}

function readRepeating(event: CalendarEventData, zone: string, where: Where): Repeating | null {
  const name = `Calendar: the event "${keyOf(event)}"`
  const read = readRepeat(event.repeat)
  if ('error' in read) {
    once(`${name} repeats by a rule that cannot be read: ${read.error}. It is shown once.`)
    return null
  }
  for (const note of read.notes) once(`${name} repeats by a rule in which ${note}.`)
  const own = timeZoneOf(event.timeZone) ?? zone
  /** A time of the rule: its moment, if it has one, and its day in the event's zone. */
  const timeOf = (time: RepeatTime): { ms?: number; day: number } => {
    if ('day' in time) return { day: time.day }
    if ('ms' in time) return { ms: time.ms, day: dayInZone(time.ms, own) }
    const known = time.zone === undefined ? own : timeZoneOf(time.zone)
    if (!known)
      once(
        `${name} repeats with a time zone it does not know, "${String(time.zone).slice(0, 80)}": its own is used.`,
      )
    const ms = momentOfWall(time.wall, known ?? own)
    return { ms, day: dayInZone(ms, own) }
  }
  const exceptMs = new Set<number>()
  const exceptDays = new Set<number>()
  // An event of whole days leaves out days; one with a time leaves out its starts, or whole days.
  for (const time of read.except) {
    const one = timeOf(time)
    if (one.ms === undefined || where.allDay) exceptDays.add(one.day)
    else exceptMs.add(one.ms)
  }
  if (event.except !== undefined && !Array.isArray(event.except))
    once(`${name} has \`except\` that is not a list: it is left out.`)
  const given: readonly unknown[] = Array.isArray(event.except) ? event.except.slice(0, 1000) : []
  for (const value of given) {
    const moment = readMoment(value, own)
    if (!moment) {
      once(`${name} has an exception that cannot be read: "${textOf(value)}".`)
      continue
    }
    if (moment.dateOnly || where.allDay) exceptDays.add(dayInZone(moment.ms, own))
    else exceptMs.add(moment.ms)
  }
  let untilDay = lastDayNumber
  let untilMs = Number.POSITIVE_INFINITY
  if (read.rule.until) {
    const one = timeOf(read.rule.until)
    untilDay = one.day
    if (one.ms !== undefined && !where.allDay) untilMs = one.ms
  }
  const { count, ...uncounted } = read.rule
  if (count !== undefined) {
    // Counted once from its start; after that its days are those of the rule up to the last.
    const start = where.allDay ? where.first : dayInZone(where.start, own)
    const days = repeatDays(read.rule, start, start, lastDayNumber, untilDay)
    if (days.length < count)
      once(
        `${name} repeats ${count} times by its rule, and only ${days.length} of them are found: the rest are left out.`,
      )
    untilDay = days[days.length - 1] ?? start
    read.rule = uncounted
  }
  return { repeat: read, own, exceptMs, exceptDays, untilDay, untilMs }
}

/** The times of an event that repeats which fall on the days from `from` to `to`. */
function occurrencesOf(
  event: CalendarEventData,
  zone: string,
  from: number,
  to: number,
  where: Where,
  repeating: Repeating,
): Where[] {
  const known = repeating.last
  if (known && known.from === from && known.to === to) return known.out
  const { rule } = repeating.repeat
  const own = repeating.own
  const start = where.allDay ? where.first : dayInZone(where.start, own)
  const span = where.allDay
    ? where.last - where.first
    : Math.ceil((where.end - where.start) / msDay)
  // Its days in its zone that can reach the days asked for: two more at each side, as two zones
  // are up to 26 hours apart, so the same moment can be two days off.
  const low = from - span - 2
  const high = to + 2
  const days = repeatDays(rule, start, low, high, repeating.untilDay)
  const clock = wallTimeOf(where.start, own)
  const length = where.end - where.start
  const out: Where[] = []
  for (const day of days) {
    let one: Where
    if (where.allDay) {
      if (repeating.exceptDays.has(day)) continue
      const last = day + span
      if (day > to || last < from) continue
      one = {
        allDay: true,
        start: startOfDayIn(day, own),
        end: startOfDayIn(last, own),
        first: day,
        last,
      }
    } else {
      const { year, month, day: date } = monthOfDay(day)
      const ms = momentOfWall({ ...clock, year, month, day: date }, own)
      if (ms > repeating.untilMs || repeating.exceptMs.has(ms) || repeating.exceptDays.has(day))
        continue
      // Each time lasts as long as the first, exactly, as RFC 5545 has it for an event with an end.
      const end = ms + length
      const first = dayInZone(ms, zone)
      const last = end > ms ? dayInZone(end - 1, zone) : first
      if (first > to || last < from) continue
      one = { allDay: false, start: ms, end, first, last }
    }
    // With more than a thousand in the days shown, each lasts longer than those days: the first
    // thousand cover every day the rest do.
    if (out.length >= occurrenceLimit) {
      once(
        `Calendar: the event "${keyOf(event)}" repeats more than ${occurrenceLimit} times in the days shown: only the first are drawn.`,
      )
      break
    }
    out.push(one)
  }
  repeating.last = { from, to, out }
  return out
}

/** The event and the start of the key of a time of an event that repeats: `value`, NUL, start. */
function timeOfKey(key: string): { key: string; start: number } | undefined {
  const cut = key.lastIndexOf('\u0000')
  if (cut < 0 || !/^-?\d+$/u.test(key.slice(cut + 1))) return undefined
  return { key: key.slice(0, cut), start: Number(key.slice(cut + 1)) }
}

/** The event of a key in a list: itself, or the event that repeats whose time it is. */
function eventByKey<Event extends CalendarEventData>(
  list: readonly Event[],
  key: string,
): Event | undefined {
  const found = list.find((one) => usable(one) && keyOf(one) === key)
  const time = found ? undefined : timeOfKey(key)
  return (
    found ??
    (time && list.find((one) => usable(one) && one.repeat !== undefined && keyOf(one) === time.key))
  )
}

/** Where the event or the time of a key is. */
function placeByKey(one: CalendarEventData, key: string, zone: string): CalendarPlace | null {
  const time = keyOf(one) === key ? undefined : timeOfKey(key)
  if (!time) return place(one, zone)
  return occurrenceAt(one, zone, time.start) ?? null
}

/** The time of an event that repeats which starts at `ms`, if it has one there. */
function occurrenceAt(event: CalendarEventData, zone: string, ms: number): Where | undefined {
  const where = place(event, zone)
  const repeating = where && repeatingOf(event, zone, where)
  if (!where || !repeating) return undefined
  const day = dayInZone(ms, zone)
  return occurrencesOf(event, zone, day, day, where, repeating).find((one) => one.start === ms)
}

/** The days of about three years: a moved repeat has to happen in them as it did. */
const followSpan = 1096

/**
 * Whether the rule `next`, from `nextFrom`, happens as `rule` does from `from`, moved: on its
 * first two days, moved, and about as many times in three years (one more or less at the edge:
 * the second Tuesday can come in them when the second Monday does not).
 */
function follows(
  rule: RepeatRule,
  start: number,
  from: number,
  until: number,
  next: RepeatRule,
  nextStart: number,
  nextFrom: number,
  nextUntil: number,
): boolean {
  const before = repeatDays(rule, start, from, from + followSpan, until)
  const after = repeatDays(next, nextStart, nextFrom, nextFrom + followSpan, nextUntil)
  return (
    before[0] === from &&
    after[0] === nextFrom &&
    Math.abs(after.length - before.length) <= 1 &&
    (before.length < 2 || after[1] === (before[1] as number) + nextFrom - from)
  )
}

/** A moved time of an event that repeats: the answers there are, and what each changes. */
interface Recurrence {
  occurrence: CalendarOccurrence
  moved: { start: string; end: string; allDay: boolean }
  scopes: CalendarRepeatScope[]
  changes: Partial<Record<CalendarRepeatScope, Pick<CalendarRecurrenceChange, 'update' | 'add'>>>
}

/**
 * What the app sets for each answer, when the time of `event` at `from` goes to `to`: the one
 * alone, and, when its rule can follow, it and those after, or all of them, moved as it was.
 */
function recurrenceOf(event: CalendarEventData, zone: string, from: Where, to: Where): Recurrence {
  const own = timeZoneOf(event.timeZone) ?? zone
  const wall = isWall(event.start)
  const endWall = isWall(event.end ?? event.start)
  const whole = from.allDay
  const times = (where: CalendarPlace) =>
    whole
      ? { start: isoOfDay(where.first), end: isoOfDay(where.last), allDay: true }
      : {
          start: momentText(where.start, own, wall),
          end: momentText(where.end, own, endWall),
          allDay: false,
        }
  const occurrence = times(from)
  const moved = times(to)
  const listed: readonly (string | Date)[] = Array.isArray(event.except) ? event.except : []
  const given = listed.slice(0, 1000)
  const out: Recurrence = {
    occurrence,
    moved,
    scopes: ['this'],
    changes: {
      this: {
        // All of the app's exceptions, also those past the ones the calendar reads.
        update: { except: [...listed, occurrence.start] },
        add: { ...moved, repeat: undefined, except: undefined },
      },
    },
  }
  const where = place(event, zone)
  const read = readRepeat(event.repeat)
  const lines = repeatLines(event.repeat)
  // Past the exceptions it reads, the calendar could not move them all: this time alone changes.
  if (!where || 'error' in read || !Array.isArray(lines) || listed.length > given.length) return out
  const { rule } = read
  const dayOf = (ms: number) => dayInZone(ms, own)
  const momentOf = (time: RepeatTime) =>
    'day' in time
      ? startOfDayIn(time.day, own)
      : 'ms' in time
        ? time.ms
        : momentOfWall(time.wall, timeZoneOf(time.zone) ?? own)
  const start = whole ? where.first : dayOf(where.start)
  const was = whole ? from.first : dayOf(from.start)
  const now = whole ? to.first : dayOf(to.start)
  const days = now - was
  const minuteOf = (ms: number) => {
    const clock = wallTimeOf(ms, own)
    return clock.hour * 60 + clock.minute
  }
  const minutes = whole ? 0 : minuteOf(to.start) - minuteOf(from.start)
  /** A moment moved as the time was: by its days and its minutes on the clock of its zone. */
  const shift = (ms: number) => {
    const clock = wallTimeOf(ms, own)
    const total = clock.hour * 60 + clock.minute + minutes
    const day =
      firstOfMonth(clock.year, clock.month) + clock.day - 1 + days + Math.floor(total / 1440)
    const inDay = ((total % 1440) + 1440) % 1440
    return momentOfWall(
      {
        ...monthOfDay(day),
        hour: Math.floor(inDay / 60),
        minute: inDay % 60,
        second: clock.second,
      },
      own,
    )
  }
  const untilOf = (time: RepeatTime | undefined): RepeatTime | undefined =>
    time === undefined
      ? undefined
      : 'day' in time
        ? { day: time.day + days }
        : { ms: shift(momentOf(time)) }
  const lastOf = (one: RepeatRule) =>
    one.until === undefined
      ? lastDayNumber
      : 'day' in one.until
        ? one.until.day
        : dayOf(momentOf(one.until))
  // Its exceptions, all of them: they move with the times they leave out.
  const exceptions: { ms?: number; day: number }[] = []
  for (const time of read.except) {
    const ms = 'day' in time ? undefined : momentOf(time)
    if (ms === undefined) exceptions.push({ day: (time as { day: number }).day })
    else exceptions.push(whole ? { day: dayOf(ms) } : { ms, day: dayOf(ms) })
  }
  for (const value of given) {
    const moment = readMoment(value, own)
    if (!moment) continue
    if (moment.dateOnly || whole) exceptions.push({ day: dayOf(moment.ms) })
    else exceptions.push({ ms: moment.ms, day: dayOf(moment.ms) })
  }
  const exceptText = (list: readonly { ms?: number; day: number }[]) => {
    const texts = list.map((one) =>
      one.ms === undefined ? isoOfDay(one.day + days) : momentText(shift(one.ms), own, wall),
    )
    return texts.length > 0 ? texts : undefined
  }
  // The rule is written where it was, with or without `RRULE:`, in a text or a list of lines.
  const at = lines.findIndex(isRuleLine)
  const prefix = /^RRULE/iu.test(lines[at] ?? '') ? 'RRULE:' : ''
  const shape = (next: RepeatRule, keep: boolean): string | string[] => {
    const line = prefix + writeRule(next)
    const list = keep ? lines.map((one, index) => (index === at ? line : one)) : [line]
    return typeof event.repeat === 'string' ? list.join('\n') : list
  }
  const shifted = shiftRule(rule, days)
  if (!shifted) return out
  const untilMoved = untilOf(rule.until)
  // It and those after it: the rule ends before it, and a new one starts where it went.
  if (was > start) {
    const count = rule.count
    const before = count === undefined ? 0 : repeatDays(rule, start, start, was - 1).length
    const ended: RepeatRule =
      count === undefined
        ? { ...rule, until: whole ? { day: was - 1 } : { ms: from.start - 1000 } }
        : { ...rule, count: before }
    const rest: RepeatRule = {
      ...shifted,
      count: count === undefined ? undefined : count - before,
      until: untilMoved,
    }
    if (follows(rule, start, was, lastOf(rule), rest, now, now, lastOf(rest))) {
      const after = exceptions.filter((one) =>
        one.ms === undefined ? one.day >= was : one.ms >= from.start,
      )
      out.scopes.push('following')
      out.changes.following = {
        update: { repeat: shape(ended, true) },
        add: { ...moved, repeat: shape(rest, false), except: exceptText(after) },
      }
    }
  }
  // All of them: it starts as much later, or earlier, as the time moved.
  const next: RepeatRule = { ...shifted, until: untilMoved }
  if (
    days === 0 ||
    follows(rule, start, was, lastOf(rule), next, start + days, now, lastOf(next))
  ) {
    const length = whole ? to.last - to.first : to.end - to.start
    const first = whole ? where.first + days : shift(where.start)
    const update: CalendarRepeatFields = whole
      ? { start: isoOfDay(first), end: isoOfDay(first + length), allDay: true }
      : {
          start: momentText(first, own, wall),
          end: momentText(first + length, own, endWall),
          allDay: false,
        }
    // Only its end changed: its rule and its exceptions stay as they are.
    if (days !== 0 || minutes !== 0) {
      update.repeat = shape(next, false)
      update.except = exceptText(exceptions)
    }
    out.scopes.push('all')
    out.changes.all = { update }
  }
  return out
}

/**
 * The events that fall on the days from `from` to `to`, where the calendar's zone puts them; an
 * event in `moved`, by key, where it says instead: where a drag puts it, or a change that waits.
 * An event that repeats comes once for each of its times there, each with a key of its own.
 */
export function calendarPlaced<Event extends CalendarEventData>(
  events: readonly Event[],
  zone: string,
  from: number,
  to: number,
  moved?: ReadonlyMap<string, CalendarPlace>,
): Placed<Event>[] {
  const out: Placed<Event>[] = []
  events.forEach((event, index) => {
    if (!event || typeof event !== 'object') return
    const key = keyOf(event)
    const movedTo = moved?.get(key)
    const where = movedTo ?? place(event, zone)
    const repeating = where && !movedTo ? repeatingOf(event, zone, where) : null
    if (where && repeating) {
      // Its times a drag moves, or whose change waits, are drawn where they went.
      const prefix = `${key}\u0000`
      const left = new Map<string, CalendarPlace>()
      if (moved) for (const [one, there] of moved) if (one.startsWith(prefix)) left.set(one, there)
      const add = (there: CalendarPlace, own: string) => {
        const { allDay, start, end, first, last } = there
        if (first <= to && last >= from)
          out.push({ allDay, start, end, first, last, event, key: own, index, repeats: true })
      }
      for (const one of occurrencesOf(event, zone, from, to, where, repeating)) {
        const own = `${prefix}${one.start}`
        const there = left.get(own)
        left.delete(own)
        add(there ?? one, own)
      }
      for (const [own, there] of left) add(there, own)
      return
    }
    if (where && where.first <= to && where.last >= from)
      out.push({
        allDay: where.allDay,
        start: where.start,
        end: where.end,
        first: where.first,
        last: where.last,
        event,
        key,
        index,
      })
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
 * The layout of one week (or of `length` days): each event in the first row where none of its
 * days is taken, bars first (earlier, then longer first), then the events of one day by their
 * time. With a limit, a day with more events than it shows keeps its last row for "+2 more", and
 * an event is shown only if its row fits on every day it covers.
 */
export function calendarWeekLayout<Event extends CalendarEventData>(
  placed: readonly Placed<Event>[],
  weekStart: number,
  limit: number,
  length = 7,
): { segments: Segment<Event>[]; rows: number; counts: number[]; more: number[] } {
  const weekEnd = weekStart + length - 1
  const segments: Segment<Event>[] = placed
    .filter((one) => one.first <= weekEnd && one.last >= weekStart)
    .map((one) => {
      const column = Math.max(one.first, weekStart) - weekStart
      const span = Math.min(one.last, weekEnd) - weekStart - column + 1
      return { placed: one, column, span, slot: 0, hidden: false }
    })
  // What a drag moves is drawn first, whatever else the days hold: it is never in "+2 more".
  const led = (one: Placed<Event>) => Number(!!one.dragging || !!one.draft)
  segments.sort((a, b) => {
    const lead = led(b.placed) - led(a.placed)
    if (lead !== 0) return lead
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
  const counts = Array.from({ length }, () => 0)
  for (const segment of segments)
    for (let day = segment.column; day < segment.column + segment.span; day++)
      counts[day] = (counts[day] ?? 0) + 1
  const more = Array.from({ length }, () => 0)
  if (Number.isFinite(limit)) {
    const fits = counts.map((count) => (count > limit ? limit - 1 : limit))
    for (const segment of segments) {
      let room = Number.POSITIVE_INFINITY
      for (let day = segment.column; day < segment.column + segment.span; day++)
        room = Math.min(room, fits[day] ?? 0)
      segment.hidden = segment.slot >= room && !led(segment.placed)
      if (segment.hidden)
        for (let day = segment.column; day < segment.column + segment.span; day++)
          more[day] = (more[day] ?? 0) + 1
    }
  }
  return { segments, rows: taken.length, counts, more }
}

/** A piece of an event in the times of one day, in minutes from its start. */
export interface CalendarTimePiece {
  from: number
  to: number
  /** Its place in `events`: it orders the pieces that start and end together. */
  index: number
}

/**
 * The layout of the times of one day: the events that overlap stand side by side. Each goes in the
 * first lane that is free when it starts (earlier first, then longer first); a group of events
 * that overlap one another shares its number of lanes. An event shorter than `least` minutes
 * takes that much room, as it is drawn that tall.
 */
export function calendarTimeLayout<Piece extends CalendarTimePiece>(
  pieces: readonly Piece[],
  least = 30,
): { piece: Piece; lane: number; lanes: number }[] {
  const sorted = [...pieces].sort((a, b) => a.from - b.from || b.to - a.to || a.index - b.index)
  const out: { piece: Piece; lane: number; lanes: number }[] = []
  let group: { piece: Piece; lane: number; lanes: number }[] = []
  let ends: number[] = []
  let groupEnd = Number.NEGATIVE_INFINITY
  const close = () => {
    for (const one of group) one.lanes = ends.length
    group = []
    ends = []
  }
  for (const piece of sorted) {
    const end = Math.max(piece.to, piece.from + least)
    // Nothing of the group is still on when it starts: a new group.
    if (piece.from >= groupEnd) {
      close()
      groupEnd = end
    } else groupEnd = Math.max(groupEnd, end)
    let lane = ends.findIndex((taken) => taken <= piece.from)
    if (lane === -1) lane = ends.length
    ends[lane] = end
    const laid = { piece, lane, lanes: 1 }
    group.push(laid)
    out.push(laid)
  }
  close()
  return out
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

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

const viewNames: readonly CalendarViewName[] = ['month', 'week', 'day', 'year']

const isView = (value: unknown): value is CalendarViewName =>
  value === 'month' || value === 'week' || value === 'day' || value === 'year'

/** An event the calendar can draw: an object with a value and a name it can write. */
const usable = (event: unknown): boolean =>
  typeof event === 'object' &&
  event !== null &&
  (typeof (event as CalendarEventData).value === 'string' ||
    typeof (event as CalendarEventData).value === 'number') &&
  typeof (event as CalendarEventData).label === 'string'

/** The minutes of a step in the times: a whole number from 1 to 60, else 15. */
function snapOf(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 60)
    return value
  if (value !== undefined) once('Calendar: `snap` is a whole number of minutes from 1 to 60.')
  return 15
}

const isThenable = (one: unknown): one is PromiseLike<unknown> =>
  !!one && typeof (one as { then?: unknown }).then === 'function'

/** Two places are the same. */
const samePlace = (a: CalendarPlace, b: CalendarPlace) =>
  a.allDay === b.allDay &&
  a.start === b.start &&
  a.end === b.end &&
  a.first === b.first &&
  a.last === b.last

/** Whether a time was written with no offset: a wall time of its zone, or a day alone. */
function isWall(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const text = value.trim()
  const at = text.search(/[T ]/i)
  return at < 0 || !/(?:z|[+-]\d{2}(?::?\d{2})?)$/i.test(text.slice(at))
}

/**
 * A moment as the app writes it: a wall time of `zone`, or with its offset there when `wall` is
 * false, or when that wall time is passed twice and would be read as the other one.
 */
function momentText(ms: number, zone: string, wall: boolean): string {
  const clock = wallTimeOf(ms, zone)
  const written = (at: typeof clock) =>
    `${at.year}-${two(at.month)}-${two(at.day)}T${two(at.hour)}:${two(at.minute)}${
      at.second ? `:${two(at.second)}` : ''
    }`
  const whole = Math.floor(ms / 1000) * 1000
  if (wall && momentOfWall(clock, zone) === whole) return written(clock)
  const offset = offsetAt(ms, zone)
  // An offset of seconds, as in the zones of old times, is not written: the moment in UTC is.
  if (offset === 0 || offset % 60_000 !== 0) return `${written(wallTimeOf(ms, 'UTC'))}Z`
  const minutes = Math.abs(offset) / 60_000
  return `${written(clock)}${offset < 0 ? '-' : '+'}${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`
}

/** The index of the box nearest a point: one it is in, else the one it is closest to. */
export function calendarNearest(
  boxes: readonly { left: number; right: number; top: number; bottom: number }[],
  point: DragPoint,
): number {
  let best = -1
  let distance = Number.POSITIVE_INFINITY
  boxes.forEach((box, at) => {
    const x = Math.max(box.left - point.x, 0, point.x - box.right)
    const y = Math.max(box.top - point.y, 0, point.y - box.bottom)
    const far = x * x + y * y
    if (far < distance) {
      distance = far
      best = at
    }
  })
  return best
}

/** The minute of a day at a height in its column, from 0 to 1440. */
export function calendarMinuteAt(box: { top: number; height: number }, y: number): number {
  if (!(box.height > 0)) return 0
  return Math.min(1440, Math.max(0, ((y - box.top) / box.height) * 1440))
}

const columnPart = '[data-shapeon~="calendar-column"]'
const dayPart = '[data-shapeon~="calendar-day"]'
const gridPart = '[data-shapeon~="calendar-grid"]'
const resizePart = '[data-shapeon~="calendar-event-resize"]'
const deletePart = '[data-shapeon~="calendar-event-delete"]'
const newEventInputPart = '[data-shapeon~="calendar-new-event-input"]'
const editorInputPart = '[data-shapeon~="calendar-editor-input"]'

/** The views the header offers: those of the list, each once; all four when there is none. */
function viewsOf(value: unknown): CalendarViewName[] {
  if (value === undefined) return [...viewNames]
  const list = Array.isArray(value) ? value.filter(isView) : []
  const unique = list.filter((one, at) => list.indexOf(one) === at)
  if (!Array.isArray(value) || unique.length === 0 || unique.length !== value.length)
    once('Calendar: `views` is a list of `month`, `week`, `day` and `year`, each once.')
  return unique.length > 0 ? unique : [...viewNames]
}

const clock = /^(?:([01]\d|2[0-3]):([0-5]\d)|24:00)$/

/** A time of day as `09:00`, in minutes from midnight; `24:00` is the end of the day. */
function minutesOfClock(value: unknown): number | undefined {
  const match = typeof value === 'string' ? clock.exec(value) : null
  if (!match) return undefined
  return match[1] === undefined ? 1440 : Number(match[1]) * 60 + Number(match[2])
}

/** The hours of work, read once they make sense: a start before the end, days of the week. */
function workOf(value: unknown): { from: number; to: number; days: number[] } | undefined {
  if (value === undefined) return undefined
  const given: Partial<CalendarWorkingHours> =
    typeof value === 'object' && value !== null ? value : {}
  const from = minutesOfClock(given.start)
  const to = minutesOfClock(given.end)
  if (from === undefined || to === undefined || from >= to) {
    once('Calendar: `workingHours` has a `start` and an `end` as `09:00` and `18:00`, in order.')
    return undefined
  }
  const listed = given.days
  if (listed === undefined) return { from, to, days: [1, 2, 3, 4, 5] }
  const days = Array.isArray(listed)
    ? listed.filter(
        (day) => typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6,
      )
    : []
  if (!Array.isArray(listed) || days.length !== listed.length)
    once('Calendar: the `days` of `workingHours` are days of the week, from 0 for Sunday to 6.')
  return { from, to, days }
}

const two = (value: number) => String(value).padStart(2, '0')

/** An offset from UTC, as `UTC+5`, `UTC+5:30` or `UTC-3`. */
function offsetText(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  if (minutes === 0) return 'UTC'
  const size = Math.abs(minutes)
  const rest = size % 60
  return `UTC${minutes < 0 ? '-' : '+'}${Math.floor(size / 60)}${rest ? `:${two(rest)}` : ''}`
}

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
function formatOf(
  locale: string,
  shape: 'title' | 'date' | 'short' | 'long' | 'month' | 'year',
): Intl.DateTimeFormat {
  const key = `${locale}\u0000${shape}`
  let format = formats.get(key)
  if (!format) {
    const parts: Intl.DateTimeFormatOptions =
      shape === 'title'
        ? { month: 'long', year: 'numeric' }
        : shape === 'month'
          ? { month: 'long' }
          : shape === 'year'
            ? { year: 'numeric' }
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

export function connectCalendar<Event extends CalendarEventData = CalendarEventData, Props = Attrs>(
  state: CalendarState<Event>,
  actions: CalendarActions,
  runtime: CalendarRuntime,
  normalize: Normalize,
): CalendarApi<Event, Props> {
  runtime.latest = {
    state: state as unknown as CalendarState,
    actions,
  }
  const part = partsOf<Props>('calendar', normalize)
  const { options, texts, id } = state
  const words = texts.calendar
  const listed = Array.isArray(options.events) ? options.events : []
  // An event is drawn by its value and its name: one whose value or name cannot be written is left out.
  const events = listed.every(usable) ? listed : listed.filter(usable)
  if (events !== listed)
    once(
      'Calendar: an event has a `value` (a text or a number) and a `label` (a text); one without them is not shown.',
    )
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
  const others = zonesOf(options.secondaryTimeZones, zone)
  const names = words.zoneNames
  /** A zone's name: the app's, in the texts, else its city. */
  const zoneName = (id: string) => {
    const named = names && ownKey.call(names, id) ? names[id] : undefined
    return typeof named === 'string' && named ? named : cityOf(id)
  }
  const today = dayInZone(Date.now(), zone)
  // Today is marked in the browser only: the server's day may not be the reader's.
  const marked = state.mounted ? today : undefined
  const given = state.date === undefined ? undefined : dayNumber(state.date)
  if (state.date !== undefined && given === undefined)
    once(`Calendar: \`date\` is a day as \`2027-01-05\`, not "${textOf(state.date)}".`)
  const date = given ?? today
  const views = viewsOf(options.views)
  if (state.view !== undefined && !isView(state.view))
    once(
      `Calendar: \`view\` is \`month\`, \`week\`, \`day\` or \`year\`, not "${textOf(state.view)}".`,
    )
  const view: CalendarViewName = isView(state.view) ? state.view : (views[0] as CalendarViewName)
  /** A week and a day have the times of their days; a month and a year do not. */
  const timed = view === 'week' || view === 'day'
  const work = workOf(options.workingHours)
  const snap = snapOf(options.snap)
  const canChange = typeof options.onEventChange === 'function'
  const canCreate = typeof options.onEventCreate === 'function'
  const canDelete = typeof options.onEventDelete === 'function'
  const canUpdate = typeof options.onEventUpdate === 'function'
  const pending: ReadonlyMap<string, CalendarPlace> =
    state.pending instanceof Map ? state.pending : new Map()
  const drag = state.drag ?? null
  const question = state.question && typeof state.question.key === 'string' ? state.question : null
  // Without a handler there is no one to give the new event to: the dialog is not drawn.
  const creating =
    canCreate && state.creating && typeof state.creating.first === 'number' ? state.creating : null
  // The event whose editor is open, as the app has it now: gone meanwhile, no editor is drawn.
  const editingKey = canUpdate && typeof state.editing === 'string' ? state.editing : null
  const edited = editingKey === null ? undefined : eventByKey(events, editingKey)
  const editedPlace = edited && editingKey !== null ? placeByKey(edited, editingKey, zone) : null
  const editing =
    edited && editedPlace && editingKey !== null
      ? { key: editingKey, event: edited, place: editedPlace }
      : null
  /** While the calendar asks, the rest of it waits: it takes no clicks and no focus. */
  // The time zone picker: its button, with `timeZonePicker`, and its list while it is open.
  const pickerGiven = options.timeZonePicker
  const zonePickable = pickerGiven === true || Array.isArray(pickerGiven)
  if (pickerGiven !== undefined && typeof pickerGiven !== 'boolean' && !Array.isArray(pickerGiven))
    once("Calendar: `timeZonePicker` is `true`, or a list of time zones, as `['Asia/Tashkent']`.")
  const picking = zonePickable ? state.zonePicker : null
  const asking = !!question || !!creating || !!editing || !!picking
  const { year, month } = monthOfDay(date)
  const monthKey = isoOfDay(firstOfMonth(year, month)).slice(0, 7)
  const firstDay = firstOfMonth(year, month)
  const lastDay = firstOfMonth(year, month + 1) - 1
  // The days of a row: seven in a month and a week, one in a day.
  const length = view === 'day' ? 1 : 7
  // A year is its days, drawn as its months: the weeks below are those of the other views.
  const gridStart =
    view === 'month'
      ? startOfWeekOf(firstDay, weekStart)
      : view === 'week'
        ? startOfWeekOf(date, weekStart)
        : view === 'year'
          ? firstOfMonth(year, 1)
          : date
  const weekCount =
    view === 'month'
      ? (startOfWeekOf(lastDay, weekStart) - gridStart) / 7 + 1
      : view === 'year'
        ? 0
        : 1
  const gridEnd =
    view === 'year' ? firstOfMonth(year + 1, 1) - 1 : gridStart + weekCount * length - 1
  const inGrid = (day: number) => day >= gridStart && day <= gridEnd
  const focusedGiven = state.focused === null ? undefined : dayNumber(state.focused)
  // The keys start on the day the calendar is on.
  const focused = focusedGiven !== undefined && inGrid(focusedGiven) ? focusedGiven : date
  /** A month, a week, a day or a year before or after: the view's own step. */
  const stepOf = (day: number, count: number) =>
    view === 'month'
      ? addMonths(day, count)
      : view === 'year'
        ? addMonths(day, count * 12)
        : day + count * length

  const dateText = (day: number) => {
    const { year: y, month: m, day: d } = monthOfDay(day)
    return own
      ? own.date(d, m, y, weekdayOfDay(day))
      : formatOf(locale, 'date').format(new Date(day * msDay))
  }
  /**
   * The changes of the zone's clocks on the days shown, by day. A change forward is on the day of
   * the times it skips, one back on the day of the times it passes twice: on the day before, when
   * the clocks go back at midnight.
   */
  const clockChangeOf = new Map<number, CalendarClockChangeView>()
  const clockAt = (wall: number) => {
    const inDay = ((wall % msDay) + msDay) % msDay
    return formatTime(
      `${two(Math.floor(inDay / 3_600_000))}:${two(Math.floor(inDay / 60_000) % 60)}`,
      shape,
    )
  }
  /** A time on one line: a narrow column breaks its mark after the arrow only. */
  const whole = (time: string) => time.replace(/ /g, '\u00a0')
  // A change seen on these days is from the first moment of the first one to that of the day after
  // the last: their years in UTC, not the days', as a zone east of it is in the next one sooner.
  for (
    let year = new Date(startOfDayIn(gridStart, zone)).getUTCFullYear();
    year <= new Date(startOfDayIn(gridEnd + 1, zone)).getUTCFullYear();
    year++
  )
    for (const change of clockChangesIn(year, zone)) {
      const forward = change.after > change.before
      const minutes = Math.round(Math.abs(change.after - change.before) / 60_000)
      // Some zones moved from the time of their town by seconds: that is not a change of the clock.
      if (minutes === 0) continue
      // Where the clocks were before it and after it, as if in UTC: the times between are the ones.
      const before = change.ms + change.before
      const after = change.ms + change.after
      const first = forward ? before : after
      const day = Math.floor(first / msDay)
      const from = Math.floor((first - day * msDay) / 60_000)
      const shown = { before: clockAt(before), after: clockAt(after) }
      clockChangeOf.set(day, {
        direction: forward ? 'forward' : 'back',
        ...shown,
        from,
        // Back at 00:01, as Goose Bay once went: the minute after midnight is the next day's.
        to: Math.min(from + minutes, 1440),
        text: `${whole(shown.before)}\u00a0→ ${whole(shown.after)}`,
        label: words.clockChange(forward, shown.before, minutes),
      })
    }
  /** The name of a day, for screen readers: with what the clocks do, on a day they change. */
  const dayLabel = (day: number, count: number) => {
    const label = words.day(dateText(day), count)
    const change = clockChangeOf.get(day)
    return change ? `${label}. ${change.label}` : label
  }
  const monthTitle = (day: number) => {
    const { year: y, month: m } = monthOfDay(day)
    return own ? own.title(m, y) : formatOf(locale, 'title').format(firstOfMonth(y, m) * msDay)
  }
  const monthOf = (day: number) => isoOfDay(day).slice(0, 7)
  const title =
    view === 'year'
      ? own
        ? String(year)
        : formatOf(locale, 'year').format(firstDay * msDay)
      : view === 'day'
        ? dateText(date)
        : view === 'week' && monthOf(gridStart) !== monthOf(gridEnd)
          ? words.range(monthTitle(gridStart), monthTitle(gridEnd))
          : monthTitle(date)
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
    times: `${id}-times`,
    instructions: `${id}-instructions`,
    question: `${id}-question`,
    questionTitle: `${id}-question-title`,
    newEvent: `${id}-new-event`,
    newEventTitle: `${id}-new-event-title`,
    newEventWhen: `${id}-new-event-when`,
    newEventInput: `${id}-new-event-input`,
    editor: `${id}-editor`,
    editorTitle: `${id}-editor-title`,
    editorWhen: `${id}-editor-when`,
    editorInput: `${id}-editor-input`,
    zoneTrigger: `${id}-zone-trigger`,
    zonePicker: `${id}-zone-picker`,
    zonePickerTitle: `${id}-zone-picker-title`,
    zonePickerInput: `${id}-zone-picker-input`,
    zonePickerList: `${id}-zone-picker-list`,
  }
  const choiceId = (scope: CalendarRepeatScope | 'cancel') => `${id}-question-${scope}`
  const dayId = (day: IsoDate) => `${id}-day-${day}`
  const moreId = (day: IsoDate) => `${id}-more-${day}`
  const time = (ms: number) => formatTime(timeOfDayIn(ms, zone), shape)
  /** The wall time of a moment in the calendar's zone, in minutes from midnight. */
  const minuteOf = (ms: number) => {
    const wall = wallTimeOf(ms, zone)
    return wall.hour * 60 + wall.minute
  }
  const whenOf = (placed: CalendarPlace) => {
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

  /** When an event is, with its day: said of a drag. */
  const fullWhen = (where: CalendarPlace) => {
    if (where.first !== where.last) return whenOf(where)
    return where.allDay ? dateText(where.first) : words.at(dateText(where.first), whenOf(where))
  }

  // An event a drag moves is drawn where the drag puts it; one whose change waits, where it goes.
  const moved = new Map(pending)
  if (drag && drag.type !== 'create') moved.set(drag.key, drag)
  const placed = calendarPlaced(events, zone, gridStart, gridEnd, moved)
  for (const one of placed) {
    one.dragging = !!drag && drag.type !== 'create' && drag.key === one.key
    one.pending = pending.has(one.key)
  }
  // The new event of a drag, or the one whose name is asked: not the app's, drawn as one.
  const made = drag?.type === 'create' ? drag : creating
  if (made && made.first <= gridEnd && made.last >= gridStart)
    placed.push({
      allDay: made.allDay,
      start: made.start,
      end: made.end,
      first: made.first,
      last: made.last,
      event: { value: '', label: words.newEvent, start: '' } as unknown as Event,
      key: '',
      index: events.length,
      draft: true,
    })
  /** Whether a drag or the keys can move an event now. */
  const movableOf = (one: Placed<Event>) =>
    canChange &&
    !one.draft &&
    !one.pending &&
    !asking &&
    !one.event.disabled &&
    one.event.editable !== false
  /** Whether a click, or Enter, opens the editor of an event now. */
  const updatableOf = (one: Placed<Event>) =>
    canUpdate &&
    !one.draft &&
    !one.pending &&
    !asking &&
    !one.event.disabled &&
    one.event.editable !== false
  /** Whether its button, or Delete or Backspace, can delete an event now. */
  const deletableOf = (one: Placed<Event>) =>
    canDelete &&
    !one.draft &&
    !one.pending &&
    !asking &&
    !one.event.disabled &&
    one.event.editable !== false
  /**
   * When an event with a time zone of its own is there, when the clock there is not the
   * calendar's: `09:00 to 10:00 in New York`. Else empty.
   */
  const zoneWhenOf = (one: Placed<Event>): string => {
    if (one.allDay || one.draft) return ''
    const own = timeZoneOf(one.event.timeZone)
    if (!own || own === zone || offsetAt(one.start, own) === offsetAt(one.start, zone)) return ''
    const at = (ms: number) => formatTime(timeOfDayIn(ms, own), shape)
    const first = dayInZone(one.start, own)
    // An end at midnight is the end of the day before.
    const last = dayInZone(Math.max(one.start, one.end - 1), own)
    const when =
      one.end === one.start
        ? at(one.start)
        : first === last
          ? words.range(at(one.start), at(one.end))
          : words.range(
              words.at(dateText(first), at(one.start)),
              words.at(dateText(last), at(one.end)),
            )
    return words.inZone(when, zoneName(own))
  }
  /** An event for screen readers: its name, when it is, when it is in its zone, if it repeats. */
  const labelOf = (one: Placed<Event>, there = zoneWhenOf(one)) => {
    const when = there ? `${whenOf(one)}, ${there}` : whenOf(one)
    return words.event(one.event.label, one.repeats ? `${when}, ${words.repeats}` : when)
  }
  /** The time of an event that repeats, in the forms the app wrote its start and end in. */
  const occurrenceOf = (one: Placed<Event>): CalendarOccurrence | undefined => {
    if (!one.repeats) return undefined
    if (one.allDay) return { start: isoOfDay(one.first), end: isoOfDay(one.last), allDay: true }
    const own = timeZoneOf(one.event.timeZone) ?? zone
    return {
      start: momentText(one.start, own, isWall(one.event.start)),
      end: momentText(one.end, own, isWall(one.event.end ?? one.event.start)),
      allDay: false,
    }
  }
  /** The id of an event's part on a day, or in a week: a new event's own. */
  /** The time each drawn part is of, by the part's key: an event that repeats has many. */
  const placedOf = new Map<string, Placed<Event>>()
  const partId = (one: Placed<Event>, at: IsoDate) => {
    const key = one.draft ? `${id}-new-${at}` : `${id}-event-${idPart(one.key)}-${at}`
    placedOf.set(key, one)
    return key
  }
  /** The key of the time a drawn part is of: its event's, or, for one that repeats, its time's. */
  const keyOfPart = (one: CalendarEventView<Event>) =>
    placedOf.get(one.key)?.key ?? keyOf(one.event)
  /** Where the time of a drawn part is, before a drag: its event's place, or its time's. */
  const baseOf = (one: CalendarEventView<Event>): CalendarPlace | null => {
    const placed = placedOf.get(one.key)
    if (!placed?.repeats) return place(one.event, zone)
    const { allDay, start, end, first, last } = placed
    return { allDay, start, end, first, last }
  }
  // In a week or a day, an event of whole days, or of a day and more, is a bar above the times.
  const inRow = (one: CalendarPlace) => !timed || one.allDay || one.end - one.start >= msDay
  const rowPlaced = timed ? placed.filter(inRow) : placed
  /** The events in the times of each day of a week or a day, by when they start. */
  const timedOf = new Map<number, CalendarEventView<Event>[]>()
  if (timed) {
    const timePlaced = placed.filter((one) => !inRow(one))
    for (let day = gridStart; day <= gridEnd; day++) {
      const open = startOfDayIn(day, zone)
      const close = startOfDayIn(day + 1, zone)
      const pieces: (CalendarTimePiece & { one: Placed<Event> })[] = []
      for (const one of timePlaced) {
        const from = Math.max(one.start, open)
        const to = Math.min(one.end, close)
        const here = one.end === one.start ? one.start >= open && one.start < close : from < to
        if (!here) continue
        const start = minuteOf(from)
        // A clock that goes back in the night can put the end before the start: not less than it.
        const end = to >= close ? 1440 : Math.max(start, minuteOf(to))
        pieces.push({ one, from: start, to: end, index: one.index })
      }
      const iso = isoOfDay(day)
      timedOf.set(
        day,
        calendarTimeLayout(pieces).map(({ piece, lane, lanes }): CalendarEventView<Event> => {
          const one = piece.one
          const startsBefore = one.start < open
          const endsAfter = one.end > close
          const movable = movableOf(one)
          const there = zoneWhenOf(one)
          return {
            event: one.event,
            key: partId(one, iso),
            allDay: false,
            area: 'times',
            slot: 0,
            span: 1,
            from: piece.from,
            to: piece.to,
            lane,
            lanes,
            startsBefore,
            endsAfter,
            // What it shows is in its name, in that order: all of it only when it is all here.
            time:
              startsBefore || endsAfter
                ? ''
                : one.end > one.start
                  ? words.range(time(one.start), time(one.end))
                  : time(one.start),
            label: labelOf(one, there),
            zoneTime: startsBefore || endsAfter ? '' : there,
            movable,
            resizable: movable && !endsAfter,
            deletable: deletableOf(one),
            updatable: updatableOf(one),
            dragging: !!one.dragging || !!one.draft,
            pending: !!one.pending,
            draft: !!one.draft,
            occurrence: occurrenceOf(one),
          }
        }),
      )
    }
  }
  const expanded = new Set(state.expanded)
  /** The ids of the events and the "+2 more" of each shown day, top to bottom: the keys go through them. */
  const itemsOfDay = new Map<IsoDate, string[]>()
  // The number of each day drawn: the grid of December 9999 goes on into a year with no ISO day.
  const numberOf = new Map<IsoDate, number>()
  /** The days each event part covers: a click on it puts the keys on the first. */
  const daysOfItem = new Map<string, IsoDate[]>()
  const eventOf = new Map<string, CalendarEventView<Event>>()
  const weeks: CalendarWeekView<Event>[] = []
  /** The name of a week in `expanded`: of its month, or of the view. */
  const rowKey = (key: IsoDate) => `${view === 'month' ? monthKey : view}/${key}`
  for (let week = 0; week < weekCount; week++) {
    const start = gridStart + week * length
    const key = isoOfDay(start)
    const open = expanded.has(rowKey(key))
    const layout = calendarWeekLayout(
      rowPlaced,
      start,
      open ? Number.POSITIVE_INFINITY : limit,
      length,
    )
    const closed = open ? calendarWeekLayout(rowPlaced, start, limit, length) : layout
    const overflows = closed.more.some((count) => count > 0)
    const drawn = layout.segments.filter((segment) => !segment.hidden)
    const shown = drawn.map((segment): CalendarEventView<Event> => {
      const one = segment.placed
      const single = !isBar(one)
      const movable = movableOf(one)
      const endsAfter = one.last > start + segment.column + segment.span - 1
      return {
        event: one.event,
        key: partId(one, key),
        allDay: one.allDay,
        area: 'days',
        slot: segment.slot,
        span: segment.span,
        from: 0,
        to: 0,
        lane: 0,
        lanes: 1,
        startsBefore: one.first < start + segment.column || one.first < gridStart,
        endsAfter,
        time: single ? time(one.start) : '',
        label: labelOf(one),
        zoneTime: '',
        movable,
        resizable: movable && one.allDay && !endsAfter,
        deletable: deletableOf(one),
        updatable: updatableOf(one),
        dragging: !!one.dragging || !!one.draft,
        pending: !!one.pending,
        draft: !!one.draft,
        occurrence: occurrenceOf(one),
      }
    })
    const days = Array.from({ length }, (_, column): CalendarDayView<Event> => {
      const day = start + column
      const date = isoOfDay(day)
      numberOf.set(date, day)
      const here = drawn
        .map((segment, at) => ({ segment, view: shown[at] as CalendarEventView<Event> }))
        .filter(({ segment }) => segment.column <= column && column < segment.column + segment.span)
        .sort((a, b) => a.segment.slot - b.segment.slot)
      const hidden = closed.more[column] ?? 0
      const timed = timedOf.get(day) ?? []
      for (const one of timed) {
        eventOf.set(one.key, one)
        daysOfItem.set(one.key, [date])
      }
      // Top to bottom: the row of whole days, its "+2 more", then the times.
      itemsOfDay.set(date, [
        ...here.map(({ view: one }) => one.key),
        ...(hidden ? [moreId(date)] : []),
        ...timed.map((one) => one.key),
      ])
      const count = (layout.counts[column] ?? 0) + timed.length
      return {
        date,
        day: monthOfDay(day).day,
        weekday: weekdayOfDay(day),
        outside: view === 'month' && (day < firstDay || day > lastDay),
        today: day === marked,
        focused: day === focused,
        events: here.filter(({ segment }) => segment.column === column).map(({ view: one }) => one),
        timed,
        count,
        more: hidden,
        label: dayLabel(day, count),
        clockChange: clockChangeOf.get(day) ?? null,
      }
    })
    for (const [at, one] of shown.entries()) {
      const segment = drawn[at] as Segment<Event>
      eventOf.set(one.key, one)
      daysOfItem.set(
        one.key,
        Array.from({ length: segment.span }, (_, step) => isoOfDay(start + segment.column + step)),
      )
    }
    weeks.push({
      key,
      days,
      // A closed week of a month keeps the same height whatever it holds; the row of whole days
      // above the times is as tall as its events; an open one holds all, and its "Show less".
      slots: open
        ? layout.rows + (overflows ? 1 : 0)
        : view === 'month' && Number.isFinite(limit)
          ? limit
          : Math.min(limit, layout.rows),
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

  // A year draws no events: each day says how many it has.
  const months: CalendarMonthView<Event>[] = []
  if (view === 'year') {
    // Each event adds one from its first day and takes it back after its last: however long the
    // events, the days are counted in one pass.
    const counts = new Array<number>(gridEnd - gridStart + 2).fill(0)
    for (const one of placed) {
      const from = Math.max(one.first, gridStart) - gridStart
      const to = Math.min(one.last, gridEnd) - gridStart
      if (from > to) continue
      counts[from] = (counts[from] as number) + 1
      counts[to + 1] = (counts[to + 1] as number) - 1
    }
    for (let at = 1; at < counts.length; at++)
      counts[at] = (counts[at] as number) + (counts[at - 1] as number)
    for (let number = 1; number <= 12; number++) {
      const first = firstOfMonth(year, number)
      const last = firstOfMonth(year, number + 1) - 1
      const start = startOfWeekOf(first, weekStart)
      const key = isoOfDay(first).slice(0, 7)
      // Six weeks in each, so the months stand in even rows.
      const monthWeeks = Array.from({ length: 6 }, (_, row): CalendarWeekView<Event> => {
        const days = Array.from({ length: 7 }, (_, column): CalendarDayView<Event> => {
          const day = start + row * 7 + column
          const outside = day < first || day > last
          const count = outside ? 0 : (counts[day - gridStart] as number)
          const date = isoOfDay(day)
          if (!outside) numberOf.set(date, day)
          return {
            date,
            day: monthOfDay(day).day,
            weekday: weekdayOfDay(day),
            outside,
            today: !outside && day === marked,
            focused: !outside && day === focused,
            events: [],
            timed: [],
            count,
            more: 0,
            label: dayLabel(day, count),
            clockChange: outside ? null : (clockChangeOf.get(day) ?? null),
          }
        })
        return { key: isoOfDay(start + row * 7), days, slots: 0, expanded: false }
      })
      months.push({
        key,
        // A heading: the month's name with its first letter up, as `yanvar` and `январь` are not.
        title: capital(own?.months[number - 1] ?? formatOf(locale, 'month').format(first * msDay)),
        weeks: monthWeeks,
      })
    }
  }
  /** From a year, a day opens in the nearest view the header offers: the day, its week or its month. */
  const into = (['day', 'week', 'month'] as const).find((one) => views.includes(one))
  const openDay = (day: number) => {
    if (!into) return
    const iso = isoOfDay(day)
    actions.setDate(iso)
    actions.setView(into)
    actions.setFocused(iso, null)
    runtime.focusId = dayId(iso)
  }

  // The event the keys moved takes the focus where it is drawn now: its first part.
  if (runtime.focusEvent !== undefined) {
    runtime.focusId = undefined
    for (const [key, one] of eventOf)
      if (!one.draft && keyOfPart(one) === runtime.focusEvent) {
        runtime.focusId = key
        break
      }
  }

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
    else if (event.key === 'ArrowUp') to = day - 7
    else if (event.key === 'ArrowDown') to = day + 7
    else if (event.key === 'Home') to = startOfWeekOf(day, weekStart)
    else if (event.key === 'End') to = startOfWeekOf(day, weekStart) + 6
    // In a year, Page Up and Page Down go by a month: Shift goes by a year, as in a month.
    else if (event.key === 'PageUp')
      to = event.shiftKey
        ? addMonths(day, -12)
        : view === 'year'
          ? addMonths(day, -1)
          : stepOf(day, -1)
    else if (event.key === 'PageDown')
      to = event.shiftKey
        ? addMonths(day, 12)
        : view === 'year'
          ? addMonths(day, 1)
          : stepOf(day, 1)
    // In a year, the button's own click opens the day.
    else if ((event.key === 'Enter' || event.key === ' ') && view === 'year') return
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

  /** The zone an event's times are written in: its own, else the calendar's. */
  const zoneOfEvent = (one: Event) => timeZoneOf(one.timeZone) ?? zone
  const timedPlace = (start: number, end: number): CalendarPlace => ({
    allDay: false,
    start,
    end,
    first: dayInZone(start, zone),
    last: end > start ? dayInZone(end - 1, zone) : dayInZone(start, zone),
  })
  const daysPlace = (first: number, last: number, own: string): CalendarPlace => ({
    allDay: true,
    start: startOfDayIn(first, own),
    end: startOfDayIn(last, own),
    first,
    last,
  })
  const inYears = (where: CalendarPlace | null) =>
    where && where.first >= earliest && where.last <= latest ? where : null
  /** A minute of a day on the calendar's clock, as a moment; 1440 is the start of the next day. */
  const momentAt = (day: number, minute: number) => {
    if (minute >= 1440) return startOfDayIn(day + 1, zone)
    const { year: y, month: m, day: d } = monthOfDay(day)
    return momentOfWall(
      { year: y, month: m, day: d, hour: Math.floor(minute / 60), minute: minute % 60, second: 0 },
      zone,
    )
  }
  /** A moment moved by days and minutes of the calendar's clock. */
  const shifted = (ms: number, days: number, minutes: number) => {
    const wall = wallTimeOf(ms, zone)
    const at = new Date(
      Date.UTC(wall.year, wall.month - 1, wall.day + days, wall.hour, wall.minute + minutes),
    )
    const target = {
      year: at.getUTCFullYear(),
      month: at.getUTCMonth() + 1,
      day: at.getUTCDate(),
      hour: at.getUTCHours(),
      minute: at.getUTCMinutes(),
      second: wall.second,
    }
    // The night the clocks go back, a time of the clock is there twice: a step of minutes stays
    // in the pass it is in, forward or back, rather than jump to the first.
    if (days === 0 && minutes !== 0) {
      const elapsed = ms + minutes * 60_000
      const there = wallTimeOf(elapsed, zone)
      if (
        there.year === target.year &&
        there.month === target.month &&
        there.day === target.day &&
        there.hour === target.hour &&
        there.minute === target.minute
      )
        return elapsed
    }
    return momentOfWall(target, zone)
  }
  const movedBy = (from: CalendarPlace, own: string, days: number, minutes: number) => {
    if (from.allDay) return inYears(daysPlace(from.first + days, from.last + days, own))
    const start = shifted(from.start, days, minutes)
    return inYears(timedPlace(start, start + (from.end - from.start)))
  }
  const resizedBy = (from: CalendarPlace, own: string, days: number, minutes: number) => {
    if (from.allDay)
      return inYears(daysPlace(from.first, Math.max(from.first, from.last + days), own))
    // Not shorter than a step, or than it is.
    const least = Math.min(from.end, from.start + snap * 60_000)
    return inYears(timedPlace(from.start, Math.max(least, shifted(from.end, days, minutes))))
  }
  /** The times a drag from `anchor` to `point` makes on a day, in minutes, at least one step. */
  const createdOn = (day: number, anchor: number, point: number) => {
    const first = Math.min(Math.floor(anchor / snap) * snap, 1440 - snap)
    const from = point >= first ? first : Math.floor(point / snap) * snap
    const to =
      point >= first ? Math.max(first + snap, Math.ceil(point / snap) * snap) : first + snap
    return inYears(timedPlace(momentAt(day, from), momentAt(day, Math.min(1440, to))))
  }

  /** Says a text in the status part; the same words again are made new, or they are not said. */
  const say = (text: string) => {
    const now = runtime.latest ?? { state, actions }
    const next = text === (runtime.said ?? now.state.announcement) ? `${text}\u00a0` : text
    runtime.said = next
    now.actions.announce(next)
  }
  const setDrag = (next: CalendarDrag | null) => {
    runtime.drag = next
    ;(runtime.latest?.actions ?? actions).setDrag(next)
  }
  /** The app's event of a key, as it is now: the events may change during a drag. */
  const eventOfKey = (key: string): Event | undefined => {
    const given = (runtime.latest?.state.options.events ?? events) as readonly Event[]
    return Array.isArray(given) ? eventByKey(given, key) : undefined
  }
  /** Where the event or the time of a key is now, before a drag. */
  const placeOfKey = (one: Event, key: string): CalendarPlace | null => placeByKey(one, key, zone)
  const changeOf = (one: Event, from: CalendarPlace, to: CalendarPlace) => {
    const own = zoneOfEvent(one)
    const type: 'move' | 'resize' =
      to.first !== from.first || (!to.allDay && to.start !== from.start) ? 'move' : 'resize'
    const change: CalendarEventChange<Event> = to.allDay
      ? { type, event: one, start: isoOfDay(to.first), end: isoOfDay(to.last), allDay: true }
      : {
          type,
          event: one,
          start: momentText(to.start, own, isWall(one.start)),
          end: momentText(to.end, own, isWall(one.end ?? one.start)),
          allDay: false,
        }
    return change
  }

  /** A place alone, without what the drag adds to it. */
  const placeOf = (where: CalendarPlace): CalendarPlace => ({
    allDay: where.allDay,
    start: where.start,
    end: where.end,
    first: where.first,
    last: where.last,
  })

  /**
   * Puts down, or calls off, a drag: tells the app of a change or of a new event's times. True
   * when it asks which times of an event that repeats to change: the question takes the focus.
   */
  const finish = (current: CalendarDrag, drop: boolean): boolean => {
    setDrag(null)
    runtime.outside?.()
    runtime.outside = undefined
    const now = runtime.latest ?? { state, actions }
    const given = now.state.options as CalendarOptions<Event>
    if (current.type === 'create') {
      if (!drop || typeof given.onEventCreate !== 'function') return false
      // The name is asked before the app gets the new event: the field takes the focus.
      runtime.creating = { waiting: false }
      now.actions.setCreating({ ...placeOf(current), waiting: false })
      runtime.focusId = ids.newEventInput
      runtime.focusEvent = undefined
      return true
    }
    const one = eventOfKey(current.key)
    const from = one && placeOfKey(one, current.key)
    if (!one || !from) return false
    if (!drop || samePlace(current, from) || typeof given.onEventChange !== 'function') {
      say(words.canceled(one.label, fullWhen(from)))
      // The keys took the view along: it comes back to where the event stays.
      if (current.by === 'keyboard') {
        const seen = inRow(from)
          ? from.last >= gridStart && from.first <= gridEnd
          : inGrid(from.first)
        if (!seen) now.actions.setDate(isoOfDay(from.first))
      }
      return false
    }
    const to = placeOf(current)
    if (keyOf(one) !== current.key)
      return ask(
        one,
        from,
        placeOf(current),
        current.key,
        current.type === 'resize' ? 'resize' : 'move',
        current.by,
      )
    tell(one, from, to, current.key, changeOf(one, from, to))
    return false
  }
  /** Keeps a time where it went until `release` is called: while the app answers, or is asked. */
  const hold = (key: string, to: CalendarPlace) => {
    const now = runtime.latest ?? { state, actions }
    const waiting = runtime.pending ?? new Map(now.state.pending)
    runtime.pending = waiting
    waiting.set(key, to)
    now.actions.setPending(new Map(waiting))
    return () => {
      if (waiting.get(key) !== to) return
      waiting.delete(key)
      ;(runtime.latest?.actions ?? now.actions).setPending(new Map(waiting))
    }
  }
  /** Tells the app of a change; a promise it gives back keeps the event where it went. */
  const tell = (
    one: Event,
    from: CalendarPlace,
    to: CalendarPlace,
    key: string,
    change: CalendarEventChange<Event>,
  ) => {
    const given = (runtime.latest?.state.options ?? options) as CalendarOptions<Event>
    if (typeof given.onEventChange !== 'function') return
    let answer: unknown
    try {
      answer = given.onEventChange(change)
    } catch (error) {
      say(words.failed(one.label, fullWhen(from)))
      throw error
    }
    say(words.dropped(one.label, fullWhen(to)))
    if (!isThenable(answer)) return
    // Until the app answers, the event stays where it went.
    const done = hold(key, to)
    try {
      answer.then(done, () => {
        done()
        say(words.failed(one.label, fullWhen(from)))
      })
    } catch {
      done()
    }
  }
  /** Calls the app; a promise it gives back keeps the event, faded, until it settles. */
  const waitFor = (
    key: string,
    from: CalendarPlace,
    call: () => unknown,
    done: () => void,
    failed: () => void,
  ) => {
    let answer: unknown
    try {
      answer = call()
    } catch (error) {
      failed()
      throw error
    }
    if (!isThenable(answer)) {
      done()
      return
    }
    const release = hold(key, from)
    try {
      answer.then(
        () => {
          release()
          done()
        },
        () => {
          release()
          failed()
        },
      )
    } catch {
      release()
    }
  }
  /** Tells the app an event is deleted; a promise it gives back keeps it, faded, until it settles. */
  const tellDeleted = (
    one: Event,
    from: CalendarPlace,
    key: string,
    deletion: CalendarEventDeletion<Event>,
    gone?: () => void,
  ) => {
    const given = (runtime.latest?.state.options ?? options) as CalendarOptions<Event>
    const handler = given.onEventDelete
    if (typeof handler !== 'function') return
    waitFor(
      key,
      from,
      () => handler(deletion),
      () => {
        gone?.()
        say(words.deleted(one.label, fullWhen(from)))
      },
      () => say(words.notDeleted(one.label)),
    )
  }
  /** Tells the app an event has a new name; a promise keeps it, faded, until it settles. */
  const tellUpdated = (
    one: Event,
    from: CalendarPlace,
    key: string,
    update: CalendarEventUpdate<Event>,
  ) => {
    const given = (runtime.latest?.state.options ?? options) as CalendarOptions<Event>
    const handler = given.onEventUpdate
    if (typeof handler !== 'function') return
    waitFor(
      key,
      from,
      () => handler(update),
      () => say(words.edit.saved(update.label)),
      () => say(words.edit.notSaved(one.label)),
    )
  }
  /**
   * The answers there are, and what each sets, for a time of an event that repeats: moved to `to`,
   * renamed or deleted. A new name or a deletion can always take all of them, as the times stay
   * where they are.
   */
  const scopesOf = (
    one: Event,
    from: CalendarPlace,
    to: CalendarPlace,
    type: CalendarQuestion['type'],
  ) => {
    const still = type === 'delete' || type === 'update'
    const recurrence = recurrenceOf(one, zone, from, still ? from : to)
    if (still && !recurrence.scopes.includes('all')) recurrence.scopes.push('all')
    return recurrence
  }
  /** The change of a moved time of an event that repeats, for an answer; `null` calls it off. */
  const answer = (
    one: Event,
    from: CalendarPlace,
    to: CalendarPlace,
    key: string,
    scope: unknown,
    type: CalendarQuestion['type'],
    label = '',
  ) => {
    if (scope === null || scope === undefined) {
      say(words.canceled(one.label, fullWhen(from)))
      return
    }
    const recurrence = scopesOf(one, from, to, type)
    if (type === 'update') {
      const picked = scope as CalendarRepeatScope
      const ready = recurrence.scopes.includes(picked) ? recurrence.changes[picked] : undefined
      if (!recurrence.scopes.includes(picked) || (picked !== 'all' && !ready)) {
        once(
          `Calendar: the event "${keyOf(one)}" cannot rename "${textOf(scope).slice(0, 40)}" of its times: it is one of ${recurrence.scopes.join(', ')}.`,
        )
        say(words.edit.notSaved(one.label))
        return
      }
      // The times stay where they are: all of them take the name, or the new event does.
      tellUpdated(one, from, key, {
        event: one,
        label,
        recurrence: {
          scope: picked,
          occurrence: recurrence.occurrence,
          update: picked === 'all' || !ready ? { label } : ready.update,
          ...(picked !== 'all' && ready?.add && { add: { ...ready.add, label } }),
        },
      })
      return
    }
    if (type === 'delete') {
      if (!recurrence.scopes.includes(scope as CalendarRepeatScope)) {
        once(
          `Calendar: the event "${keyOf(one)}" cannot delete "${textOf(scope).slice(0, 40)}" of its times: it is one of ${recurrence.scopes.join(', ')}.`,
        )
        say(words.notDeleted(one.label))
        return
      }
      const update =
        scope === 'all' ? undefined : recurrence.changes[scope as CalendarRepeatScope]?.update
      tellDeleted(one, from, key, {
        event: one,
        recurrence: {
          scope: scope as CalendarRepeatScope,
          occurrence: recurrence.occurrence,
          ...(update && { update }),
        },
      })
      return
    }
    // Asked of the answers there are, not of what an object has: "toString" is not one.
    const ready = recurrence.scopes.includes(scope as CalendarRepeatScope)
      ? recurrence.changes[scope as CalendarRepeatScope]
      : undefined
    if (!ready) {
      once(
        `Calendar: the event "${keyOf(one)}" cannot change "${textOf(scope).slice(0, 40)}" of its times: it is one of ${recurrence.scopes.join(', ')}.`,
      )
      say(words.failed(one.label, fullWhen(from)))
      return
    }
    tell(one, from, to, key, {
      ...changeOf(one, from, to),
      recurrence: {
        scope: scope as CalendarRepeatScope,
        occurrence: recurrence.occurrence,
        ...ready,
      },
    })
  }
  /**
   * Which times change, when a time of an event that repeats is moved, or which go, when it is
   * deleted: asked, or the app's.
   */
  const ask = (
    one: Event,
    from: CalendarPlace,
    to: CalendarPlace,
    key: string,
    type: CalendarQuestion['type'],
    by: CalendarQuestion['by'],
    label?: string,
  ): boolean => {
    const given = (runtime.latest?.state.options ?? options) as CalendarOptions<Event>
    const how = given.repeatScope ?? 'ask'
    const recurrence = scopesOf(one, from, to, type)
    const failed = () =>
      say(
        type === 'delete'
          ? words.notDeleted(one.label)
          : type === 'update'
            ? words.edit.notSaved(one.label)
            : words.failed(one.label, fullWhen(from)),
      )
    if (how === 'ask') {
      hold(key, to)
      ;(runtime.latest?.actions ?? actions).setQuestion({
        ...to,
        type,
        key,
        by,
        scopes: recurrence.scopes,
        ...(label !== undefined && { label }),
      })
      runtime.focusId = choiceId(recurrence.scopes[0] ?? 'this')
      runtime.focusEvent = undefined
      return true
    }
    if (typeof how !== 'function') {
      answer(one, from, to, key, how, type, label)
      return false
    }
    let picked: unknown
    try {
      picked = how({
        type,
        event: one,
        ...(label !== undefined && { label }),
        occurrence: recurrence.occurrence,
        ...recurrence.moved,
        scopes: [...recurrence.scopes],
      })
    } catch (error) {
      failed()
      throw error
    }
    if (!isThenable(picked)) {
      answer(one, from, to, key, picked, type, label)
      return false
    }
    // Until the app's own question is answered, the time stays where it went.
    const release = hold(key, to)
    try {
      picked.then(
        (scope) => {
          release()
          if (scope === null || scope === undefined)
            return answer(one, from, to, key, scope, type, label)
          // The app may have changed the event meanwhile: the answer goes to the event as it is.
          const now = eventOfKey(key)
          const was = now && placeOfKey(now, key)
          if (!now || !was) {
            failed()
            return
          }
          answer(now, was, to, key, scope, type, label)
        },
        () => {
          release()
          failed()
        },
      )
    } catch {
      release()
    }
    return false
  }
  /** The calendar's question is answered, or called off: `null`. */
  const reply = (scope: CalendarRepeatScope | null) => {
    const asked = (runtime.latest?.state.question ?? question) as CalendarQuestion | null
    if (!asked) return
    ;(runtime.latest?.actions ?? actions).setQuestion(null)
    const waiting = runtime.pending
    if (waiting?.has(asked.key)) {
      waiting.delete(asked.key)
      ;(runtime.latest?.actions ?? actions).setPending(new Map(waiting))
    }
    const one = eventOfKey(asked.key)
    const from = one && placeOfKey(one, asked.key)
    if (!one || !from) return
    const to = placeOf(asked)
    // The keys go back to the time where it stays, or to the day it went to.
    if (scope === null) runtime.focusEvent = asked.key
    else {
      const day = isoOfDay(asked.allDay ? asked.first : dayInZone(asked.start, zone))
      ;(runtime.latest?.actions ?? actions).setFocused(day, null)
      runtime.focusId = dayId(day)
    }
    answer(one, from, to, asked.key, scope, asked.type, asked.label)
  }
  /**
   * An event is deleted by its button, its keys, or its editor (`part` null); a time of one that
   * repeats asks first which times go. When the keys were on it, or in its editor, they go to its
   * day.
   */
  const remove = (key: string, part: string | null, by: CalendarQuestion['by']) => {
    const one = eventOfKey(key)
    const from = one && placeOfKey(one, key)
    const now = runtime.latest?.state ?? state
    // As the app has it now, not as it was drawn: locked, or asked about meanwhile, it stays. And
    // once: a second press before the calendar is drawn again finds it waiting.
    if (
      !one ||
      !from ||
      one.disabled ||
      one.editable === false ||
      now.question ||
      now.creating ||
      (part !== null && now.editing) ||
      runtime.pending?.has(key)
    )
      return
    if (keyOf(one) !== key) {
      ask(one, from, from, key, 'delete', by)
      return
    }
    const day =
      part === null
        ? isoOfDay(from.allDay ? from.first : dayInZone(from.start, zone))
        : daysOfItem.get(part)?.[0]
    tellDeleted(one, from, key, { event: one }, () => {
      const active = document.activeElement
      if (!day) return
      // The editor's button is gone with it; from the event, the focus may have gone on.
      if (part !== null && active && active !== document.body && active.id !== part) return
      ;(runtime.latest?.actions ?? actions).setFocused(day, null)
      runtime.focusId = dayId(day)
    })
  }
  /** Opens the editor of the event of a drawn part: its field takes the focus, with its name. */
  const openEditor = (view: CalendarEventView<Event>) => {
    const key = keyOfPart(view)
    runtime.editing = key
    runtime.editorFill = typeof view.event.label === 'string' ? view.event.label : ''
    runtime.focusId = ids.editorInput
    ;(runtime.latest?.actions ?? actions).setEditing(key)
  }
  /**
   * The editor closes and the keys go back to its event, or to its day once it is gone. It gives
   * the event's key.
   */
  const closeEditor = () => {
    const key = runtime.editing ?? (runtime.latest?.state ?? state).editing
    runtime.editing = undefined
    runtime.editorFill = undefined
    ;(runtime.latest?.actions ?? actions).setEditing(null)
    if (typeof key === 'string') runtime.focusEvent = key
    return key
  }
  /** Gives the app the name typed in the editor, once: the editor then closes. */
  const save = (field: HTMLInputElement | null) => {
    const given = (runtime.latest?.state.options ?? options) as CalendarOptions<Event>
    const key = runtime.editing
    // Once: a second press, or the form of an editor closed and not drawn again yet, saves nothing.
    if (typeof key !== 'string' || typeof given.onEventUpdate !== 'function') return
    // Spaces, or marks that are not drawn, are no name: nothing is sent, the field keeps the focus.
    const label = (field?.value ?? '').trim()
    if (!visibleText(label)) {
      field?.focus()
      return
    }
    closeEditor()
    const one = eventOfKey(key)
    const from = one && placeOfKey(one, key)
    // Gone meanwhile, or the same name: there is nothing to tell. Locked meanwhile, it keeps its name.
    if (!one || !from || label === one.label) return
    if (one.disabled || one.editable === false || runtime.pending?.has(key)) {
      say(words.edit.notSaved(one.label))
      return
    }
    if (keyOf(one) !== key) {
      ask(one, from, from, key, 'update', 'keyboard', label)
      return
    }
    tellUpdated(one, from, key, { event: one, label })
  }
  /** The editor's Delete: it closes, and the event is deleted as by its own button. */
  const removeEdited = () => {
    const key = closeEditor()
    if (typeof key !== 'string') return
    const one = eventOfKey(key)
    // Locked, or waiting for the app, meanwhile: it stays, and the calendar says so, as Save does.
    if (one && (one.disabled || one.editable === false || runtime.pending?.has(key))) {
      say(words.notDeleted(one.label))
      return
    }
    remove(key, null, 'keyboard')
  }
  /** The dialog of a new event closes: the keys go back to its first day. */
  const closeCreating = (asked: CalendarPlace) => {
    const act = runtime.latest?.actions ?? actions
    runtime.creating = undefined
    act.setCreating(null)
    const day = isoOfDay(asked.allDay ? asked.first : dayInZone(asked.start, zone))
    act.setFocused(day, null)
    runtime.focusId = dayId(day)
  }
  /** Gives the app the new event with the name typed in its field, once: the dialog then closes. */
  const create = (field: HTMLInputElement | null) => {
    const now = runtime.latest ?? { state, actions }
    const given = now.state.options as CalendarOptions<Event>
    const onCreate = given.onEventCreate
    const asked = now.state.creating
    const token = runtime.creating
    // One event at a time: a press while the app adds it, or on a dialog already closed and not
    // drawn again yet, is not a second event.
    if (!asked || !token || token.waiting || typeof onCreate !== 'function') return
    // Spaces, or marks that are not drawn, are no name: nothing is sent, the field keeps the focus.
    const label = (field?.value ?? '').trim()
    if (!visibleText(label)) {
      field?.focus()
      return
    }
    const place = placeOf(asked)
    const when = fullWhen(place)
    const added = () => {
      if (runtime.creating === token) closeCreating(place)
      say(words.create.added(label, when))
    }
    // The name is said to stay only while its dialog is open: it may have closed meanwhile.
    const failed = () => {
      const kept = runtime.creating === token
      if (kept) {
        token.waiting = false
        ;(runtime.latest?.actions ?? actions).setCreating({ ...place, waiting: false })
      }
      say(words.create.failed(label, kept))
    }
    // The app's handler may send the form again before it returns: that is not a second event.
    token.waiting = true
    let answer: unknown
    try {
      answer = onCreate({
        start: place.allDay ? isoOfDay(place.first) : momentText(place.start, zone, true),
        end: place.allDay ? isoOfDay(place.last) : momentText(place.end, zone, true),
        allDay: place.allDay,
        timeZone: zone,
        label,
      })
    } catch (error) {
      failed()
      throw error
    }
    if (!isThenable(answer)) {
      added()
      return
    }
    now.actions.setCreating({ ...place, waiting: true })
    answer.then(added, failed)
  }
  /** The dialog of a new event is closed without it: nothing is given to the app. */
  const cancelCreating = () => {
    const asked = (runtime.latest?.state ?? state).creating
    if (asked) closeCreating(placeOf(asked))
  }
  /**
   * Follows a press that may become a drag: on an event, to move it or, on its edge, to make it
   * end earlier or later; on empty times or days, to make the times of a new event.
   */
  const press = (
    event: PointerEvent,
    type: CalendarDrag['type'],
    area: 'times' | 'days',
    one?: Placed<Event> | CalendarEventView<Event>,
  ) => {
    // Another button or finger, while a drag goes on, leaves it as it is.
    if ((event.button !== undefined && event.button !== 0) || event.isPrimary === false) return
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    // A drag whose end never came is called off before the next one.
    if (runtime.frame !== undefined) {
      cancelAnimationFrame(runtime.frame)
      runtime.frame = undefined
      runtime.point = undefined
      const lost = runtime.drag
      if (lost?.by === 'pointer') finish(lost, false)
    }
    runtime.quiet = false
    const element = event.currentTarget as HTMLElement | null
    const grid = element?.closest?.(gridPart)
    if (!grid) return
    const key = one ? ('index' in one ? one.key : keyOfPart(one)) : ''
    const own = one ? zoneOfEvent(one.event) : zone
    const base = one ? ('index' in one ? place(one.event, zone) : baseOf(one)) : null
    if (one && !base) return
    const cells = () =>
      [...grid.querySelectorAll<HTMLElement>(area === 'times' ? columnPart : dayPart)].filter(
        (cell) => cell.closest(gridPart) === grid && dayNumber(cell.dataset.date) !== undefined,
      )
    const at = (point: DragPoint) => {
      const list = cells()
      const boxes = list.map((cell) => cell.getBoundingClientRect())
      const index = calendarNearest(boxes, point)
      const box = boxes[index]
      return {
        day: dayNumber(list[index]?.dataset.date),
        minute: area === 'times' && box ? calendarMinuteAt(box, point.y) : 0,
      }
    }
    const from = at({ x: event.clientX, y: event.clientY })
    if (from.day === undefined) return
    const anchor = from.day
    const aim = (point: DragPoint) => {
      const here = at(point)
      if (here.day === undefined) return
      const days = here.day - anchor
      const minutes = Math.round((here.minute - from.minute) / snap) * snap
      const next =
        type === 'create'
          ? area === 'times'
            ? createdOn(anchor, from.minute, here.minute)
            : inYears(daysPlace(Math.min(anchor, here.day), Math.max(anchor, here.day), zone))
          : type === 'resize'
            ? resizedBy(base as CalendarPlace, own, days, area === 'times' ? minutes : 0)
            : movedBy(base as CalendarPlace, own, days, area === 'times' ? minutes : 0)
      if (!next) return
      const drag: CalendarDrag = { ...next, type, key, by: 'pointer' }
      const last = runtime.drag
      if (last && last.type === type && samePlace(last, drag)) return
      setDrag(drag)
    }
    // React gives its own event; the pointer is followed on the page's.
    const native = (event as { nativeEvent?: PointerEvent }).nativeEvent ?? event
    runtime.stop?.()
    runtime.stop = dragFollow(native, {
      // The edge of an event does not scroll: a finger on it drags at once.
      handle: type === 'resize',
      onStart: (point) => {
        // The click that ends the drag does not open the event.
        runtime.quiet = true
        runtime.point = point
        aim(point)
        const box = dragScrollBox(grid, 'vertical')
        // At an edge the times, or the page, scroll on their own; the drag follows.
        const tick = () => {
          const point = runtime.point
          if (point && dragScrollEdge(box, point, 'vertical')) aim(point)
          runtime.frame = requestAnimationFrame(tick)
        }
        runtime.frame = requestAnimationFrame(tick)
      },
      onMove: (point) => {
        runtime.point = point
        aim(point)
      },
      onEnd: (drop) => {
        if (runtime.frame !== undefined) cancelAnimationFrame(runtime.frame)
        runtime.frame = undefined
        runtime.point = undefined
        runtime.stop = undefined
        const current = runtime.drag
        try {
          if (current) finish(current, drop)
        } finally {
          // No click came after the drag: the next one is the user's, even when the app threw.
          setTimeout(() => {
            runtime.quiet = false
          })
        }
      },
    })
  }

  /**
   * Where a key takes an event a drag by the keys moves: `undefined` for a key that does not move
   * it, `null` for one that cannot move it further.
   */
  const stepped = (
    current: CalendarPlace,
    one: CalendarEventView<Event>,
    keyboard: KeyboardEvent,
  ): CalendarPlace | null | undefined => {
    const own = zoneOfEvent(one.event)
    const side = dragRtl(keyboard.currentTarget as Element) ? -1 : 1
    const times = one.area === 'times'
    switch (keyboard.key) {
      case 'ArrowLeft':
        return movedBy(current, own, -side, 0)
      case 'ArrowRight':
        return movedBy(current, own, side, 0)
      case 'ArrowUp':
      case 'ArrowDown': {
        const sign = keyboard.key === 'ArrowUp' ? -1 : 1
        if (times) return movedBy(current, own, 0, sign * snap)
        return view === 'month' ? movedBy(current, own, sign * 7, 0) : null
      }
      case 'PageUp':
      case 'PageDown': {
        const sign = keyboard.key === 'PageUp' ? -1 : 1
        if (times) return resizedBy(current, own, 0, sign * snap)
        return current.allDay ? resizedBy(current, own, sign, 0) : null
      }
      default:
        return undefined
    }
  }
  /** Takes a drag by the keys to a new place: the view follows it, and the focus stays on it. */
  const stepTo = (one: CalendarEventView<Event>, next: CalendarDrag) => {
    const key = next.key
    if (!runtime.drag) {
      // A press elsewhere calls it off.
      const elsewhere = () => {
        const current = runtime.drag
        if (current?.by === 'keyboard') finish(current, false)
      }
      addEventListener('pointerdown', elsewhere, true)
      runtime.outside = () => removeEventListener('pointerdown', elsewhere, true)
    }
    setDrag(next)
    say(words.event(one.event.label, fullWhen(next)))
    runtime.focusEvent = key
    const lead = one.area === 'times' ? dayInZone(next.start, zone) : next.first
    const seen =
      one.area === 'times' ? inGrid(lead) : next.last >= gridStart && next.first <= gridEnd
    if (!seen) actions.setDate(isoOfDay(lead))
  }
  const onEventKeyDown = (keyboard: KeyboardEvent, one: CalendarEventView<Event>) => {
    // The pointer holds an event: the keys wait (Escape, which calls it off, is the drag's own).
    if (runtime.frame !== undefined) return
    const activate = keyboard.key === 'Enter' || keyboard.key === ' '
    // A held key would put it down and open it, over and over.
    if (activate && keyboard.repeat) {
      keyboard.preventDefault()
      return
    }
    runtime.quiet = false
    const key = keyOfPart(one)
    const ours = (one: CalendarDrag | null | undefined) =>
      one && one.by === 'keyboard' && one.type !== 'create' && one.key === key ? one : null
    // Two keys can come before the calendar is drawn again: the second goes on from the first.
    const current = ours(runtime.drag) ?? ours(drag)
    if (current) {
      if (keyboard.key === 'Escape' || keyboard.key === 'Tab' || activate) {
        if (keyboard.key !== 'Tab') keyboard.preventDefault()
        keyboard.stopPropagation()
        // The Space that put it down would click it as it goes up.
        if (keyboard.key === ' ') runtime.quiet = true
        // The question, when one is asked, has the focus.
        if (!finish(current, activate)) runtime.focusEvent = key
        return
      }
      const next = stepped(current, one, keyboard)
      if (next === undefined) return
      keyboard.preventDefault()
      if (next) stepTo(one, { ...next, type: current.type, key, by: 'keyboard' })
      return
    }
    if (
      (keyboard.key === 'Delete' || keyboard.key === 'Backspace') &&
      one.deletable &&
      !keyboard.shiftKey &&
      !keyboard.altKey &&
      !keyboard.ctrlKey &&
      !keyboard.metaKey
    ) {
      keyboard.preventDefault()
      // A held key would delete the events the keys go to next.
      if (!keyboard.repeat) remove(keyOfPart(one), one.key, 'keyboard')
      return
    }
    if (
      keyboard.shiftKey &&
      one.movable &&
      !keyboard.altKey &&
      !keyboard.ctrlKey &&
      !keyboard.metaKey
    ) {
      const base = baseOf(one)
      const next = base && stepped(base, one, keyboard)
      if (next !== undefined) {
        keyboard.preventDefault()
        const type = keyboard.key === 'PageUp' || keyboard.key === 'PageDown' ? 'resize' : 'move'
        if (next) stepTo(one, { ...next, type, key, by: 'keyboard' })
        return
      }
    }
    onItemKeyDown(keyboard, one.key)
  }

  // The other zones, on the first day shown: the offsets, and each hour there.
  const firstMoment = startOfDayIn(gridStart, zone)
  const zones: CalendarZoneView[] = timed
    ? others.map((id) => ({
        timeZone: id,
        name: zoneName(id),
        offset: offsetText(offsetAt(firstMoment, id)),
      }))
    : []
  const zoneColumn = (id: unknown) => {
    const at = zones.findIndex((one) => one.timeZone === id)
    return at < 0 ? 0 : zones.length - at
  }
  const hours: CalendarHourView[] = timed
    ? Array.from({ length: 24 }, (_, hour) => {
        const moment =
          zones.length > 0
            ? momentOfWall({ ...monthOfDay(gridStart), hour, minute: 0, second: 0 }, zone)
            : 0
        // An hour the clocks skip that day has no time in the other zones.
        const skipped = zones.length > 0 && wallTimeOf(moment, zone).hour !== hour
        return {
          hour,
          label: formatTime(`${two(hour)}:00`, shape),
          zones: zones.map((one) => ({
            timeZone: one.timeZone,
            label: skipped ? '' : formatTime(timeOfDayIn(moment, one.timeZone), shape),
          })),
        }
      })
    : []
  /** A zone as its button shows it: `Tashkent (UTC+5)`; `UTC`, whose name says its offset. */
  const zoneText = (name: string, offset: string) =>
    name === offset ? name : `${name} (${offset})`
  const ownOffset = offsetText(offsetAt(firstMoment, zone))
  const ownName = zoneName(zone)
  const zoneTrigger: CalendarZoneTriggerView | null = zonePickable
    ? {
        timeZone: zone,
        name: ownName,
        offset: ownOffset,
        text: zoneText(ownName, ownOffset),
        label: words.zonePicker.trigger(zoneText(ownName, ownOffset)),
      }
    : null
  /** The zones of the picker that match a search, by their offset and then their name. */
  const zoneMatches = (query: string): CalendarZoneChoice[] => {
    const all = offeredZones(pickerGiven, zone, firstMoment).map((one) => ({
      ...one,
      name: zoneName(one.timeZone),
    }))
    all.sort((a, b) => a.offset - b.offset || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    const searched = searchWords(query)
    const out: CalendarZoneChoice[] = []
    all.forEach((one, index) => {
      const offset = offsetText(one.offset)
      const minutes = Math.round(one.offset / 60_000)
      const text = folded(`${one.name} ${cityOf(one.timeZone)} ${one.timeZone} ${offset}`)
      if (!searched.every((word) => offsetMatches(word, minutes) ?? text.includes(word))) return
      out.push({
        // By its place in the whole list: it keeps its id while the search changes.
        id: `${ids.zonePickerList}-${index}`,
        timeZone: one.timeZone,
        name: one.name,
        offset,
        current: one.timeZone === zone,
        active: one.timeZone === picking?.active,
      })
    })
    return out
  }
  const choices = picking ? zoneMatches(picking.query) : []
  const activeChoice = choices.find((one) => one.active)
  const openZonePicker = () => {
    runtime.zoneShown = undefined
    runtime.focusId = ids.zonePickerInput
    actions.setZonePicker({ query: '', active: zone })
  }
  /** The picker closes and the keys go back to its button. */
  const closeZonePicker = () => {
    runtime.focusId = ids.zoneTrigger
    actions.setZonePicker(null)
  }
  /** A zone of the list is chosen: the picker closes, and the calendar shows its times. */
  const chooseZone = (choice: CalendarZoneChoice) => {
    closeZonePicker()
    if (choice.timeZone === zone) return
    runtime.zoneChosen = { from: zone, to: choice.timeZone }
    actions.setTimeZone(choice.timeZone)
  }
  /** The keys go by `step` zones in the list, and stop at its ends; from none, to its first or last. */
  const moveInZones = (step: number) => {
    if (!picking || choices.length === 0) return
    const at = choices.findIndex((one) => one.active)
    const next =
      at < 0
        ? step > 0
          ? 0
          : choices.length - 1
        : Math.min(Math.max(at + step, 0), choices.length - 1)
    const target = choices[next]
    if (target) actions.setZonePicker({ query: picking.query, active: target.timeZone })
  }

  // Where the times open: at the start of work, else at eight.
  const opening = work?.from ?? 8 * 60

  const api: CalendarApi<Event, Props> = {
    date: isoOfDay(date),
    view,
    views,
    today: isoOfDay(today),
    timeZone: zone,
    title,
    weekdays,
    weeks,
    months,
    hours,
    offset: timed ? offsetText(offsetAt(firstMoment, zone)) : '',
    zones,
    // A year draws no events to move.
    instructions: [
      words.instructions[view],
      canChange && view !== 'year'
        ? view === 'month'
          ? words.moveInstructions.month
          : words.moveInstructions.times(snap)
        : '',
      canDelete && view !== 'year' ? words.deleteInstructions : '',
    ]
      .filter(Boolean)
      .join(' '),
    announcement: state.announcement,
    question: question
      ? {
          title: (question.type === 'delete' ? words.question.deleteTitle : words.question.title)(
            eventOfKey(question.key)?.label ?? '',
          ),
          choices: question.scopes.map((scope) => ({ scope, label: words.question[scope] })),
          cancel: words.question.cancel,
        }
      : null,
    newEvent: creating
      ? {
          title: words.newEvent,
          when: fullWhen(creating),
          name: words.create.name,
          submit: words.create.submit,
          cancel: words.create.cancel,
          waiting: creating.waiting,
        }
      : null,
    editor: editing
      ? {
          title: words.edit.title,
          when: fullWhen(editing.place),
          label: typeof editing.event.label === 'string' ? editing.event.label : '',
          name: words.create.name,
          submit: words.edit.submit,
          delete: words.edit.delete,
          deletable: canDelete,
          cancel: words.edit.cancel,
        }
      : null,
    zoneTrigger,
    zonePicker: picking
      ? {
          title: words.zonePicker.title,
          search: words.zonePicker.search,
          choices,
          empty: words.zonePicker.empty,
          cancel: words.zonePicker.cancel,
        }
      : null,
    setTimeZone(next) {
      const known = timeZoneOf(next)
      if (!known) {
        once(`Calendar: setTimeZone takes a time zone the browser knows, not "${textOf(next)}".`)
        return
      }
      if (known !== zone) actions.setTimeZone(known)
    },
    setDate(next) {
      if (dayNumber(next) === undefined) {
        once(`Calendar: setDate takes a day as \`2027-01-05\`, not "${textOf(next)}".`)
        return
      }
      show(dayNumber(next) as number)
    },
    setView(next) {
      if (!isView(next)) {
        once(`Calendar: setView takes \`month\`, \`week\` or \`day\`, not "${textOf(next)}".`)
        return
      }
      if (next === view) return
      // The view opens on the day the keys are on, as they may have gone past the day shown.
      if (focused !== date) actions.setDate(isoOfDay(focused))
      actions.setView(next)
      actions.setFocused(focusedIso, null)
    },
    goToPrev: () => show(stepOf(date, -1)),
    goToNext: () => show(stepOf(date, 1)),
    goToToday: () => show(today),
    focus() {
      document.getElementById(item ?? dayId(focusedIso))?.focus()
    },
    settle() {
      // A week or a day opens its times at the start of work, once: then they stay where they are.
      if (!timed) runtime.scrolled = undefined
      else if (runtime.scrolled !== view) {
        const grid = document.getElementById(ids.grid)
        const times = document.getElementById(ids.times)
        // Drawn hidden, in a closed tab or dialog, they have no size: they open once they are seen,
        // unless one scrolled them first.
        if (grid && times && times.offsetHeight > 0) {
          if (runtime.hidden !== view || grid.scrollTop === 0)
            grid.scrollTop = (times.offsetHeight * opening) / 1440
          runtime.scrolled = view
          runtime.hidden = undefined
        } else if (grid && times) runtime.hidden = view
      }
      const focusId = runtime.focusId
      const lost = runtime.focusEvent !== undefined
      runtime.focusId = undefined
      runtime.focusEvent = undefined
      const target = focusId === undefined ? null : document.getElementById(focusId)
      // The editor opens with the event's name in its field, selected: typing replaces it.
      const fill = runtime.editorFill
      const field =
        fill === undefined ? null : (document.getElementById(ids.editorInput) as HTMLInputElement)
      if (field && fill !== undefined) {
        field.value = fill
        runtime.editorFill = undefined
      }
      if (target) target.focus()
      // The event the keys moved is not drawn here: the focus goes to the day, not to the page.
      else if (lost) document.getElementById(dayId(focusedIso))?.focus()
      field?.select()
      // The event of the open editor is gone, or may no longer take a name: the editor closes. The
      // focus it had goes to the event, where it is still drawn, or to the day, not to the page.
      if (runtime.editing !== undefined && !editing && state.editing === runtime.editing) {
        const key = closeEditor()
        runtime.focusEvent = undefined
        const active = document.activeElement
        if (!active || active === document.body) {
          let part: string | undefined
          for (const [id, one] of eventOf)
            if (!one.draft && keyOfPart(one) === key) {
              part = id
              break
            }
          document.getElementById(part ?? dayId(focusedIso))?.focus()
        }
      }
      // A zone chosen is said once it is shown; one the app did not take is not.
      const chosen = runtime.zoneChosen
      if (chosen && zone === chosen.to) {
        runtime.zoneChosen = undefined
        say(words.zonePicker.chosen(zoneText(ownName, ownOffset)))
      } else if (chosen && zone !== chosen.from) runtime.zoneChosen = undefined
      // The list of the picker shows the zone the keys are on: it scrolls, and the page does not.
      if (!picking) runtime.zoneShown = undefined
      else if ((activeChoice?.timeZone ?? null) !== runtime.zoneShown) {
        runtime.zoneShown = activeChoice?.timeZone ?? null
        const list = document.getElementById(ids.zonePickerList)
        const option = activeChoice ? document.getElementById(activeChoice.id) : null
        if (list && option && list.offsetHeight > 0) {
          const outer = list.getBoundingClientRect()
          const inner = option.getBoundingClientRect()
          // A dialog that grows as it opens is drawn smaller: its distances count at its own size,
          // in whole pixels past the zone, as a browser may cut a scroll to whole pixels.
          const scale = outer.height / list.offsetHeight || 1
          if (inner.top < outer.top)
            list.scrollTop = Math.floor(list.scrollTop - (outer.top - inner.top) / scale)
          else if (inner.bottom > outer.bottom)
            list.scrollTop = Math.ceil(list.scrollTop + (inner.bottom - outer.bottom) / scale)
        }
      }
    },
    getRootProps: () =>
      part('root', {
        'data-view': view,
        'data-question': flag(!!question),
        'data-new-event': flag(!!creating),
        'data-editing': flag(!!editing),
        'data-zone-picker': flag(!!picking),
        // The side of the times is as wide as its zones.
        style: zones.length > 0 ? { '--shapeon-calendar-zones': zones.length } : undefined,
      }),
    // While the calendar asks, the rest of it waits: it takes no clicks and no focus.
    getHeaderProps: () => part('header', { inert: asking ? true : undefined }),
    getTitleProps: () => part('title', { id: ids.title, 'aria-live': 'polite' }),
    getPrevTriggerProps: () =>
      part('prev-trigger', {
        type: 'button',
        'aria-label': words.prev[view],
        onClick: () => api.goToPrev(),
      }),
    getNextTriggerProps: () =>
      part('next-trigger', {
        type: 'button',
        'aria-label': words.next[view],
        onClick: () => api.goToNext(),
      }),
    getTodayTriggerProps: () =>
      part('today-trigger', { type: 'button', onClick: () => api.goToToday() }),
    getViewsProps: () => part('views', { role: 'group', 'aria-label': words.views.label }),
    getViewTriggerProps: ({ view: one }) =>
      part('view-trigger', {
        type: 'button',
        'aria-pressed': one === view,
        'data-view': one,
        onClick: () => api.setView(one),
      }),
    // A year is a group of its months, each a grid.
    getGridProps: () =>
      part('grid', {
        id: ids.grid,
        inert: asking ? true : undefined,
        role: view === 'year' ? 'group' : 'grid',
        'aria-readonly': view === 'year' ? undefined : true,
        'aria-labelledby': ids.title,
        'aria-describedby': ids.instructions,
        // The focus leaves the calendar: the next Tab into it comes to the day again.
        onBlur: (event: FocusEvent) => {
          const grid = event.currentTarget as Element
          if (item !== null && !grid.contains(event.relatedTarget as Node | null))
            actions.setFocused(focusedIso, null)
        },
        // The Space that put an event down would click, as it goes up, what has the focus then:
        // the event, or its day when the event is not drawn there.
        onKeyUp: (keyboard: KeyboardEvent) => {
          if (keyboard.key !== ' ' || !runtime.quiet) return
          keyboard.preventDefault()
          runtime.quiet = false
        },
      }),
    getHeadProps: () => part('head', { role: 'row' }),
    getWeekdayProps: (weekday) =>
      part('weekday', {
        role: 'columnheader',
        'aria-label': weekday.long,
        'data-weekday': weekday.weekday,
      }),
    getCornerProps: () => part('corner', { 'aria-hidden': true }),
    getDayHeaderProps: ({ day }) =>
      part('day-header', {
        role: 'columnheader',
        'data-date': day.date,
        'data-weekday': day.weekday,
        'data-today': flag(day.today),
      }),
    // The button of the day has its whole name: its short name is only seen.
    getDayNameProps: () => part('day-name', { 'aria-hidden': true }),
    getAllDayLabelProps: () => part('all-day-label', { 'aria-hidden': true }),
    getWeekProps: ({ week }) =>
      part('week', {
        role: 'row',
        // Above the times, the row of whole days: its words at the side are only seen.
        'aria-label': timed ? words.allDay : undefined,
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
        'data-clock-change': day.clockChange?.direction,
        // In a year, how many events it has: the kit marks a day that has some.
        'data-count': view === 'year' && day.count > 0 ? day.count : undefined,
        // A drag across empty days makes the days of a new event.
        // While the calendar asks, it makes none: the rest of it waits.
        onPointerDown:
          canCreate && !asking && view !== 'year'
            ? (event: PointerEvent) => {
                if (dragStartsFrom(event.target, event.currentTarget as Element))
                  press(event, 'create', 'days')
              }
            : undefined,
      }),
    getDayNumberProps: ({ day }) => {
      // In a year, a day of the months around has no number: its own month has it, with its id.
      if (view === 'year' && day.outside)
        return part('day-number', {
          type: 'button',
          hidden: true,
          tabIndex: -1,
          'aria-hidden': true,
        })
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
        onClick: view === 'year' && number !== undefined ? () => openDay(number) : undefined,
        onKeyDown: (event: KeyboardEvent) => {
          if (number !== undefined) onDayKeyDown(event, number)
        },
        onFocus: (event: FocusEvent) => {
          if (event.target !== event.currentTarget) return
          if (!day.focused || item !== null) actions.setFocused(day.date, null)
        },
      })
    },
    getTimesProps: () => part('times', { id: ids.times, role: 'row' }),
    getAxisProps: () => part('axis', { 'aria-hidden': true }),
    getHourProps: (hour) =>
      part('hour', { 'data-hour': hour.hour, style: { '--shapeon-calendar-hour': hour.hour } }),
    getZoneProps: ({ zone: one }) =>
      part('zone', {
        'data-zone': one.timeZone,
        title: one.name,
        // Its column, counted from the calendar's own.
        style: { '--shapeon-calendar-zone': zoneColumn(one.timeZone) },
      }),
    getHourZoneProps: ({ zone: one }) =>
      part('hour-zone', {
        'data-zone': one.timeZone,
        style: { '--shapeon-calendar-zone': zoneColumn(one.timeZone) },
      }),
    getColumnProps: ({ day }) => {
      const working = !!work && work.days.includes(day.weekday)
      return part('column', {
        role: 'gridcell',
        'data-date': day.date,
        'data-today': flag(day.today),
        'data-working': flag(working),
        'data-clock-change': day.clockChange?.direction,
        // A drag over its empty times makes the times of a new event.
        onPointerDown:
          canCreate && !asking
            ? (event: PointerEvent) => {
                if (dragStartsFrom(event.target, event.currentTarget as Element))
                  press(event, 'create', 'times')
              }
            : undefined,
        // The hours of work: a day without work has none.
        ...(work && {
          style: {
            '--shapeon-calendar-work-from': working ? work.from : 0,
            '--shapeon-calendar-work-to': working ? work.to : 0,
          },
        }),
      })
    },
    getNowProps: () =>
      part('now', {
        'aria-hidden': true,
        style: { '--shapeon-calendar-now': minuteOf(Date.now()) },
      }),
    // The name of the day says it: this is only seen, and its whole words are in its title.
    getClockChangeProps: ({ day }) => {
      const change = day.clockChange
      return part('clock-change', {
        'aria-hidden': true,
        title: change?.label,
        'data-direction': change?.direction,
        style: change && {
          '--shapeon-calendar-change-from': change.from,
          '--shapeon-calendar-change-to': change.to,
        },
      })
    },
    getEventProps: ({ event }) => {
      const one = eventOf.get(event.key) ?? event
      const color = calendarColor(one.event.color)
      const disabled = !!one.event.disabled
      // The new event of a drag is only seen: it is not the app's yet.
      if (one.draft)
        return part('event', {
          id: one.key,
          type: 'button',
          disabled: true,
          tabIndex: -1,
          'aria-hidden': true,
          'data-area': one.area,
          'data-all-day': flag(one.allDay),
          'data-draft': '',
          'data-dragging': '',
          style:
            one.area === 'times'
              ? {
                  '--shapeon-calendar-from': one.from,
                  '--shapeon-calendar-to': one.to,
                  '--shapeon-calendar-lane': one.lane,
                  '--shapeon-calendar-lanes': one.lanes,
                }
              : { '--shapeon-calendar-slot': one.slot, '--shapeon-calendar-span': one.span },
        })
      return part('event', {
        id: one.key,
        type: 'button',
        tabIndex: item === one.key ? 0 : -1,
        'aria-label': one.label,
        'aria-disabled': disabled || undefined,
        'aria-busy': one.pending || undefined,
        'data-area': one.area,
        'data-all-day': flag(one.allDay),
        'data-timed': flag(one.area === 'days' && !one.allDay && one.time !== ''),
        'data-starts-before': flag(one.startsBefore),
        'data-ends-after': flag(one.endsAfter),
        'data-disabled': flag(disabled),
        'data-colored': flag(color),
        'data-movable': flag(one.movable),
        'data-deletable': flag(one.deletable),
        'aria-haspopup': one.updatable ? 'dialog' : undefined,
        'data-dragging': flag(one.dragging),
        'data-pending': flag(one.pending),
        'data-repeat': flag(!!one.occurrence),
        style: {
          ...(one.area === 'times'
            ? {
                '--shapeon-calendar-from': one.from,
                '--shapeon-calendar-to': one.to,
                '--shapeon-calendar-lane': one.lane,
                '--shapeon-calendar-lanes': one.lanes,
              }
            : { '--shapeon-calendar-slot': one.slot, '--shapeon-calendar-span': one.span }),
          ...(color && { '--shapeon-calendar-event-color': color }),
        },
        onClick: (click: MouseEvent) => {
          if (runtime.quiet) {
            runtime.quiet = false
            return
          }
          if (disabled) return
          if (one.deletable && (click.target as Element | null)?.closest?.(deletePart)) {
            remove(keyOfPart(one), one.key, 'pointer')
            return
          }
          if (one.occurrence) options.onEventClick?.(one.event, one.occurrence)
          else options.onEventClick?.(one.event)
          if (one.updatable) openEditor(one)
        },
        onPointerDown: one.movable
          ? (pointer: PointerEvent) => {
              const target = pointer.target as Element | null
              // Its delete button is pressed, not the event: it does not move.
              if (one.deletable && target?.closest?.(deletePart)) return
              const edge = one.resizable && target?.closest?.(resizePart)
              press(pointer, edge ? 'resize' : 'move', one.area, one)
            }
          : undefined,
        onKeyDown: (keyboard: KeyboardEvent) => onEventKeyDown(keyboard, one),
        onFocus: () => onItemFocus(one.key),
      })
    },
    getEventResizeProps: ({ event }) =>
      part('event-resize', { 'aria-hidden': true, 'data-area': event.area }),
    getEventDeleteProps: ({ event }) =>
      part('event-delete', { 'aria-hidden': true, 'data-area': event.area }),
    getEventTimeProps: () => part('event-time', { 'aria-hidden': true }),
    getEventZoneProps: () => part('event-zone', { 'aria-hidden': true }),
    getEventTitleProps: () => part('event-title', { 'aria-hidden': true }),
    getMoreProps: ({ day }) => {
      const key = moreId(day.date)
      const week = weekOfDay.get(day.date)
      const open = !!week?.expanded
      const count = open ? 0 : day.more
      const weekKey = rowKey(week?.key ?? '')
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
    getMonthProps: ({ month }) => part('month', { 'data-month': month.key }),
    getMonthTitleProps: ({ month }) => part('month-title', { id: `${id}-month-${month.key}` }),
    getMonthGridProps: ({ month }) =>
      part('month-grid', {
        role: 'grid',
        'aria-readonly': true,
        'aria-labelledby': `${id}-month-${month.key}`,
      }),
    getInstructionsProps: () => part('instructions', { id: ids.instructions, hidden: true }),
    getStatusProps: () =>
      part('status', {
        role: 'status',
        'aria-live': 'assertive',
        'aria-atomic': 'true',
        style: visuallyHidden,
      }),
    getQuestionProps: () =>
      part('question', {
        id: ids.question,
        role: 'dialog',
        'aria-labelledby': ids.questionTitle,
        onKeyDown: (keyboard: KeyboardEvent) => {
          // The Enter that put the time down, held, would answer with the choice that has the focus.
          if ((keyboard.key === 'Enter' || keyboard.key === ' ') && keyboard.repeat) {
            keyboard.preventDefault()
            return
          }
          if (keyboard.key !== 'Escape') return
          keyboard.preventDefault()
          keyboard.stopPropagation()
          reply(null)
        },
        // The Space that put the time down would click, as it goes up, the choice that has the focus.
        onKeyUp: (keyboard: KeyboardEvent) => {
          if (keyboard.key !== ' ' || !runtime.quiet) return
          keyboard.preventDefault()
          runtime.quiet = false
        },
      }),
    getQuestionTitleProps: () => part('question-title', { id: ids.questionTitle }),
    getQuestionChoiceProps: ({ scope }) =>
      part('question-choice', {
        id: choiceId(scope),
        type: 'button',
        'data-scope': scope,
        onClick: () => {
          if (question?.scopes.includes(scope)) reply(scope)
        },
      }),
    getQuestionCancelProps: () =>
      part('question-cancel', {
        id: choiceId('cancel'),
        type: 'button',
        onClick: () => reply(null),
      }),
    getNewEventProps: () =>
      part('new-event', {
        id: ids.newEvent,
        role: 'dialog',
        'aria-labelledby': ids.newEventTitle,
        'aria-describedby': ids.newEventWhen,
        'data-pending': flag(!!creating?.waiting),
        onKeyDown: (event: KeyboardEvent & { nativeEvent?: { isComposing?: boolean } }) => {
          // Escape that ends the typing of a word is the input method's: Safari's has code 229.
          if (event.key !== 'Escape' || event.defaultPrevented) return
          if ((event.nativeEvent ?? event).isComposing || event.keyCode === 229) return
          event.preventDefault()
          event.stopPropagation()
          cancelCreating()
        },
      }),
    getNewEventTitleProps: () => part('new-event-title', { id: ids.newEventTitle }),
    getNewEventWhenProps: () => part('new-event-when', { id: ids.newEventWhen }),
    getNewEventFormProps: () =>
      part('new-event-form', {
        onSubmit: (submit: globalThis.Event) => {
          // The page goes nowhere, whatever the app's own handler did.
          const stopped = submit.defaultPrevented
          submit.preventDefault()
          if (stopped) return
          const form = submit.currentTarget as HTMLFormElement
          const field = [...form.querySelectorAll<HTMLInputElement>(newEventInputPart)].find(
            (one) => one.form === form,
          )
          create(field ?? null)
        },
      }),
    getNewEventInputProps: () =>
      part('new-event-input', {
        id: ids.newEventInput,
        'aria-label': words.create.name,
        autoComplete: 'off',
        // Waiting for the app, the name stays as it was sent; the field keeps the focus.
        readOnly: !!creating?.waiting,
      }),
    getNewEventSubmitProps: () =>
      part('new-event-submit', {
        type: 'submit',
        'aria-disabled': creating?.waiting ? 'true' : undefined,
      }),
    getNewEventCancelProps: () =>
      part('new-event-cancel', {
        type: 'button',
        onClick: (event: MouseEvent) => {
          if (!event.defaultPrevented) cancelCreating()
        },
      }),
    getEditorProps: () =>
      part('editor', {
        id: ids.editor,
        role: 'dialog',
        'aria-labelledby': ids.editorTitle,
        'aria-describedby': ids.editorWhen,
        onKeyDown: (event: KeyboardEvent & { nativeEvent?: { isComposing?: boolean } }) => {
          // Escape that ends the typing of a word is the input method's: Safari's has code 229.
          if (event.key !== 'Escape' || event.defaultPrevented) return
          if ((event.nativeEvent ?? event).isComposing || event.keyCode === 229) return
          event.preventDefault()
          event.stopPropagation()
          closeEditor()
        },
      }),
    getEditorTitleProps: () => part('editor-title', { id: ids.editorTitle }),
    getEditorWhenProps: () => part('editor-when', { id: ids.editorWhen }),
    getEditorFormProps: () =>
      part('editor-form', {
        onSubmit: (submit: globalThis.Event) => {
          // The page goes nowhere, whatever the app's own handler did.
          const stopped = submit.defaultPrevented
          submit.preventDefault()
          if (stopped) return
          const form = submit.currentTarget as HTMLFormElement
          const field = [...form.querySelectorAll<HTMLInputElement>(editorInputPart)].find(
            (one) => one.form === form,
          )
          save(field ?? null)
        },
      }),
    getEditorInputProps: () =>
      part('editor-input', {
        id: ids.editorInput,
        'aria-label': words.create.name,
        autoComplete: 'off',
      }),
    getEditorSubmitProps: () => part('editor-submit', { type: 'submit' }),
    getEditorDeleteProps: () =>
      part('editor-delete', {
        type: 'button',
        onClick: (event: MouseEvent) => {
          if (!event.defaultPrevented) removeEdited()
        },
      }),
    getEditorCancelProps: () =>
      part('editor-cancel', {
        type: 'button',
        onClick: (event: MouseEvent) => {
          if (!event.defaultPrevented) closeEditor()
        },
      }),
    getZoneTriggerProps: () =>
      part('zone-trigger', {
        id: ids.zoneTrigger,
        type: 'button',
        'aria-label': zoneTrigger?.label,
        'aria-haspopup': 'dialog',
        'aria-expanded': !!picking,
        'aria-controls': picking ? ids.zonePicker : undefined,
        onClick: (event: MouseEvent) => {
          if (!event.defaultPrevented && zonePickable && !asking) openZonePicker()
        },
      }),
    getZonePickerProps: () =>
      part('zone-picker', {
        id: ids.zonePicker,
        role: 'dialog',
        'aria-labelledby': ids.zonePickerTitle,
        onKeyDown: (event: KeyboardEvent & { nativeEvent?: { isComposing?: boolean } }) => {
          // Escape that ends the typing of a word is the input method's: Safari's has code 229.
          if (event.key !== 'Escape' || event.defaultPrevented) return
          if ((event.nativeEvent ?? event).isComposing || event.keyCode === 229) return
          event.preventDefault()
          event.stopPropagation()
          closeZonePicker()
        },
      }),
    getZonePickerTitleProps: () => part('zone-picker-title', { id: ids.zonePickerTitle }),
    getZonePickerInputProps: () =>
      part('zone-picker-input', {
        id: ids.zonePickerInput,
        type: 'text',
        role: 'combobox',
        'aria-label': words.zonePicker.search,
        placeholder: words.zonePicker.search,
        'aria-autocomplete': 'list',
        // With nothing found, the list is empty, and the words that say so are read instead.
        'aria-expanded': choices.length > 0,
        'aria-controls': choices.length > 0 ? ids.zonePickerList : undefined,
        'aria-activedescendant': activeChoice?.id,
        autoComplete: 'off',
        onInput: (event: globalThis.Event) => {
          if (!picking) return
          const query = (event.target as HTMLInputElement).value.slice(0, 100)
          const found = zoneMatches(query)
          // Nothing matches any more: it is said, as the list is not there to read.
          if (found.length === 0 && choices.length > 0) say(words.zonePicker.empty)
          actions.setZonePicker({ query, active: found[0]?.timeZone ?? null })
        },
        onKeyDown: (event: KeyboardEvent & { nativeEvent?: { isComposing?: boolean } }) => {
          if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
          if ((event.nativeEvent ?? event).isComposing || event.keyCode === 229) return
          const step =
            event.key === 'ArrowDown'
              ? 1
              : event.key === 'ArrowUp'
                ? -1
                : event.key === 'PageDown'
                  ? 10
                  : event.key === 'PageUp'
                    ? -10
                    : 0
          if (step !== 0) {
            event.preventDefault()
            moveInZones(step)
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (activeChoice) chooseZone(activeChoice)
          }
        },
      }),
    getZonePickerListProps: () =>
      part('zone-picker-list', {
        id: ids.zonePickerList,
        role: 'listbox',
        'aria-label': words.zonePicker.title,
      }),
    getZoneOptionProps: ({ choice }) =>
      part('zone-option', {
        id: choice.id,
        role: 'option',
        'aria-selected': choice.active,
        'aria-current': choice.current ? 'true' : undefined,
        'data-highlighted': flag(choice.active),
        'data-current': flag(choice.current),
        'data-value': choice.timeZone,
        // The field keeps the focus, as a list of a field does.
        onMouseDown: (event: MouseEvent) => event.preventDefault(),
        onClick: (event: MouseEvent) => {
          if (!event.defaultPrevented && picking) chooseZone(choice)
        },
      }),
    getZoneOptionNameProps: () => part('zone-option-name', {}),
    getZoneOptionOffsetProps: () => part('zone-option-offset', {}),
    getZonePickerEmptyProps: () => part('zone-picker-empty', {}),
    getZonePickerCancelProps: () =>
      part('zone-picker-cancel', {
        type: 'button',
        onClick: (event: MouseEvent) => {
          if (!event.defaultPrevented) closeZonePicker()
        },
      }),
  }
  return api
}
