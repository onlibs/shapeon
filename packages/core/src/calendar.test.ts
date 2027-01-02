import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  type CalendarActions,
  type CalendarApi,
  type CalendarDayView,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarEventDeletion,
  type CalendarEventUpdate,
  type CalendarEventView,
  type CalendarHourZoneView,
  type CalendarOptions,
  type CalendarState,
  type CalendarZoneChoice,
  type CalendarZoneView,
  calendarColor,
  calendarMinuteAt,
  calendarNearest,
  calendarPlaced,
  calendarTimeLayout,
  calendarWeekLayout,
  connectCalendar,
  createCalendarRuntime,
  stopCalendar,
} from './calendar'
import { en, ru, uz } from './texts'
import { dayNumber, localTimeZone } from './time'

const day = (iso: string) => dayNumber(iso) as number
const lastOf = <T>(list: readonly T[]): T | undefined => list[list.length - 1]
const at = (iso: string) => Date.parse(iso)

/** A calendar as an adapter keeps it: each action changes the state, and it is drawn again. */
function harness(options: CalendarOptions, texts = en) {
  const state: CalendarState = {
    id: 'c',
    date: options.date,
    view: options.view,
    focused: null,
    item: null,
    expanded: [],
    options,
    texts,
    mounted: true,
    drag: null,
    pending: new Map(),
    question: null,
    creating: null,
    editing: null,
    zonePicker: null,
    announcement: '',
  }
  const runtime = createCalendarRuntime()
  const dates: string[] = []
  const zones: string[] = []
  const views: string[] = []
  const said: string[] = []
  const actions: CalendarActions = {
    setDate: (date) => {
      state.date = date
      dates.push(date)
    },
    setView: (view) => {
      state.view = view
      views.push(view)
    },
    setFocused: (focused, item) => {
      state.focused = focused
      state.item = item
    },
    setExpanded: (weeks) => {
      state.expanded = weeks
    },
    setDrag: (drag) => {
      state.drag = drag
    },
    setPending: (pending) => {
      state.pending = pending
    },
    setQuestion: (question) => {
      state.question = question
    },
    setCreating: (creating) => {
      state.creating = creating
    },
    setEditing: (editing) => {
      state.editing = editing
    },
    setZonePicker: (picker) => {
      state.zonePicker = picker
    },
    setTimeZone: (zone) => {
      state.options = { ...state.options, timeZone: zone }
      zones.push(zone)
    },
    announce: (text) => {
      state.announcement = text
      said.push(text)
    },
  }
  const api = () => connectCalendar(state, actions, runtime, plain) as CalendarApi
  return { state, runtime, api, dates, views, said, zones }
}

type Handlers = Record<string, (event: unknown) => void> & Record<string, unknown>

const props = (attrs: unknown) => attrs as Handlers

/** Presses a key on the element of a part's props, as the browser would. */
function press(attrs: unknown, key: string, extra: Partial<KeyboardEvent> = {}) {
  const element = document.createElement('div')
  const event = {
    key,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    target: element,
    currentTarget: element,
    prevented: false,
    preventDefault() {
      this.prevented = true
    },
    stopPropagation() {},
    ...extra,
  }
  props(attrs).onKeyDown?.(event)
  return event
}

const dayOf = (api: CalendarApi, date: string): CalendarDayView => {
  const found = api.weeks.flatMap((week) => week.days).find((one) => one.date === date)
  if (!found) throw new Error(`no ${date}`)
  return found
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  // Tuesday, January 5, 2027, at noon in Tashkent.
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('where events fall', () => {
  const zone = 'Asia/Tashkent'
  const from = day('2027-01-01')
  const to = day('2027-01-31')

  it('puts a timed event on the days the calendar zone sees it', () => {
    const [one] = calendarPlaced(
      [{ value: 1, label: 'Call', start: '2027-01-05T22:00:00Z', end: '2027-01-05T23:00:00Z' }],
      zone,
      from,
      to,
    )
    // 22:00 in UTC is 03:00 of the next day in Tashkent.
    expect(one).toMatchObject({
      allDay: false,
      first: day('2027-01-06'),
      last: day('2027-01-06'),
      start: at('2027-01-05T22:00:00Z'),
    })
  })

  it('reads the wall times of an event in its own zone', () => {
    const [one] = calendarPlaced(
      [
        {
          value: 1,
          label: 'Standup',
          start: '2027-01-05T09:00',
          end: '2027-01-05T09:15',
          timeZone: 'America/New_York',
        },
      ],
      zone,
      from,
      to,
    )
    expect(one?.start).toBe(at('2027-01-05T14:00:00Z'))
    expect(one?.end).toBe(at('2027-01-05T14:15:00Z'))
    expect(one?.first).toBe(day('2027-01-05'))
  })

  it('keeps an all-day event on its own days, in every zone', () => {
    const events = [
      { value: 'a', label: 'Holiday', start: '2027-01-14' },
      { value: 'b', label: 'Trip', start: '2027-01-14', end: '2027-01-17' },
    ]
    for (const shown of ['Asia/Tashkent', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
      const [holiday, trip] = calendarPlaced(events, shown, from, to)
      expect(holiday).toMatchObject({
        allDay: true,
        first: day('2027-01-14'),
        last: day('2027-01-14'),
      })
      expect(trip).toMatchObject({
        allDay: true,
        first: day('2027-01-14'),
        last: day('2027-01-17'),
      })
    }
    // A day written in its own zone: midnight in Tokyo is still January 13 in Tashkent.
    const [tokyo, date] = calendarPlaced(
      [
        {
          value: 't',
          label: 'Tokyo',
          start: '2027-01-14T00:00',
          allDay: true,
          timeZone: 'Asia/Tokyo',
        },
        {
          value: 'd',
          label: 'Date',
          start: new Date('2027-01-14T00:00:00+09:00'),
          allDay: true,
          timeZone: 'Asia/Tokyo',
        },
      ],
      'Asia/Tashkent',
      from,
      to,
    )
    expect([tokyo?.first, date?.first]).toEqual([day('2027-01-14'), day('2027-01-14')])
  })

  it('does not count the end: an event until midnight stays on its day', () => {
    const [one, two] = calendarPlaced(
      [
        { value: 1, label: 'Evening', start: '2027-01-05T20:00', end: '2027-01-06T00:00' },
        { value: 2, label: 'Night', start: '2027-01-05T22:00', end: '2027-01-06T02:00' },
      ],
      zone,
      from,
      to,
    )
    expect([one?.first, one?.last]).toEqual([day('2027-01-05'), day('2027-01-05')])
    expect([two?.first, two?.last]).toEqual([day('2027-01-05'), day('2027-01-06')])
  })

  it('takes a Date, and an all-day event marked on a timed start', () => {
    const [one, two] = calendarPlaced(
      [
        { value: 1, label: 'Date', start: new Date('2027-01-10T05:00:00Z') },
        { value: 2, label: 'Whole', start: '2027-01-11T10:00', allDay: true },
      ],
      zone,
      from,
      to,
    )
    expect(one).toMatchObject({ allDay: false, first: day('2027-01-10') })
    expect(two).toMatchObject({ allDay: true, first: day('2027-01-11'), last: day('2027-01-11') })
  })

  it('leaves out events off the days asked for, and those that cannot be read', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const placed = calendarPlaced(
      [
        { value: 1, label: 'Before', start: '2026-12-31' },
        { value: 2, label: 'Across', start: '2026-12-30', end: '2027-01-02' },
        { value: 3, label: 'After', start: '2027-02-01' },
        { value: 4, label: 'Broken', start: 'tomorrow' },
        null as unknown as CalendarEventData,
      ],
      zone,
      from,
      to,
    )
    expect(placed.map((one) => one.key)).toEqual(['2'])
    expect(error).toHaveBeenCalledWith(expect.stringContaining('"4" has no start'))
  })

  it('shows an event that ends before it starts on its start, and says so', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const [timed, whole, unread, zoned] = calendarPlaced(
      [
        { value: 'x1', label: 'Backwards', start: '2027-01-05T10:00', end: '2027-01-05T09:00' },
        { value: 'x2', label: 'Backwards days', start: '2027-01-09', end: '2027-01-08' },
        { value: 'x3', label: 'No end', start: '2027-01-05T10:00', end: 'soon' },
        { value: 'x4', label: 'No zone', start: '2027-01-05T10:00', timeZone: 'Mars/Olympus' },
      ],
      zone,
      from,
      to,
    )
    expect(timed?.end).toBe(timed?.start)
    expect([whole?.first, whole?.last]).toEqual([day('2027-01-09'), day('2027-01-09')])
    expect(unread?.end).toBe(unread?.start)
    // A zone the browser does not know: the calendar's.
    expect(zoned?.start).toBe(at('2027-01-05T05:00:00Z'))
    expect(error.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining('"x1" ends before it starts'),
      expect.stringContaining('"x2" ends before it starts'),
      expect.stringContaining('"x3" has an end that cannot be read'),
      expect.stringContaining('"Mars/Olympus"'),
    ])
  })

  it('reads an event again only when what it was read from changes', () => {
    const event = { value: 1, label: 'Moving', start: '2027-01-05T10:00' }
    expect(calendarPlaced([event], zone, from, to)[0]?.first).toBe(day('2027-01-05'))
    event.start = '2027-01-07T10:00'
    expect(calendarPlaced([event], zone, from, to)[0]?.first).toBe(day('2027-01-07'))
    // The same event seen from another zone.
    const late = { value: 2, label: 'Late', start: '2027-01-05T23:30+05:00' }
    expect(calendarPlaced([late], zone, from, to)[0]?.first).toBe(day('2027-01-05'))
    expect(calendarPlaced([late], 'Asia/Tokyo', from, to)[0]?.first).toBe(day('2027-01-06'))
  })
})

describe('the layout of a week', () => {
  // The week of Monday, January 4, 2027.
  const monday = day('2027-01-04')
  const zone = 'Asia/Tashkent'
  const lay = (events: CalendarEventData[], limit = Number.POSITIVE_INFINITY) =>
    calendarWeekLayout(calendarPlaced(events, zone, monday, monday + 6), monday, limit)
  const rows = (layout: ReturnType<typeof lay>) =>
    Object.fromEntries(
      layout.segments.map((one) => [one.placed.key, [one.slot, one.column, one.span, one.hidden]]),
    )

  it('puts bars first, earlier then longer, and events of one day under them by time', () => {
    const layout = lay([
      { value: 'late', label: 'Late', start: '2027-01-05T18:00' },
      { value: 'early', label: 'Early', start: '2027-01-05T08:00' },
      { value: 'short', label: 'Short', start: '2027-01-05', end: '2027-01-06' },
      { value: 'long', label: 'Long', start: '2027-01-05', end: '2027-01-08' },
      { value: 'monday', label: 'Monday', start: '2027-01-04', end: '2027-01-05' },
      { value: 'night', label: 'Night', start: '2027-01-06T22:00', end: '2027-01-07T01:00' },
    ])
    expect(rows(layout)).toEqual({
      monday: [0, 0, 2, false],
      long: [1, 1, 4, false],
      short: [2, 1, 2, false],
      // A timed event across midnight is a bar too; it fits under Monday's bar.
      night: [0, 2, 2, false],
      early: [3, 1, 1, false],
      late: [4, 1, 1, false],
    })
    expect(layout.rows).toBe(5)
    expect(layout.counts).toEqual([1, 5, 3, 2, 1, 0, 0])
    expect(layout.more).toEqual([0, 0, 0, 0, 0, 0, 0])
  })

  it('cuts an event to the week, from both sides', () => {
    const layout = lay([
      { value: 'across', label: 'Across', start: '2026-12-30', end: '2027-01-12' },
      { value: 'in', label: 'In', start: '2027-01-09', end: '2027-01-15' },
    ])
    expect(rows(layout)).toEqual({ across: [0, 0, 7, false], in: [1, 5, 2, false] })
  })

  it('keeps the last place of a full day for "+2 more"', () => {
    const one = (value: string, time: string) => ({
      value,
      label: value,
      start: `2027-01-05T${time}`,
    })
    const layout = lay(
      [one('a', '08:00'), one('b', '09:00'), one('c', '10:00'), one('d', '11:00')],
      3,
    )
    // Four events and room for three: two are shown, and "+2 more" takes the third place.
    expect(rows(layout)).toEqual({
      a: [0, 1, 1, false],
      b: [1, 1, 1, false],
      c: [2, 1, 1, true],
      d: [3, 1, 1, true],
    })
    expect(layout.more).toEqual([0, 2, 0, 0, 0, 0, 0])
    // Three fit in three places: all of them are shown.
    expect(lay([one('a', '08:00'), one('b', '09:00'), one('c', '10:00')], 3).more).toEqual([
      0, 0, 0, 0, 0, 0, 0,
    ])
  })

  it('hides a bar on all its days when one of them has no room for its row', () => {
    const layout = lay(
      [
        { value: 'bar1', label: 'Bar 1', start: '2027-01-04', end: '2027-01-06' },
        { value: 'bar2', label: 'Bar 2', start: '2027-01-04', end: '2027-01-06' },
        { value: 'x', label: 'X', start: '2027-01-06T09:00' },
        { value: 'y', label: 'Y', start: '2027-01-06T10:00' },
      ],
      3,
    )
    // Wednesday has four: its third place says "+2 more". Bar 2 is on the second row, which fits.
    expect(rows(layout)).toEqual({
      bar1: [0, 0, 3, false],
      bar2: [1, 0, 3, false],
      x: [2, 2, 1, true],
      y: [3, 2, 1, true],
    })
    expect(layout.more).toEqual([0, 0, 2, 0, 0, 0, 0])
    const tight = lay(
      [
        { value: 'bar1', label: 'Bar 1', start: '2027-01-04', end: '2027-01-06' },
        { value: 'bar2', label: 'Bar 2', start: '2027-01-04', end: '2027-01-06' },
        { value: 'x', label: 'X', start: '2027-01-06T09:00' },
      ],
      2,
    )
    // Room for two: Wednesday keeps one for its event count, so Bar 2 cannot be shown anywhere.
    expect(rows(tight)).toEqual({
      bar1: [0, 0, 3, false],
      bar2: [1, 0, 3, true],
      x: [2, 2, 1, true],
    })
    expect(tight.more).toEqual([1, 1, 2, 0, 0, 0, 0])
    // The day without room first: the bar is hidden all the same.
    const first = lay(
      [
        { value: 'bar1', label: 'Bar 1', start: '2027-01-06', end: '2027-01-08' },
        { value: 'bar2', label: 'Bar 2', start: '2027-01-06', end: '2027-01-08' },
        { value: 'x', label: 'X', start: '2027-01-06T09:00' },
      ],
      2,
    )
    expect(rows(first).bar2).toEqual([1, 2, 3, true])
    expect(first.more).toEqual([0, 0, 2, 1, 1, 0, 0])
  })

  it('shows only "+N more" on a full day when one place is all there is', () => {
    const layout = lay(
      [
        { value: 'a', label: 'A', start: '2027-01-05T08:00' },
        { value: 'b', label: 'B', start: '2027-01-05T09:00' },
        { value: 'c', label: 'C', start: '2027-01-06T09:00' },
      ],
      1,
    )
    expect(layout.more).toEqual([0, 2, 0, 0, 0, 0, 0])
    expect(rows(layout).c).toEqual([0, 2, 1, false])
  })
})

describe('colours of events', () => {
  it('takes colours, and nothing that could load or break out', () => {
    for (const yes of [
      '#2563eb',
      '#abc',
      'rebeccapurple',
      'rgb(37 99 235)',
      'rgba(37, 99, 235, 0.5)',
      'oklch(62% 0.2 250)',
      'hsl(220 90% 50% / 0.5)',
      'var(--brand-blue)',
      ' #2563eb ',
    ])
      expect(calendarColor(yes), yes).toBe(yes.trim())
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    for (const no of [
      'url(https://example.com/x.png)',
      'red; background: url(x)',
      'image-set("x.png" 1x)',
      'expression(alert(1))',
      'rgb(1 2 3)) , url(x',
      'rgb(0 0 0) url(x)',
      'var(--a) url(x)',
      'var(--a, url(x))',
      '#12',
      '',
      5,
      {},
    ])
      expect(calendarColor(no), String(no)).toBeUndefined()
    expect(error).toHaveBeenCalled()
  })
})

describe('the month', () => {
  it('shows the weeks of the month of its day, in the language of the texts', () => {
    const { api } = harness({ date: '2027-01-20', timeZone: 'Asia/Tashkent', locale: 'en-US' })
    const month = api()
    expect(month.title).toBe('January 2027')
    expect(month.date).toBe('2027-01-20')
    expect(month.today).toBe('2027-01-05')
    // A Sunday start in English: December 27 to February 6.
    expect(month.weeks.map((week) => week.key)).toEqual([
      '2026-12-27',
      '2027-01-03',
      '2027-01-10',
      '2027-01-17',
      '2027-01-24',
      '2027-01-31',
    ])
    expect(month.weekdays.map((one) => one.short)).toEqual([
      'Sun',
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
    ])
    expect(dayOf(month, '2026-12-31')).toMatchObject({ outside: true, day: 31, weekday: 4 })
    expect(dayOf(month, '2027-01-05')).toMatchObject({ outside: false, today: true })
    expect(dayOf(month, '2027-01-20')).toMatchObject({ focused: true })
    expect(dayOf(month, '2027-01-20').label).toBe('Wednesday, January 20, 2027')
    // The cell is named by nothing of its own: its number, a button, has the name and the keys.
    const cell = props(month.getDayProps({ day: dayOf(month, '2027-01-05') }))
    expect(cell).toMatchObject({ role: 'gridcell', 'data-today': '' })
    for (const name of ['id', 'tabIndex', 'aria-label', 'aria-current', 'onKeyDown'])
      expect(cell).not.toHaveProperty(name)
    expect(props(month.getDayNumberProps({ day: dayOf(month, '2027-01-05') }))).toMatchObject({
      id: 'c-day-2027-01-05',
      type: 'button',
      'aria-label': 'Tuesday, January 5, 2027',
      'aria-current': 'date',
      tabIndex: -1,
    })
    expect(props(month.getDayNumberProps({ day: dayOf(month, '2027-01-20') })).tabIndex).toBe(0)
  })

  it('starts the week where the language does, or where it is told', () => {
    const uzbek = harness({ date: '2027-01-20', timeZone: 'Asia/Tashkent' }, uz).api()
    expect(uzbek.title).toBe('Yanvar 2027')
    expect(uzbek.weekdays.map((one) => one.short)).toEqual([
      'Du',
      'Se',
      'Ch',
      'Pa',
      'Ju',
      'Sh',
      'Ya',
    ])
    expect(uzbek.weeks.map((week) => week.key)).toEqual([
      '2026-12-28',
      '2027-01-04',
      '2027-01-11',
      '2027-01-18',
      '2027-01-25',
    ])
    expect(dayOf(uzbek, '2027-01-20').label).toBe('chorshanba, 20-yanvar, 2027')
    const russian = harness({ date: '2027-01-20', timeZone: 'Asia/Tashkent' }, ru).api()
    expect(russian.title).toBe('Январь 2027')
    const saturday = harness({ date: '2027-01-20', startOfWeek: 6, timeZone: 'UTC' }).api()
    expect(saturday.weekdays[0]?.weekday).toBe(6)
    expect(saturday.weeks[0]?.key).toBe('2026-12-26')
  })

  it('is on today when no day is given, in its own time zone', () => {
    // 07:00 in UTC on January 5 is still January 4 in Los Angeles, and is January 5 in Tashkent.
    expect(harness({ timeZone: 'America/Los_Angeles' }).api().today).toBe('2027-01-04')
    expect(harness({ timeZone: 'Asia/Tashkent' }).api().date).toBe('2027-01-05')
  })

  it('draws the same on the server and in the first render over its HTML', () => {
    const calendar = harness({
      date: '2027-01-05',
      events: [{ value: 'a', label: 'A', start: '2027-01-05T09:00:00Z' }],
    })
    calendar.state.mounted = false
    const before = calendar.api()
    // No zone of the machine, no today: the server's may not be the browser's.
    expect(before.timeZone).toBe('UTC')
    expect(dayOf(before, '2027-01-05').events[0]?.time).toBe('09:00 AM')
    const day = dayOf(before, before.today)
    expect(day.today).toBe(false)
    expect(props(before.getDayNumberProps({ day }))['aria-current']).toBeUndefined()
    // On the page, the browser's zone and today.
    calendar.state.mounted = true
    const after = calendar.api()
    expect(after.timeZone).toBe(localTimeZone())
    expect(dayOf(after, after.today).today).toBe(true)
    expect(props(after.getDayNumberProps({ day: dayOf(after, after.today) }))['aria-current']).toBe(
      'date',
    )
  })

  it('asks a server for the zone and the day, which the browser may not share', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('document', undefined)
    try {
      const calendar = harness({})
      calendar.state.mounted = false
      calendar.api()
    } finally {
      vi.unstubAllGlobals()
    }
    expect(error.mock.calls.map(([message]) => String(message))).toEqual(
      expect.arrayContaining([
        expect.stringContaining('on the server, give it `timeZone`'),
        expect.stringContaining('on the server, give it `date` or `defaultDate`'),
      ]),
    )
  })

  it('stops at the first and the last day the engine takes', () => {
    const valid = (dates: string[]) => dates.every((one) => dayNumber(one) !== undefined)
    const number = (calendar: ReturnType<typeof harness>, day: CalendarDayView) =>
      calendar.api().getDayNumberProps({ day })
    const last = harness({ date: '9999-12-15', timeZone: 'UTC' })
    last.api().goToNext()
    expect(last.dates).toEqual(['9999-12-31'])
    const end = dayOf(last.api(), '9999-12-31')
    press(number(last, end), 'ArrowRight')
    expect(last.state.focused).toBe('9999-12-31')
    press(number(last, end), 'PageDown', { shiftKey: true })
    expect(last.dates).toEqual(['9999-12-31', '9999-12-31'])
    // The grid of December 9999 goes on into January of the year after: its days take no step out.
    const days = last.api().weeks.flatMap((week) => week.days)
    const after = days[days.length - 1] as CalendarDayView
    expect(dayNumber(after.date)).toBeUndefined()
    expect(press(number(last, after), 'ArrowLeft').prevented).toBe(true)
    expect(press(number(last, after), 'ArrowRight').prevented).toBe(true)
    expect(valid(last.dates)).toBe(true)
    expect(last.state.focused).toBe('9999-12-31')
    const first = harness({ date: '1000-01-10', timeZone: 'UTC' })
    first.api().goToPrev()
    expect(first.dates).toEqual(['1000-01-01'])
    press(number(first, dayOf(first.api(), '1000-01-01')), 'ArrowUp')
    expect(first.state.focused).toBe('1000-01-01')
    press(number(first, dayOf(first.api(), '1000-01-01')), 'PageUp')
    expect(first.dates).toEqual(['1000-01-01', '1000-01-01'])
  })

  it('takes any value in an event or a day without throwing', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const bare = Object.create(null) as never
    const api = harness({
      date: bare,
      timeZone: bare,
      events: [
        { value: 'a', label: 'A', start: bare, end: bare },
        { value: 'b', label: 'B', start: '2027-01-05', end: bare, timeZone: bare, color: bare },
        { value: 'c', label: 'C', start: '2027-01-06', allDay: bare },
      ],
    }).api()
    expect(api.weeks.flatMap((week) => week.days).flatMap((day) => day.events)).toHaveLength(2)
    expect(() => api.setDate(bare)).not.toThrow()
    // With no value or name that can be written, an event is left out, in every view.
    for (const view of ['month', 'week', 'day'] as const) {
      const without = harness({
        date: '2027-01-05',
        timeZone: 'UTC',
        view,
        events: [
          { value: bare, label: 'A', start: '2027-01-05T10:00' },
          { value: 'b', label: bare, start: '2027-01-05T11:00' },
          { value: 'c', label: 'C', start: '2027-01-05T12:00' },
        ],
      }).api()
      const shown = without.weeks
        .flatMap((week) => week.days)
        .flatMap((day) => [...day.events, ...day.timed])
      expect(shown.map((one) => one.event.value)).toEqual(['c'])
    }
    expect(
      vi.mocked(console.error).mock.calls.some(([text]) => String(text).includes('`label`')),
    ).toBe(true)
  })

  it('says what it cannot use, and goes on with what it can', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const api = harness({ date: '20.01.2027', timeZone: 'Nowhere/City', maxEvents: 0 }).api()
    expect(api.date).toBe(api.today)
    expect(api.weeks[0]?.slots).toBe(3)
    expect(error.mock.calls.map(([message]) => String(message))).toEqual(
      expect.arrayContaining([
        expect.stringContaining('"Nowhere/City"'),
        expect.stringContaining('"20.01.2027"'),
        expect.stringContaining('`maxEvents`'),
      ]),
    )
  })

  it('goes to the month before and after, and back to today', () => {
    const calendar = harness({ date: '2027-03-31', timeZone: 'UTC' })
    props(calendar.api().getPrevTriggerProps()).onClick?.({})
    expect(calendar.dates).toEqual(['2027-02-28'])
    expect(calendar.api().title).toBe('February 2027')
    props(calendar.api().getNextTriggerProps()).onClick?.({})
    props(calendar.api().getTodayTriggerProps()).onClick?.({})
    expect(calendar.dates).toEqual(['2027-02-28', '2027-03-28', '2027-01-05'])
    expect(props(calendar.api().getPrevTriggerProps())['aria-label']).toBe('Previous month')
    expect(props(calendar.api().getTitleProps())['aria-live']).toBe('polite')
  })
})

