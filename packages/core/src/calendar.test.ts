import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  type CalendarActions,
  type CalendarApi,
  type CalendarDayView,
  type CalendarEventData,
  type CalendarOptions,
  type CalendarState,
  calendarColor,
  calendarPlaced,
  calendarTimeLayout,
  calendarWeekLayout,
  connectCalendar,
  createCalendarRuntime,
} from './calendar'
import { en, ru, uz } from './texts'
import { dayNumber, localTimeZone } from './time'

const day = (iso: string) => dayNumber(iso) as number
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
  }
  const runtime = createCalendarRuntime()
  const dates: string[] = []
  const views: string[] = []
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
  }
  const api = () => connectCalendar(state, actions, runtime, plain) as CalendarApi
  return { state, runtime, api, dates, views }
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
    expect(api.views).toEqual(['month', 'week', 'day'])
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
    expect(api.hours[9]).toEqual({ hour: 9, label: '09:00' })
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
    const bad = harness({ ...rest, views: ['year', 'day', 'day'] as never }).api()
    expect(bad.views).toEqual(['day'])
    expect(harness({ ...rest, views: 'week' as never }).api().views).toEqual([
      'month',
      'week',
      'day',
    ])
    expect(harness({ ...rest, view: 'year' as never }).api().view).toBe('month')
    // The app may show a view the header does not offer: it is shown, with no button pressed.
    const other = harness({ ...rest, views: ['week', 'day'], view: 'month' }).api()
    expect(other.view).toBe('month')
    expect(
      other.views.map((view) => props(other.getViewTriggerProps({ view }))['aria-pressed']),
    ).toEqual([false, false])
    harness(rest)
      .api()
      .setView('year' as never)
    const said = vi.mocked(console.error).mock.calls.map(([text]) => String(text))
    expect(said.some((text) => text.includes('`views` is a list'))).toBe(true)
    expect(said.some((text) => text.includes('not "year"'))).toBe(true)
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
