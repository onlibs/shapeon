/**
 * Fuzz tests: the parsers read random and hostile text, as a paste, an address or a server could
 * give it. They never throw, never take long, return a value of the right kind, and what they
 * write they read back the same. The random is seeded: a failure repeats.
 */
import { describe, expect, it } from 'vitest'
import { plain } from './attrs'
import {
  type CalendarDrag,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarState,
  connectCalendar,
  createCalendarRuntime,
} from './calendar'
import { dataTableQuery, queryFromSearchParams, queryToSearchParams } from './data-table'
import { formatIsoDate, type IsoDate, parseTypedDate, toCalendarDate } from './date-picker'
import { editMask, formatMask, isComplete, maskValue, readMask } from './mask-input'
import { numberShape } from './numbers'
import { clip, maxText, safeHref } from './safe'
import { en, ru, uz, withTexts } from './texts'
import { dayNumber, isoOfDay, momentOfWall, readMoment, timeZoneOf, wallTimeOf } from './time'

const runs = 1500

/** mulberry32: small, fast and the same everywhere. */
function random(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1))
  const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)] as T
  return { next, int, pick }
}

// Invisible and direction characters are built here, so that the source itself stays plain text.
const invisible = [0x00a0, 0x202f, 0x200b, 0x202e, 0x0000, 0x0009, 0x000a, 0x0301].map((code) =>
  String.fromCharCode(code),
)
const pieces = [
  ...invisible,
  ...['0', '1', '7', '9', '00', '12', '1234', '.', ',', ' ', "'", '’', '-', '−', '–', '+'],
  ...['e', 'E', '%', '$', 'so‘m', 'сум', '₽', '/', '|', ':', '(', ')', '#', 'a', 'Z', 'я', 'ў'],
  ...['٣', '١', '😀', '__proto__', 'constructor', 'javascript:', '{"from":"1"}', '[]', '{', '}'],
  ...['\\', '"', '<script>', 'NaN', 'Infinity', '1e999', '-0'],
]

/** Hostile text: pieces glued at random, sometimes very long. */
function hostile(r: ReturnType<typeof random>): string {
  const count = r.next() < 0.02 ? r.int(2000, 6000) : r.int(0, 24)
  let text = ''
  for (let i = 0; i < count; i++) text += r.pick(pieces)
  return text
}

/** A call that must finish fast even on the longest text: generous, for a busy machine. */
function quick<T>(call: () => T): T {
  const start = performance.now()
  const value = call()
  expect(performance.now() - start).toBeLessThan(1000)
  return value
}

describe('fuzz: numbers', () => {
  const shapes = [
    numberShape('en-US', undefined),
    numberShape('en-US', { maximumFractionDigits: 2 }),
    numberShape('de-DE', { maximumFractionDigits: 2 }),
    numberShape('en-IN', { maximumFractionDigits: 2 }),
    numberShape('uz-UZ', { maximumFractionDigits: 2 }, uz.number),
    numberShape('ru-RU', { maximumFractionDigits: 2 }, ru.number),
    numberShape('uz-UZ', { style: 'currency', currency: 'UZS' }, uz.number),
    numberShape('en-US', { style: 'percent', maximumFractionDigits: 2 }),
  ]

  it('reads any text without throwing: a number or NaN, and a yes or no', () => {
    const r = random(1)
    for (let i = 0; i < runs; i++) {
      const text = hostile(r)
      for (const shape of shapes) {
        expect(typeof quick(() => shape.parse(text))).toBe('number')
        expect(typeof quick(() => shape.partial(text))).toBe('boolean')
      }
    }
  })

  it('does not read a text longer than a number can be', () => {
    for (const shape of shapes) {
      expect(shape.parse('1'.repeat(5000))).toBeNaN()
      expect(shape.partial('1'.repeat(5000))).toBe(false)
      expect(shape.parse(null as unknown as string)).toBeNaN()
    }
  })

  it('reads back what it writes', () => {
    const r = random(2)
    for (let i = 0; i < runs; i++) {
      const value = r.int(-999_999_999, 999_999_999) / 100
      for (const shape of shapes.slice(0, 7))
        expect(shape.parse(shape.format(value))).toBeCloseTo(value, 6)
    }
  })
})