describe('events on the month', () => {
  const events: CalendarEventData[] = [
    { value: 'stand', label: 'Standup', start: '2027-01-05T09:00', end: '2027-01-05T09:15' },
    { value: 'trip', label: 'Trip', start: '2027-01-08', end: '2027-01-12' },
    { value: 'x', label: 'Review', start: '2027-01-05T14:00', color: '#e11d48' },
    { value: 'y', label: 'Lunch', start: '2027-01-05T12:00', color: 'url(x)' },
    { value: 'z', label: 'Demo', start: '2027-01-05T16:00', disabled: true },
  ]

  it('draws each event from its first day in a week, with its time and its name', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const api = harness({ events, date: '2027-01-05', timeZone: 'Asia/Tashkent' }).api()
    const tuesday = dayOf(api, '2027-01-05')
    expect(tuesday.count).toBe(4)
    expect(tuesday.more).toBe(2)
    expect(tuesday.events.map((one) => [one.event.value, one.time, one.label])).toEqual([
      ['stand', '09:00 AM', 'Standup, 09:00 AM to 09:15 AM'],
      ['y', '12:00 PM', 'Lunch, 12:00 PM'],
    ])
    // The trip runs from Friday to the next Tuesday: a part in each week.
    const friday = dayOf(api, '2027-01-08').events[0]
    expect(friday).toMatchObject({ span: 2, startsBefore: false, endsAfter: true, time: '' })
    expect(friday?.label).toBe('Trip, Friday, January 8, 2027 to Tuesday, January 12, 2027')
    const sunday = dayOf(api, '2027-01-10').events[0]
    expect(sunday).toMatchObject({ span: 3, startsBefore: true, endsAfter: false })
    expect(api.moreText(tuesday)).toBe('+2 more')
  })

  it('names each button with the words it shows, in their order, in every language', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    // As a speech user says them, and as axe reads them: letters and numbers, nothing between.
    const wordsOf = (text: string) =>
      text
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
        .trim()
        .split(' ')
        .filter(Boolean)
    const inName = (shown: string, name: unknown) => {
      const seen = wordsOf(shown)
      const said = wordsOf(String(name))
      return said.some((_, start) => seen.every((word, at) => said[start + at] === word))
    }
    const night: CalendarEventData = {
      value: 'night',
      label: 'Night shift',
      start: '2027-01-05T22:00',
      end: '2027-01-06T06:00',
    }
    for (const [texts, view] of [en, uz, ru].flatMap((one) =>
      (['month', 'week', 'day'] as const).map((name) => [one, name] as const),
    )) {
      const api = harness(
        { events: [...events, night], date: '2027-01-05', timeZone: 'Asia/Tashkent', view },
        texts,
      ).api()
      const found: string[] = []
      for (const day of api.weeks.flatMap((week) => week.days)) {
        const number = props(api.getDayNumberProps({ day }))['aria-label']
        if (!inName(String(day.day), number)) found.push(`${day.day} / ${String(number)}`)
        for (const event of [...day.events, ...day.timed]) {
          const shown = [event.event.label, event.time].join(' ')
          const name = props(api.getEventProps({ event }))['aria-label']
          if (!inName(shown, name)) found.push(`${shown} / ${String(name)}`)
        }
        if (day.more === 0) continue
        const name = props(api.getMoreProps({ day }))['aria-label']
        if (!inName(api.moreText(day), name)) found.push(`${api.moreText(day)} / ${String(name)}`)
      }
      expect(found, `${texts.calendar.today} ${view}`).toEqual([])
    }
  })

  it('writes the time of the language, or the clock it is told', () => {
    const uzbek = harness({ events, date: '2027-01-05', timeZone: 'Asia/Tashkent' }, uz).api()
    expect(dayOf(uzbek, '2027-01-05').events[0]?.label).toBe('Standup, 09:00 – 09:15')
    const twelve = harness(
      { events, date: '2027-01-05', timeZone: 'Asia/Tashkent', hourCycle: 24 },
      en,
    ).api()
    expect(dayOf(twelve, '2027-01-05').events[0]?.time).toBe('09:00')
  })

  it('colours an event only with a colour', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const api = harness({
      events,
      date: '2027-01-05',
      timeZone: 'Asia/Tashkent',
      maxEvents: Number.POSITIVE_INFINITY,
    }).api()
    const style = (value: string) => {
      const found = dayOf(api, '2027-01-05').events.find((one) => one.event.value === value)
      return (api.getEventProps({ event: found as never }) as { style: Record<string, unknown> })
        .style
    }
    expect(style('x')['--shapeon-calendar-event-color']).toBe('#e11d48')
    expect(style('y')['--shapeon-calendar-event-color']).toBeUndefined()
    expect(style('stand')).toEqual({ '--shapeon-calendar-slot': 0, '--shapeon-calendar-span': 1 })
  })

  it('tells the app of a click, but not on a disabled event', () => {
    const onEventClick = vi.fn()
    const api = harness({
      events,
      date: '2027-01-05',
      timeZone: 'Asia/Tashkent',
      maxEvents: 10,
      onEventClick,
    }).api()
    const tuesday = dayOf(api, '2027-01-05').events
    for (const one of tuesday) props(api.getEventProps({ event: one })).onClick?.({})
    // The disabled Demo is shown, and its click is not told.
    expect(tuesday.map((one) => one.event.value)).toEqual(['stand', 'y', 'x', 'z'])
    expect(onEventClick.mock.calls.map(([event]) => event.value)).toEqual(['stand', 'y', 'x'])
    const all = harness({
      events,
      date: '2027-01-05',
      timeZone: 'Asia/Tashkent',
      maxEvents: Number.POSITIVE_INFINITY,
      onEventClick,
    }).api()
    const disabled = dayOf(all, '2027-01-05').events.find((one) => one.event.value === 'z')
    const attrs = props(all.getEventProps({ event: disabled as never }))
    expect(attrs['aria-disabled']).toBe(true)
    attrs.onClick?.({})
    expect(onEventClick).toHaveBeenCalledTimes(3)
  })

  it('opens a week with "+2 more" and closes it with "Show less"', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const calendar = harness({ events, date: '2027-01-05', timeZone: 'Asia/Tashkent' })
    const tuesday = () => dayOf(calendar.api(), '2027-01-05')
    const more = () => props(calendar.api().getMoreProps({ day: tuesday() }))
    expect(more()).toMatchObject({
      'aria-expanded': false,
      'aria-label': 'Show 2 more events of Tuesday, January 5, 2027',
      style: { '--shapeon-calendar-slot': 2 },
    })
    more().onClick?.({})
    expect(calendar.state.expanded).toEqual(['2027-01/2027-01-03'])
    expect(tuesday().events.map((one) => one.event.value)).toEqual(['stand', 'y', 'x', 'z'])
    expect(calendar.api().weeks[1]).toMatchObject({ expanded: true, slots: 5 })
    expect(more()).toMatchObject({ 'aria-expanded': true, style: { '--shapeon-calendar-slot': 4 } })
    expect(more()['aria-label']).toBeUndefined()
    expect(calendar.api().moreText(tuesday())).toBe('Show less')
    // The button keeps the focus as it changes.
    expect(calendar.runtime.focusId).toBe('c-more-2027-01-05')
    more().onClick?.({})
    expect(calendar.state.expanded).toEqual([])
    expect(calendar.api().weeks[1]).toMatchObject({ expanded: false, slots: 3 })
  })
})

describe('the keys', () => {
  const events: CalendarEventData[] = [
    { value: 'a', label: 'A', start: '2027-01-05T09:00' },
    { value: 'b', label: 'B', start: '2027-01-05T10:00' },
    { value: 'c', label: 'C', start: '2027-01-05T11:00' },
    { value: 'd', label: 'D', start: '2027-01-05T12:00' },
    { value: 'bar', label: 'Bar', start: '2027-01-04', end: '2027-01-06' },
  ]
  const options: CalendarOptions = {
    events,
    date: '2027-01-20',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    maxEvents: 4,
  }
  const dayProps = (calendar: ReturnType<typeof harness>, date: string) =>
    calendar.api().getDayNumberProps({ day: dayOf(calendar.api(), date) })

  it('move between days, weeks and months', () => {
    const calendar = harness(options)
    const go = (key: string, extra: Partial<KeyboardEvent> = {}) =>
      press(dayProps(calendar, calendar.state.focused ?? calendar.api().date), key, extra)
    expect(go('ArrowRight').prevented).toBe(true)
    expect(calendar.state.focused).toBe('2027-01-21')
    expect(calendar.runtime.focusId).toBe('c-day-2027-01-21')
    go('ArrowDown')
    expect(calendar.state.focused).toBe('2027-01-28')
    go('ArrowLeft')
    go('ArrowUp')
    expect(calendar.state.focused).toBe('2027-01-20')
    go('Home')
    expect(calendar.state.focused).toBe('2027-01-18')
    go('End')
    expect(calendar.state.focused).toBe('2027-01-24')
    go('ArrowDown')
    expect(calendar.state.focused).toBe('2027-01-31')
    expect(calendar.dates).toEqual([])
    // Past the days shown, the month comes with the day.
    go('ArrowDown')
    expect(calendar.dates).toEqual(['2027-02-07'])
    expect(calendar.api().title).toBe('February 2027')
    go('PageUp')
    expect(calendar.dates[calendar.dates.length - 1]).toBe('2027-01-07')
    go('PageDown', { shiftKey: true })
    expect(calendar.dates[calendar.dates.length - 1]).toBe('2028-01-07')
    expect(calendar.state.focused).toBe('2028-01-07')
    // Other keys, and keys with Ctrl, are left to the page.
    expect(go('a').prevented).toBe(false)
    expect(go('ArrowRight', { ctrlKey: true }).prevented).toBe(false)
  })

  it('keep the month on the days of the next month that its last week shows', () => {
    // March 2027 runs from Monday the 1st to Wednesday the 31st: its last week ends on April 4.
    const calendar = harness({ ...options, date: '2027-03-21' })
    press(dayProps(calendar, '2027-03-21'), 'ArrowDown')
    press(dayProps(calendar, '2027-03-28'), 'ArrowDown')
    expect(calendar.state.focused).toBe('2027-04-04')
    expect(calendar.dates).toEqual([])
    expect(dayOf(calendar.api(), '2027-04-04')).toMatchObject({ outside: true, focused: true })
    press(dayProps(calendar, '2027-04-04'), 'ArrowRight')
    expect(calendar.dates).toEqual(['2027-04-05'])
  })

  it('go the other way in a right-to-left page', () => {
    const calendar = harness(options)
    const element = document.createElement('div')
    element.style.direction = 'rtl'
    document.body.append(element)
    press(dayProps(calendar, '2027-01-20'), 'ArrowRight', {
      target: element,
      currentTarget: element,
    })
    expect(calendar.state.focused).toBe('2027-01-19')
    element.remove()
  })

  it('go into the events of a day and back', () => {
    const calendar = harness({ ...options, date: '2027-01-05' })
    expect(props(dayProps(calendar, '2027-01-05')).tabIndex).toBe(0)
    press(dayProps(calendar, '2027-01-05'), 'Enter')
    // The bar first, at the top, then the day's events; the fourth place is "+2 more".
    const bar = 'c-event-bar-2027-01-04'
    expect(calendar.state.item).toBe(bar)
    expect(calendar.runtime.focusId).toBe(bar)
    const item = (key: string) => {
      const api = calendar.api()
      if (key.startsWith('c-more')) return api.getMoreProps({ day: dayOf(api, '2027-01-05') })
      const one = api.weeks
        .flatMap((week) => week.days)
        .flatMap((one) => one.events)
        .find((one) => one.key === key)
      return api.getEventProps({ event: one as never })
    }
    expect(props(item(bar)).tabIndex).toBe(0)
    expect(props(dayProps(calendar, '2027-01-05')).tabIndex).toBe(-1)
    press(item(bar), 'ArrowDown')
    expect(calendar.state.item).toBe('c-event-a-2027-01-04')
    press(item('c-event-a-2027-01-04'), 'End')
    expect(calendar.state.item).toBe('c-more-2027-01-05')
    press(item('c-more-2027-01-05'), 'ArrowDown')
    expect(calendar.state.item).toBe('c-more-2027-01-05')
    press(item('c-more-2027-01-05'), 'Home')
    expect(calendar.state.item).toBe(bar)
    press(item(bar), 'Escape')
    expect(calendar.state).toMatchObject({ focused: '2027-01-05', item: null })
    expect(calendar.runtime.focusId).toBe('c-day-2027-01-05')
    // A day with no events: Enter does nothing.
    press(dayProps(calendar, '2027-01-07'), 'ArrowRight')
    calendar.state.focused = '2027-01-07'
    press(dayProps(calendar, '2027-01-07'), 'Enter')
    expect(calendar.state.item).toBeNull()
  })

  it('go on from an event that a click put the focus on', () => {
    const calendar = harness({ ...options, date: '2027-01-20' })
    const bar = () =>
      calendar
        .api()
        .getEventProps({ event: dayOf(calendar.api(), '2027-01-04').events[0] as never })
    props(bar()).onFocus?.({})
    // The bar covers Monday to Wednesday: the keys are on its first day.
    expect(calendar.state).toMatchObject({ focused: '2027-01-04', item: 'c-event-bar-2027-01-04' })
    // The focus leaves the calendar: Tab comes back to the day.
    const grid = document.createElement('div')
    props(calendar.api().getGridProps()).onBlur?.({ currentTarget: grid, relatedTarget: null })
    expect(calendar.state).toMatchObject({ focused: '2027-01-04', item: null })
  })

  it('take only the keys they know', () => {
    const calendar = harness(options)
    for (const key of ['constructor', 'toString', '__proto__', 'hasOwnProperty'])
      expect(press(dayProps(calendar, '2027-01-20'), key).prevented, key).toBe(false)
    expect(calendar.dates).toEqual([])
    expect(calendar.state.focused).toBeNull()
  })

  it('leave keys pressed in an event to the event', () => {
    const calendar = harness(options)
    const cell = document.createElement('div')
    const inner = document.createElement('button')
    press(dayProps(calendar, '2027-01-20'), 'ArrowRight', { target: inner, currentTarget: cell })
    expect(calendar.state.focused).toBeNull()
  })
})

describe('the times of a day', () => {
  const piece = (from: string, to: string, index = 0) => {
    const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3))
    return { from: minutes(from), to: minutes(to), index }
  }
  const lanes = (pieces: ReturnType<typeof piece>[]) =>
    calendarTimeLayout(pieces).map(({ piece: one, lane, lanes: of }) => [one.index, lane, of])

  it('puts the events that overlap side by side, and the others alone', () => {
    expect(
      lanes([
        piece('09:00', '10:00', 0),
        piece('09:30', '10:30', 1),
        piece('10:30', '11:00', 2),
        piece('13:00', '14:00', 3),
      ]),
    ).toEqual([
      [0, 0, 2],
      [1, 1, 2],
      [2, 0, 1],
      [3, 0, 1],
    ])
  })

  it('puts an event in the first lane that is free, and keeps the lanes of its group', () => {
    // C starts when A ends: it takes A's lane, and B is still on, so the group has two lanes.
    expect(
      lanes([piece('09:00', '11:00', 1), piece('10:00', '11:00', 2), piece('09:00', '10:00', 0)]),
    ).toEqual([
      [1, 0, 2],
      [0, 1, 2],
      [2, 1, 2],
    ])
  })

  it('gives a short event the room it is drawn in', () => {
    // Drawn 30 minutes tall, the first reaches past the start of the second.
    expect(lanes([piece('09:00', '09:05', 0), piece('09:10', '09:20', 1)])).toEqual([
      [0, 0, 2],
      [1, 1, 2],
    ])
    expect(lanes([piece('09:00', '09:05', 0), piece('09:30', '09:40', 1)])).toEqual([
      [0, 0, 1],
      [1, 0, 1],
    ])
  })
})

describe('a week and a day', () => {
  const events: CalendarEventData[] = [
    { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
    { value: 'sync', label: 'Sync', start: '2027-01-05T09:30', end: '2027-01-05T10:30' },
    { value: 'lunch', label: 'Lunch', start: '2027-01-05T12:00' },
    { value: 'trip', label: 'Trip', start: '2027-01-08', end: '2027-01-11' },
    { value: 'long', label: 'Conference', start: '2027-01-06T10:00', end: '2027-01-07T12:00' },
    { value: 'night', label: 'Night shift', start: '2027-01-05T22:00', end: '2027-01-06T06:00' },
  ]
  const options: CalendarOptions = {
    events,
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
  }
  const timed = (api: CalendarApi, date: string) =>
    dayOf(api, date).timed.map((one) => [
      one.event.value,
      one.from,
      one.to,
      one.lane,
      one.lanes,
      one.time,
    ])

  it('shows the seven days of the week of its day, with the hours of the day', () => {
    const api = harness(options).api()
    expect(api.view).toBe('week')
    expect(api.views).toEqual(['month', 'week', 'day', 'year'])
    expect(api.title).toBe('January 2027')
    expect(api.weeks).toHaveLength(1)
    expect(api.weeks[0]?.days.map((one) => one.date)).toEqual([
      '2027-01-04',
      '2027-01-05',
      '2027-01-06',
      '2027-01-07',
      '2027-01-08',
      '2027-01-09',
      '2027-01-10',
    ])
    expect(api.weeks[0]?.days.some((one) => one.outside)).toBe(false)
    expect(api.hours).toHaveLength(24)
    expect(api.hours[9]).toEqual({ hour: 9, label: '09:00', zones: [] })
    expect(api.offset).toBe('UTC+5')
    expect(api.instructions).toContain('between weeks')
    expect(props(api.getRootProps())['data-view']).toBe('week')
    expect(props(api.getPrevTriggerProps())['aria-label']).toBe('Previous week')
    expect(props(api.getNextTriggerProps())['aria-label']).toBe('Next week')
  })

  it('puts timed events in the times of their day, side by side where they overlap', () => {
    const api = harness(options).api()
    expect(timed(api, '2027-01-05')).toEqual([
      ['plan', 540, 600, 0, 2, '09:00 to 10:00'],
      ['sync', 570, 630, 1, 2, '09:30 to 10:30'],
      ['lunch', 720, 720, 0, 1, '12:00'],
      // It goes on into the night: its time is in its name, as it is all of it.
      ['night', 1320, 1440, 0, 1, ''],
    ])
    expect(timed(api, '2027-01-06')).toEqual([['night', 0, 360, 0, 1, '']])
    const [before] = dayOf(api, '2027-01-06').timed
    expect(before).toMatchObject({ area: 'times', startsBefore: true, endsAfter: false })
    expect(before?.label).toBe(
      'Night shift, Tuesday, January 5, 2027, 22:00 to Wednesday, January 6, 2027, 06:00',
    )
    const style = props(api.getEventProps({ event: dayOf(api, '2027-01-05').timed[1] as never }))
      .style as unknown as Record<string, unknown>
    expect(style).toMatchObject({
      '--shapeon-calendar-from': 570,
      '--shapeon-calendar-to': 630,
      '--shapeon-calendar-lane': 1,
      '--shapeon-calendar-lanes': 2,
    })
    expect(props(api.getEventProps({ event: before as never }))['data-area']).toBe('times')
  })

  it('puts events of whole days, and of a day and more, in the row above the times', () => {
    const api = harness(options).api()
    const row = api.weeks[0]?.days.flatMap((one) => one.events.map((event) => event.event.value))
    expect(row).toEqual(['long', 'trip'])
    expect(dayOf(api, '2027-01-06').timed).toEqual([
      expect.objectContaining({ event: expect.objectContaining({ value: 'night' }) }),
    ])
    expect(dayOf(api, '2027-01-08').events[0]).toMatchObject({ area: 'days', span: 3 })
    expect(dayOf(api, '2027-01-05').count).toBe(4)
    // The row is as tall as its events: one row here, none in a week without them.
    expect(api.weeks[0]?.slots).toBe(1)
    const empty = harness({ ...options, date: '2027-02-10' }).api()
    expect(empty.weeks[0]?.slots).toBe(0)
    expect(props(empty.getWeekProps({ week: empty.weeks[0] as never }))['aria-label']).toBe(
      'all day',
    )
  })

  it('names a week of two months by both, and a day by its date', () => {
    const across = harness({ ...options, date: '2026-12-30' }).api()
    expect(across.title).toBe('December 2026 to January 2027')
    // The days of January are days of the week shown, not of a month around it.
    expect(across.weeks[0]?.days.filter((one) => one.outside)).toEqual([])
    expect(harness({ ...options, date: '2026-12-30' }, uz).api().title).toBe(
      'Dekabr 2026 – Yanvar 2027',
    )
    const day = harness({ ...options, view: 'day' }).api()
    expect(day.title).toBe('Tuesday, January 5, 2027')
    expect(day.weeks[0]?.days.map((one) => one.date)).toEqual(['2027-01-05'])
    expect(props(day.getPrevTriggerProps())['aria-label']).toBe('Previous day')
  })

  it('goes a week or a day at a time, with the buttons and with Page Up and Page Down', () => {
    const week = harness(options)
    week.api().goToNext()
    expect(week.dates).toEqual(['2027-01-12'])
    week.api().goToPrev()
    expect(week.dates).toEqual(['2027-01-12', '2027-01-05'])
    const numberOf = (calendar: ReturnType<typeof harness>, date: string) =>
      calendar.api().getDayNumberProps({ day: dayOf(calendar.api(), date) })
    press(numberOf(week, '2027-01-05'), 'PageDown')
    expect(week.state).toMatchObject({ date: '2027-01-12', focused: '2027-01-12' })
    press(numberOf(week, '2027-01-12'), 'PageUp', { shiftKey: true })
    expect(week.state).toMatchObject({ date: '2026-01-12', focused: '2026-01-12' })
    // From Sunday, the next day is in the next week, which comes with it.
    const sunday = harness({ ...options, date: '2027-01-10' })
    press(numberOf(sunday, '2027-01-10'), 'ArrowRight')
    expect(sunday.state).toMatchObject({ date: '2027-01-11', focused: '2027-01-11' })
    const day = harness({ ...options, view: 'day' })
    press(numberOf(day, '2027-01-05'), 'ArrowRight')
    expect(day.state).toMatchObject({ date: '2027-01-06', focused: '2027-01-06' })
    press(numberOf(day, '2027-01-06'), 'PageDown')
    expect(day.state.date).toBe('2027-01-07')
    day.api().goToNext()
    expect(day.state.date).toBe('2027-01-08')
    // Home and End are the first and last day of its week, in a day too.
    press(numberOf(day, '2027-01-08'), 'Home')
    expect(day.state.date).toBe('2027-01-04')
    press(numberOf(day, '2027-01-04'), 'End')
    expect(day.state.date).toBe('2027-01-10')
  })

  it('goes into the events of a day: the row of whole days, then the times', () => {
    const calendar = harness({ ...options, date: '2027-01-06' })
    const enter = calendar.api().getDayNumberProps({ day: dayOf(calendar.api(), '2027-01-06') })
    press(enter, 'Enter')
    expect(calendar.state.item).toBe('c-event-long-2027-01-04')
    const next = () => {
      const key = calendar.state.item as string
      const event = [
        ...dayOf(calendar.api(), '2027-01-06').events,
        ...dayOf(calendar.api(), '2027-01-06').timed,
      ].find((one) => one.key === key)
      press(calendar.api().getEventProps({ event: event as never }), 'ArrowDown')
    }
    next()
    expect(calendar.state.item).toBe('c-event-night-2027-01-06')
    next()
    expect(calendar.state.item).toBe('c-event-night-2027-01-06')
  })

  it('opens a view on the day the keys are on', () => {
    const calendar = harness({ ...options, view: 'month' })
    const down = (date: string) =>
      press(calendar.api().getDayNumberProps({ day: dayOf(calendar.api(), date) }), 'ArrowDown')
    down('2027-01-05')
    down('2027-01-12')
    expect(calendar.state.focused).toBe('2027-01-19')
    calendar.api().setView('day')
    expect(calendar.views).toEqual(['day'])
    expect(calendar.state).toMatchObject({ date: '2027-01-19', focused: '2027-01-19', item: null })
    expect(calendar.api().weeks[0]?.days.map((one) => one.date)).toEqual(['2027-01-19'])
    calendar.api().setView('day')
    expect(calendar.views).toEqual(['day'])
    const triggers = (['month', 'week', 'day'] as const).map(
      (view) => props(calendar.api().getViewTriggerProps({ view }))['aria-pressed'],
    )
    expect(triggers).toEqual([false, false, true])
    props(calendar.api().getViewTriggerProps({ view: 'week' })).onClick?.({})
    expect(calendar.state.view).toBe('week')
  })

  it('offers the views it is given, and starts on the first', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { view: _, ...rest } = options
    const api = harness({ ...rest, views: ['week', 'day'] }).api()
    expect(api.view).toBe('week')
    expect(api.views).toEqual(['week', 'day'])
    const bad = harness({ ...rest, views: ['decade', 'day', 'day'] as never }).api()
    expect(bad.views).toEqual(['day'])
    expect(harness({ ...rest, views: 'week' as never }).api().views).toEqual([
      'month',
      'week',
      'day',
      'year',
    ])
    expect(harness({ ...rest, view: 'decade' as never }).api().view).toBe('month')
    // The app may show a view the header does not offer: it is shown, with no button pressed.
    const other = harness({ ...rest, views: ['week', 'day'], view: 'month' }).api()
    expect(other.view).toBe('month')
    expect(
      other.views.map((view) => props(other.getViewTriggerProps({ view }))['aria-pressed']),
    ).toEqual([false, false])
    harness(rest)
      .api()
      .setView('decade' as never)
    const said = vi.mocked(console.error).mock.calls.map(([text]) => String(text))
    expect(said.some((text) => text.includes('`views` is a list'))).toBe(true)
    expect(said.some((text) => text.includes('not "decade"'))).toBe(true)
    expect(said.some((text) => text.includes('setView takes'))).toBe(true)
  })

  it('shades the hours around work, and opens the times at its start', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const work = harness({
      ...options,
      workingHours: { start: '09:30', end: '18:00' },
    })
    const styleOf = (api: CalendarApi, date: string) =>
      props(api.getColumnProps({ day: dayOf(api, date) }))
    expect(styleOf(work.api(), '2027-01-05')).toMatchObject({
      role: 'gridcell',
      'data-working': '',
      style: { '--shapeon-calendar-work-from': 570, '--shapeon-calendar-work-to': 1080 },
    })
    // Sunday has no work: all of it is shaded.
    expect(styleOf(work.api(), '2027-01-10')).toMatchObject({
      style: { '--shapeon-calendar-work-from': 0, '--shapeon-calendar-work-to': 0 },
    })
    expect(styleOf(work.api(), '2027-01-10')['data-working']).toBeUndefined()
    expect(styleOf(harness(options).api(), '2027-01-05').style).toBeUndefined()
    const sunday = harness({
      ...options,
      workingHours: { start: '10:00', end: '24:00', days: [0] },
    }).api()
    expect(styleOf(sunday, '2027-01-10').style).toMatchObject({
      '--shapeon-calendar-work-to': 1440,
    })
    for (const wrong of [
      { start: '18:00', end: '09:00' },
      { start: '9:00', end: '18:00' },
      { start: '09:00', end: '24:30' },
      null,
      'nine',
    ])
      expect(
        styleOf(harness({ ...options, workingHours: wrong as never }).api(), '2027-01-05').style,
      ).toBeUndefined()
    const days = harness({
      ...options,
      workingHours: { start: '09:00', end: '18:00', days: [1, 7, 2.5] },
    }).api()
    expect(styleOf(days, '2027-01-04')['data-working']).toBe('')
    const said = vi.mocked(console.error).mock.calls.map(([text]) => String(text))
    expect(said.some((text) => text.includes('`workingHours` has a `start`'))).toBe(true)
    expect(said.some((text) => text.includes('`days` of `workingHours`'))).toBe(true)

    // Drawn, the times open at the start of work, once; then they stay where they are put.
    const grid = document.createElement('div')
    grid.id = 'c-grid'
    const times = document.createElement('div')
    times.id = 'c-times'
    Object.defineProperty(times, 'offsetHeight', { value: 1440 })
    grid.append(times)
    document.body.append(grid)
    try {
      work.api().settle()
      expect(grid.scrollTop).toBe(570)
      grid.scrollTop = 100
      work.api().goToNext()
      work.api().settle()
      expect(grid.scrollTop).toBe(100)
      // Back from a month, they open at the start of work again; without its hours, at eight.
      work.state.view = 'month'
      work.api().settle()
      work.state.view = 'day'
      work.state.options = { ...work.state.options, workingHours: undefined }
      work.api().settle()
      expect(grid.scrollTop).toBe(480)
    } finally {
      grid.remove()
    }

    // Drawn hidden, in a closed tab: no size yet. The times open once they are seen, unless one
    // scrolled them first.
    const hidden = harness({ ...options, workingHours: { start: '09:30', end: '18:00' } })
    const box = document.createElement('div')
    box.id = 'c-grid'
    const inner = document.createElement('div')
    inner.id = 'c-times'
    let height = 0
    Object.defineProperty(inner, 'offsetHeight', { get: () => height })
    box.append(inner)
    document.body.append(box)
    try {
      hidden.api().settle()
      expect(box.scrollTop).toBe(0)
      height = 1440
      hidden.api().settle()
      expect(box.scrollTop).toBe(570)
      box.scrollTop = 0
      hidden.api().settle()
      expect(box.scrollTop).toBe(0)
      const scrolled = harness({ ...options })
      height = 0
      scrolled.api().settle()
      height = 1440
      box.scrollTop = 30
      scrolled.api().settle()
      expect(box.scrollTop).toBe(30)
    } finally {
      box.remove()
    }
  })

  it('draws the line of now in the time of the calendar', () => {
    const api = harness(options).api()
    expect(dayOf(api, '2027-01-05').today).toBe(true)
    expect(props(api.getNowProps())).toMatchObject({
      'aria-hidden': true,
      style: { '--shapeon-calendar-now': 720 },
    })
  })

  it('keeps the wall times on a day the clocks go forward', () => {
    const api = harness({
      events: [
        { value: 'jump', label: 'Jump', start: '2027-03-14T01:00', end: '2027-03-14T04:00' },
      ],
      date: '2027-03-14',
      timeZone: 'America/New_York',
      view: 'day',
      hourCycle: 24,
    }).api()
    expect(api.offset).toBe('UTC-5')
    // Two hours long, drawn from one to four, as the clocks on the wall say.
    expect(timed(api, '2027-03-14')).toEqual([['jump', 60, 240, 0, 1, '01:00 to 04:00']])
    expect(harness({ ...options, timeZone: 'Asia/Kolkata' }).api().offset).toBe('UTC+5:30')
  })

  it('never ends an event before it starts on a night the clocks go back', () => {
    // From 01:30 before the clocks go back to 01:15 after: 45 minutes, and the wall goes back.
    const api = harness({
      events: [
        {
          value: 'back',
          label: 'Back',
          start: '2027-11-07T05:30:00Z',
          end: '2027-11-07T06:15:00Z',
        },
      ],
      date: '2027-11-07',
      timeZone: 'America/New_York',
      view: 'day',
      hourCycle: 24,
    }).api()
    expect(timed(api, '2027-11-07')).toEqual([['back', 90, 90, 0, 1, '01:30 to 01:15']])
  })
})

describe('clock changes', () => {
  const options: CalendarOptions = {
    date: '2027-03-28',
    timeZone: 'Europe/Berlin',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
  }
  const changeOf = (options: CalendarOptions, date: string, texts = en) =>
    dayOf(harness(options, texts).api(), date).clockChange

  it('marks the day the clocks go forward: the times they skip, in its column and its name', () => {
    const api = harness(options).api()
    const sunday = dayOf(api, '2027-03-28')
    const change = {
      direction: 'forward',
      before: '02:00',
      after: '03:00',
      from: 120,
      to: 180,
      text: '02:00\u00a0→ 03:00',
      label: 'Clocks go forward 1 hour at 02:00',
    }
    expect(sunday.clockChange).toEqual(change)
    expect(sunday.label).toBe('Sunday, March 28, 2027. Clocks go forward 1 hour at 02:00')
    expect(props(api.getDayNumberProps({ day: sunday }))['aria-label']).toBe(sunday.label)
    expect(props(api.getColumnProps({ day: sunday }))['data-clock-change']).toBe('forward')
    expect(props(api.getClockChangeProps({ day: sunday }))).toMatchObject({
      'aria-hidden': true,
      title: change.label,
      'data-direction': 'forward',
      style: { '--shapeon-calendar-change-from': 120, '--shapeon-calendar-change-to': 180 },
    })
    // The other days of the week have none.
    const saturday = dayOf(api, '2027-03-27')
    expect(saturday.clockChange).toBeNull()
    expect(saturday.label).toBe('Saturday, March 27, 2027')
    expect(props(api.getColumnProps({ day: saturday }))['data-clock-change']).toBeUndefined()
  })

  it('marks the day they go back: the times they pass twice, by the time they show before', () => {
    expect(changeOf({ ...options, date: '2027-10-31' }, '2027-10-31')).toEqual({
      direction: 'back',
      before: '03:00',
      after: '02:00',
      from: 120,
      to: 180,
      text: '03:00\u00a0→ 02:00',
      label: 'Clocks go back 1 hour at 03:00',
    })
    expect(changeOf({ ...options, date: '2027-10-31' }, '2027-10-30')).toBeNull()
  })

  it('marks changes at midnight, of half an hour, and of a whole day, on the day of their times', () => {
    // Santiago goes from 24:00 on Saturday back to 23:00: the hour passed twice is Saturday's.
    const santiago = { ...options, timeZone: 'America/Santiago', date: '2027-04-03' }
    expect(changeOf(santiago, '2027-04-03')).toMatchObject({
      direction: 'back',
      before: '00:00',
      after: '23:00',
      from: 1380,
      to: 1440,
      label: 'Clocks go back 1 hour at 00:00',
    })
    expect(changeOf(santiago, '2027-04-04')).toBeNull()
    // And on to summer time from 00:00 to 01:00: the first hour of Sunday is skipped.
    expect(changeOf({ ...santiago, date: '2027-09-05' }, '2027-09-05')).toMatchObject({
      direction: 'forward',
      before: '00:00',
      after: '01:00',
      from: 0,
      to: 60,
    })
    expect(
      changeOf({ ...options, timeZone: 'Australia/Lord_Howe', date: '2027-04-04' }, '2027-04-04'),
    ).toMatchObject({
      direction: 'back',
      before: '02:00',
      after: '01:30',
      from: 90,
      to: 120,
      label: 'Clocks go back 30 minutes at 02:00',
    })
    // Enderbury went from UTC-11 to UTC+13 on the last day of 1994: a whole day was skipped.
    expect(
      changeOf(
        { ...options, timeZone: 'Pacific/Enderbury', date: '1994-12-31', view: 'day' },
        '1994-12-31',
      ),
    ).toMatchObject({ from: 0, to: 1440, label: 'Clocks go forward 24 hours at 00:00' })
  })

  it('finds a change in the UTC year of the days, not in their own', () => {
    // Khandyga skipped the first hour of 2004 at 15:00 on the last day of 2003 in UTC.
    expect(
      changeOf(
        { ...options, timeZone: 'Asia/Khandyga', date: '2004-01-01', view: 'day' },
        '2004-01-01',
      ),
    ).toMatchObject({ direction: 'forward', from: 0, to: 60 })
    // Casey went from UTC to UTC+8 as 1969 began in UTC: its first eight hours were skipped.
    expect(
      changeOf(
        { ...options, timeZone: 'Antarctica/Casey', date: '1969-01-01', view: 'day' },
        '1969-01-01',
      ),
    ).toMatchObject({ direction: 'forward', before: '00:00', after: '08:00', from: 0, to: 480 })
    // Kosrae passed the last hour of 1998 twice, at noon of that day in UTC.
    expect(
      changeOf(
        { ...options, timeZone: 'Pacific/Kosrae', date: '1998-12-31', view: 'day' },
        '1998-12-31',
      ),
    ).toMatchObject({ direction: 'back', from: 1380, to: 1440 })
  })

  it('finds a change after the UTC new year on the last day of a year west of it', () => {
    // Galapagos passed the last hour of 1985 twice, at five on the first day of 1986 in UTC.
    expect(
      changeOf(
        { ...options, timeZone: 'Pacific/Galapagos', date: '1985-12-31', view: 'day' },
        '1985-12-31',
      ),
    ).toMatchObject({ direction: 'back', before: '00:00', after: '23:00', from: 1380, to: 1440 })
  })

  it('keeps a change in its day, before 1970 too, and takes no change of seconds', () => {
    // Goose Bay went back at 00:01: the times passed twice end at midnight on the day.
    expect(
      changeOf(
        { ...options, timeZone: 'America/Goose_Bay', date: '1987-10-24', view: 'day' },
        '1987-10-24',
      ),
    ).toMatchObject({ direction: 'back', before: '00:01', after: '23:01', from: 1381, to: 1440 })
    // Britain put its clocks forward in February 1968, before the moments count from.
    expect(
      changeOf(
        { ...options, timeZone: 'Europe/London', date: '1968-02-18', view: 'day' },
        '1968-02-18',
      ),
    ).toMatchObject({ before: '02:00', after: '03:00', from: 120, to: 180 })
    // Denver left the time of its town by four seconds in 1883: no clock was changed.
    expect(
      changeOf(
        { ...options, timeZone: 'America/Denver', date: '1883-11-18', view: 'day' },
        '1883-11-18',
      ),
    ).toBeNull()
  })

  it('marks the day in a month and a year too, but not as a day of the months around', () => {
    const month = harness({ ...options, view: 'month' }).api()
    const day = dayOf(month, '2027-03-28')
    expect(day.clockChange?.direction).toBe('forward')
    expect(props(month.getDayProps({ day }))['data-clock-change']).toBe('forward')
    expect(day.label).toBe('Sunday, March 28, 2027. Clocks go forward 1 hour at 02:00')
    // Weeks from Sunday: March 28 and October 31 also start the grids of April and November.
    const year = harness({ ...options, view: 'year', startOfWeek: 0 }).api()
    const days = year.months.flatMap((one) => one.weeks.flatMap((week) => week.days))
    const marked = days.filter((one) => one.clockChange)
    expect(marked.map((one) => [one.date, one.clockChange?.direction])).toEqual([
      ['2027-03-28', 'forward'],
      ['2027-10-31', 'back'],
    ])
    expect(marked.map((one) => one.label)).toEqual([
      'Sunday, March 28, 2027. Clocks go forward 1 hour at 02:00',
      'Sunday, October 31, 2027. Clocks go back 1 hour at 03:00',
    ])
  })

  it('shows the first and the last years a calendar takes', () => {
    const first = harness({ ...options, date: '1000-01-01', view: 'year' }).api()
    expect(
      first.months
        .flatMap((one) => one.weeks.flatMap((week) => week.days))
        .some((day) => day.clockChange),
    ).toBe(false)
    const last = harness({ ...options, date: '9999-03-28', view: 'year' }).api()
    const marked = last.months
      .flatMap((one) => one.weeks.flatMap((week) => week.days))
      .filter((day) => day.clockChange)
      .map((day) => [day.date, day.clockChange?.direction])
    expect(marked).toEqual([
      ['9999-03-28', 'forward'],
      ['9999-10-31', 'back'],
    ])
  })

  it('marks nothing in a zone whose clocks stay', () => {
    const api = harness({ ...options, timeZone: 'Asia/Tashkent' }).api()
    for (const day of api.weeks.flatMap((week) => week.days)) {
      expect(day.clockChange).toBeNull()
      expect(props(api.getColumnProps({ day }))['data-clock-change']).toBeUndefined()
    }
    const none = props(api.getClockChangeProps({ day: dayOf(api, '2027-03-28') }))
    expect(none.title).toBeUndefined()
    expect(none.style).toBeFalsy()
  })

  it('writes its times as the calendar does, and says it in Uzbek and Russian', () => {
    expect(changeOf({ ...options, hourCycle: 12 }, '2027-03-28')).toMatchObject({
      before: '02:00 AM',
      after: '03:00 AM',
      // Each time on one line: a narrow column breaks after the arrow only.
      text: '02:00\u00a0AM\u00a0→ 03:00\u00a0AM',
      label: 'Clocks go forward 1 hour at 02:00 AM',
    })
    expect(changeOf(options, '2027-03-28', uz)?.label).toBe(
      'Soat 02:00 da vaqt 1 soat oldinga suriladi',
    )
    expect(changeOf({ ...options, date: '2027-10-31' }, '2027-10-31', ru)?.label).toBe(
      'В 03:00 часы переводятся на 1 час назад',
    )
    const length = (words: typeof en) =>
      [1, 30, 60, 90, 120, 121, 300].map((minutes) =>
        words.calendar.clockChange(true, '00:00', minutes),
      )
    expect(length(en)).toEqual([
      'Clocks go forward 1 minute at 00:00',
      'Clocks go forward 30 minutes at 00:00',
      'Clocks go forward 1 hour at 00:00',
      'Clocks go forward 1 hour 30 minutes at 00:00',
      'Clocks go forward 2 hours at 00:00',
      'Clocks go forward 2 hours 1 minute at 00:00',
      'Clocks go forward 5 hours at 00:00',
    ])
    expect(length(uz)).toEqual([
      'Soat 00:00 da vaqt 1 daqiqa oldinga suriladi',
      'Soat 00:00 da vaqt 30 daqiqa oldinga suriladi',
      'Soat 00:00 da vaqt 1 soat oldinga suriladi',
      'Soat 00:00 da vaqt 1 soat 30 daqiqa oldinga suriladi',
      'Soat 00:00 da vaqt 2 soat oldinga suriladi',
      'Soat 00:00 da vaqt 2 soat 1 daqiqa oldinga suriladi',
      'Soat 00:00 da vaqt 5 soat oldinga suriladi',
    ])
    expect(length(ru)).toEqual([
      'В 00:00 часы переводятся на 1 минуту вперёд',
      'В 00:00 часы переводятся на 30 минут вперёд',
      'В 00:00 часы переводятся на 1 час вперёд',
      'В 00:00 часы переводятся на 1 час 30 минут вперёд',
      'В 00:00 часы переводятся на 2 часа вперёд',
      'В 00:00 часы переводятся на 2 часа 1 минуту вперёд',
      'В 00:00 часы переводятся на 5 часов вперёд',
    ])
  })
})

describe('other time zones', () => {
  const options: CalendarOptions = {
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
    secondaryTimeZones: ['America/New_York', 'UTC'],
  }

  it('shows each hour in the other zones too, with their offsets, at the side of the times', () => {
    const api = harness(options).api()
    expect(api.zones).toEqual([
      { timeZone: 'America/New_York', name: 'New York', offset: 'UTC-5' },
      { timeZone: 'UTC', name: 'UTC', offset: 'UTC' },
    ])
    // 09:00 in Tashkent is 04:00 in UTC, and 23:00 of the day before in New York.
    expect(api.hours[9]?.zones).toEqual([
      { timeZone: 'America/New_York', label: '23:00' },
      { timeZone: 'UTC', label: '04:00' },
    ])
    expect(api.hours[0]?.zones.map((one) => one.label)).toEqual(['14:00', '19:00'])
    const root = api.getRootProps() as { style?: Record<string, unknown> }
    expect(root.style).toEqual({ '--shapeon-calendar-zones': 2 })
    // Read from the start of the line in their order: the calendar's own is nearest the times.
    const [york, utc] = api.zones
    expect(api.getZoneProps({ zone: york as CalendarZoneView })).toMatchObject({
      'data-shapeon': 'calendar-zone',
      'data-zone': 'America/New_York',
      title: 'New York',
      style: { '--shapeon-calendar-zone': 2 },
    })
    expect(api.getZoneProps({ zone: utc as CalendarZoneView })).toMatchObject({
      style: { '--shapeon-calendar-zone': 1 },
    })
    expect(
      api.getHourZoneProps({ zone: api.hours[9]?.zones[0] as CalendarHourZoneView }),
    ).toMatchObject({
      'data-shapeon': 'calendar-hour-zone',
      'data-zone': 'America/New_York',
      style: { '--shapeon-calendar-zone': 2 },
    })
  })

  it('shows them in the day too, and in neither the month nor the year', () => {
    expect(harness({ ...options, view: 'day' }).api().zones).toHaveLength(2)
    for (const view of ['month', 'year'] as const) {
      const api = harness({ ...options, view }).api()
      expect(api.zones).toEqual([])
      expect(api.hours).toEqual([])
      expect((api.getRootProps() as { style?: unknown }).style).toBeUndefined()
    }
    const none = harness({ ...options, secondaryTimeZones: undefined }).api()
    expect(none.zones).toEqual([])
    expect(none.hours[9]?.zones).toEqual([])
    expect((none.getRootProps() as { style?: unknown }).style).toBeUndefined()
  })

  it('takes the offsets of the first day shown, as the clocks there are then', () => {
    // On March 14, 2027, New York moves to summer time: in the next week it is UTC-4.
    const api = harness({ ...options, date: '2027-03-15' }).api()
    expect(api.zones[0]?.offset).toBe('UTC-4')
    expect(api.hours[9]?.zones[0]?.label).toBe('00:00')
  })

  it('keeps each known zone once, not the calendar’s own, and says which it does not know', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const api = harness({
      ...options,
      secondaryTimeZones: [
        'asia/tashkent',
        'Mars/Olympus_Mons',
        'Europe/Paris',
        'Europe/Paris',
        42 as unknown as string,
        'Asia/Tokyo',
        'Europe/London',
        'Australia/Sydney',
      ],
    }).api()
    const messages = error.mock.calls.map(([message]) => String(message))
    error.mockRestore()
    expect(api.zones.map((one) => one.timeZone)).toEqual([
      'Europe/Paris',
      'Asia/Tokyo',
      'Europe/London',
    ])
    expect(messages).toEqual(
      expect.arrayContaining([
        expect.stringContaining('does not know the time zone "Mars/Olympus_Mons"'),
        expect.stringContaining('does not know the time zone "42"'),
        expect.stringContaining('three of `secondaryTimeZones` at most'),
      ]),
    )
  })

  it('reads no more than a few of a huge list, and no list that is not one', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const huge = Array.from({ length: 100_000 }, () => 'Nowhere/At_All')
    const api = harness({ ...options, secondaryTimeZones: huge }).api()
    const text = harness({
      ...options,
      secondaryTimeZones: 'America/New_York' as unknown as string[],
    }).api()
    const messages = error.mock.calls.map(([message]) => String(message))
    error.mockRestore()
    expect(api.zones).toEqual([])
    expect(text.zones).toEqual([])
    // The first eight are read: a zone after them is not.
    const late = harness({
      ...options,
      secondaryTimeZones: [...Array.from({ length: 8 }, () => 'Nowhere/At_All'), 'Europe/Paris'],
    }).api()
    expect(late.zones).toEqual([])
    expect(messages).toEqual(
      expect.arrayContaining([
        expect.stringContaining('does not know the time zone "Nowhere/At_All"'),
        expect.stringContaining('`secondaryTimeZones` is a list of time zones'),
      ]),
    )
  })

  it('cuts a huge zone in its warning, and forgets old warnings past two hundred', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const huge = `Far/${'x'.repeat(100_000)}`
    harness({ ...options, secondaryTimeZones: [huge] }).api()
    const cut = error.mock.calls.map(([message]) => String(message))
    expect(cut).toHaveLength(1)
    // 400 of the message, the mark of the cut, and the `[shapeon] ` before it.
    expect(cut[0]?.length).toBe(411)
    expect(cut[0]).toMatch(/…$/)
    // Said once, then 200 other warnings, then again: the first is said a second time.
    const first = ['Seen/Before']
    harness({ ...options, secondaryTimeZones: first }).api()
    for (let at = 0; at < 25; at += 1)
      harness({
        ...options,
        secondaryTimeZones: Array.from({ length: 8 }, (_, one) => `Other/Zone_${at}_${one}`),
      }).api()
    harness({ ...options, secondaryTimeZones: first }).api()
    const seen = error.mock.calls.filter(([message]) => String(message).includes('"Seen/Before"'))
    error.mockRestore()
    expect(seen).toHaveLength(2)
  })

  it('shows no time in the other zones for an hour the clocks skip', () => {
    // March 14, 2027, in New York: from 02:00 the clocks go to 03:00.
    const api = harness({
      date: '2027-03-14',
      timeZone: 'America/New_York',
      view: 'day',
      hourCycle: 24,
      secondaryTimeZones: ['Europe/London'],
    }).api()
    expect(api.hours.slice(1, 4).map((hour) => [hour.label, hour.zones[0]?.label])).toEqual([
      ['01:00', '06:00'],
      ['02:00', ''],
      ['03:00', '07:00'],
    ])
  })

  it('names a zone as the texts name it, never by a name they inherit', () => {
    const named = {
      ...en,
      calendar: { ...en.calendar, zoneNames: { 'America/New_York': 'Head office' } },
    }
    expect(harness(options, named).api().zones[0]?.name).toBe('Head office')
    const inherited = {
      ...en,
      calendar: {
        ...en.calendar,
        zoneNames: Object.create({ 'America/New_York': 'Inherited' }) as Record<string, string>,
      },
    }
    expect(harness(options, inherited).api().zones[0]?.name).toBe('New York')
    const empty = {
      ...en,
      calendar: { ...en.calendar, zoneNames: { 'America/New_York': '' } },
    }
    expect(harness(options, empty).api().zones[0]?.name).toBe('New York')
    const city = harness({ ...options, secondaryTimeZones: ['America/Argentina/Buenos_Aires'] })
    expect(city.api().zones[0]?.name).toBe('Buenos Aires')
    const etc = harness({ ...options, secondaryTimeZones: ['Etc/GMT-3'] })
    expect(etc.api().zones[0]).toEqual({
      timeZone: 'Etc/GMT-3',
      name: 'Etc/GMT-3',
      offset: 'UTC+3',
    })
  })
})

describe('an event in a time zone of its own', () => {
  const options: CalendarOptions = {
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
  }
  const viewOf = (api: CalendarApi, value: string) =>
    api.weeks
      .flatMap((week) => week.days)
      .flatMap((one) => [...one.timed, ...one.events])
      .find((one) => one.event.value === value)

  it('shows when it is there, after its time, when the clock there is not the calendar’s', () => {
    const api = harness({
      ...options,
      events: [
        {
          value: 'call',
          label: 'Call',
          start: '2027-01-05T09:00',
          end: '2027-01-05T10:00',
          timeZone: 'America/New_York',
        },
      ],
    }).api()
    const call = viewOf(api, 'call')
    expect(call?.time).toBe('19:00 to 20:00')
    expect(call?.zoneTime).toBe('09:00 to 10:00 in New York')
    expect(call?.label).toBe('Call, 19:00 to 20:00, 09:00 to 10:00 in New York')
    expect(api.getEventZoneProps({ event: call as CalendarEventView })).toMatchObject({
      'data-shapeon': 'calendar-event-zone',
      'aria-hidden': true,
    })
  })

  it('shows nothing more when its zone is the calendar’s, or has the same clock, or is unknown', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const api = harness({
      ...options,
      events: [
        { value: 'same', label: 'Same', start: '2027-01-05T09:00', timeZone: 'Asia/Tashkent' },
        { value: 'twin', label: 'Twin', start: '2027-01-05T10:00', timeZone: 'Asia/Samarkand' },
        { value: 'none', label: 'None', start: '2027-01-05T11:00', timeZone: 'Moon/Base' },
        { value: 'plain', label: 'Plain', start: '2027-01-05T12:00' },
      ],
    }).api()
    error.mockRestore()
    for (const value of ['same', 'twin', 'none', 'plain']) {
      const one = viewOf(api, value)
      expect(one?.zoneTime).toBe('')
      expect(one?.label).not.toContain(' in ')
    }
  })

  it('says its days there when it is not all in one day there', () => {
    const api = harness({
      ...options,
      events: [
        {
          value: 'late',
          label: 'Late',
          start: '2027-01-05T23:00',
          end: '2027-01-06T01:00',
          timeZone: 'America/Los_Angeles',
        },
      ],
    }).api()
    // In Tashkent, 12:00 to 14:00 of January 6: in Los Angeles, it crosses midnight.
    const late = viewOf(api, 'late')
    expect(late?.time).toBe('12:00 to 14:00')
    expect(late?.zoneTime).toBe(
      'Tuesday, January 5, 2027, 23:00 to Wednesday, January 6, 2027, 01:00 in Los Angeles',
    )
  })

  it('ends at midnight there on the day it started', () => {
    const api = harness({
      ...options,
      events: [
        {
          value: 'eve',
          label: 'Eve',
          start: '2027-01-05T22:00',
          end: '2027-01-06T00:00',
          timeZone: 'Europe/Paris',
        },
      ],
    }).api()
    expect(viewOf(api, 'eve')?.zoneTime).toBe('22:00 to 00:00 in Paris')
  })

  it('names the zone as the texts do, in their words', () => {
    const uzbek = harness(
      {
        ...options,
        events: [
          {
            value: 'call',
            label: 'Qo‘ng‘iroq',
            start: '2027-01-05T09:00',
            end: '2027-01-05T10:00',
            timeZone: 'America/New_York',
          },
        ],
      },
      { ...uz, calendar: { ...uz.calendar, zoneNames: { 'America/New_York': 'Nyu-York' } } },
    ).api()
    expect(viewOf(uzbek, 'call')?.zoneTime).toBe('09:00 – 10:00 (Nyu-York)')
  })

  it('shows it only in the times, and only when all of it is there; says it always', () => {
    const api = harness({
      ...options,
      view: 'month',
      events: [
        {
          value: 'call',
          label: 'Call',
          start: '2027-01-05T09:00',
          end: '2027-01-05T10:00',
          timeZone: 'America/New_York',
        },
        {
          value: 'trip',
          label: 'Trip',
          start: '2027-01-05',
          end: '2027-01-07',
          timeZone: 'America/New_York',
        },
      ],
    }).api()
    const call = viewOf(api, 'call')
    expect(call?.area).toBe('days')
    expect(call?.zoneTime).toBe('')
    expect(call?.label).toContain('09:00 to 10:00 in New York')
    // An event of whole days is on the same days in every zone.
    expect(viewOf(api, 'trip')?.label).not.toContain('New York')
    const week = harness({
      ...options,
      events: [
        {
          value: 'night',
          label: 'Night',
          start: '2027-01-05T08:00',
          end: '2027-01-05T20:00',
          timeZone: 'America/New_York',
        },
      ],
    }).api()
    const parts = week.weeks
      .flatMap((one) => one.days)
      .flatMap((one) => one.timed)
      .filter((one) => one.event.value === 'night')
    expect(parts).toHaveLength(2)
    expect(parts.map((one) => one.zoneTime)).toEqual(['', ''])
    expect(parts[0]?.label).toContain('08:00 to 20:00 in New York')
  })
})