describe('fuzz: dates', () => {
  const shapes: [string, string | undefined][] = [
    ['en-US', undefined],
    ['en-US', 'mm/dd/yyyy'],
    ['uz-UZ', 'dd.mm.yyyy'],
    ['ru-RU', 'dd.mm.yyyy'],
    ['de-DE', 'yyyy-mm-dd'],
    ['uz-UZ', 'dd|mm|yyyy'],
  ]

  it('reads any text as a real day or none', () => {
    const r = random(3)
    for (let i = 0; i < runs; i++) {
      const text = hostile(r)
      for (const [locale, format] of shapes) {
        const day = quick(() => parseTypedDate(text, locale, format))
        if (day !== undefined) {
          expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
          expect(toCalendarDate(day)).toBeDefined()
        }
      }
    }
  })

  it('does not read a text longer than a day can be', () => {
    expect(parseTypedDate(`2026-12-18${' '.repeat(100)}`, 'en-US')).toBeUndefined()
    expect(parseTypedDate(null as unknown as string, 'en-US')).toBeUndefined()
  })

  it('reads back the day it writes', () => {
    const r = random(4)
    for (let i = 0; i < runs; i++) {
      const date = new Date(Date.UTC(r.int(1900, 2099), r.int(0, 11), r.int(1, 28)))
      const day = date.toISOString().slice(0, 10) as IsoDate
      for (const [locale, format] of shapes)
        expect(parseTypedDate(formatIsoDate(day, locale, format), locale, format)).toBe(day)
    }
  })
})