describe('a year', () => {
  const events: CalendarEventData[] = [
    { value: 'eve', label: 'New Year', start: '2026-12-30', end: '2027-01-02' },
    { value: 'standup', label: 'Standup', start: '2027-01-05T10:00', end: '2027-01-05T10:15' },
    { value: 'lunch', label: 'Lunch', start: '2027-01-05T12:00' },
    { value: 'trip', label: 'Trip', start: '2027-01-30', end: '2027-02-02' },
    { value: 'late', label: 'Late', start: '2027-01-10T22:00', end: '2027-01-11T00:00' },
    { value: 'next', label: 'Next year', start: '2028-01-01' },
  ]
  const options: CalendarOptions = {
    events,
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    view: 'year',
  }
  const dayIn = (api: CalendarApi, date: string): CalendarDayView => {
    const found = api.months
      .flatMap((month) => month.weeks.flatMap((week) => week.days))
      .find((one) => one.date === date && !one.outside)
    if (!found) throw new Error(`no ${date}`)
    return found
  }
  const numberOf = (calendar: ReturnType<typeof harness>, date: string) =>
    calendar.api().getDayNumberProps({ day: dayIn(calendar.api(), date) })

  it('shows the twelve months of its year, six weeks each, with how many events each day has', () => {
    const api = harness(options).api()
    expect(api.view).toBe('year')
    expect(api.title).toBe('2027')
    expect(api.weeks).toEqual([])
    expect(api.hours).toEqual([])
    expect(api.offset).toBe('')
    expect(api.months.map((month) => month.key)).toEqual(
      Array.from({ length: 12 }, (_, at) => `2027-${String(at + 1).padStart(2, '0')}`),
    )
    expect(api.months.map((month) => month.title).slice(0, 3)).toEqual([
      'January',
      'February',
      'March',
    ])
    for (const month of api.months) {
      expect(month.weeks).toHaveLength(6)
      for (const week of month.weeks) expect(week.days).toHaveLength(7)
    }
    // January 1, 2027 is a Friday: its first week starts on Monday, December 28, of the year before.
    const january = api.months[0]?.weeks ?? []
    expect(january[0]?.days.map((one) => [one.date, one.outside, one.count])).toEqual([
      ['2026-12-28', true, 0],
      ['2026-12-29', true, 0],
      ['2026-12-30', true, 0],
      ['2026-12-31', true, 0],
      ['2027-01-01', false, 1],
      ['2027-01-02', false, 1],
      ['2027-01-03', false, 0],
    ])
    const counts = (dates: string[]) => dates.map((date) => dayIn(api, date).count)
    // Two on the fifth; a trip across two months on each of its days; an evening until midnight
    // on its own day only.
    expect(counts(['2027-01-05', '2027-01-30', '2027-02-02', '2027-02-03'])).toEqual([2, 1, 1, 0])
    expect(counts(['2027-01-10', '2027-01-11', '2027-12-31'])).toEqual([1, 0, 0])
    expect(dayIn(api, '2027-01-05')).toMatchObject({
      today: true,
      focused: true,
      events: [],
      timed: [],
      more: 0,
      label: 'Tuesday, January 5, 2027, 2 events',
    })
    // The days of the month after, at the foot of January, are neither counted, marked nor focused
    // there: the trip is counted on February 1 and 2 in February only.
    const foot = january
      .flatMap((week) => week.days)
      .filter((one) => one.date.startsWith('2027-02'))
    expect(foot.map((one) => one.date)).toEqual([
      '2027-02-01',
      '2027-02-02',
      '2027-02-03',
      '2027-02-04',
      '2027-02-05',
      '2027-02-06',
      '2027-02-07',
    ])
    for (const one of foot)
      expect(one).toMatchObject({ outside: true, today: false, focused: false, count: 0 })
    // Its number, if one draws it, is hidden, with no id and nothing to press: February has it.
    const outside = props(api.getDayNumberProps({ day: foot[0] as CalendarDayView }))
    expect(outside).toMatchObject({ hidden: true, tabIndex: -1, 'aria-hidden': true })
    expect([outside.id, outside.onClick, outside.onKeyDown, outside.onFocus]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ])
    expect(counts(['2027-02-01'])).toEqual([1])
  })

  it('is a group of months, each a grid its name names, and moves or makes no event', () => {
    const calendar = harness({ ...options, onEventChange: () => {}, onEventCreate: () => {} })
    const api = calendar.api()
    const grid = props(api.getGridProps())
    expect(grid.role).toBe('group')
    expect(grid['aria-readonly']).toBeUndefined()
    expect(grid['aria-labelledby']).toBe('c-title')
    expect(grid['aria-describedby']).toBe('c-instructions')
    const month = api.months[1] as (typeof api.months)[number]
    expect(props(api.getMonthProps({ month }))['data-month']).toBe('2027-02')
    const title = props(api.getMonthTitleProps({ month }))
    expect(title.id).toBe('c-month-2027-02')
    expect(props(api.getMonthGridProps({ month }))).toMatchObject({
      role: 'grid',
      'aria-readonly': true,
      'aria-labelledby': 'c-month-2027-02',
    })
    const week = month.weeks[0] as (typeof month.weeks)[number]
    expect(props(api.getWeekProps({ week }))['aria-label']).toBeUndefined()
    const busy = props(api.getDayProps({ day: dayIn(api, '2027-01-05') }))
    const free = props(api.getDayProps({ day: dayIn(api, '2027-01-06') }))
    expect([busy['data-count'], free['data-count']]).toEqual([2, undefined])
    // No drag makes an event on a day of a year, and the keys move none.
    expect(busy.onPointerDown).toBeUndefined()
    expect(api.instructions).toBe(en.calendar.instructions.year)
    expect(props(api.getPrevTriggerProps())['aria-label']).toBe('Previous year')
    expect(props(api.getNextTriggerProps())['aria-label']).toBe('Next year')
  })

  it('goes a year at a time with the buttons, a month with Page Up and Page Down, a year with Shift', () => {
    const calendar = harness(options)
    calendar.api().goToNext()
    expect(calendar.dates).toEqual(['2028-01-05'])
    expect(calendar.api().title).toBe('2028')
    calendar.api().goToPrev()
    expect(calendar.state.date).toBe('2027-01-05')
    press(numberOf(calendar, '2027-01-05'), 'ArrowRight')
    expect(calendar.state.focused).toBe('2027-01-06')
    expect(calendar.runtime.focusId).toBe('c-day-2027-01-06')
    // The arrows go from one month into the next: the year stays.
    const last = harness({ ...options, date: '2027-01-31' })
    press(numberOf(last, '2027-01-31'), 'ArrowRight')
    expect(last.state).toMatchObject({ date: '2027-01-31', focused: '2027-02-01' })
    // Page Down is the same day a month later, or the month's last day.
    const page = harness({ ...options, date: '2027-01-31' })
    expect(press(numberOf(page, '2027-01-31'), 'PageDown').prevented).toBe(true)
    expect(page.state).toMatchObject({ date: '2027-02-28', focused: '2027-02-28' })
    press(numberOf(page, '2027-02-28'), 'PageUp')
    expect(page.state).toMatchObject({ date: '2027-01-28', focused: '2027-01-28' })
    press(numberOf(page, '2027-01-28'), 'PageUp', { shiftKey: true })
    expect(page.state).toMatchObject({ date: '2026-01-28', focused: '2026-01-28' })
    expect(page.api().title).toBe('2026')
    // Past the last day of the year, the next year comes with the day.
    const december = harness({ ...options, date: '2027-12-28' })
    press(numberOf(december, '2027-12-28'), 'ArrowDown')
    expect(december.state).toMatchObject({ date: '2028-01-04', focused: '2028-01-04' })
    expect(december.api().title).toBe('2028')
  })

  it('opens a day in the nearest view it offers, by a click, Enter or Space', () => {
    const calendar = harness(options)
    // Enter and Space are left to the button, whose click opens the day.
    for (const key of ['Enter', ' ']) {
      expect(press(numberOf(calendar, '2027-03-09'), key).prevented).toBe(false)
      expect(calendar.views).toEqual([])
    }
    props(numberOf(calendar, '2027-03-09')).onClick?.({})
    expect(calendar.views).toEqual(['day'])
    expect(calendar.state).toMatchObject({
      view: 'day',
      date: '2027-03-09',
      focused: '2027-03-09',
      item: null,
    })
    expect(calendar.runtime.focusId).toBe('c-day-2027-03-09')
    expect(calendar.api().weeks[0]?.days.map((one) => one.date)).toEqual(['2027-03-09'])
    const month = harness({ ...options, views: ['year', 'month'] })
    props(numberOf(month, '2027-03-09')).onClick?.({})
    expect(month.state).toMatchObject({ view: 'month', date: '2027-03-09' })
    // With no other view, a day has nowhere to open.
    const alone = harness({ ...options, views: ['year'] })
    props(numberOf(alone, '2027-03-09')).onClick?.({})
    expect(alone.views).toEqual([])
    expect(alone.dates).toEqual([])
  })

  it('names the year and its months in the language of the texts, or of `locale`', () => {
    const titles = (api: CalendarApi) => [api.title, ...api.months.slice(0, 2).map((m) => m.title)]
    expect(titles(harness(options, uz).api())).toEqual(['2027', 'Yanvar', 'Fevral'])
    expect(titles(harness(options, ru).api())).toEqual(['2027', 'Январь', 'Февраль'])
    expect(titles(harness({ ...options, locale: 'de' }).api())).toEqual([
      '2027',
      'Januar',
      'Februar',
    ])
    expect(harness({ ...options, locale: 'ja' }).api().title).toBe('2027年')
    expect(harness(options, uz).api().instructions).toBe(uz.calendar.instructions.year)
    expect(props(harness(options, ru).api().getNextTriggerProps())['aria-label']).toBe(
      'Следующий год',
    )
  })

  it('counts every event once on each of its days, however long it is', () => {
    const long: CalendarEventData[] = Array.from({ length: 500 }, (_, at) => ({
      value: at,
      label: `Age ${at}`,
      start: '1001-01-01',
      end: '9999-12-31',
    }))
    const api = harness({ ...options, events: long }).api()
    const all = api.months.flatMap((month) =>
      month.weeks.flatMap((week) => week.days.filter((one) => !one.outside)),
    )
    expect(all).toHaveLength(365)
    expect(new Set(all.map((one) => one.count))).toEqual(new Set([500]))
  })

  it('stops at the first and the last year the engine takes', () => {
    const first = harness({ ...options, date: '1000-03-01' })
    expect(first.api().title).toBe('1000')
    first.api().goToPrev()
    expect(first.state.date).toBe('1000-01-01')
    const last = harness({ ...options, date: '9999-06-01' })
    expect(last.api().months[11]?.weeks).toHaveLength(6)
    last.api().goToNext()
    expect(last.state.date).toBe('9999-12-31')
    expect(last.api().title).toBe('9999')
  })
})

describe('moving events', () => {
  const events: CalendarEventData[] = [
    { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
    { value: 'call', label: 'Call', start: '2027-01-05T05:00:00Z', end: '2027-01-05T05:30:00Z' },
    { value: 'trip', label: 'Trip', start: '2027-01-06', end: '2027-01-07' },
    {
      value: 'fixed',
      label: 'Fixed',
      start: '2027-01-05T14:00',
      end: '2027-01-05T15:00',
      editable: false,
    },
    { value: 'off', label: 'Off', start: '2027-01-05T16:00', disabled: true },
    { value: 'night', label: 'Night', start: '2027-01-07T22:00', end: '2027-01-08T06:00' },
  ]
  const changes: CalendarEventChange[] = []
  const created: unknown[] = []
  const options = (extra: Partial<CalendarOptions> = {}): CalendarOptions => ({
    events,
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
    onEventChange: (change) => {
      changes.push(change)
    },
    onEventCreate: (range) => {
      created.push(range)
    },
    ...extra,
  })
  beforeEach(() => {
    changes.splice(0)
    created.splice(0)
  })
  const parts = (api: CalendarApi) =>
    api.weeks.flatMap((week) => week.days).flatMap((one) => [...one.events, ...one.timed])
  const partOf = (api: CalendarApi, value: string): CalendarEventView => {
    const found = parts(api).find((one) => one.event.value === value)
    if (!found) throw new Error(`no ${value}`)
    return found
  }
  const key = (
    calendar: ReturnType<typeof harness>,
    value: string,
    name: string,
    extra: Partial<KeyboardEvent> = {},
  ) => {
    const api = calendar.api()
    return press(api.getEventProps({ event: partOf(api, value) }), name, extra)
  }
  const shift = { shiftKey: true }

  it('moves an event in the times with Shift and the arrow keys, and puts it down with Enter', () => {
    const calendar = harness(options())
    expect(partOf(calendar.api(), 'plan').movable).toBe(true)
    expect(key(calendar, 'plan', 'ArrowDown', shift).prevented).toBe(true)
    expect(calendar.state.drag).toMatchObject({ type: 'move', key: 'plan', by: 'keyboard' })
    let api = calendar.api()
    let moved = partOf(api, 'plan')
    expect([moved.from, moved.to, moved.dragging]).toEqual([555, 615, true])
    expect(props(api.getEventProps({ event: moved }))['data-dragging']).toBe('')
    // The focus stays on it where it is drawn now.
    expect(calendar.runtime.focusId).toBe(moved.key)
    expect(lastOf(calendar.said)).toBe('Planning, Tuesday, January 5, 2027, 09:15 to 10:15')
    // Once it is picked up, the arrows go on without Shift.
    key(calendar, 'plan', 'ArrowDown')
    key(calendar, 'plan', 'ArrowRight')
    api = calendar.api()
    moved = partOf(api, 'plan')
    expect([dayOf(api, '2027-01-06').timed[0]?.event.value, moved.from, moved.to]).toEqual([
      'plan',
      570,
      630,
    ])
    expect(key(calendar, 'plan', 'Enter').prevented).toBe(true)
    expect(changes).toEqual([
      {
        type: 'move',
        event: events[0],
        start: '2027-01-06T09:30',
        end: '2027-01-06T10:30',
        allDay: false,
      },
    ])
    expect(calendar.state.drag).toBeNull()
    expect(lastOf(calendar.said)).toBe(
      'Planning moved to Wednesday, January 6, 2027, 09:30 to 10:30',
    )
    // The app did not take it: it is where the app says.
    expect(partOf(calendar.api(), 'plan').from).toBe(540)
  })

  it('calls a move off with Escape, Tab or a press elsewhere, and says where the event stays', () => {
    const calendar = harness(options())
    key(calendar, 'plan', 'ArrowUp', shift)
    const off = key(calendar, 'plan', 'Escape')
    expect(off.prevented).toBe(true)
    expect(calendar.state.drag).toBeNull()
    expect(lastOf(calendar.said)).toBe('Planning stays at Tuesday, January 5, 2027, 09:00 to 10:00')
    calendar.api()
    expect(calendar.runtime.focusId).toBe(partOf(calendar.api(), 'plan').key)

    key(calendar, 'plan', 'ArrowUp', shift)
    // Tab goes on to where it goes.
    expect(key(calendar, 'plan', 'Tab').prevented).toBe(false)
    expect(calendar.state.drag).toBeNull()

    key(calendar, 'plan', 'ArrowUp', shift)
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    expect(calendar.state.drag).toBeNull()
    // Once it is over, a press elsewhere is nothing to it.
    const count = calendar.said.length
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    expect(calendar.said.length).toBe(count)
    expect(changes).toEqual([])
  })

  it('makes an event end earlier or later with Shift and Page Up or Page Down', () => {
    const calendar = harness(options())
    key(calendar, 'call', 'PageDown', shift)
    expect(partOf(calendar.api(), 'call').to).toBe(645)
    key(calendar, 'call', 'PageUp')
    key(calendar, 'call', 'PageUp')
    // Not shorter than a step.
    expect(key(calendar, 'call', 'PageUp').prevented).toBe(true)
    expect([partOf(calendar.api(), 'call').from, partOf(calendar.api(), 'call').to]).toEqual([
      600, 615,
    ])
    key(calendar, 'call', 'Enter')
    // Written with an offset, it comes back with the offset of its zone.
    expect(changes).toEqual([
      {
        type: 'resize',
        event: events[1],
        start: '2027-01-05T10:00+05:00',
        end: '2027-01-05T10:15+05:00',
        allDay: false,
      },
    ])
  })

  it('moves an event on the days of a month by a day or a week, and the month follows', () => {
    const calendar = harness(options({ view: 'month' }))
    key(calendar, 'trip', 'ArrowDown', shift)
    key(calendar, 'trip', 'PageDown')
    key(calendar, 'trip', 'ArrowLeft')
    key(calendar, 'trip', 'Enter')
    expect(changes).toEqual([
      { type: 'move', event: events[2], start: '2027-01-12', end: '2027-01-14', allDay: true },
    ])
    expect(lastOf(calendar.said)).toBe(
      'Trip moved to Tuesday, January 12, 2027 to Thursday, January 14, 2027',
    )
    // An event with a time keeps it, and its length: its end is not moved alone on the days.
    expect(partOf(calendar.api(), 'plan').resizable).toBe(false)
    expect(key(calendar, 'plan', 'PageDown', shift).prevented).toBe(true)
    expect(calendar.state.drag).toBeNull()
    for (let step = 0; step < 4; step++) key(calendar, 'plan', 'ArrowDown', shift)
    expect(calendar.dates).toEqual(['2027-02-02'])
    key(calendar, 'plan', 'Enter')
    expect(lastOf(changes)).toMatchObject({
      start: '2027-02-02T09:00',
      end: '2027-02-02T10:00',
      allDay: false,
    })
    // The app did not take it: it is not drawn in this month, and the focus goes to the day.
    const home = document.createElement('button')
    home.id = 'c-day-2027-02-02'
    document.body.append(home)
    try {
      calendar.api().settle()
      expect(document.activeElement).toBe(home)
    } finally {
      home.remove()
    }
  })

  it('moves an event of the row of whole days by days, and follows the week', () => {
    const calendar = harness(options())
    expect(key(calendar, 'trip', 'ArrowUp', shift).prevented).toBe(true)
    expect(calendar.state.drag).toBeNull()
    // Five days on, it is all in the next week: the week follows it.
    for (let step = 0; step < 6; step++) key(calendar, 'trip', 'ArrowRight', shift)
    expect(calendar.dates).toEqual(['2027-01-11'])
    // Called off, the view comes back to where it stays.
    key(calendar, 'trip', 'Escape')
    expect(calendar.dates).toEqual(['2027-01-11', '2027-01-06'])
    // In a page that runs right to left, the arrows follow the eye.
    const rtl = document.createElement('div')
    rtl.style.direction = 'rtl'
    document.body.append(rtl)
    key(calendar, 'plan', 'ArrowRight', { shiftKey: true, currentTarget: rtl } as never)
    key(calendar, 'plan', 'Enter')
    rtl.remove()
    expect(lastOf(changes)).toMatchObject({ start: '2027-01-04T09:00' })
  })

  it('moves only what it may: an event the app keeps, or a disabled one, stays', () => {
    const calendar = harness(options())
    for (const value of ['fixed', 'off']) {
      expect(partOf(calendar.api(), value).movable).toBe(false)
      key(calendar, value, 'ArrowDown', shift)
      expect(calendar.state.drag).toBeNull()
    }
    const api = calendar.api()
    expect(props(api.getEventProps({ event: partOf(api, 'fixed') })).onPointerDown).toBeUndefined()
    // Its end is in the part of the next day: that part has the edge.
    const night = parts(api).filter((one) => one.event.value === 'night')
    expect(night.map((one) => [one.endsAfter, one.movable, one.resizable])).toEqual([
      [true, true, false],
      [false, true, true],
    ])
    const still = harness({ ...options(), onEventChange: undefined })
    expect(partOf(still.api(), 'plan').movable).toBe(false)
    key(still, 'plan', 'ArrowDown', shift)
    expect(still.state.drag).toBeNull()
    expect(still.api().instructions).not.toContain('Shift')
    expect(calendar.api().instructions).toContain('by 15 minutes or a day')
  })

  it('keeps an event at its new place while the app saves it, and puts it back if it fails', async () => {
    let answer: { yes: () => void; no: () => void } | undefined
    const calendar = harness(
      options({
        onEventChange: () =>
          new Promise<void>((yes, no) => {
            answer = { yes, no: () => no(new Error('no')) }
          }),
      }),
    )
    key(calendar, 'plan', 'ArrowDown', shift)
    key(calendar, 'plan', 'Enter')
    let api = calendar.api()
    let waiting = partOf(api, 'plan')
    expect([waiting.from, waiting.pending, waiting.movable]).toEqual([555, true, false])
    expect(props(api.getEventProps({ event: waiting }))['aria-busy']).toBe(true)
    key(calendar, 'plan', 'ArrowDown', shift)
    expect(calendar.state.drag).toBeNull()
    answer?.no()
    await Promise.resolve()
    await Promise.resolve()
    api = calendar.api()
    waiting = partOf(api, 'plan')
    expect([waiting.from, waiting.pending, waiting.movable]).toEqual([540, false, true])
    expect(lastOf(calendar.said)).toBe(
      'Planning could not be moved, and is back at Tuesday, January 5, 2027, 09:00 to 10:00',
    )
    key(calendar, 'plan', 'ArrowDown', shift)
    key(calendar, 'plan', 'Enter')
    answer?.yes()
    await Promise.resolve()
    await Promise.resolve()
    expect(calendar.state.pending.size).toBe(0)
    expect(lastOf(calendar.said)).toContain('moved to')
  })

  it('says that a move failed when the handler throws, and lets the error go on', () => {
    const calendar = harness(
      options({
        onEventChange: () => {
          throw new Error('broken')
        },
      }),
    )
    key(calendar, 'plan', 'ArrowDown', shift)
    expect(() => key(calendar, 'plan', 'Enter')).toThrow('broken')
    expect(lastOf(calendar.said)).toContain('could not be moved')
    expect(calendar.state.pending.size).toBe(0)
  })

  it('tells nothing when an event is put down where it was', () => {
    const calendar = harness(options())
    key(calendar, 'plan', 'ArrowDown', shift)
    key(calendar, 'plan', 'ArrowUp')
    key(calendar, 'plan', 'Enter')
    expect(changes).toEqual([])
    expect(lastOf(calendar.said)).toBe('Planning stays at Tuesday, January 5, 2027, 09:00 to 10:00')
  })

  it('writes the new times in the forms the app gave, in the zone of the event', () => {
    const date = new Date('2027-01-05T07:00:00Z')
    const moscow: CalendarEventData = {
      value: 'moscow',
      label: 'Moscow',
      start: '2027-01-05T08:00',
      end: '2027-01-05T09:00',
      timeZone: 'Europe/Moscow',
    }
    const calendar = harness(
      options({ events: [moscow, { value: 'date', label: 'Date', start: date, end: date }] }),
    )
    key(calendar, 'moscow', 'ArrowDown', shift)
    key(calendar, 'moscow', 'Enter')
    key(calendar, 'date', 'ArrowDown', shift)
    key(calendar, 'date', 'Enter')
    expect(changes.map(({ start, end }) => [start, end])).toEqual([
      ['2027-01-05T08:15', '2027-01-05T09:15'],
      ['2027-01-05T12:15+05:00', '2027-01-05T12:15+05:00'],
    ])
  })

  it('goes on through the night the clocks go back, and writes the hour passed twice exactly', () => {
    const night = harness(
      options({
        timeZone: 'America/New_York',
        date: '2027-11-07',
        view: 'day',
        events: [
          { value: 'a', label: 'A', start: '2027-11-07T00:30', end: '2027-11-07T01:15' },
          { value: 'b', label: 'B', start: '2027-11-07T01:00', end: '2027-11-07T06:30:00Z' },
        ],
      }),
    )
    for (let step = 0; step < 4; step++) key(night, 'a', 'ArrowDown', shift)
    key(night, 'a', 'Enter')
    // Its end is 01:15 after the clocks go back: without its offset it would be read as the first.
    expect(lastOf(changes)).toMatchObject({
      start: '2027-11-07T01:30',
      end: '2027-11-07T01:15-05:00',
    })
    // A later end on the clock is the earlier of two: the step goes on, it does not go back.
    key(night, 'b', 'PageDown', shift)
    key(night, 'b', 'Enter')
    expect(lastOf(changes)).toMatchObject({
      type: 'resize',
      start: '2027-11-07T01:00',
      end: '2027-11-07T01:45-05:00',
    })
    // A step back stays in the second pass too: fifteen minutes, not an hour and fifteen.
    key(night, 'b', 'PageUp', shift)
    key(night, 'b', 'Enter')
    expect(lastOf(changes)).toMatchObject({
      type: 'resize',
      start: '2027-11-07T01:00',
      end: '2027-11-07T01:15-05:00',
    })
  })

  it('puts an event down with Space, and does not open it as the key goes up', () => {
    const clicks: unknown[] = []
    const calendar = harness(options({ onEventClick: (event) => clicks.push(event.value) }))
    const click = () => {
      const api = calendar.api()
      props(api.getEventProps({ event: partOf(api, 'plan') })).onClick?.({})
    }
    key(calendar, 'plan', 'ArrowDown', shift)
    expect(key(calendar, 'plan', ' ').prevented).toBe(true)
    expect(changes).toHaveLength(1)
    const api = calendar.api()
    const up = { key: ' ', prevented: false, preventDefault: () => (up.prevented = true) }
    // The key goes up where the focus is then, in the grid: on the event, or on a day.
    props(api.getGridProps()).onKeyUp?.(up)
    expect(up.prevented).toBe(true)
    click()
    expect(clicks).toEqual(['plan'])
    // The click the Space makes, when the key up did not stop it, is passed over once.
    key(calendar, 'plan', 'ArrowDown', shift)
    key(calendar, 'plan', ' ')
    click()
    expect(clicks).toEqual(['plan'])
    click()
    expect(clicks).toEqual(['plan', 'plan'])
    // A held key does not put it down and open it again and again.
    key(calendar, 'plan', 'ArrowDown', shift)
    expect(key(calendar, 'plan', 'Enter', { repeat: true }).prevented).toBe(true)
    expect(calendar.state.drag).not.toBeNull()
    key(calendar, 'plan', 'Escape')
  })

  it('moves by the minutes of `snap`, and warns of one it cannot take', () => {
    const calendar = harness(options({ snap: 30 }))
    key(calendar, 'plan', 'ArrowDown', shift)
    expect(partOf(calendar.api(), 'plan').from).toBe(570)
    expect(calendar.api().instructions).toContain('by 30 minutes or a day')
    key(calendar, 'plan', 'Escape')
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const odd = harness(options({ snap: 0.5 }))
    key(odd, 'plan', 'ArrowDown', shift)
    expect(partOf(odd.api(), 'plan').from).toBe(555)
    expect(error.mock.calls.some(([text]) => String(text).includes('`snap`'))).toBe(true)
  })

  it('never hides what a drag moves in "+2 more"', () => {
    const many = ['a', 'b', 'c', 'd'].map(
      (value): CalendarEventData => ({ value, label: value, start: '2027-01-05' }),
    )
    // One place a day: a full day shows only its "+4 more", but not in place of the drag.
    const calendar = harness(options({ events: many, view: 'month', maxEvents: 1 }))
    expect(parts(calendar.api()).map((one) => one.event.value)).toEqual([])
    const first = day('2027-01-05')
    calendar.state.drag = {
      type: 'move',
      key: 'd',
      by: 'pointer',
      allDay: true,
      start: 0,
      end: 0,
      first,
      last: first,
    }
    const shown = parts(calendar.api())
    expect(shown.map((one) => [one.event.value, one.slot, one.dragging])).toEqual([['d', 0, true]])
  })

  it('says what it does in a status part, only for screen readers', () => {
    const api = harness(options()).api()
    const status = props(api.getStatusProps())
    expect([status.role, status['aria-live'], status['aria-atomic']]).toEqual([
      'status',
      'assertive',
      'true',
    ])
    expect(status.style).toBeTruthy()
    expect(api.announcement).toBe('')
  })

  it('finds the box nearest a point, and the minute at a height', () => {
    const boxes = [
      { left: 0, right: 100, top: 0, bottom: 100 },
      { left: 100, right: 200, top: 0, bottom: 100 },
    ]
    expect(calendarNearest(boxes, { x: 150, y: 50 })).toBe(1)
    expect(calendarNearest(boxes, { x: -40, y: 500 })).toBe(0)
    expect(calendarNearest(boxes, { x: 900, y: -20 })).toBe(1)
    expect(calendarNearest([], { x: 0, y: 0 })).toBe(-1)
    expect(calendarMinuteAt({ top: 100, height: 720 }, 460)).toBe(720)
    expect(calendarMinuteAt({ top: 100, height: 720 }, -50)).toBe(0)
    expect(calendarMinuteAt({ top: 100, height: 720 }, 9000)).toBe(1440)
    expect(calendarMinuteAt({ top: 0, height: 0 }, 50)).toBe(0)
  })

  describe('with the pointer', () => {
    const pointer = (type: string, x: number, y: number) => {
      const event = new MouseEvent(type, {
        clientX: x,
        clientY: y,
        bubbles: true,
        cancelable: true,
      })
      Object.assign(event, { pointerId: 1, pointerType: 'mouse' })
      return event
    }
    /** The grid of a week on the page: a column of a day is 100 wide, a minute is a pixel. */
    function page(api: CalendarApi, area: 'times' | 'days') {
      const grid = document.createElement('div')
      grid.setAttribute('data-shapeon', 'calendar-grid')
      const cells = (api.weeks[0]?.days ?? []).map((one, at) => {
        const cell = document.createElement('div')
        cell.setAttribute('data-shapeon', area === 'times' ? 'calendar-column' : 'calendar-day')
        cell.dataset.date = one.date
        const box = { left: at * 100, right: at * 100 + 100, top: 0, bottom: 1440 }
        cell.getBoundingClientRect = () =>
          ({ ...box, width: 100, height: 1440, x: box.left, y: 0 }) as DOMRect
        grid.append(cell)
        return cell
      })
      document.body.append(grid)
      return { grid, cells }
    }
    const down = (attrs: unknown, target: Element, currentTarget: Element, x: number, y: number) =>
      props(attrs).onPointerDown?.({
        button: 0,
        isPrimary: true,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: x,
        clientY: y,
        target,
        currentTarget,
        preventDefault() {},
      })
    afterEach(() => {
      // A test that failed midway leaves no drag to the next.
      dispatchEvent(pointer('pointercancel', 0, 0))
      document.body.innerHTML = ''
    })

    it('moves an event to the day and the time it is dragged to, by steps', async () => {
      const clicks: unknown[] = []
      const calendar = harness(options({ onEventClick: (event) => clicks.push(event.value) }))
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const button = document.createElement('button')
      cells[1]?.append(button)
      down(api.getEventProps({ event: partOf(api, 'plan') }), button, button, 150, 570)
      // Under a few pixels, it is still a click.
      dispatchEvent(pointer('pointermove', 152, 571))
      expect(calendar.state.drag).toBeNull()
      dispatchEvent(pointer('pointermove', 154, 571))
      expect(calendar.state.drag).toMatchObject({ type: 'move', by: 'pointer' })
      expect(partOf(calendar.api(), 'plan').from).toBe(540)
      // 40 minutes down is nearer three steps than two.
      dispatchEvent(pointer('pointermove', 260, 610))
      const moved = partOf(calendar.api(), 'plan')
      expect([moved.from, moved.dragging]).toEqual([585, true])
      expect(dayOf(calendar.api(), '2027-01-06').timed.map((one) => one.event.value)).toEqual([
        'plan',
      ])
      dispatchEvent(pointer('pointerup', 260, 610))
      expect(changes).toEqual([
        {
          type: 'move',
          event: events[0],
          start: '2027-01-06T09:45',
          end: '2027-01-06T10:45',
          allDay: false,
        },
      ])
      // The click that ends the drag does not open it; the next one does.
      const after = calendar.api()
      props(after.getEventProps({ event: partOf(after, 'plan') })).onClick?.({})
      expect(clicks).toEqual([])
      await new Promise((done) => setTimeout(done))
      props(after.getEventProps({ event: partOf(after, 'plan') })).onClick?.({})
      expect(clicks).toEqual(['plan'])
    })

    it('does not move an event from its delete button, which deletes it and opens nothing', () => {
      const clicks: unknown[] = []
      const deleted: unknown[] = []
      const calendar = harness(
        options({
          onEventClick: (event) => clicks.push(event.value),
          onEventDelete: ({ event }) => {
            deleted.push(event.value)
          },
        }),
      )
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const button = document.createElement('button')
      const cross = document.createElement('span')
      cross.setAttribute('data-shapeon', 'calendar-event-delete')
      button.append(cross)
      cells[1]?.append(button)
      const attrs = api.getEventProps({ event: partOf(api, 'plan') })
      down(attrs, cross, button, 150, 570)
      dispatchEvent(pointer('pointermove', 260, 610))
      expect(calendar.state.drag).toBeNull()
      dispatchEvent(pointer('pointerup', 260, 610))
      expect(changes).toEqual([])
      props(attrs).onClick?.({ target: cross })
      expect([deleted, clicks]).toEqual([['plan'], []])
      // Pressed past the button, it moves as before.
      down(attrs, button, button, 150, 570)
      dispatchEvent(pointer('pointermove', 260, 610))
      expect(calendar.state.drag).toMatchObject({ type: 'move', by: 'pointer' })
      dispatchEvent(pointer('pointerup', 260, 610))
    })

    it('leaves a drag to the pointer: other buttons, keys, and a drag whose end was lost', async () => {
      const clicks: unknown[] = []
      const calendar = harness(options({ onEventClick: (event) => clicks.push(event.value) }))
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const button = document.createElement('button')
      cells[1]?.append(button)
      const plan = () => calendar.api().getEventProps({ event: partOf(calendar.api(), 'plan') })
      down(plan(), button, button, 150, 570)
      dispatchEvent(pointer('pointermove', 150, 600))
      expect(calendar.state.drag).toMatchObject({ by: 'pointer' })
      // Another button, or keys, while the pointer holds it: the drag goes on as it was.
      props(plan()).onPointerDown?.({
        button: 2,
        isPrimary: true,
        clientX: 150,
        clientY: 600,
        target: button,
        currentTarget: button,
      })
      expect(key(calendar, 'plan', 'ArrowDown', shift).prevented).toBe(false)
      expect(calendar.state.drag).toMatchObject({
        by: 'pointer',
        start: Date.parse('2027-01-05T09:30:00+05:00'),
      })
      dispatchEvent(pointer('pointerup', 150, 600))
      expect(changes).toHaveLength(1)
      props(plan()).onClick?.({})
      expect(clicks).toEqual([])
      await new Promise((done) => setTimeout(done))

      // The end of a drag never came: the next press calls it off, and its loop stops.
      const stopped = vi.spyOn(globalThis, 'cancelAnimationFrame')
      try {
        down(plan(), button, button, 150, 570)
        dispatchEvent(pointer('pointermove', 150, 640))
        expect(calendar.state.drag).not.toBeNull()
        down(plan(), button, button, 150, 570)
        expect(stopped).toHaveBeenCalled()
        expect(calendar.state.drag).toBeNull()
        expect(lastOf(calendar.said)).toContain('stays at')
        dispatchEvent(pointer('pointerup', 150, 570))
        expect(changes).toHaveLength(1)
      } finally {
        stopped.mockRestore()
      }
    })

    it('lets the next click through when the app throws at the drop', async () => {
      const clicks: unknown[] = []
      const calendar = harness(
        options({
          onEventClick: (event) => clicks.push(event.value),
          onEventChange: () => {
            throw new Error('no')
          },
        }),
      )
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const button = document.createElement('button')
      cells[1]?.append(button)
      down(api.getEventProps({ event: partOf(api, 'plan') }), button, button, 150, 570)
      dispatchEvent(pointer('pointermove', 150, 640))
      const thrown: unknown[] = []
      const caught = (event: ErrorEvent) => {
        thrown.push(event.error)
        event.preventDefault()
      }
      addEventListener('error', caught)
      try {
        dispatchEvent(pointer('pointerup', 150, 640))
      } finally {
        removeEventListener('error', caught)
      }
      expect(thrown).toHaveLength(1)
      // The pointer went up off the event: no click came, and the next one opens it.
      await new Promise((done) => setTimeout(done))
      const after = calendar.api()
      props(after.getEventProps({ event: partOf(after, 'plan') })).onClick?.({})
      expect(clicks).toEqual(['plan'])
    })

    it('makes an event end later by its edge, and calls a drag off with Escape', () => {
      const calendar = harness(options())
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const button = document.createElement('button')
      const edge = document.createElement('span')
      edge.setAttribute('data-shapeon', 'calendar-event-resize')
      button.append(edge)
      cells[1]?.append(button)
      const plan = partOf(api, 'plan')
      expect(plan.resizable).toBe(true)
      expect(props(api.getEventResizeProps({ event: plan }))['aria-hidden']).toBe(true)
      down(api.getEventProps({ event: plan }), edge, button, 150, 600)
      dispatchEvent(pointer('pointermove', 150, 662))
      expect([partOf(calendar.api(), 'plan').from, partOf(calendar.api(), 'plan').to]).toEqual([
        540, 660,
      ])
      dispatchEvent(pointer('pointerup', 150, 662))
      expect(lastOf(changes)).toMatchObject({
        type: 'resize',
        start: '2027-01-05T09:00',
        end: '2027-01-05T11:00',
      })

      const again = calendar.api()
      down(again.getEventProps({ event: partOf(again, 'plan') }), button, button, 150, 570)
      dispatchEvent(pointer('pointermove', 150, 700))
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
      expect(calendar.state.drag).toBeNull()
      expect(changes).toHaveLength(1)
      expect(lastOf(calendar.said)).toContain('stays at')
    })

    /** Draws the dialog of a new event with its field, as the adapter would; gives the field. */
    const dialog = (calendar: ReturnType<typeof harness>) => {
      const api = calendar.api()
      const form = document.createElement('form')
      const field = document.createElement('input')
      field.id = String(props(api.getNewEventInputProps()).id)
      field.setAttribute('data-shapeon', 'calendar-new-event-input')
      form.append(field)
      document.body.append(form)
      api.settle()
      return { form, field }
    }
    /** Sends the form of the dialog with a name; true when the page went nowhere. */
    const send = (calendar: ReturnType<typeof harness>, form: HTMLFormElement, name: string) => {
      const field = form.querySelector('input') as HTMLInputElement
      field.value = name
      let prevented = false
      props(calendar.api().getNewEventFormProps()).onSubmit?.({
        currentTarget: form,
        defaultPrevented: false,
        preventDefault() {
          prevented = true
        },
      })
      return prevented
    }
    /** Makes the times of a new event on Tuesday from 10:00 to 11:45, and opens its dialog. */
    const make = (calendar: ReturnType<typeof harness>) => {
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const column = cells[1] as HTMLElement
      down(api.getColumnProps({ day: dayOf(api, '2027-01-05') }), column, column, 150, 612)
      dispatchEvent(pointer('pointermove', 150, 700))
      dispatchEvent(pointer('pointerup', 150, 700))
      return dialog(calendar)
    }

    it('makes the times of a new event by a drag over empty times, either way', () => {
      const calendar = harness(options())
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const column = cells[1] as HTMLElement
      const day = dayOf(api, '2027-01-05')
      // Pressed at 10:12: the new event starts at the step it is in, 10:00.
      down(api.getColumnProps({ day }), column, column, 150, 612)
      dispatchEvent(pointer('pointermove', 150, 700))
      const draft = partOf(calendar.api(), '')
      expect([draft.draft, draft.from, draft.to, draft.label]).toEqual([
        true,
        600,
        705,
        'New event, 10:00 to 11:45',
      ])
      const drawn = props(calendar.api().getEventProps({ event: draft }))
      expect([drawn['aria-hidden'], drawn.disabled, drawn.onClick]).toEqual([true, true, undefined])
      dispatchEvent(pointer('pointerup', 150, 700))
      const { form } = dialog(calendar)
      send(calendar, form, 'Plan')
      down(calendar.api().getColumnProps({ day }), column, column, 150, 605)
      dispatchEvent(pointer('pointermove', 150, 500))
      dispatchEvent(pointer('pointerup', 150, 500))
      send(calendar, dialog(calendar).form, 'Early')
      expect(created).toEqual([
        {
          start: '2027-01-05T10:00',
          end: '2027-01-05T11:45',
          allDay: false,
          timeZone: 'Asia/Tashkent',
          label: 'Plan',
        },
        {
          start: '2027-01-05T08:15',
          end: '2027-01-05T10:15',
          allDay: false,
          timeZone: 'Asia/Tashkent',
          label: 'Early',
        },
      ])
      // A press on an event in it is the event's.
      const button = document.createElement('button')
      column.append(button)
      down(calendar.api().getColumnProps({ day }), button, column, 150, 605)
      dispatchEvent(pointer('pointermove', 150, 700))
      expect(calendar.state.drag).toBeNull()
      dispatchEvent(pointer('pointerup', 150, 700))
    })

    it('makes the days of a new event by a drag across empty days', () => {
      const calendar = harness(options())
      const api = calendar.api()
      const { cells } = page(api, 'days')
      const cell = cells[3] as HTMLElement
      down(api.getDayProps({ day: dayOf(api, '2027-01-07') }), cell, cell, 350, 20)
      dispatchEvent(pointer('pointermove', 150, 20))
      dispatchEvent(pointer('pointerup', 150, 20))
      expect(calendar.api().newEvent?.when).toBe(
        'Tuesday, January 5, 2027 to Thursday, January 7, 2027',
      )
      send(calendar, dialog(calendar).form, 'Trip')
      expect(created).toEqual([
        {
          start: '2027-01-05',
          end: '2027-01-07',
          allDay: true,
          timeZone: 'Asia/Tashkent',
          label: 'Trip',
        },
      ])
      // No drag makes anything without a handler.
      const none = harness({ ...options(), onEventCreate: undefined }).api()
      expect(props(none.getDayProps({ day: dayOf(none, '2027-01-07') })).onPointerDown).toBe(
        undefined,
      )
    })

    describe('the name of a new event', () => {
      it('is asked in a dialog over the calendar, which waits, before the app gets the event', () => {
        const calendar = harness(options())
        const { field } = make(calendar)
        const api = calendar.api()
        expect(created).toEqual([])
        expect(calendar.state.creating).toMatchObject({ allDay: false, waiting: false })
        expect(api.newEvent).toEqual({
          title: 'New event',
          when: 'Tuesday, January 5, 2027, 10:00 to 11:45',
          name: 'Name',
          submit: 'Add',
          cancel: 'Cancel',
          waiting: false,
        })
        // The new event stays drawn where it goes.
        expect(partOf(api, '').label).toBe('New event, 10:00 to 11:45')
        // The field has the focus; the rest of the calendar takes no clicks and no focus.
        expect(document.activeElement).toBe(field)
        expect(props(api.getRootProps())['data-new-event']).toBe('')
        expect(props(api.getHeaderProps()).inert).toBe(true)
        expect(props(api.getGridProps()).inert).toBe(true)
        const day = dayOf(api, '2027-01-05')
        expect(props(api.getColumnProps({ day })).onPointerDown).toBeUndefined()
        expect(props(api.getDayProps({ day })).onPointerDown).toBeUndefined()
        expect(props(api.getNewEventProps())).toMatchObject({
          id: 'c-new-event',
          role: 'dialog',
          'aria-labelledby': 'c-new-event-title',
          'aria-describedby': 'c-new-event-when',
        })
        expect(props(api.getNewEventTitleProps()).id).toBe('c-new-event-title')
        expect(props(api.getNewEventWhenProps()).id).toBe('c-new-event-when')
        expect(props(api.getNewEventInputProps())).toMatchObject({
          id: 'c-new-event-input',
          'aria-label': 'Name',
          autoComplete: 'off',
          readOnly: false,
        })
        expect(props(api.getNewEventSubmitProps())).toMatchObject({ type: 'submit' })
        expect(props(api.getNewEventSubmitProps())['aria-disabled']).toBeUndefined()
        expect(props(api.getNewEventCancelProps()).type).toBe('button')
      })

      it('gives the app the name without the spaces around it, then closes', () => {
        const calendar = harness(options())
        const { form } = make(calendar)
        expect(send(calendar, form, '  Standup  ')).toBe(true)
        expect(created).toEqual([
          {
            start: '2027-01-05T10:00',
            end: '2027-01-05T11:45',
            allDay: false,
            timeZone: 'Asia/Tashkent',
            label: 'Standup',
          },
        ])
        const api = calendar.api()
        expect(calendar.state.creating).toBeNull()
        expect(api.newEvent).toBeNull()
        expect(parts(api).some((one) => one.draft)).toBe(false)
        expect(props(api.getGridProps()).inert).toBeUndefined()
        expect(lastOf(calendar.said)).toBe(
          'Added Standup: Tuesday, January 5, 2027, 10:00 to 11:45.',
        )
        // The keys go back to its day.
        expect(calendar.state.focused).toBe('2027-01-05')
        expect(calendar.runtime.focusId).toBe('c-day-2027-01-05')
      })

      it('sends nothing for an empty name, or spaces alone: the field keeps the focus', () => {
        const calendar = harness(options())
        const { form, field } = make(calendar)
        field.blur()
        send(calendar, form, '')
        expect(document.activeElement).toBe(field)
        send(calendar, form, ' \t ')
        // Nor marks that are not drawn: a zero-width space, a direction mark, a word joiner.
        send(calendar, form, '\u200b \u200e\u2060')
        expect(created).toEqual([])
        expect(calendar.api().newEvent).not.toBeNull()
      })

      it('is closed by Escape or Cancel, with nothing made', () => {
        const calendar = harness(options())
        make(calendar)
        // Escape that ends the typing of a word, or that the app took, is not the dialog's.
        press(calendar.api().getNewEventProps(), 'Escape', { isComposing: true })
        // Safari's, after the word is done, is not composing, but has code 229.
        press(calendar.api().getNewEventProps(), 'Escape', { keyCode: 229 })
        press(calendar.api().getNewEventProps(), 'Escape', { defaultPrevented: true })
        press(calendar.api().getNewEventProps(), 'Enter')
        expect(calendar.api().newEvent).not.toBeNull()
        const closed = press(calendar.api().getNewEventProps(), 'Escape')
        expect(closed.prevented).toBe(true)
        expect(calendar.api().newEvent).toBeNull()
        expect(calendar.runtime.focusId).toBe('c-day-2027-01-05')
        make(calendar)
        props(calendar.api().getNewEventCancelProps()).onClick?.({ defaultPrevented: true })
        expect(calendar.api().newEvent).not.toBeNull()
        props(calendar.api().getNewEventCancelProps()).onClick?.({ defaultPrevented: false })
        expect(calendar.api().newEvent).toBeNull()
        expect(created).toEqual([])
        expect(calendar.said).toEqual([])
      })

      it('goes nowhere when the app stopped the form itself', () => {
        const calendar = harness(options())
        const { form, field } = make(calendar)
        field.value = 'Plan'
        let prevented = false
        props(calendar.api().getNewEventFormProps()).onSubmit?.({
          currentTarget: form,
          defaultPrevented: true,
          preventDefault() {
            prevented = true
          },
        })
        expect(prevented).toBe(true)
        expect(created).toEqual([])
      })

      it('waits for a promise: the name stays, read-only, and a second press adds nothing', async () => {
        let settle: (ok: boolean) => void = () => {}
        const calendar = harness(
          options({
            onEventCreate: (made) => {
              created.push(made)
              return new Promise<void>((resolve, reject) => {
                settle = (ok) => (ok ? resolve() : reject(new Error('no')))
              })
            },
          }),
        )
        const { form } = make(calendar)
        send(calendar, form, 'Call')
        const api = calendar.api()
        expect(api.newEvent?.waiting).toBe(true)
        expect(props(api.getNewEventProps())['data-pending']).toBe('')
        expect(props(api.getNewEventInputProps()).readOnly).toBe(true)
        expect(props(api.getNewEventSubmitProps())['aria-disabled']).toBe('true')
        send(calendar, form, 'Call')
        expect(created).toHaveLength(1)
        // Turned down: the dialog stays open with the name, and can be sent again.
        settle(false)
        await Promise.resolve()
        await Promise.resolve()
        expect(calendar.api().newEvent?.waiting).toBe(false)
        expect(lastOf(calendar.said)).toBe('Call was not added. Its name is still in the field.')
        send(calendar, form, 'Call')
        expect(created).toHaveLength(2)
        settle(true)
        await Promise.resolve()
        await Promise.resolve()
        expect(calendar.api().newEvent).toBeNull()
        expect(lastOf(calendar.said)).toBe('Added Call: Tuesday, January 5, 2027, 10:00 to 11:45.')
      })

      it('leaves a dialog closed, or opened again, alone when an answer comes after', async () => {
        const answers: ((ok: boolean) => void)[] = []
        const calendar = harness(
          options({
            onEventCreate: (made) => {
              created.push(made)
              return new Promise<void>((resolve, reject) => {
                answers.push((ok) => (ok ? resolve() : reject(new Error('no'))))
              })
            },
          }),
        )
        send(calendar, make(calendar).form, 'One')
        props(calendar.api().getNewEventCancelProps()).onClick?.({ defaultPrevented: false })
        expect(calendar.api().newEvent).toBeNull()
        answers[0]?.(false)
        await Promise.resolve()
        await Promise.resolve()
        expect(lastOf(calendar.said)).toBe('One was not added.')
        expect(calendar.api().newEvent).toBeNull()
        send(calendar, make(calendar).form, 'Two')
        props(calendar.api().getNewEventCancelProps()).onClick?.({ defaultPrevented: false })
        make(calendar)
        answers[1]?.(true)
        await Promise.resolve()
        await Promise.resolve()
        expect(lastOf(calendar.said)).toBe('Added Two: Tuesday, January 5, 2027, 10:00 to 11:45.')
        // The dialog opened meanwhile is still asking.
        expect(calendar.api().newEvent?.waiting).toBe(false)
      })

      it('sends once: a dialog closed and not drawn again yet, or sent again by the app, adds nothing', () => {
        let again: () => void = () => {}
        const calendar = harness(
          options({
            onEventCreate: (made) => {
              created.push(made)
              again()
            },
          }),
        )
        const { form } = make(calendar)
        // The app's handler sends the form again before it returns.
        again = () => send(calendar, form, 'Twice')
        const open = calendar.state.creating
        send(calendar, form, 'Once')
        again = () => {}
        expect(created).toMatchObject([{ label: 'Once' }])
        // The form is still on the page until the adapter draws again, its state not yet changed:
        // a press on it adds nothing.
        calendar.state.creating = open
        send(calendar, form, 'Stale')
        expect(created).toHaveLength(1)
      })

      it('keeps the dialog and its name when the app throws, and throws on', () => {
        const calendar = harness(
          options({
            onEventCreate: () => {
              throw new Error('app')
            },
          }),
        )
        const { form } = make(calendar)
        expect(() => send(calendar, form, 'Lunch')).toThrow('app')
        expect(calendar.api().newEvent).not.toBeNull()
        expect(lastOf(calendar.said)).toBe('Lunch was not added. Its name is still in the field.')
      })

      it('is not drawn, and sends nothing, once the handler is gone', () => {
        const calendar = harness(options())
        const { form } = make(calendar)
        calendar.state.options = { ...calendar.state.options, onEventCreate: undefined }
        const api = calendar.api()
        expect(api.newEvent).toBeNull()
        expect(parts(api).some((one) => one.draft)).toBe(false)
        expect(props(api.getGridProps()).inert).toBeUndefined()
        send(calendar, form, 'Gone')
        expect(created).toEqual([])
      })

      it('makes nothing when a drag is called off', () => {
        const calendar = harness(options())
        const api = calendar.api()
        const { cells } = page(api, 'times')
        const column = cells[1] as HTMLElement
        down(api.getColumnProps({ day: dayOf(api, '2027-01-05') }), column, column, 150, 612)
        dispatchEvent(pointer('pointermove', 150, 700))
        dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
        expect(calendar.state.drag).toBeNull()
        expect(calendar.state.creating).toBeNull()
      })

      it('speaks the language of the texts', () => {
        const calendar = harness(options(), uz)
        const { form } = make(calendar)
        expect(calendar.api().newEvent).toMatchObject({
          title: 'Yangi tadbir',
          name: 'Nomi',
          submit: 'Qo‘shish',
          cancel: 'Bekor qilish',
        })
        send(calendar, form, 'Reja')
        expect(lastOf(calendar.said)).toMatch(/^Reja qo‘shildi: /)
      })
    })

    it('stops following when the calendar leaves the page', () => {
      const calendar = harness(options())
      const api = calendar.api()
      const { cells } = page(api, 'times')
      const button = document.createElement('button')
      cells[1]?.append(button)
      down(api.getEventProps({ event: partOf(api, 'plan') }), button, button, 150, 570)
      dispatchEvent(pointer('pointermove', 150, 640))
      stopCalendar(calendar.runtime)
      dispatchEvent(pointer('pointerup', 150, 640))
      expect(changes).toEqual([])
      key(calendar, 'trip', 'ArrowRight', shift)
      stopCalendar(calendar.runtime)
      const count = calendar.said.length
      document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
      expect(calendar.said.length).toBe(count)
    })
  })
})

describe('events that repeat', () => {
  const standup: CalendarEventData = {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE',
  }
  const options: CalendarOptions = {
    events: [standup],
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
  }
  const datesOf = (api: CalendarApi, value = 'standup') =>
    api.weeks.flatMap((week) =>
      week.days
        .filter((one) => one.events.some((event) => event.event.value === value))
        .map((one) => one.date),
    )

  it('comes on each of its days, each time with a key of its own, said to repeat', () => {
    const api = harness({ ...options, onEventChange: () => {} }).api()
    // The month's weeks run from December 28 to January 31.
    expect(datesOf(api)).toEqual([
      '2027-01-04',
      '2027-01-06',
      '2027-01-11',
      '2027-01-13',
      '2027-01-18',
      '2027-01-20',
      '2027-01-25',
      '2027-01-27',
    ])
    const views = api.weeks.flatMap((week) => week.days.flatMap((one) => one.events))
    expect(new Set(views.map((one) => one.key)).size).toBe(views.length)
    const first = views[0] as CalendarEventView
    expect(first.label).toBe('Standup, 10:00 to 10:15, repeats')
    expect(first.occurrence).toEqual({
      start: '2027-01-04T10:00',
      end: '2027-01-04T10:15',
      allDay: false,
    })
    // Each time is moved on its own.
    expect(first.movable).toBe(true)
    const attrs = props(api.getEventProps({ event: first }))
    expect(attrs['data-repeat']).toBe('')
    expect(typeof attrs.onPointerDown).toBe('function')
    const once = harness({ ...options, events: [{ ...standup, repeat: undefined }] }).api()
    expect(datesOf(once)).toEqual(['2027-01-04'])
    expect(
      props(once.getEventProps({ event: once.weeks[1]?.days[0]?.events[0] as never }))[
        'data-repeat'
      ],
    ).toBeUndefined()
  })

  it('tells a click with the time that was clicked, in the forms the app wrote', () => {
    const onEventClick = vi.fn()
    const moment = {
      ...standup,
      value: 'moment',
      start: '2027-01-04T05:00:00Z',
      end: '2027-01-04T05:15:00Z',
    }
    const lone = { value: 'lone', label: 'Lone', start: '2027-01-07T09:00' }
    const api = harness({ ...options, events: [standup, moment, lone], onEventClick }).api()
    const wednesday = dayOf(api, '2027-01-13').events
    for (const one of wednesday) props(api.getEventProps({ event: one })).onClick?.({})
    for (const one of dayOf(api, '2027-01-07').events)
      props(api.getEventProps({ event: one })).onClick?.({})
    expect(onEventClick.mock.calls).toEqual([
      [standup, { start: '2027-01-13T10:00', end: '2027-01-13T10:15', allDay: false }],
      [moment, { start: '2027-01-13T10:00+05:00', end: '2027-01-13T10:15+05:00', allDay: false }],
      // An event that does not repeat is told alone, as before.
      [lone],
    ])
  })

  it('leaves out the times it is told to leave out: its own exceptions and the EXDATE lines', () => {
    const api = harness({
      ...options,
      events: [
        {
          ...standup,
          repeat: [
            'RRULE:FREQ=WEEKLY;BYDAY=MO,WE',
            'EXDATE;TZID=Asia/Tashkent:20270111T100000',
            'EXDATE:20270120T050000Z',
          ],
          except: ['2027-01-25T10:00', '2027-01-27', new Date('2027-01-18T05:00:00Z'), 'nonsense'],
        },
      ],
    }).api()
    expect(datesOf(api)).toEqual(['2027-01-04', '2027-01-06', '2027-01-13'])
    // A thousand exceptions are read, no more.
    const many = harness({
      ...options,
      events: [
        { ...standup, except: [...Array(1000).fill('2027-01-05T10:00'), '2027-01-04T10:00'] },
      ],
    }).api()
    expect(datesOf(many)[0]).toBe('2027-01-04')
  })

  it('ends by its count or its last day, and an event of whole days repeats as a bar', () => {
    const counted = harness({
      ...options,
      events: [{ ...standup, repeat: 'FREQ=DAILY;COUNT=3' }],
    }).api()
    expect(datesOf(counted)).toEqual(['2027-01-04', '2027-01-05', '2027-01-06'])
    const until = harness({
      ...options,
      events: [{ ...standup, repeat: 'FREQ=DAILY;UNTIL=20270106T050000Z' }],
    }).api()
    // It may start until 10:00 in Tashkent on the 6th: that one is the last.
    expect(datesOf(until)).toEqual(['2027-01-04', '2027-01-05', '2027-01-06'])
    const early = harness({
      ...options,
      events: [{ ...standup, repeat: 'FREQ=DAILY;UNTIL=20270106T045959Z' }],
    }).api()
    expect(datesOf(early)).toEqual(['2027-01-04', '2027-01-05'])
    const trip = harness({
      ...options,
      events: [
        {
          value: 'trip',
          label: 'Trip',
          start: '2027-01-01',
          end: '2027-01-02',
          repeat: 'FREQ=WEEKLY;COUNT=3',
        },
      ],
    }).api()
    const bars = trip.weeks.flatMap((week) => week.days.flatMap((one) => one.events))
    expect(bars.map((one) => [one.occurrence?.start, one.occurrence?.end, one.span])).toEqual([
      ['2027-01-01', '2027-01-02', 2],
      ['2027-01-08', '2027-01-09', 2],
      ['2027-01-15', '2027-01-16', 2],
    ])
    // A day left out is still counted: the count does not reach a fourth week.
    const left = harness({
      ...options,
      events: [
        {
          value: 'trip',
          label: 'Trip',
          start: '2027-01-01',
          end: '2027-01-02',
          repeat: 'FREQ=WEEKLY;COUNT=3',
          except: ['2027-01-08'],
        },
      ],
    }).api()
    expect(
      left.weeks.flatMap((week) =>
        week.days.flatMap((one) => one.events.map((bar) => bar.occurrence?.start)),
      ),
    ).toEqual(['2027-01-01', '2027-01-15'])
  })

  it('keeps the wall time of its zone when the clocks change, wherever it is seen from', () => {
    const daily: CalendarEventData = {
      value: 'daily',
      label: 'Daily',
      start: '2027-03-12T09:00',
      end: '2027-03-12T09:30',
      timeZone: 'America/New_York',
      repeat: 'FREQ=DAILY;COUNT=4',
    }
    // New York moves its clocks on March 14, 2027: 9:00 there is then an hour earlier in UTC.
    const there = harness({
      events: [daily],
      date: '2027-03-12',
      timeZone: 'America/New_York',
      view: 'week',
      startOfWeek: 1,
      hourCycle: 24,
    }).api()
    const times = (api: CalendarApi) =>
      api.weeks.flatMap((week) =>
        week.days.flatMap((one) => one.timed.map((event) => `${one.date} ${event.time}`)),
      )
    expect(times(there)).toEqual([
      '2027-03-12 09:00 to 09:30',
      '2027-03-13 09:00 to 09:30',
      '2027-03-14 09:00 to 09:30',
    ])
    const here = harness({
      events: [daily],
      date: '2027-03-12',
      timeZone: 'Asia/Tashkent',
      view: 'week',
      startOfWeek: 1,
      hourCycle: 24,
    }).api()
    expect(times(here)).toEqual([
      '2027-03-12 19:00 to 19:30',
      '2027-03-13 19:00 to 19:30',
      '2027-03-14 18:00 to 18:30',
    ])
  })

  it('reaches across the zones furthest apart, two days off, at both ends of the days asked for', () => {
    // 00:30 of January 12 in Kiritimati (UTC+14) is 23:30 of January 10 in Pago Pago (UTC-11).
    const east: CalendarEventData = {
      value: 'east',
      label: 'East',
      start: '2027-01-03T00:30',
      end: '2027-01-03T01:00',
      timeZone: 'Pacific/Kiritimati',
      repeat: 'FREQ=DAILY',
    }
    const tenth = day('2027-01-10')
    expect(
      calendarPlaced([east], 'Pacific/Pago_Pago', tenth, tenth).map((one) => one.start),
    ).toEqual([at('2027-01-11T10:30:00Z')])
    // And 23:30 of January 8 in Pago Pago is 00:30 of January 10 in Kiritimati: no end, no span.
    const west: CalendarEventData = {
      value: 'west',
      label: 'West',
      start: '2027-01-01T23:30',
      timeZone: 'Pacific/Pago_Pago',
      repeat: 'FREQ=DAILY',
    }
    expect(
      calendarPlaced([west], 'Pacific/Kiritimati', tenth, tenth).map((one) => one.start),
    ).toEqual([at('2027-01-09T10:30:00Z')])
  })

  it("warns of a time zone it does not know, and uses the event's own", () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const api = harness({
      ...options,
      events: [
        {
          ...standup,
          value: 'nowhere',
          repeat: ['RRULE:FREQ=WEEKLY;BYDAY=MO', 'EXDATE;TZID=Nowhere/Land:20270111T100000'],
        },
      ],
    }).api()
    expect(datesOf(api, 'nowhere')).toEqual(['2027-01-04', '2027-01-18', '2027-01-25'])
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        'the event "nowhere" repeats with a time zone it does not know, "Nowhere/Land": its own is used',
      ),
    )
  })

  it('counts each time in a year, and a rule that cannot be read shows the event once', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const year = harness({
      ...options,
      view: 'year',
      events: [{ ...standup, repeat: 'FREQ=MONTHLY;BYDAY=1MO' }],
    }).api()
    const counts = year.months.flatMap((month) =>
      month.weeks.flatMap((week) =>
        week.days.filter((one) => !one.outside && one.count > 0).map((one) => one.date),
      ),
    )
    expect(counts).toEqual([
      '2027-01-04',
      '2027-02-01',
      '2027-03-01',
      '2027-04-05',
      '2027-05-03',
      '2027-06-07',
      '2027-07-05',
      '2027-08-02',
      '2027-09-06',
      '2027-10-04',
      '2027-11-01',
      '2027-12-06',
    ])
    const wrong = harness({
      ...options,
      events: [{ ...standup, value: 'wrong', repeat: 'FREQ=HOURLY' }],
    }).api()
    expect(datesOf(wrong, 'wrong')).toEqual(['2027-01-04'])
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        'the event "wrong" repeats by a rule that cannot be read: FREQ=HOURLY is not supported',
      ),
    )
  })

  it('works its times out again for other days, and when the same event gets another rule', () => {
    const event: CalendarEventData = { ...standup, repeat: 'FREQ=WEEKLY;BYDAY=MO' }
    const starts = (from: string, to: string) =>
      calendarPlaced([event], 'Asia/Tashkent', day(from), day(to)).map((one) => [
        one.first,
        one.key,
      ])
    const january = starts('2027-01-01', '2027-01-31')
    expect(january.map(([first]) => first)).toEqual(
      ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'].map(day),
    )
    // The same days again give the same keys; other days give their own times.
    expect(starts('2027-01-01', '2027-01-31')).toEqual(january)
    expect(starts('2027-02-01', '2027-02-14').map(([first]) => first)).toEqual(
      ['2027-02-01', '2027-02-08'].map(day),
    )
    event.repeat = 'FREQ=WEEKLY;BYDAY=TU;COUNT=2'
    expect(starts('2027-01-01', '2027-01-31').map(([first]) => first)).toEqual(
      ['2027-01-04', '2027-01-05'].map(day),
    )
    event.except = ['2027-01-05T10:00']
    expect(starts('2027-01-01', '2027-01-31').map(([first]) => first)).toEqual([day('2027-01-04')])
  })

  it('draws a thousand times of one event at most, and soon, whatever it is given', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    // Ten years long, every day, from the first year the engine knows, and a count it never reaches.
    const events: CalendarEventData[] = [
      {
        value: 'long',
        label: 'Long',
        start: '2020-01-01',
        end: '2029-12-31',
        repeat: 'FREQ=DAILY',
      },
      {
        value: 'rare',
        label: 'Rare',
        start: '1000-01-02',
        repeat: 'FREQ=DAILY;COUNT=50;BYMONTH=2;BYMONTHDAY=30',
      },
      ...Array.from({ length: 200 }, (_, at) => ({
        value: `d${at}`,
        label: 'Daily',
        start: '1000-01-01T10:00',
        repeat: 'FREQ=DAILY',
      })),
    ]
    const started = performance.now()
    const api = harness({ ...options, view: 'year', events }).api()
    const placed = calendarPlaced(events, 'Asia/Tashkent', day('2027-01-01'), day('2027-12-31'))
    const long = placed.filter((one) => one.event.value === 'long')
    expect(long).toHaveLength(1000)
    // The first thousand cover every day shown: each lasts longer than the days shown.
    expect(
      long.some((one) => one.first <= day('2027-12-31') && one.last >= day('2027-12-31')),
    ).toBe(true)
    expect(placed.filter((one) => one.event.value === 'rare')).toHaveLength(0)
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('the event "rare" repeats 50 times by its rule, and only 1 of them'),
    )
    expect(placed.filter((one) => one.event.value === 'd0')).toHaveLength(365)
    expect(api.months).toHaveLength(12)
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('the event "long" repeats more than 1000 times'),
    )
    expect(performance.now() - started).toBeLessThan(10_000)
    // A thousand shown, and more only in the days around: no warning.
    error.mockClear()
    const even: CalendarEventData = {
      value: 'even',
      label: 'Even',
      start: '2020-01-01',
      end: '2021-09-27',
      repeat: 'FREQ=DAILY',
    }
    const shown = calendarPlaced([even], 'Asia/Tashkent', day('2027-01-01'), day('2027-12-31'))
    expect(shown).toHaveLength(1000)
    expect(lastOf(shown)?.first).toBe(day('2027-12-31'))
    expect(error).not.toHaveBeenCalled()
  })
})