describe('fuzz: times and events', () => {
  const zones = [
    'UTC',
    'Asia/Tashkent',
    'America/New_York',
    'Asia/Kathmandu',
    'Australia/Lord_Howe',
  ]
  const moments = [
    ...['2027-01-05', '2027-01-05T09:00', '2027-03-14T02:30', '2027-11-07T01:30', 'T', '-', ':'],
    ...['2027-01-05T09:00:00.123456789Z', '+05:00', '-14:00', 'z', '9999-12-31', '0999-01-01'],
    ...['2027-02-29', '2027-13-01', '24:00', '2027-01-05 09:00', '\u0000', '٢٠٢٧'],
  ]
  /** Hostile text with real pieces of moments in it. */
  const momentish = (r: ReturnType<typeof random>) =>
    r.next() < 0.5 ? r.pick(moments) + (r.next() < 0.5 ? r.pick(moments) : '') : hostile(r)

  it('reads any text as a moment or none, and any text as a day or none', () => {
    const r = random(11)
    for (let i = 0; i < runs; i++) {
      const text = momentish(r)
      for (const zone of zones) {
        const moment = quick(() => readMoment(text, zone))
        if (moment) {
          expect(Number.isFinite(moment.ms)).toBe(true)
          expect(typeof moment.dateOnly).toBe('boolean')
        }
      }
      const day = quick(() => dayNumber(text))
      if (day !== undefined) {
        expect(Number.isInteger(day)).toBe(true)
        expect(dayNumber(isoOfDay(day))).toBe(day)
      }
      expect(quick(() => timeZoneOf(text)) ?? 'none').toEqual(expect.any(String))
    }
  })

  it('gives back the wall time of any moment, in every zone', () => {
    const r = random(12)
    for (let i = 0; i < runs; i++) {
      // From 1000 to 9999, the years the engine takes.
      const ms = Date.UTC(r.int(1000, 9999), r.int(0, 11), r.int(1, 28), r.int(0, 23), r.int(0, 59))
      for (const zone of zones) {
        const wall = wallTimeOf(ms, zone)
        expect(wallTimeOf(momentOfWall(wall, zone), zone)).toEqual(wall)
      }
    }
  })

  it('draws a month, a week or a day of hostile events without throwing, fast, with no colour that is not one', () => {
    const r = random(13)
    const error = console.error
    console.error = () => {}
    try {
      for (let i = 0; i < 60; i++) {
        const events = Array.from(
          { length: r.int(0, 40) },
          (_, at): CalendarEventData => ({
            value: at,
            label: hostile(r),
            start: momentish(r),
            ...(r.next() < 0.7 && { end: momentish(r) }),
            ...(r.next() < 0.3 && { timeZone: r.next() < 0.5 ? r.pick(zones) : hostile(r) }),
            ...(r.next() < 0.4 && { color: r.next() < 0.5 ? 'url(x)' : hostile(r) }),
            ...(r.next() < 0.2 && { allDay: r.next() < 0.5 }),
          }),
        )
        const api = quick(() =>
          connectCalendar(
            {
              id: 'f',
              date: r.next() < 0.8 ? '2027-01-05' : (hostile(r) as IsoDate),
              view:
                r.next() < 0.9 ? r.pick(['month', 'week', 'day'] as const) : (hostile(r) as never),
              focused: null,
              item: null,
              expanded: [],
              options: {
                events,
                timeZone: r.pick(zones),
                maxEvents: r.int(0, 5),
                ...(r.next() < 0.3 && {
                  workingHours: (r.next() < 0.5
                    ? { start: hostile(r), end: hostile(r), days: [hostile(r), r.int(-2, 9)] }
                    : hostile(r)) as never,
                }),
                ...(r.next() < 0.3 && { views: [hostile(r), 'week'] as never }),
                ...(r.next() < 0.3 && {
                  snap: (r.next() < 0.5 ? r.int(-5, 90) : hostile(r)) as never,
                }),
                ...(r.next() < 0.4 && {
                  timeZonePicker: (r.next() < 0.4
                    ? true
                    : r.next() < 0.7
                      ? [hostile(r), r.pick(zones), hostile(r)]
                      : hostile(r)) as never,
                }),
              },
              texts: r.pick([en, uz, ru]),
              mounted: true,
              drag: null,
              pending: new Map(),
              question: null,
              creating: null,
              editing: null,
              zonePicker:
                r.next() < 0.5
                  ? { query: hostile(r), active: r.next() < 0.5 ? r.pick(zones) : hostile(r) }
                  : null,
              announcement: '',
            },
            {
              setDate: () => {},
              setView: () => {},
              setFocused: () => {},
              setExpanded: () => {},
              setDrag: () => {},
              setPending: () => {},
              setQuestion: () => {},
              setCreating: () => {},
              setEditing: () => {},
              setZonePicker: () => {},
              setTimeZone: () => {},
              announce: () => {},
            },
            createCalendarRuntime(),
            plain,
          ),
        )
        const days = api.weeks.flatMap((week) => week.days)
        for (const event of days.flatMap((day) => [...day.events, ...day.timed])) {
          const style = (api.getEventProps({ event }) as { style: Record<string, unknown> }).style
          const color = String(style['--shapeon-calendar-event-color'] ?? '')
          expect(color).not.toMatch(/url\(|[;{}]/i)
          if (event.area === 'times') {
            expect(event.from).toBeGreaterThanOrEqual(0)
            expect(event.to).toBeLessThanOrEqual(1440)
            expect(event.to).toBeGreaterThanOrEqual(event.from)
            expect(event.lane).toBeLessThan(event.lanes)
          }
        }
        for (const day of days) {
          const style = (api.getColumnProps({ day }) as { style?: Record<string, unknown> }).style
          for (const value of Object.values(style ?? {})) expect(typeof value).toBe('number')
        }
        // The zones of the picker: each one the browser knows, once, whatever was searched.
        const picked = api.zonePicker?.choices ?? []
        expect(new Set(picked.map((one) => one.timeZone)).size).toBe(picked.length)
        expect(picked.filter((one) => one.active).length).toBeLessThanOrEqual(1)
        for (const one of picked) expect(typeof one.offset).toBe('string')
      }
    } finally {
      console.error = error
    }
  })

  it('writes every move by the keys, of hostile events in hostile zones, as times it reads back', () => {
    const r = random(29)
    const error = console.error
    console.error = () => {}
    let told = 0
    try {
      for (let i = 0; i < 80; i++) {
        const zone = r.pick(zones)
        const events = Array.from(
          { length: r.int(1, 12) },
          (_, at): CalendarEventData => ({
            value: at,
            label: `e${at}`,
            start:
              r.next() < 0.8
                ? `2027-01-0${r.int(4, 9)}T${String(r.int(0, 23)).padStart(2, '0')}:${String(r.int(0, 59)).padStart(2, '0')}${r.pick(['', 'Z', '+05:30', '-08:00'])}`
                : momentish(r),
            ...(r.next() < 0.7 && { end: momentish(r) }),
            ...(r.next() < 0.3 && { timeZone: r.next() < 0.7 ? r.pick(zones) : hostile(r) }),
            ...(r.next() < 0.2 && { allDay: r.next() < 0.5 }),
          }),
        )
        const changes: CalendarEventChange[] = []
        const state: CalendarState = {
          id: 'm',
          date: '2027-01-05',
          view: r.pick(['month', 'week', 'day'] as const),
          focused: null,
          item: null,
          expanded: [],
          options: {
            events,
            timeZone: zone,
            snap: r.pick([1, 5, 15, 60, 7]),
            onEventChange: (change) => {
              changes.push(change)
            },
          },
          texts: r.pick([en, uz, ru]),
          mounted: true,
          drag: null,
          pending: new Map(),
          question: null,
          creating: null,
          editing: null,
          zonePicker: null,
          announcement: '',
        }
        const actions = {
          setDate: (date: string) => {
            state.date = date
          },
          setView: () => {},
          setFocused: () => {},
          setExpanded: () => {},
          setDrag: (drag: CalendarDrag | null) => {
            state.drag = drag
          },
          setPending: () => {},
          setQuestion: () => {},
          setCreating: () => {},
          setEditing: () => {},
          setZonePicker: () => {},
          setTimeZone: () => {},
          announce: () => {},
        }
        const runtime = createCalendarRuntime()
        const draw = () => connectCalendar(state, actions, runtime, plain)
        const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown']
        const movable = draw()
          .weeks.flatMap((week) => week.days)
          .flatMap((day) => [...day.events, ...day.timed])
          .filter((one) => one.movable)
        for (const chosen of movable.slice(0, 3)) {
          const element = document.createElement('div')
          const press = (key: string, shiftKey: boolean) => {
            const api = quick(draw)
            const one = api.weeks
              .flatMap((week) => week.days)
              .flatMap((day) => [...day.events, ...day.timed])
              .find((part) => part.event.value === chosen.event.value)
            if (!one) return false
            const attrs = api.getEventProps({ event: one }) as Record<string, unknown>
            ;(attrs.onKeyDown as (event: unknown) => void)({
              key,
              shiftKey,
              altKey: false,
              ctrlKey: false,
              metaKey: false,
              repeat: false,
              target: element,
              currentTarget: element,
              preventDefault() {},
              stopPropagation() {},
            })
            return true
          }
          if (!press(r.pick(keys), true)) continue
          for (let step = r.int(0, 12); step > 0; step--) if (!press(r.pick(keys), false)) break
          press('Enter', false)
          state.drag = null
        }
        told += changes.length
        for (const change of changes) {
          if (change.allDay) {
            const first = dayNumber(change.start) as number
            expect(first).toBeTypeOf('number')
            expect(dayNumber(change.end)).toBeGreaterThanOrEqual(first)
            continue
          }
          const own = timeZoneOf(change.event.timeZone) ?? zone
          const start = readMoment(change.start, own)
          const end = readMoment(change.end, own)
          expect(start, change.start).toBeDefined()
          expect(end, change.end).toBeDefined()
          expect((end?.ms ?? 0) >= (start?.ms ?? 0)).toBe(true)
        }
      }
      // The moves were made: the checks above were not of nothing.
      expect(told).toBeGreaterThan(60)
    } finally {
      console.error = error
    }
  })
})

describe('fuzz: masks', () => {
  const masks = [
    '+998 (##) ###-##-##',
    '#### #### #### ####',
    '##.##.####',
    'AA ######',
    '***-***',
  ].map(readMask)

  // A second here, several on a slow runner with the other tests beside it: 30 s, not 5.
  it('keeps any paste, typing or value from a server inside the mask', () => {
    const r = random(5)
    for (let i = 0; i < runs; i++) {
      const before = hostile(r)
      const after = hostile(r)
      for (const mask of masks) {
        const value = quick(() => maskValue(mask, after))
        expect(value.length).toBeLessThanOrEqual(mask.at.length * 2)
        const text = quick(() => formatMask(mask, value))
        // Each character stands where the mask allows it: a digit in a digit's place, a sign of
        // the mask in its own.
        Array.from(text).forEach((char, place) => {
          const slot = mask.places[place]
          if (slot instanceof RegExp) expect(slot.test(char)).toBe(true)
          else expect(char).toBe(slot)
        })
        expect(text.length).toBeLessThanOrEqual(mask.places.length * 2)
        expect(typeof isComplete(mask, value)).toBe('boolean')
        expect(maskValue(mask, after + '9'.repeat(maxText))).toBe(
          maskValue(mask, clip(after + '9'.repeat(maxText))),
        )
        const edit = quick(() => editMask(mask, before, after))
        expect(typeof edit.text).toBe('string')
        expect(edit.caret).toBeGreaterThanOrEqual(0)
        expect(edit.caret).toBeLessThanOrEqual(edit.text.length)
      }
    }
  }, 30_000)
})

describe('fuzz: data table address', () => {
  const keys = ['city', 'status', 'price', 'a1', 'x_y']
  const values = (r: ReturnType<typeof random>): unknown => {
    const kind = r.int(0, 2)
    const word = () =>
      `${r.pick(['Toshkent', 'a b', '1,5', 'x&y=z', '%20', 'ў', '-', '{'])}${r.int(0, 99)}`
    if (kind === 0) return word()
    if (kind === 1) return Array.from({ length: r.int(1, 3) }, word)
    return { from: String(r.int(0, 50)), to: String(r.int(51, 99)) }
  }

  it('reads back the query it writes', () => {
    const r = random(6)
    for (let i = 0; i < runs; i++) {
      const filters: Record<string, unknown> = {}
      for (const key of keys) if (r.next() < 0.5) filters[key] = values(r)
      const query = dataTableQuery({
        sort:
          r.next() < 0.5
            ? { key: r.pick(keys), direction: r.pick(['asc', 'desc'] as const) }
            : null,
        // By characters: half an emoji is no text that an input gives, and an address turns it into �.
        search: r.next() < 0.5 ? Array.from(hostile(r)).slice(0, 40).join('') : '',
        filters,
        page: r.int(1, 500),
        pageSize: r.pick([10, 25, 50, 100]),
      })
      const back = queryFromSearchParams(queryToSearchParams(query).toString())
      expect(back).toEqual(query)
    }
  })

  it('reads a long address up to its bounds', () => {
    const long = 'x'.repeat(maxText + 100)
    const params = new URLSearchParams({
      q: long,
      cursor: long,
      [`f.${'k'.repeat(300)}`]: '1',
      'f.city': long,
    })
    const query = queryFromSearchParams(params)
    expect(query.search).toHaveLength(maxText)
    expect(query.cursor).toHaveLength(maxText)
    expect(query.filters.city).toHaveLength(maxText)
    expect(Object.keys(query.filters)).toEqual(['city'])
  })

  it('takes any address without touching a prototype', () => {
    const r = random(7)
    const traps = [
      'f.__proto__',
      'f.__proto__[]',
      'f.constructor',
      'f.prototype[]',
      'f.toString',
      'f.',
    ]
    for (let i = 0; i < runs; i++) {
      const params = new URLSearchParams()
      for (let j = r.int(0, 6); j > 0; j--) {
        params.append(r.next() < 0.5 ? r.pick(traps) : hostile(r).slice(0, 30), hostile(r))
      }
      const query = quick(() => queryFromSearchParams(params))
      expect(Object.getPrototypeOf(query.filters)).toBe(Object.prototype)
      expect(({} as Record<string, unknown>).polluted).toBeUndefined()
      expect(Number.isInteger(query.page) && query.page >= 1).toBe(true)
    }
  })
})

describe('hostile input', () => {
  it('blocks links that run code, however they are written', () => {
    for (const href of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      ' javascript:alert(1)',
      '\u0000javascript:alert(1)',
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      'vbscript:msgbox(1)',
      'data:text/html,<script>alert(1)</script>',
      'blob:https://onlibs.dev/1b2c',
      'filesystem:https://onlibs.dev/temporary/a.html',
    ])
      expect(safeHref(href)).toBeUndefined()
    for (const href of [
      '/orders',
      '?page=2',
      '#top',
      'https://onlibs.dev',
      'mailto:a@b.uz',
      'tel:+998901234567',
      'page:2',
    ])
      expect(safeHref(href)).toBe(href)
    expect(safeHref('')).toBeUndefined()
    expect(safeHref(undefined)).toBeUndefined()
  })

  it('takes only known groups of words from a file', () => {
    const file = JSON.parse(
      '{"__proto__":{"combobox":{"empty":"x"}},"constructor":{"a":1},"unknown":{"b":2},"combobox":{"empty":"Hech narsa"}}',
    )
    const texts = withTexts(en, file)
    expect(Object.getPrototypeOf(texts)).toBe(Object.prototype)
    expect(Object.keys(texts).sort()).toEqual(Object.keys(en).sort())
    // The numbers are a group too, though `en` leaves them to the browser.
    expect(withTexts(en, { number: uz.number }).number).toBe(uz.number)
    expect(Object.keys(texts)).not.toContain('constructor')
    expect(texts.combobox.empty).toBe('Hech narsa')
    expect(texts.combobox.clear).toBe(en.combobox.clear)
  })

  it('cuts text to what a parser reads', () => {
    expect(clip('a'.repeat(maxText + 10)).length).toBe(maxText)
    expect(clip('abc')).toBe('abc')
  })
})