describe('moving a time of an event that repeats', () => {
  const standup: CalendarEventData = {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
  }
  const changes: CalendarEventChange[] = []
  const options = (extra: Partial<CalendarOptions> = {}): CalendarOptions => ({
    events: [standup],
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
    onEventChange: (change) => {
      changes.push(change)
    },
    ...extra,
  })
  beforeEach(() => {
    changes.splice(0)
  })
  const timeOn = (api: CalendarApi, date: string, value = 'standup') => {
    const found = dayOf(api, date).timed.find((one) => one.event.value === value)
    if (!found) throw new Error(`no ${value} on ${date}`)
    return found
  }
  const key = (
    calendar: ReturnType<typeof harness>,
    date: string,
    name: string,
    extra: Partial<KeyboardEvent> = {},
  ) => {
    const api = calendar.api()
    return press(api.getEventProps({ event: timeOn(api, date) }), name, extra)
  }
  const shift = { shiftKey: true }
  const choose = (calendar: ReturnType<typeof harness>, scope: 'this' | 'following' | 'all') =>
    props(calendar.api().getQuestionChoiceProps({ scope })).onClick?.({})

  it('asks which times to change, with the time where it went meanwhile, and the rest waiting', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-06', 'ArrowDown', shift)
    expect(calendar.state.drag).toMatchObject({ key: `standup\u0000${at('2027-01-06T05:00:00Z')}` })
    key(calendar, '2027-01-06', 'Enter')
    expect(calendar.state.drag).toBeNull()
    expect(changes).toEqual([])
    expect(calendar.state.question).toMatchObject({
      type: 'move',
      by: 'keyboard',
      scopes: ['this', 'following', 'all'],
    })
    const api = calendar.api()
    expect(api.question).toEqual({
      title: 'Standup repeats: which times to change?',
      choices: [
        { scope: 'this', label: 'This event' },
        { scope: 'following', label: 'This and following events' },
        { scope: 'all', label: 'All events' },
      ],
      cancel: 'Cancel',
    })
    const moved = timeOn(api, '2027-01-06')
    expect([moved.from, moved.pending, moved.movable]).toEqual([615, true, false])
    // Nothing else moves, and the rest of the calendar waits.
    expect(timeOn(api, '2027-01-04').movable).toBe(false)
    expect(props(api.getRootProps())['data-question']).toBe('')
    expect(props(api.getHeaderProps()).inert).toBe(true)
    expect(props(api.getGridProps()).inert).toBe(true)
    expect(calendar.runtime.focusId).toBe('c-question-this')
    expect(props(api.getQuestionProps())).toMatchObject({
      role: 'dialog',
      'aria-labelledby': 'c-question-title',
    })
    expect(props(api.getQuestionTitleProps()).id).toBe('c-question-title')
    choose(calendar, 'this')
    expect(changes).toEqual([
      {
        type: 'move',
        event: standup,
        start: '2027-01-06T10:15',
        end: '2027-01-06T10:30',
        allDay: false,
        recurrence: {
          scope: 'this',
          occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
          update: { except: ['2027-01-06T10:00'] },
          add: {
            start: '2027-01-06T10:15',
            end: '2027-01-06T10:30',
            allDay: false,
            repeat: undefined,
            except: undefined,
          },
        },
      },
    ])
    // \`toEqual\` passes over a key that is undefined: the new event, made as the app makes it,
    // does not repeat.
    const alone = { ...standup, ...changes[0]?.recurrence?.add }
    expect([alone.repeat, alone.except]).toEqual([undefined, undefined])
    expect(calendar.state.question).toBeNull()
    expect(calendar.state.pending.size).toBe(0)
    expect(lastOf(calendar.said)).toBe(
      'Standup moved to Wednesday, January 6, 2027, 10:15 to 10:30',
    )
    // The keys go to the day the time went to.
    expect(calendar.runtime.focusId).toBe('c-day-2027-01-06')
    const after = calendar.api()
    expect(props(after.getGridProps()).inert).toBeUndefined()
    expect(after.question).toBeNull()
  })

  it('ends the rule before the time for "this and following", and starts one where it went', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-06', 'ArrowRight', shift)
    key(calendar, '2027-01-07', 'Enter')
    choose(calendar, 'following')
    expect(changes[0]?.recurrence).toEqual({
      scope: 'following',
      occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
      update: { repeat: 'RRULE:FREQ=WEEKLY;UNTIL=20270106T045959Z;BYDAY=MO,WE,FR' },
      // A day later: its weekdays move with it.
      add: {
        start: '2027-01-07T10:00',
        end: '2027-01-07T10:15',
        allDay: false,
        repeat: 'RRULE:FREQ=WEEKLY;BYDAY=TU,TH,SA',
        except: undefined,
      },
    })
  })

  it('counts for "this and following", and keeps the lines of the repeat and its exceptions', () => {
    const daily: CalendarEventData = {
      ...standup,
      repeat: ['RRULE:FREQ=DAILY;COUNT=5', 'EXDATE;TZID=Asia/Tashkent:20270108T100000'],
      except: ['2027-01-05T10:00'],
    }
    const calendar = harness(options({ events: [daily] }))
    key(calendar, '2027-01-06', 'ArrowDown', shift)
    key(calendar, '2027-01-06', 'Enter')
    expect(calendar.state.question?.scopes).toEqual(['this', 'following', 'all'])
    choose(calendar, 'following')
    expect(changes[0]?.recurrence?.update).toEqual({
      repeat: ['RRULE:FREQ=DAILY;COUNT=2', 'EXDATE;TZID=Asia/Tashkent:20270108T100000'],
    })
    // Three times are left, and the one left out on the 8th moves with them.
    expect(changes[0]?.recurrence?.add).toEqual({
      start: '2027-01-06T10:15',
      end: '2027-01-06T10:30',
      allDay: false,
      repeat: ['RRULE:FREQ=DAILY;COUNT=3'],
      except: ['2027-01-08T10:15'],
    })
  })

  it('moves all of them, with their exceptions, and the first time has no "this and following"', () => {
    const calendar = harness(
      options({ events: [{ ...standup, except: ['2027-01-15T10:00', '2027-01-11'] }] }),
    )
    key(calendar, '2027-01-04', 'ArrowDown', shift)
    key(calendar, '2027-01-04', 'ArrowDown')
    key(calendar, '2027-01-04', 'Enter')
    expect(calendar.state.question?.scopes).toEqual(['this', 'all'])
    expect(calendar.runtime.focusId).toBe('c-question-this')
    expect(props(calendar.api().getQuestionChoiceProps({ scope: 'following' })).id).toBe(
      'c-question-following',
    )
    // An answer it does not offer does nothing.
    choose(calendar, 'following')
    expect(changes).toEqual([])
    choose(calendar, 'all')
    expect(changes[0]).toMatchObject({ start: '2027-01-04T10:30', end: '2027-01-04T10:45' })
    expect(changes[0]?.recurrence?.update).toEqual({
      start: '2027-01-04T10:30',
      end: '2027-01-04T10:45',
      allDay: false,
      repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
      except: ['2027-01-15T10:30', '2027-01-11'],
    })
    expect(changes[0]?.recurrence?.add).toBeUndefined()
  })

  it('offers only this one when the rule cannot follow, and moves a place in the month with it', () => {
    const last: CalendarEventData = {
      ...standup,
      value: 'last',
      start: '2026-12-31T10:00',
      end: '2026-12-31T10:15',
      repeat: 'FREQ=MONTHLY;BYMONTHDAY=31',
    }
    const second: CalendarEventData = {
      ...standup,
      value: 'second',
      start: '2027-01-11T12:00',
      end: '2027-01-11T12:30',
      repeat: 'FREQ=MONTHLY;BYDAY=2MO',
    }
    const month = harness(options({ events: [last], date: '2027-01-31' }))
    let api = month.api()
    press(api.getEventProps({ event: timeOn(api, '2027-01-31', 'last') }), 'ArrowLeft', shift)
    api = month.api()
    press(api.getEventProps({ event: timeOn(api, '2027-01-30', 'last') }), 'Enter')
    // The 30th comes in more months than the 31st.
    expect(month.state.question?.scopes).toEqual(['this'])
    const week = harness(options({ events: [second], date: '2027-01-11' }))
    api = week.api()
    press(api.getEventProps({ event: timeOn(api, '2027-01-11', 'second') }), 'ArrowRight', shift)
    api = week.api()
    press(api.getEventProps({ event: timeOn(api, '2027-01-12', 'second') }), 'Enter')
    expect(week.state.question?.scopes).toEqual(['this', 'all'])
    choose(week, 'all')
    expect(changes[0]?.recurrence?.update).toEqual({
      start: '2027-01-12T12:00',
      end: '2027-01-12T12:30',
      allDay: false,
      repeat: 'FREQ=MONTHLY;BYDAY=2TU',
      except: undefined,
    })
  })

  it('calls the move off with Escape or Cancel, and the keys go back to the time', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-06', 'ArrowDown', shift)
    key(calendar, '2027-01-06', 'Enter')
    const off = press(calendar.api().getQuestionProps(), 'Escape')
    expect(off.prevented).toBe(true)
    expect(changes).toEqual([])
    expect(calendar.state.question).toBeNull()
    expect(calendar.state.pending.size).toBe(0)
    expect(lastOf(calendar.said)).toBe(
      'Standup stays at Wednesday, January 6, 2027, 10:00 to 10:15',
    )
    const api = calendar.api()
    expect(timeOn(api, '2027-01-06').from).toBe(600)
    expect(calendar.runtime.focusId).toBe(timeOn(api, '2027-01-06').key)
    // Another key does nothing to the question.
    key(calendar, '2027-01-08', 'ArrowDown', shift)
    key(calendar, '2027-01-08', 'Enter')
    expect(press(calendar.api().getQuestionProps(), 'Tab').prevented).toBe(false)
    expect(calendar.state.question).not.toBeNull()
    props(calendar.api().getQuestionCancelProps()).onClick?.({})
    expect(calendar.state.question).toBeNull()
    expect(changes).toEqual([])
  })

  it('is not answered by the Space that put the time down, nor by a held Enter', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-06', 'ArrowDown', shift)
    key(calendar, '2027-01-06', ' ')
    expect(calendar.state.question).not.toBeNull()
    // The key goes up on the choice that has the focus by then: it does not click it.
    const up = { key: ' ', prevented: false, preventDefault: () => (up.prevented = true) }
    props(calendar.api().getQuestionProps()).onKeyUp?.(up)
    expect(up.prevented).toBe(true)
    // Once: the next Space is the user's.
    const again = { key: ' ', prevented: false, preventDefault: () => (again.prevented = true) }
    props(calendar.api().getQuestionProps()).onKeyUp?.(again)
    expect(again.prevented).toBe(false)
    expect(press(calendar.api().getQuestionProps(), 'Enter', { repeat: true }).prevented).toBe(true)
    expect(press(calendar.api().getQuestionProps(), ' ', { repeat: true }).prevented).toBe(true)
    expect(press(calendar.api().getQuestionProps(), 'Enter').prevented).toBe(false)
    expect(calendar.state.question).not.toBeNull()
    expect(changes).toEqual([])
  })

  it('takes a time into the next week, drawn there, and not where it was', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-08', 'ArrowRight', shift)
    key(calendar, '2027-01-09', 'ArrowRight')
    key(calendar, '2027-01-10', 'ArrowRight')
    expect(calendar.dates).toEqual(['2027-01-11'])
    let api = calendar.api()
    // Monday the 11th has its own time, and the one moved there.
    expect(dayOf(api, '2027-01-11').timed.map((one) => one.dragging)).toEqual([false, true])
    press(api.getEventProps({ event: dayOf(api, '2027-01-11').timed[1] as never }), 'Enter')
    api = calendar.api()
    expect(dayOf(api, '2027-01-11').timed.map((one) => one.pending)).toEqual([false, true])
    choose(calendar, 'this')
    expect(changes[0]).toMatchObject({ start: '2027-01-11T10:00', end: '2027-01-11T10:15' })
    expect(changes[0]?.recurrence?.update).toEqual({ except: ['2027-01-08T10:00'] })
  })

  it('always changes the times the app says, or asks in its own way', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const all = harness(options({ repeatScope: 'all' }))
    key(all, '2027-01-06', 'ArrowDown', shift)
    key(all, '2027-01-06', 'Enter')
    expect(all.state.question).toBeNull()
    expect(changes.map((one) => one.recurrence?.scope)).toEqual(['all'])
    // The first time has no "this and following": the move goes back, and the developer is told.
    const following = harness(options({ repeatScope: 'following' }))
    key(following, '2027-01-04', 'ArrowDown', shift)
    key(following, '2027-01-04', 'Enter')
    expect(changes).toHaveLength(1)
    expect(lastOf(following.said)).toBe(
      'Standup could not be moved, and is back at Monday, January 4, 2027, 10:00 to 10:15',
    )
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('cannot change "following" of its times: it is one of this, all'),
    )
    const asked: unknown[] = []
    const own = harness(
      options({
        repeatScope: (question) => {
          asked.push(question)
          return null
        },
      }),
    )
    key(own, '2027-01-06', 'ArrowDown', shift)
    key(own, '2027-01-06', 'Enter')
    expect(asked).toEqual([
      {
        type: 'move',
        event: standup,
        occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
        start: '2027-01-06T10:15',
        end: '2027-01-06T10:30',
        allDay: false,
        scopes: ['this', 'following', 'all'],
      },
    ])
    expect(changes).toHaveLength(1)
    expect(lastOf(own.said)).toBe('Standup stays at Wednesday, January 6, 2027, 10:00 to 10:15')
    // A promise keeps the time where it went until it is answered.
    let answer: (scope: 'this') => void = () => {}
    const later = harness(
      options({
        repeatScope: () =>
          new Promise<'this'>((resolve) => {
            answer = resolve
          }),
      }),
    )
    key(later, '2027-01-06', 'ArrowDown', shift)
    key(later, '2027-01-06', 'Enter')
    expect(timeOn(later.api(), '2027-01-06')).toMatchObject({ from: 615, pending: true })
    answer('this')
    await Promise.resolve()
    expect(later.state.pending.size).toBe(0)
    expect(changes.map((one) => one.recurrence?.scope)).toEqual(['all', 'this'])
  })

  it('takes only the answers it offers, and answers for the event as it is by then', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const back =
      'Standup could not be moved, and is back at Wednesday, January 6, 2027, 10:00 to 10:15'
    // A name every object has is not an answer.
    for (const scope of ['toString', '__proto__', 'constructor']) {
      const odd = harness(options({ repeatScope: scope as never }))
      key(odd, '2027-01-06', 'ArrowDown', shift)
      key(odd, '2027-01-06', 'Enter')
      expect(lastOf(odd.said)).toBe(back)
    }
    expect(changes).toEqual([])
    expect(error).toHaveBeenCalledWith(expect.stringContaining('cannot change "toString"'))
    // The app renames the event while it asks: the change is of the event as it is.
    let answer: (scope: 'all') => void = () => {}
    const later = harness(
      options({
        repeatScope: () =>
          new Promise<'all'>((resolve) => {
            answer = resolve
          }),
      }),
    )
    key(later, '2027-01-06', 'ArrowDown', shift)
    key(later, '2027-01-06', 'Enter')
    const renamed = { ...standup, label: 'Daily', except: ['2027-01-08T10:00'] }
    later.state.options = { ...later.state.options, events: [renamed] }
    later.api()
    answer('all')
    await Promise.resolve()
    expect(changes[0]?.event).toBe(renamed)
    expect(changes[0]?.recurrence?.update.except).toEqual(['2027-01-08T10:15'])
    // Taken away meanwhile: nothing changes.
    let gone: (scope: 'this') => void = () => {}
    const away = harness(
      options({
        repeatScope: () =>
          new Promise<'this'>((resolve) => {
            gone = resolve
          }),
      }),
    )
    key(away, '2027-01-06', 'ArrowDown', shift)
    key(away, '2027-01-06', 'Enter')
    away.state.options = { ...away.state.options, events: [] }
    away.api()
    gone('this')
    await Promise.resolve()
    expect(changes).toHaveLength(1)
    expect(lastOf(away.said)).toBe(back)
    error.mockRestore()
  })

  it('ends the days of an event of whole days on the day before, and starts them where it went', () => {
    const cleaning: CalendarEventData = {
      value: 'cleaning',
      label: 'Cleaning',
      start: '2027-01-04',
      allDay: true,
      repeat: 'FREQ=WEEKLY;BYDAY=MO',
    }
    const calendar = harness(options({ events: [cleaning], date: '2027-01-12' }))
    const bar = (date: string) => {
      const found = dayOf(calendar.api(), date).events[0]
      if (!found) throw new Error(`no cleaning on ${date}`)
      return found
    }
    press(calendar.api().getEventProps({ event: bar('2027-01-11') }), 'ArrowRight', shift)
    // Picked up, it is drawn where it goes.
    press(calendar.api().getEventProps({ event: bar('2027-01-12') }), 'Enter')
    choose(calendar, 'following')
    expect(changes[0]).toMatchObject({
      start: '2027-01-12',
      end: '2027-01-12',
      allDay: true,
      recurrence: {
        scope: 'following',
        occurrence: { start: '2027-01-11', end: '2027-01-11', allDay: true },
        update: { repeat: 'FREQ=WEEKLY;UNTIL=20270110;BYDAY=MO' },
        add: {
          start: '2027-01-12',
          end: '2027-01-12',
          allDay: true,
          repeat: 'FREQ=WEEKLY;BYDAY=TU',
        },
      },
    })
  })

  it('keeps every exception of the app, and past those it reads changes this time alone', () => {
    const many = Array.from({ length: 1001 }, () => '2031-01-01')
    const calendar = harness(options({ events: [{ ...standup, except: many }] }))
    key(calendar, '2027-01-06', 'ArrowDown', shift)
    key(calendar, '2027-01-06', 'Enter')
    expect(calendar.api().question?.choices.map((one) => one.scope)).toEqual(['this'])
    choose(calendar, 'this')
    expect(changes[0]?.recurrence?.update.except).toEqual([...many, '2027-01-06T10:00'])
  })
})

describe('editing events', () => {
  const plan: CalendarEventData = {
    value: 'plan',
    label: 'Plan',
    start: '2027-01-05T10:00',
    end: '2027-01-05T11:00',
  }
  const standup: CalendarEventData = {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
  }
  const updates: CalendarEventUpdate[] = []
  const deletions: CalendarEventDeletion[] = []
  const options = (extra: Partial<CalendarOptions> = {}): CalendarOptions => ({
    events: [plan, standup],
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
    onEventUpdate: (update) => {
      updates.push(update)
    },
    ...extra,
  })
  const forms: HTMLFormElement[] = []
  beforeEach(() => {
    updates.splice(0)
    deletions.splice(0)
  })
  afterEach(() => {
    for (const form of forms.splice(0)) form.remove()
  })
  const timeOn = (api: CalendarApi, date: string, value: string) => {
    const found = dayOf(api, date).timed.find((one) => one.event.value === value)
    if (!found) throw new Error(`no ${value} on ${date}`)
    return found
  }
  /** Clicks a time of an event, as the browser would: the editor opens with its name. */
  const open = (calendar: ReturnType<typeof harness>, date: string, value: string) => {
    const api = calendar.api()
    props(api.getEventProps({ event: timeOn(api, date, value) })).onClick?.({
      target: document.createElement('span'),
    })
  }
  /** Draws the editor's form with its field, as the adapter would, and settles; gives them. */
  const draw = (calendar: ReturnType<typeof harness>) => {
    const api = calendar.api()
    const form = document.createElement('form')
    const field = document.createElement('input')
    field.id = String(props(api.getEditorInputProps()).id)
    field.setAttribute('data-shapeon', 'calendar-editor-input')
    form.append(field)
    document.body.append(form)
    forms.push(form)
    api.settle()
    return { form, field }
  }
  /** Sends the editor's form with a name; true when the page went nowhere. */
  const save = (calendar: ReturnType<typeof harness>, form: HTMLFormElement, name: string) => {
    const field = form.querySelector('input') as HTMLInputElement
    field.value = name
    let prevented = false
    props(calendar.api().getEditorFormProps()).onSubmit?.({
      currentTarget: form,
      defaultPrevented: false,
      preventDefault() {
        prevented = true
      },
    })
    return prevented
  }
  const choose = (calendar: ReturnType<typeof harness>, scope: 'this' | 'following' | 'all') =>
    props(calendar.api().getQuestionChoiceProps({ scope })).onClick?.({})

  it('opens the editor by a click on an event, its name in the field, selected', () => {
    const clicks: unknown[] = []
    const calendar = harness(options({ onEventClick: (event) => clicks.push(event.value) }))
    const api = calendar.api()
    const one = timeOn(api, '2027-01-05', 'plan')
    expect(one.updatable).toBe(true)
    expect(props(api.getEventProps({ event: one }))['aria-haspopup']).toBe('dialog')
    expect(api.editor).toBeNull()
    open(calendar, '2027-01-05', 'plan')
    // The app still hears of the click.
    expect(clicks).toEqual(['plan'])
    expect(calendar.state.editing).toBe('plan')
    const shown = calendar.api()
    expect(shown.editor).toEqual({
      title: 'Edit event',
      when: 'Tuesday, January 5, 2027, 10:00 to 11:00',
      label: 'Plan',
      name: 'Name',
      submit: 'Save',
      delete: 'Delete',
      deletable: false,
      cancel: 'Cancel',
    })
    expect(props(shown.getRootProps())['data-editing']).toBe('')
    expect(props(shown.getEditorProps())).toMatchObject({
      'data-shapeon': 'calendar-editor',
      role: 'dialog',
      id: 'c-editor',
      'aria-labelledby': 'c-editor-title',
      'aria-describedby': 'c-editor-when',
    })
    expect(props(shown.getEditorTitleProps()).id).toBe('c-editor-title')
    expect(props(shown.getEditorWhenProps()).id).toBe('c-editor-when')
    expect(props(shown.getEditorInputProps())).toMatchObject({
      id: 'c-editor-input',
      'aria-label': 'Name',
      autoComplete: 'off',
    })
    expect(props(shown.getEditorSubmitProps()).type).toBe('submit')
    expect(props(shown.getEditorDeleteProps()).type).toBe('button')
    expect(props(shown.getEditorCancelProps()).type).toBe('button')
    // While it is open, the rest of the calendar waits: nothing else opens or moves.
    expect(props(shown.getGridProps()).inert).toBe(true)
    expect(props(shown.getHeaderProps()).inert).toBe(true)
    const waiting = timeOn(shown, '2027-01-05', 'plan')
    expect([waiting.updatable, waiting.movable]).toEqual([false, false])
    const { field } = draw(calendar)
    expect(field.value).toBe('Plan')
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4])
    // Drawn again, the field keeps what was typed in it.
    field.value = 'Plan B'
    calendar.api().settle()
    expect(field.value).toBe('Plan B')
  })

  it('saves the new name, once, says so, and gives the keys back to the event', () => {
    const calendar = harness(options())
    open(calendar, '2027-01-05', 'plan')
    const { form } = draw(calendar)
    const key = calendar.state.editing
    expect(save(calendar, form, '  Plan B  ')).toBe(true)
    expect(updates).toEqual([{ event: plan, label: 'Plan B' }])
    expect(lastOf(calendar.said)).toBe('Saved Plan B.')
    expect(calendar.state.editing).toBeNull()
    expect(calendar.runtime.focusEvent).toBe(key)
    const api = calendar.api()
    expect(api.editor).toBeNull()
    expect(calendar.runtime.focusId).toBe(timeOn(api, '2027-01-05', 'plan').key)
    // A second press before the calendar is drawn again saves nothing more.
    save(calendar, form, 'Plan C')
    expect(updates).toHaveLength(1)
  })

  it('sends nothing for no name, for spaces or for marks not drawn: the field keeps the focus', () => {
    const calendar = harness(options())
    open(calendar, '2027-01-05', 'plan')
    const { form, field } = draw(calendar)
    const away = document.createElement('button')
    document.body.append(away)
    try {
      for (const name of ['', '   ', '\u200b \u200e\u2060']) {
        away.focus()
        save(calendar, form, name)
        expect(document.activeElement).toBe(field)
      }
    } finally {
      away.remove()
    }
    expect(updates).toEqual([])
    expect(calendar.state.editing).not.toBeNull()
  })

  it('tells nothing for the same name, nor for a form the app sent nowhere itself', () => {
    const calendar = harness(options())
    open(calendar, '2027-01-05', 'plan')
    const { form } = draw(calendar)
    props(calendar.api().getEditorFormProps()).onSubmit?.({
      currentTarget: form,
      defaultPrevented: true,
      preventDefault() {},
    })
    expect(calendar.state.editing).not.toBeNull()
    save(calendar, form, ' Plan ')
    expect(updates).toEqual([])
    expect(calendar.state.editing).toBeNull()
  })

  it('closes by Cancel or Escape with the name as it was, but not by the input method’s Escape', () => {
    const calendar = harness(options())
    open(calendar, '2027-01-05', 'plan')
    const key = calendar.state.editing
    const dialog = calendar.api().getEditorProps()
    expect(press(dialog, 'Escape', { isComposing: true }).prevented).toBe(false)
    expect(press(dialog, 'Escape', { keyCode: 229 }).prevented).toBe(false)
    expect(press(dialog, 'Enter').prevented).toBe(false)
    expect(press(dialog, 'Escape', { defaultPrevented: true } as never).prevented).toBe(false)
    expect(calendar.state.editing).toBe(key)
    const escaped = press(dialog, 'Escape')
    expect(escaped.prevented).toBe(true)
    expect(calendar.state.editing).toBeNull()
    expect(calendar.runtime.focusEvent).toBe(key)
    open(calendar, '2027-01-05', 'plan')
    const cancel = props(calendar.api().getEditorCancelProps())
    cancel.onClick?.({ defaultPrevented: true })
    expect(calendar.state.editing).toBe(key)
    cancel.onClick?.({ defaultPrevented: false })
    expect(calendar.state.editing).toBeNull()
    expect(updates).toEqual([])
  })

  it('opens no editor without the handler, nor on a disabled or fixed event', () => {
    const clicks: unknown[] = []
    const none = harness(
      options({ onEventUpdate: undefined, onEventClick: (event) => clicks.push(event.value) }),
    )
    const api = none.api()
    const one = timeOn(api, '2027-01-05', 'plan')
    expect(one.updatable).toBe(false)
    expect(props(api.getEventProps({ event: one }))['aria-haspopup']).toBeUndefined()
    open(none, '2027-01-05', 'plan')
    expect(clicks).toEqual(['plan'])
    expect(none.state.editing).toBeNull()
    // An editor the app left open is not drawn without the handler.
    none.state.editing = 'plan'
    expect(none.api().editor).toBeNull()
    const held = harness(
      options({
        events: [
          { ...plan, value: 'off', disabled: true },
          { ...plan, value: 'fixed', editable: false },
        ],
      }),
    )
    const shown = held.api()
    expect(['off', 'fixed'].map((value) => timeOn(shown, '2027-01-05', value).updatable)).toEqual([
      false,
      false,
    ])
    open(held, '2027-01-05', 'fixed')
    expect(held.state.editing).toBeNull()
  })

  it('keeps the name it had when the event was locked, or taken, while the editor was open', () => {
    for (const locked of [{ editable: false }, { disabled: true }]) {
      const calendar = harness(options())
      open(calendar, '2027-01-05', 'plan')
      const { form } = draw(calendar)
      calendar.state.options = options({ events: [{ ...plan, ...locked }, standup] })
      save(calendar, form, 'Plan B')
      expect(lastOf(calendar.said)).toBe('Plan was not saved.')
      expect(calendar.state.editing).toBeNull()
    }
    const gone = harness(options())
    open(gone, '2027-01-05', 'plan')
    const { form } = draw(gone)
    gone.state.options = options({ events: [standup] })
    save(gone, form, 'Plan B')
    expect(gone.said).toEqual([])
    expect(updates).toEqual([])
  })

  it('closes when its event is gone, or takes no name, the focus going to the event or its day', () => {
    const made: HTMLElement[] = []
    const element = (id: string) => {
      const one = document.createElement('button')
      one.id = id
      document.body.append(one)
      made.push(one)
      return one
    }
    try {
      const calendar = harness(options())
      open(calendar, '2027-01-05', 'plan')
      const { form } = draw(calendar)
      // The adapter takes the editor away with its field: the focus is on the page.
      form.remove()
      const tuesday = element('c-day-2027-01-05')
      calendar.state.options = options({ events: [standup] })
      const api = calendar.api()
      expect(api.editor).toBeNull()
      expect(props(api.getGridProps()).inert).toBeUndefined()
      api.settle()
      expect(calendar.state.editing).toBeNull()
      expect(calendar.runtime.focusEvent).toBeUndefined()
      expect(document.activeElement).toBe(tuesday)
      // Without the handler, the event is still drawn: the focus goes to it.
      const kept = harness(options())
      open(kept, '2027-01-05', 'plan')
      draw(kept).form.remove()
      kept.state.options = options({ onEventUpdate: undefined })
      const shown = kept.api()
      const plan = element(timeOn(shown, '2027-01-05', 'plan').key)
      shown.settle()
      expect(kept.state.editing).toBeNull()
      expect(document.activeElement).toBe(plan)
      // A focus the page moved on meanwhile stays where it is.
      const away = harness(options())
      open(away, '2027-01-05', 'plan')
      draw(away).form.remove()
      const other = element('other')
      other.focus()
      away.state.options = options({ events: [standup] })
      away.api().settle()
      expect(away.state.editing).toBeNull()
      expect(document.activeElement).toBe(other)
    } finally {
      for (const one of made) one.remove()
    }
  })

  it('lets nothing else move while it is open, and deletes nothing locked meanwhile', () => {
    const calendar = harness(
      options({
        onEventChange: () => {},
        onEventDelete: (deletion) => {
          deletions.push(deletion)
        },
      }),
    )
    const before = calendar.api()
    expect(timeOn(before, '2027-01-05', 'plan').movable).toBe(true)
    const stale = before.getEventProps({ event: timeOn(before, '2027-01-05', 'plan') })
    open(calendar, '2027-01-05', 'plan')
    const shown = timeOn(calendar.api(), '2027-01-05', 'plan')
    expect([shown.movable, shown.resizable, shown.deletable]).toEqual([false, false, false])
    // Its keys, drawn before the editor opened, delete nothing while it is open.
    press(stale, 'Delete')
    expect(deletions).toEqual([])
    expect(calendar.state.editing).toBe('plan')
    calendar.state.options = options({
      onEventChange: () => {},
      onEventDelete: (deletion) => {
        deletions.push(deletion)
      },
      events: [{ ...plan, editable: false }, standup],
    })
    props(calendar.api().getEditorDeleteProps()).onClick?.({ defaultPrevented: false })
    expect(deletions).toEqual([])
    expect(calendar.state.editing).toBeNull()
    expect(lastOf(calendar.said)).toBe('Plan could not be deleted.')
  })

  it('deletes the event from the editor with onEventDelete, the keys going to its day', () => {
    const calendar = harness(
      options({
        onEventDelete: (deletion) => {
          deletions.push(deletion)
        },
      }),
    )
    open(calendar, '2027-01-05', 'plan')
    const api = calendar.api()
    expect(api.editor?.deletable).toBe(true)
    // Its own delete button and keys wait while the editor is open.
    expect(timeOn(api, '2027-01-05', 'plan').deletable).toBe(false)
    const button = props(api.getEditorDeleteProps())
    button.onClick?.({ defaultPrevented: true })
    expect(deletions).toEqual([])
    button.onClick?.({ defaultPrevented: false })
    expect(deletions).toEqual([{ event: plan }])
    expect(calendar.state.editing).toBeNull()
    expect(lastOf(calendar.said)).toBe('Deleted Plan: Tuesday, January 5, 2027, 10:00 to 11:00.')
    expect(calendar.state.focused).toBe('2027-01-05')
    calendar.api()
    calendar.api().settle()
    expect(document.activeElement?.id ?? '').not.toBe('c-editor-input')
    // A time of an event that repeats asks which of its times go.
    open(calendar, '2027-01-06', 'standup')
    props(calendar.api().getEditorDeleteProps()).onClick?.({ defaultPrevented: false })
    expect(calendar.state.editing).toBeNull()
    expect(calendar.state.question).toMatchObject({
      type: 'delete',
      scopes: ['this', 'following', 'all'],
    })
    expect(calendar.runtime.focusId).toBe('c-question-this')
  })

  it('asks which times of an event that repeats take the name', () => {
    const calendar = harness(options())
    open(calendar, '2027-01-06', 'standup')
    const { form } = draw(calendar)
    save(calendar, form, 'Daily')
    expect(updates).toEqual([])
    expect(calendar.state.editing).toBeNull()
    expect(calendar.state.question).toMatchObject({
      type: 'update',
      label: 'Daily',
      scopes: ['this', 'following', 'all'],
    })
    const api = calendar.api()
    expect(api.question?.title).toBe('Standup repeats: which times to change?')
    // The time waits where it is.
    const waiting = timeOn(api, '2027-01-06', 'standup')
    expect([waiting.from, waiting.pending]).toEqual([600, true])
    expect(calendar.runtime.focusId).toBe('c-question-this')
    choose(calendar, 'this')
    const occurrence = { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false }
    expect(updates).toEqual([
      {
        event: standup,
        label: 'Daily',
        recurrence: {
          scope: 'this',
          occurrence,
          update: { except: ['2027-01-06T10:00'] },
          add: { ...occurrence, repeat: undefined, except: undefined, label: 'Daily' },
        },
      },
    ])
    expect(lastOf(calendar.said)).toBe('Saved Daily.')
    expect(calendar.state.pending.size).toBe(0)
  })

  it('starts a new event for "this and following", and renames them all for "all"', () => {
    const calendar = harness(options())
    for (const scope of ['following', 'all'] as const) {
      open(calendar, '2027-01-06', 'standup')
      save(calendar, draw(calendar).form, 'Daily')
      choose(calendar, scope)
    }
    const occurrence = { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false }
    expect(updates.map((one) => one.recurrence)).toEqual([
      {
        scope: 'following',
        occurrence,
        update: { repeat: 'RRULE:FREQ=WEEKLY;UNTIL=20270106T045959Z;BYDAY=MO,WE,FR' },
        add: {
          ...occurrence,
          repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
          except: undefined,
          label: 'Daily',
        },
      },
      { scope: 'all', occurrence, update: { label: 'Daily' } },
    ])
    // Its first time has no times before it: "this and following" is all of them.
    open(calendar, '2027-01-04', 'standup')
    save(calendar, draw(calendar).form, 'Daily')
    expect(calendar.state.question?.scopes).toEqual(['this', 'all'])
    // Called off, nothing is renamed.
    props(calendar.api().getQuestionCancelProps()).onClick?.({})
    expect(updates).toHaveLength(2)
  })

  it('can always rename all the times, where a move could change only the one', () => {
    // More exceptions than the calendar reads: a move could not move them all; a name is no move.
    const many = Array.from(
      { length: 1001 },
      (_, index) => `2030-01-${String((index % 28) + 1).padStart(2, '0')}T10:00`,
    )
    const calendar = harness(options({ events: [{ ...standup, except: many }] }))
    open(calendar, '2027-01-06', 'standup')
    save(calendar, draw(calendar).form, 'Daily')
    expect(calendar.state.question?.scopes).toEqual(['this', 'all'])
    choose(calendar, 'all')
    expect(updates[0]?.recurrence).toMatchObject({ scope: 'all', update: { label: 'Daily' } })
  })

  it('takes the app’s own answer, and renames nothing for one there is not', async () => {
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const fixed = harness(options({ repeatScope: 'following' }))
      open(fixed, '2027-01-06', 'standup')
      save(fixed, draw(fixed).form, 'Daily')
      expect(updates[0]?.recurrence?.scope).toBe('following')
      open(fixed, '2027-01-04', 'standup')
      save(fixed, draw(fixed).form, 'Daily')
      expect(updates).toHaveLength(1)
      expect(lastOf(fixed.said)).toBe('Standup was not saved.')
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('cannot rename "following" of its times: it is one of this, all'),
      )
      const asked: unknown[] = []
      const own = harness(
        options({
          repeatScope: (question) => {
            asked.push(question)
            return Promise.resolve('all' as const)
          },
        }),
      )
      open(own, '2027-01-06', 'standup')
      save(own, draw(own).form, 'Daily')
      expect(asked).toEqual([
        {
          type: 'update',
          event: standup,
          label: 'Daily',
          occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
          start: '2027-01-06T10:00',
          end: '2027-01-06T10:15',
          allDay: false,
          scopes: ['this', 'following', 'all'],
        },
      ])
      await Promise.resolve()
      await Promise.resolve()
      expect(updates[1]?.recurrence).toMatchObject({ scope: 'all', update: { label: 'Daily' } })
    } finally {
      warn.mockRestore()
    }
  })

  it('keeps the event, faded, while the app saves it: then says if it could not', async () => {
    let settle: (ok: boolean) => void = () => {}
    const calendar = harness(
      options({
        onEventUpdate: (update) => {
          updates.push(update)
          return new Promise<void>((resolve, reject) => {
            settle = (ok) => (ok ? resolve() : reject(new Error('offline')))
          })
        },
      }),
    )
    open(calendar, '2027-01-05', 'plan')
    save(calendar, draw(calendar).form, 'Plan B')
    const waiting = timeOn(calendar.api(), '2027-01-05', 'plan')
    expect([waiting.pending, waiting.updatable, waiting.movable]).toEqual([true, false, false])
    settle(false)
    await Promise.resolve()
    await Promise.resolve()
    expect(calendar.state.pending.size).toBe(0)
    expect(lastOf(calendar.said)).toBe('Plan was not saved.')
    open(calendar, '2027-01-05', 'plan')
    save(calendar, draw(calendar).form, 'Plan B')
    settle(true)
    await Promise.resolve()
    await Promise.resolve()
    expect(lastOf(calendar.said)).toBe('Saved Plan B.')
    expect(updates).toHaveLength(2)
  })

  it('says the name stays when the app throws, and throws on', () => {
    const calendar = harness(
      options({
        onEventUpdate: () => {
          throw new Error('broken')
        },
      }),
    )
    open(calendar, '2027-01-05', 'plan')
    const { form } = draw(calendar)
    expect(() => save(calendar, form, 'Plan B')).toThrow('broken')
    expect(lastOf(calendar.said)).toBe('Plan was not saved.')
  })

  it('speaks Uzbek and Russian', () => {
    for (const [texts, title, saved, failed, submit, remove] of [
      [uz, 'Tadbirni tahrirlash', 'Reja 2 saqlandi.', 'Plan saqlanmadi.', 'Saqlash', 'O‘chirish'],
      [
        ru,
        'Изменить событие',
        'Событие «Reja 2» сохранено.',
        'Не удалось сохранить событие «Plan».',
        'Сохранить',
        'Удалить',
      ],
    ] as const) {
      const calendar = harness(options(), texts)
      open(calendar, '2027-01-05', 'plan')
      const api = calendar.api()
      expect([api.editor?.title, api.editor?.submit, api.editor?.delete]).toEqual([
        title,
        submit,
        remove,
      ])
      save(calendar, draw(calendar).form, 'Reja 2')
      expect(lastOf(calendar.said)).toBe(saved)
      expect(texts.calendar.edit.notSaved('Plan')).toBe(failed)
    }
  })
})

describe('deleting events', () => {
  const plan: CalendarEventData = {
    value: 'plan',
    label: 'Plan',
    start: '2027-01-05T10:00',
    end: '2027-01-05T11:00',
  }
  const standup: CalendarEventData = {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
  }
  const deletions: CalendarEventDeletion[] = []
  const options = (extra: Partial<CalendarOptions> = {}): CalendarOptions => ({
    events: [plan, standup],
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
    onEventDelete: (deletion) => {
      deletions.push(deletion)
    },
    ...extra,
  })
  beforeEach(() => {
    deletions.splice(0)
  })
  const timeOn = (api: CalendarApi, date: string, value: string) => {
    const found = dayOf(api, date).timed.find((one) => one.event.value === value)
    if (!found) throw new Error(`no ${value} on ${date}`)
    return found
  }
  const key = (
    calendar: ReturnType<typeof harness>,
    date: string,
    value: string,
    name: string,
    extra: Partial<KeyboardEvent> = {},
  ) => {
    const api = calendar.api()
    return press(api.getEventProps({ event: timeOn(api, date, value) }), name, extra)
  }
  const choose = (calendar: ReturnType<typeof harness>, scope: 'this' | 'following' | 'all') =>
    props(calendar.api().getQuestionChoiceProps({ scope })).onClick?.({})

  it('deletes an event by Delete or Backspace on it, says so, and puts the keys on its day', () => {
    const calendar = harness(options())
    const api = calendar.api()
    const one = timeOn(api, '2027-01-05', 'plan')
    expect(one.deletable).toBe(true)
    expect(props(api.getEventProps({ event: one }))['data-deletable']).toBe('')
    expect(props(api.getEventDeleteProps({ event: one }))).toMatchObject({
      'data-shapeon': 'calendar-event-delete',
      'aria-hidden': true,
      'data-area': 'times',
    })
    expect(api.instructions.endsWith(' Delete or Backspace on an event deletes it.')).toBe(true)
    const pressed = key(calendar, '2027-01-05', 'plan', 'Delete')
    expect(pressed.prevented).toBe(true)
    expect(deletions).toEqual([{ event: plan }])
    expect(lastOf(calendar.said)).toBe('Deleted Plan: Tuesday, January 5, 2027, 10:00 to 11:00.')
    expect(calendar.state.focused).toBe('2027-01-05')
    expect(calendar.runtime.focusId).toBe('c-day-2027-01-05')
    key(calendar, '2027-01-05', 'plan', 'Backspace')
    expect(deletions).toEqual([{ event: plan }, { event: plan }])
  })

  it('deletes nothing with other keys held, or by a held key, or where the focus went on', () => {
    const calendar = harness(options())
    for (const extra of [
      { shiftKey: true },
      { altKey: true },
      { ctrlKey: true },
      { metaKey: true },
    ])
      key(calendar, '2027-01-05', 'plan', 'Delete', extra)
    expect(key(calendar, '2027-01-05', 'plan', 'Delete', { repeat: true }).prevented).toBe(true)
    expect(deletions).toEqual([])
    // The focus is on something else by now: it stays there.
    const away = document.createElement('button')
    away.id = 'away'
    document.body.append(away)
    away.focus()
    try {
      key(calendar, '2027-01-05', 'plan', 'Delete')
      expect(calendar.runtime.focusId).toBeUndefined()
    } finally {
      away.remove()
    }
    expect(deletions).toEqual([{ event: plan }])
  })

  it('deletes nothing drawn before it was locked, or before the calendar asked', () => {
    const calendar = harness(options())
    const stale = calendar.api()
    const attrs = stale.getEventProps({ event: timeOn(stale, '2027-01-05', 'plan') })
    calendar.state.options = options({ events: [{ ...plan, editable: false }, standup] })
    press(attrs, 'Delete')
    calendar.state.options = options({ events: [{ ...plan, disabled: true }, standup] })
    press(attrs, 'Delete')
    expect(deletions).toEqual([])
    calendar.state.options = options()
    key(calendar, '2027-01-06', 'standup', 'Delete')
    press(attrs, 'Delete')
    expect(deletions).toEqual([])
    calendar.state.question = null
    calendar.state.creating = {
      allDay: false,
      start: at('2027-01-09T06:00:00Z'),
      end: at('2027-01-09T07:00:00Z'),
      first: day('2027-01-09'),
      last: day('2027-01-09'),
      waiting: false,
    }
    press(attrs, 'Delete')
    expect(deletions).toEqual([])
    calendar.state.creating = null
    press(attrs, 'Delete')
    expect(deletions).toEqual([{ event: plan }])
  })

  it('deletes by the button on the event, which opens nothing', () => {
    const clicks: unknown[] = []
    const calendar = harness(options({ onEventClick: (event) => clicks.push(event.value) }))
    const api = calendar.api()
    const attrs = props(api.getEventProps({ event: timeOn(api, '2027-01-05', 'plan') }))
    const cross = document.createElement('span')
    cross.setAttribute('data-shapeon', 'calendar-event-delete')
    attrs.onClick?.({ target: cross })
    expect([deletions, clicks]).toEqual([[{ event: plan }], []])
    // A click past it opens the event, as before.
    attrs.onClick?.({ target: document.createElement('span') })
    expect(clicks).toEqual(['plan'])
    expect(deletions).toHaveLength(1)
  })

  it('offers no delete without the handler, nor on a disabled, fixed or new event', () => {
    const none = harness(options({ onEventDelete: undefined }))
    const api = none.api()
    const one = timeOn(api, '2027-01-05', 'plan')
    expect(one.deletable).toBe(false)
    expect(props(api.getEventProps({ event: one }))['data-deletable']).toBeUndefined()
    expect(api.instructions).not.toContain('Delete or Backspace')
    const cross = document.createElement('span')
    cross.setAttribute('data-shapeon', 'calendar-event-delete')
    props(api.getEventProps({ event: one })).onClick?.({ target: cross })
    key(none, '2027-01-05', 'plan', 'Delete')
    const held = harness(
      options({
        events: [
          { ...plan, value: 'off', disabled: true },
          { ...plan, value: 'fixed', editable: false },
        ],
      }),
    )
    const shown = held.api()
    expect(['off', 'fixed'].map((value) => timeOn(shown, '2027-01-05', value).deletable)).toEqual([
      false,
      false,
    ])
    key(held, '2027-01-05', 'fixed', 'Delete')
    props(shown.getEventProps({ event: timeOn(shown, '2027-01-05', 'fixed') })).onClick?.({
      target: cross,
    })
    expect(deletions).toEqual([])
    // A year draws no events: it says nothing of deleting them.
    expect(harness(options({ view: 'year' })).api().instructions).not.toContain('Delete')
  })

  it('keeps the event, faded, while the app deletes it, and once: then says if it could not', async () => {
    let settle: (ok: boolean) => void = () => {}
    const calendar = harness(
      options({
        onEventDelete: (deletion) => {
          deletions.push(deletion)
          return new Promise<void>((resolve, reject) => {
            settle = (ok) => (ok ? resolve() : reject(new Error('offline')))
          })
        },
      }),
    )
    const stale = calendar.api()
    const attrs = stale.getEventProps({ event: timeOn(stale, '2027-01-05', 'plan') })
    press(attrs, 'Delete')
    // A second press before the calendar is drawn again deletes nothing more.
    press(attrs, 'Delete')
    expect(deletions).toHaveLength(1)
    const waiting = timeOn(calendar.api(), '2027-01-05', 'plan')
    expect([waiting.pending, waiting.deletable, waiting.movable]).toEqual([true, false, false])
    settle(false)
    await Promise.resolve()
    await Promise.resolve()
    expect(calendar.state.pending.size).toBe(0)
    expect(lastOf(calendar.said)).toBe('Plan could not be deleted.')
    expect(calendar.runtime.focusId).toBeUndefined()
    key(calendar, '2027-01-05', 'plan', 'Delete')
    expect(deletions).toHaveLength(2)
    settle(true)
    await Promise.resolve()
    await Promise.resolve()
    expect(lastOf(calendar.said)).toBe('Deleted Plan: Tuesday, January 5, 2027, 10:00 to 11:00.')
    expect(calendar.runtime.focusId).toBe('c-day-2027-01-05')
  })

  it('says the event stays when the app throws, and throws on', () => {
    const calendar = harness(
      options({
        onEventDelete: () => {
          throw new Error('broken')
        },
      }),
    )
    expect(() => key(calendar, '2027-01-05', 'plan', 'Delete')).toThrow('broken')
    expect(lastOf(calendar.said)).toBe('Plan could not be deleted.')
    expect(calendar.runtime.focusId).toBeUndefined()
  })

  it('asks which times of an event that repeats to delete, the time waiting where it is', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-06', 'standup', 'Delete')
    expect(deletions).toEqual([])
    expect(calendar.state.question).toMatchObject({
      type: 'delete',
      by: 'keyboard',
      scopes: ['this', 'following', 'all'],
    })
    const api = calendar.api()
    expect(api.question).toEqual({
      title: 'Standup repeats: which times to delete?',
      choices: [
        { scope: 'this', label: 'This event' },
        { scope: 'following', label: 'This and following events' },
        { scope: 'all', label: 'All events' },
      ],
      cancel: 'Cancel',
    })
    const waiting = timeOn(api, '2027-01-06', 'standup')
    expect([waiting.from, waiting.pending, waiting.deletable]).toEqual([600, true, false])
    // Nothing else is deleted meanwhile: the calendar waits for the answer.
    expect(timeOn(api, '2027-01-05', 'plan').deletable).toBe(false)
    expect(calendar.runtime.focusId).toBe('c-question-this')
    choose(calendar, 'this')
    expect(deletions).toEqual([
      {
        event: standup,
        recurrence: {
          scope: 'this',
          occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
          update: { except: ['2027-01-06T10:00'] },
        },
      },
    ])
    expect(calendar.state.question).toBeNull()
    expect(calendar.state.pending.size).toBe(0)
    expect(lastOf(calendar.said)).toBe(
      'Deleted Standup: Wednesday, January 6, 2027, 10:00 to 10:15.',
    )
    expect(calendar.runtime.focusId).toBe('c-day-2027-01-06')
  })

  it('ends the rule before the time for "this and following", and takes the event for "all"', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-06', 'standup', 'Delete')
    choose(calendar, 'following')
    key(calendar, '2027-01-06', 'standup', 'Backspace')
    choose(calendar, 'all')
    expect(deletions.map((one) => one.recurrence)).toEqual([
      {
        scope: 'following',
        occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
        update: { repeat: 'RRULE:FREQ=WEEKLY;UNTIL=20270106T045959Z;BYDAY=MO,WE,FR' },
      },
      {
        scope: 'all',
        occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
      },
    ])
    expect(Object.keys(deletions[1]?.recurrence ?? {})).not.toContain('update')
    // Its first time has no times before it: "this and following" is all of them.
    key(calendar, '2027-01-04', 'standup', 'Delete')
    expect(calendar.state.question?.scopes).toEqual(['this', 'all'])
  })

  it('deletes nothing when the question is called off', () => {
    const calendar = harness(options())
    key(calendar, '2027-01-06', 'standup', 'Delete')
    props(calendar.api().getQuestionCancelProps()).onClick?.({})
    expect(deletions).toEqual([])
    expect(calendar.state.pending.size).toBe(0)
    expect(lastOf(calendar.said)).toBe(
      'Standup stays at Wednesday, January 6, 2027, 10:00 to 10:15',
    )
  })

  it('takes the app’s own answer, and deletes nothing for one there is not', async () => {
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const fixed = harness(options({ repeatScope: 'following' }))
      key(fixed, '2027-01-06', 'standup', 'Delete')
      expect(deletions[0]?.recurrence?.scope).toBe('following')
      // The first time has no "following" of its own.
      key(fixed, '2027-01-04', 'standup', 'Delete')
      expect(deletions).toHaveLength(1)
      expect(lastOf(fixed.said)).toBe('Standup could not be deleted.')
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('cannot delete "following" of its times: it is one of this, all'),
      )
      const asked: unknown[] = []
      const own = harness(
        options({
          repeatScope: (question) => {
            asked.push(question)
            return Promise.resolve('all' as const)
          },
        }),
      )
      key(own, '2027-01-06', 'standup', 'Delete')
      expect(asked).toEqual([
        {
          type: 'delete',
          event: standup,
          occurrence: { start: '2027-01-06T10:00', end: '2027-01-06T10:15', allDay: false },
          start: '2027-01-06T10:00',
          end: '2027-01-06T10:15',
          allDay: false,
          scopes: ['this', 'following', 'all'],
        },
      ])
      expect(timeOn(own.api(), '2027-01-06', 'standup').pending).toBe(true)
      await Promise.resolve()
      await Promise.resolve()
      expect(deletions[1]?.recurrence?.scope).toBe('all')
      expect(own.state.pending.size).toBe(0)
      // The app's own question fails: the time stays, and the calendar says so.
      const broken = harness(options({ repeatScope: () => Promise.reject(new Error('closed')) }))
      key(broken, '2027-01-06', 'standup', 'Delete')
      await Promise.resolve()
      await Promise.resolve()
      expect(deletions).toHaveLength(2)
      expect(broken.state.pending.size).toBe(0)
      expect(lastOf(broken.said)).toBe('Standup could not be deleted.')
    } finally {
      warn.mockRestore()
    }
  })

  it('can always delete all the times, where a move could change only the one', () => {
    // More exceptions than the calendar reads: a move could not move them all.
    const many = Array.from(
      { length: 1001 },
      (_, index) => `2030-01-${String((index % 28) + 1).padStart(2, '0')}T10:00`,
    )
    const calendar = harness(options({ events: [{ ...standup, except: many }] }))
    key(calendar, '2027-01-06', 'standup', 'Delete')
    expect(calendar.state.question?.scopes).toEqual(['this', 'all'])
    choose(calendar, 'this')
    expect(deletions[0]?.recurrence?.update?.except).toEqual([...many, '2027-01-06T10:00'])
  })

  it('says it in the language of the texts', () => {
    const calendar = harness(options(), uz)
    expect(calendar.api().instructions).toContain('Tadbirda Delete yoki Backspace uni o‘chiradi.')
    key(calendar, '2027-01-06', 'standup', 'Delete')
    expect(calendar.api().question?.title).toBe(
      'Standup takrorlanadi: qaysi vaqtlarini o‘chirish kerak?',
    )
    choose(calendar, 'this')
    expect(lastOf(calendar.said)).toMatch(/^Standup o‘chirildi: /u)
    const ru1 = harness(options(), ru)
    key(ru1, '2027-01-05', 'plan', 'Delete')
    expect(lastOf(ru1.said)).toMatch(/^Событие «Plan» удалено: /u)
  })
})

describe('the time zone picker', () => {
  const options = (extra: Partial<CalendarOptions> = {}): CalendarOptions => ({
    date: '2027-01-05',
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1,
    hourCycle: 24,
    view: 'week',
    timeZonePicker: true,
    ...extra,
  })
  const click = (attrs: unknown) => props(attrs).onClick?.({ defaultPrevented: false })
  /** Types in the search field, as the browser would: the whole text of the field. */
  const type = (calendar: ReturnType<typeof harness>, text: string) =>
    props(calendar.api().getZonePickerInputProps()).onInput?.({ target: { value: text } })
  const open = (calendar: ReturnType<typeof harness>) => {
    click(calendar.api().getZoneTriggerProps())
    return calendar.api()
  }
  const zonesOf = (api: CalendarApi) => api.zonePicker?.choices.map((one) => one.timeZone) ?? []
  const activeOf = (api: CalendarApi) => api.zonePicker?.choices.find((one) => one.active)?.timeZone

  it('has no button without `timeZonePicker`, and draws nothing of it', () => {
    const calendar = harness(options({ timeZonePicker: undefined }))
    calendar.state.zonePicker = { query: '', active: null }
    const api = calendar.api()
    expect(api.zoneTrigger).toBeNull()
    expect(api.zonePicker).toBeNull()
    expect(props(api.getRootProps())['data-zone-picker']).toBeUndefined()
    expect(props(api.getHeaderProps()).inert).toBeUndefined()
    click(api.getZoneTriggerProps())
    expect(calendar.state.zonePicker).toEqual({ query: '', active: null })
  })

  it('shows the zone on its button, named for screen readers, and opens over the calendar', () => {
    const calendar = harness(options())
    const api = calendar.api()
    expect(api.zoneTrigger).toEqual({
      timeZone: 'Asia/Tashkent',
      name: 'Tashkent',
      offset: 'UTC+5',
      text: 'Tashkent (UTC+5)',
      label: 'Time zone: Tashkent (UTC+5)',
    })
    expect(api.getZoneTriggerProps()).toMatchObject({
      'data-shapeon': 'calendar-zone-trigger',
      id: 'c-zone-trigger',
      type: 'button',
      'aria-label': 'Time zone: Tashkent (UTC+5)',
      'aria-haspopup': 'dialog',
      'aria-expanded': false,
    })
    const opened = open(calendar)
    expect(calendar.state.zonePicker).toEqual({ query: '', active: 'Asia/Tashkent' })
    expect(calendar.runtime.focusId).toBe('c-zone-picker-input')
    expect(opened.getZoneTriggerProps()).toMatchObject({
      'aria-expanded': true,
      'aria-controls': 'c-zone-picker',
    })
    expect(opened.getRootProps()).toMatchObject({ 'data-zone-picker': '' })
    // The rest of the calendar waits, as for its other dialogs.
    expect(opened.getHeaderProps()).toMatchObject({ inert: true })
    expect(opened.getZonePickerProps()).toMatchObject({
      'data-shapeon': 'calendar-zone-picker',
      id: 'c-zone-picker',
      role: 'dialog',
      'aria-labelledby': 'c-zone-picker-title',
    })
    expect(opened.getZonePickerTitleProps()).toMatchObject({ id: 'c-zone-picker-title' })
    expect(opened.zonePicker).toMatchObject({
      title: 'Time zone',
      search: 'Search by city or UTC offset',
      empty: 'No time zone found',
      cancel: 'Cancel',
    })
    // A press while it is open opens nothing again.
    calendar.state.zonePicker = { query: 'x', active: null }
    click(calendar.api().getZoneTriggerProps())
    expect(calendar.state.zonePicker).toEqual({ query: 'x', active: null })
  })

  it('lists every zone the browser knows, once, by offset and then name, with the keys on its own', () => {
    const calendar = harness(options())
    const api = open(calendar)
    const choices = api.zonePicker?.choices ?? []
    const known = (
      Intl as unknown as { supportedValuesOf(key: string): string[] }
    ).supportedValuesOf('timeZone')
    expect(choices.length).toBe(new Set([...known, 'Asia/Tashkent']).size)
    expect(new Set(choices.map((one) => one.id)).size).toBe(choices.length)
    const minutes = (offset: string) => {
      const found = /^UTC(?:([+-])(\d+)(?::(\d+))?)?$/.exec(offset)
      if (!found) throw new Error(offset)
      const size = Number(found[2] ?? 0) * 60 + Number(found[3] ?? 0)
      return found[1] === '-' ? -size : size
    }
    for (let at = 1; at < choices.length; at++) {
      const before = choices[at - 1] as CalendarZoneChoice
      const after = choices[at] as CalendarZoneChoice
      const order = minutes(before.offset) - minutes(after.offset)
      expect(order < 0 || (order === 0 && before.name <= after.name)).toBe(true)
    }
    const own = choices.filter((one) => one.current)
    expect(own.map((one) => one.timeZone)).toEqual(['Asia/Tashkent'])
    expect(own[0]).toMatchObject({ name: 'Tashkent', offset: 'UTC+5', active: true })
    expect(choices.find((one) => one.timeZone === 'America/New_York')).toMatchObject({
      name: 'New York',
      offset: 'UTC-5',
      current: false,
      active: false,
    })
    // The offsets of the first day shown: summer time in Sydney in January.
    expect(choices.find((one) => one.timeZone === 'Australia/Sydney')?.offset).toBe('UTC+11')
    const option = api.getZoneOptionProps({ choice: own[0] as CalendarZoneChoice })
    expect(option).toMatchObject({
      'data-shapeon': 'calendar-zone-option',
      role: 'option',
      'aria-selected': true,
      'aria-current': 'true',
      'data-highlighted': '',
      'data-current': '',
      'data-value': 'Asia/Tashkent',
    })
    expect(api.getZonePickerInputProps()).toMatchObject({
      role: 'combobox',
      'aria-label': 'Search by city or UTC offset',
      'aria-autocomplete': 'list',
      'aria-expanded': true,
      'aria-controls': 'c-zone-picker-list',
      'aria-activedescendant': own[0]?.id,
      autoComplete: 'off',
    })
    expect(api.getZonePickerListProps()).toMatchObject({
      id: 'c-zone-picker-list',
      role: 'listbox',
      'aria-label': 'Time zone',
    })
  })

  it('finds zones by city, by name, by their name in the texts, and by offset, with GMT for UTC', () => {
    const texts = {
      ...uz,
      calendar: { ...uz.calendar, zoneNames: { 'Asia/Tashkent': 'Toshkent' } },
    }
    const calendar = harness(options(), texts)
    open(calendar)
    type(calendar, 'tosh')
    expect(zonesOf(calendar.api())).toEqual(['Asia/Tashkent'])
    type(calendar, 'TASHKENT')
    expect(zonesOf(calendar.api())).toEqual(['Asia/Tashkent'])
    type(calendar, 'asia/tash')
    expect(zonesOf(calendar.api())).toEqual(['Asia/Tashkent'])
    // Words in any order, each somewhere in it.
    type(calendar, '  york   new ')
    expect(zonesOf(calendar.api())).toEqual(['America/New_York'])
    type(calendar, 'new_york')
    expect(zonesOf(calendar.api())).toEqual(['America/New_York'])
    type(calendar, 'utc+5 ')
    const five = zonesOf(calendar.api())
    expect(five).toContain('Asia/Tashkent')
    expect(five).toContain('Asia/Samarkand')
    expect(five).toContain('Asia/Karachi')
    expect(five).not.toContain('Asia/Dubai')
    type(calendar, 'gmt+5')
    expect(zonesOf(calendar.api())).toEqual(five)
    // The first that matches has the keys.
    expect(calendar.state.zonePicker?.active).toBe(five[0])
    // An offset is its hours, and the minutes typed: UTC+1 is not UTC+10 to UTC+14.
    const offsetsOf = (query: string) => {
      type(calendar, query)
      return [...new Set(calendar.api().zonePicker?.choices.map((one) => one.offset))]
    }
    expect(offsetsOf('utc+1')).toEqual(['UTC+1'])
    expect(offsetsOf('+01')).toEqual(['UTC+1'])
    expect(offsetsOf('utc+5')).toEqual(['UTC+5', 'UTC+5:30', 'UTC+5:45'])
    expect(offsetsOf('utc+5:')).toEqual(['UTC+5', 'UTC+5:30', 'UTC+5:45'])
    expect(offsetsOf('utc+5:3')).toEqual(['UTC+5:30'])
    expect(offsetsOf('utc+05:45')).toEqual(['UTC+5:45'])
    expect(offsetsOf('utc+5:00')).toEqual(['UTC+5'])
    // St. John's is half an hour behind: west before east.
    expect(offsetsOf('utc-3')).toEqual(['UTC-3:30', 'UTC-3'])
    expect(offsetsOf('utc\u22123')).toEqual(offsetsOf('utc-3'))
    expect(offsetsOf('utc+0')).toEqual(['UTC'])
    expect(offsetsOf('utc-0')).toEqual(['UTC'])
    expect(offsetsOf('utc+99')).toEqual([])
    // The other words of a search go with it.
    type(calendar, 'utc+5 tash')
    expect(zonesOf(calendar.api())).toEqual(['Asia/Tashkent'])
    // An apostrophe of any kind is no letter: Farg‘ona is found as fargona and as farg'ona.
    const named = {
      ...uz,
      calendar: { ...uz.calendar, zoneNames: { 'Asia/Samarkand': 'Farg‘ona' } },
    }
    const other = harness(options(), named)
    open(other)
    for (const text of ['fargona', "farg'ona", 'farg`ona', 'fargʻona']) {
      type(other, text)
      expect(zonesOf(other.api())).toEqual(['Asia/Samarkand'])
    }
  })

  it('names a city by its name now, where the browser keeps an old one, and finds it by both', () => {
    const calendar = harness(options({ timeZone: 'Asia/Kolkata' }))
    expect(calendar.api().zoneTrigger).toMatchObject({
      name: 'Kolkata',
      text: 'Kolkata (UTC+5:30)',
    })
    open(calendar)
    for (const text of ['kolkata', 'calcutta']) {
      type(calendar, text)
      expect(calendar.api().zonePicker?.choices.map((one) => one.name)).toEqual(['Kolkata'])
    }
    type(calendar, 'kyiv')
    expect(calendar.api().zonePicker?.choices.map((one) => one.name)).toEqual(['Kyiv'])
  })

  it('says once that nothing is found, and draws its words instead of the zones', () => {
    const calendar = harness(options())
    open(calendar)
    type(calendar, 'atlantis')
    const api = calendar.api()
    expect(api.zonePicker?.choices).toEqual([])
    expect(calendar.state.zonePicker).toEqual({ query: 'atlantis', active: null })
    // The list is empty: the field says it shows none, and the words that say so are read.
    expect(props(api.getZonePickerInputProps())).toMatchObject({
      'aria-activedescendant': undefined,
      'aria-expanded': false,
      'aria-controls': undefined,
    })
    expect(lastOf(calendar.said)).toBe('No time zone found')
    const count = calendar.said.length
    type(calendar, 'atlantisx')
    expect(calendar.said.length).toBe(count)
    type(calendar, 'tash')
    expect(zonesOf(calendar.api())).toEqual(['Asia/Tashkent'])
    // A long text is cut: a search is bounded, whatever is pasted.
    type(calendar, `tash${' '.repeat(50)}${'x'.repeat(5000)}`)
    expect(calendar.state.zonePicker?.query.length).toBe(100)
  })

  it('moves the keys with the arrows and the page keys, stopping at the ends, and Enter chooses', () => {
    const calendar = harness(options())
    open(calendar)
    type(calendar, 'utc+5')
    const five = zonesOf(calendar.api())
    const key = (name: string, extra: Partial<KeyboardEvent> = {}) =>
      press(calendar.api().getZonePickerInputProps(), name, extra)
    expect(activeOf(calendar.api())).toBe(five[0])
    expect(key('ArrowDown').prevented).toBe(true)
    expect(activeOf(calendar.api())).toBe(five[1])
    key('ArrowUp')
    key('ArrowUp')
    expect(activeOf(calendar.api())).toBe(five[0])
    key('PageDown')
    expect(activeOf(calendar.api())).toBe(five[Math.min(10, five.length - 1)])
    for (let at = 0; at < 10; at++) key('PageDown')
    expect(activeOf(calendar.api())).toBe(lastOf(five))
    key('PageUp')
    for (let at = 0; at < 10; at++) key('PageUp')
    expect(activeOf(calendar.api())).toBe(five[0])
    // Keys of a shortcut, or of a word being typed, are the browser's.
    expect(key('ArrowDown', { altKey: true }).prevented).toBe(false)
    expect(key('ArrowDown', { isComposing: true } as Partial<KeyboardEvent>).prevented).toBe(false)
    expect(key('Enter', { keyCode: 229 }).prevented).toBe(false)
    expect(activeOf(calendar.api())).toBe(five[0])
    // With the keys on none, a press goes to the first or the last.
    calendar.state.zonePicker = { query: 'utc+5', active: null }
    key('ArrowUp')
    expect(activeOf(calendar.api())).toBe(lastOf(five))
    calendar.state.zonePicker = { query: 'utc+5', active: null }
    key('ArrowDown')
    expect(activeOf(calendar.api())).toBe(five[0])
    key('ArrowDown')
    const chosen = activeOf(calendar.api())
    expect(chosen).not.toBe('Asia/Tashkent')
    expect(key('Enter').prevented).toBe(true)
    expect(calendar.zones).toEqual([chosen])
    expect(calendar.state.zonePicker).toBeNull()
    expect(calendar.runtime.focusId).toBe('c-zone-trigger')
    const api = calendar.api()
    expect(api.timeZone).toBe(chosen)
    // Said once it is shown, after it is drawn.
    api.settle()
    expect(lastOf(calendar.said)).toBe(`Time zone changed to ${api.zoneTrigger?.text}.`)
  })

  it('chooses a zone by a click, and closes on its own zone, Escape or its button with no change', () => {
    const calendar = harness(options())
    const api = open(calendar)
    const york = api.zonePicker?.choices.find(
      (one) => one.timeZone === 'America/New_York',
    ) as CalendarZoneChoice
    const option = props(api.getZoneOptionProps({ choice: york }))
    let kept = false
    option.onMouseDown?.({
      preventDefault() {
        kept = true
      },
    })
    expect(kept).toBe(true)
    option.onClick?.({ defaultPrevented: false })
    expect(calendar.zones).toEqual(['America/New_York'])
    expect(calendar.api().zoneTrigger?.text).toBe('New York (UTC-5)')
    calendar.api().settle()
    expect(lastOf(calendar.said)).toBe('Time zone changed to New York (UTC-5).')
    // Said once: the next draws say nothing more.
    const once = calendar.said.length
    calendar.api().settle()
    expect(calendar.said.length).toBe(once)
    // Its own zone: it closes, and nothing changes or is said.
    const said = calendar.said.length
    const again = open(calendar)
    press(again.getZonePickerInputProps(), 'Enter')
    expect(calendar.state.zonePicker).toBeNull()
    expect(calendar.zones).toEqual(['America/New_York'])
    expect(calendar.said.length).toBe(said)
    // Escape closes it, and the keys go back to its button; not the Escape that ends a word.
    open(calendar)
    expect(press(calendar.api().getZonePickerProps(), 'Escape', { keyCode: 229 }).prevented).toBe(
      false,
    )
    expect(calendar.state.zonePicker).not.toBeNull()
    calendar.runtime.focusId = undefined
    expect(press(calendar.api().getZonePickerProps(), 'Escape').prevented).toBe(true)
    expect(calendar.state.zonePicker).toBeNull()
    expect(calendar.runtime.focusId).toBe('c-zone-trigger')
    open(calendar)
    expect(calendar.api().getZonePickerCancelProps()).toMatchObject({
      'data-shapeon': 'calendar-zone-picker-cancel',
      type: 'button',
    })
    click(calendar.api().getZonePickerCancelProps())
    expect(calendar.state.zonePicker).toBeNull()
    expect(calendar.zones).toEqual(['America/New_York'])
  })

  it('says a zone chosen only once the calendar shows it: an app that keeps another says nothing', () => {
    const calendar = harness(options())
    // The app keeps its zone, and does not take the one chosen.
    calendar.state.options = { ...calendar.state.options, timeZone: 'Asia/Tashkent' }
    const kept = calendar.state.options
    const api = open(calendar)
    const york = api.zonePicker?.choices.find(
      (one) => one.timeZone === 'America/New_York',
    ) as CalendarZoneChoice
    const said = calendar.said.length
    props(api.getZoneOptionProps({ choice: york })).onClick?.({ defaultPrevented: false })
    expect(calendar.zones).toEqual(['America/New_York'])
    calendar.state.options = kept
    calendar.api().settle()
    expect(calendar.said.length).toBe(said)
    expect(calendar.api().zoneTrigger?.text).toBe('Tashkent (UTC+5)')
    // Taken later, it is said then; a zone set another way meanwhile is not the one chosen.
    calendar.state.options = { ...kept, timeZone: 'America/New_York' }
    calendar.api().settle()
    expect(lastOf(calendar.said)).toBe('Time zone changed to New York (UTC-5).')
    const other = harness(options())
    const first = open(other)
    const london = first.zonePicker?.choices.find(
      (one) => one.timeZone === 'Europe/London',
    ) as CalendarZoneChoice
    props(first.getZoneOptionProps({ choice: london })).onClick?.({ defaultPrevented: false })
    other.state.options = { ...other.state.options, timeZone: 'Europe/Paris' }
    other.api().settle()
    other.state.options = { ...other.state.options, timeZone: 'Europe/London' }
    const before = other.said.length
    other.api().settle()
    expect(other.said.length).toBe(before)
  })

  it('offers the zones of a list, each once, with its own among them, and warns of the others', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const calendar = harness(
      options({
        timeZonePicker: ['Europe/Moscow', 'Nowhere/Land', 'Europe/Moscow', 'UTC', 42 as never],
      }),
    )
    const api = open(calendar)
    expect(zonesOf(api)).toEqual(['UTC', 'Europe/Moscow', 'Asia/Tashkent'])
    expect(api.zonePicker?.choices[0]).toMatchObject({ name: 'UTC', offset: 'UTC' })
    expect(error).toHaveBeenCalledWith(
      '[shapeon] Calendar: the browser does not know the time zone "Nowhere/Land".',
    )
    expect(error).toHaveBeenCalledWith(
      '[shapeon] Calendar: the browser does not know the time zone "42".',
    )
    // UTC says its offset in its name: it is not said twice.
    const utc = api.zonePicker?.choices[0] as CalendarZoneChoice
    props(api.getZoneOptionProps({ choice: utc })).onClick?.({ defaultPrevented: false })
    calendar.api().settle()
    expect(lastOf(calendar.said)).toBe('Time zone changed to UTC.')
    expect(calendar.api().zoneTrigger).toMatchObject({ text: 'UTC', label: 'Time zone: UTC' })
    const wrong = harness(options({ timeZonePicker: 'yes' as never }))
    expect(wrong.api().zoneTrigger).toBeNull()
    expect(error).toHaveBeenCalledWith(
      "[shapeon] Calendar: `timeZonePicker` is `true`, or a list of time zones, as `['Asia/Tashkent']`.",
    )
    error.mockRestore()
  })

  it('takes a zone from `setTimeZone`, one the browser knows', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const calendar = harness(options({ timeZonePicker: undefined }))
    calendar.api().setTimeZone('Asia/Tashkent')
    expect(calendar.zones).toEqual([])
    calendar.api().setTimeZone('Europe/Berlin')
    expect(calendar.zones).toEqual(['Europe/Berlin'])
    calendar.api().setTimeZone('Atlantis/City')
    expect(calendar.zones).toEqual(['Europe/Berlin'])
    expect(error).toHaveBeenCalledWith(
      '[shapeon] Calendar: setTimeZone takes a time zone the browser knows, not "Atlantis/City".',
    )
    error.mockRestore()
  })

  it('has its words in Uzbek and Russian', () => {
    const table = [
      [uz, 'Vaqt mintaqasi: Tashkent (UTC+5)', 'Vaqt mintaqasi o‘zgardi: New York (UTC-5).'],
      [ru, 'Часовой пояс: Tashkent (UTC+5)', 'Часовой пояс изменён: New York (UTC-5).'],
    ] as const
    for (const [texts, label, chosen] of table) {
      const calendar = harness(options(), texts)
      expect(calendar.api().zoneTrigger?.label).toBe(label)
      const api = open(calendar)
      expect(api.zonePicker?.title).toBe(texts.calendar.zonePicker.title)
      type(calendar, 'new york')
      press(calendar.api().getZonePickerInputProps(), 'Enter')
      calendar.api().settle()
      expect(lastOf(calendar.said)).toBe(chosen)
    }
  })
})
