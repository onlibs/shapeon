import { describe, expect, it, vi } from 'vitest'
import {
  addMonths,
  clockChangesIn,
  dayInZone,
  dayNumber,
  firstOfMonth,
  isoOfDay,
  momentOfWall,
  monthOfDay,
  offsetAt,
  readMoment,
  startOfDayIn,
  startOfWeekOf,
  timeOfDayIn,
  timeZoneOf,
  wallTimeOf,
  weekdayOfDay,
} from './time'

const at = (iso: string) => Date.parse(iso)
const day = (iso: string) => dayNumber(iso) as number
const hour = 3_600_000

describe('days', () => {
  it('counts days from 1970-01-01 and writes them back', () => {
    expect(dayNumber('1970-01-01')).toBe(0)
    expect(dayNumber('1970-01-02')).toBe(1)
    expect(dayNumber('1969-12-31')).toBe(-1)
    expect(isoOfDay(day('2027-01-05'))).toBe('2027-01-05')
    expect(isoOfDay(day('1000-01-01'))).toBe('1000-01-01')
    expect(isoOfDay(day('9999-12-31'))).toBe('9999-12-31')
    // Every day of four years, leap day included, goes there and back.
    for (let one = day('2027-01-01'); one < day('2031-01-01'); one++)
      expect(dayNumber(isoOfDay(one))).toBe(one)
  })

  it('takes only real days in ISO text', () => {
    for (const no of [
      '2027-02-29',
      '2027-02-30',
      '2028-13-01',
      '2027-00-10',
      '2027-01-00',
      '2027-1-5',
      '27-01-05',
      '0999-12-31',
      ' 2027-01-05',
      '2027-01-05T10:00',
      '２０２７-01-05',
      '',
      undefined,
      null,
      20270105,
      {},
    ])
      expect(dayNumber(no), String(no)).toBeUndefined()
    expect(dayNumber('2028-02-29')).toBe(day('2028-03-01') - 1)
  })

  it('knows the weekday, the month and the week of a day', () => {
    // 2027 starts on a Friday.
    expect(weekdayOfDay(day('2027-01-01'))).toBe(5)
    expect(weekdayOfDay(day('1969-12-28'))).toBe(0)
    expect(monthOfDay(day('2028-02-29'))).toEqual({ year: 2028, month: 2, day: 29 })
    expect(isoOfDay(firstOfMonth(2027, 13))).toBe('2028-01-01')
    expect(isoOfDay(firstOfMonth(2027, 0))).toBe('2026-12-01')
    expect(isoOfDay(startOfWeekOf(day('2027-01-01'), 1))).toBe('2026-12-28')
    expect(isoOfDay(startOfWeekOf(day('2027-01-01'), 0))).toBe('2026-12-27')
    expect(isoOfDay(startOfWeekOf(day('2027-01-01'), 6))).toBe('2026-12-26')
    // A Monday is the first day of its own week.
    expect(isoOfDay(startOfWeekOf(day('2027-01-04'), 1))).toBe('2027-01-04')
  })

  it('moves by months, to the last day of a shorter one', () => {
    expect(isoOfDay(addMonths(day('2027-01-31'), 1))).toBe('2027-02-28')
    expect(isoOfDay(addMonths(day('2028-01-31'), 1))).toBe('2028-02-29')
    expect(isoOfDay(addMonths(day('2027-03-31'), -1))).toBe('2027-02-28')
    expect(isoOfDay(addMonths(day('2027-01-15'), 12))).toBe('2028-01-15')
    expect(isoOfDay(addMonths(day('2027-01-15'), -13))).toBe('2025-12-15')
  })
})

describe('time zones', () => {
  it('knows the zones of the browser, by their own names', () => {
    expect(timeZoneOf('Asia/Tashkent')).toBe('Asia/Tashkent')
    expect(timeZoneOf('asia/tashkent')).toBe('Asia/Tashkent')
    expect(timeZoneOf('UTC')).toBe('UTC')
    for (const no of ['', 'Nowhere/City', 'Asia/Tashkent\u0000', 'x'.repeat(200), 5, null])
      expect(timeZoneOf(no), String(no)).toBeUndefined()
  })

  it('keeps no text too long to be a zone', () => {
    const set = vi.spyOn(Map.prototype, 'set')
    const long = `Asia/${'x'.repeat(100)}`
    expect(timeZoneOf(long)).toBeUndefined()
    expect(set.mock.calls.some(([key]) => typeof key === 'string' && key.includes(long))).toBe(
      false,
    )
    set.mockRestore()
  })

  it('tells the wall time and the offset of a moment', () => {
    expect(wallTimeOf(at('2027-01-05T05:00:00Z'), 'Asia/Tashkent')).toEqual({
      year: 2027,
      month: 1,
      day: 5,
      hour: 10,
      minute: 0,
      second: 0,
    })
    expect(offsetAt(at('2027-01-05T00:00:00Z'), 'Asia/Tashkent')).toBe(5 * hour)
    expect(offsetAt(at('2027-01-05T00:00:00Z'), 'Asia/Kathmandu')).toBe(5.75 * hour)
    expect(offsetAt(at('2027-01-05T00:00:00Z'), 'America/New_York')).toBe(-5 * hour)
    expect(offsetAt(at('2027-07-05T00:00:00Z'), 'America/New_York')).toBe(-4 * hour)
    // Lord Howe Island moves its clocks by half an hour.
    expect(offsetAt(at('2027-01-05T00:00:00Z'), 'Australia/Lord_Howe')).toBe(11 * hour)
    expect(offsetAt(at('2027-07-05T00:00:00Z'), 'Australia/Lord_Howe')).toBe(10.5 * hour)
    // Midnight is 0, never 24.
    expect(wallTimeOf(at('2027-01-04T19:00:00Z'), 'Asia/Tashkent').hour).toBe(0)
  })

  it('reads midnight as 0 from engines that write it as 24', () => {
    const parts = (hour: string): Intl.DateTimeFormatPart[] => [
      { type: 'month', value: '1' },
      { type: 'literal', value: '/' },
      { type: 'day', value: '5' },
      { type: 'literal', value: '/' },
      { type: 'year', value: '2027' },
      { type: 'literal', value: ', ' },
      { type: 'hour', value: hour },
      { type: 'literal', value: ':' },
      { type: 'minute', value: '00' },
      { type: 'literal', value: ':' },
      { type: 'second', value: '00' },
    ]
    const spy = vi
      .spyOn(Intl.DateTimeFormat.prototype, 'formatToParts')
      .mockReturnValueOnce(parts('24'))
    expect(wallTimeOf(at('2027-01-05T00:00:00Z'), 'UTC').hour).toBe(0)
    spy.mockRestore()
  })

  it('finds the moment of a wall time, also on the nights the clocks change', () => {
    const wall = (text: string) => {
      const [date, time] = text.split('T')
      const { year, month, day: date0 } = monthOfDay(day(date as string))
      const [h, m] = (time as string).split(':').map(Number)
      return { year, month, day: date0, hour: h as number, minute: m as number, second: 0 }
    }
    expect(momentOfWall(wall('2027-01-05T10:00'), 'Asia/Tashkent')).toBe(at('2027-01-05T05:00Z'))
    // New York skips 02:00 to 03:00 on 2027-03-14: 02:30 is taken after the jump, as 03:30.
    expect(momentOfWall(wall('2027-03-14T02:30'), 'America/New_York')).toBe(at('2027-03-14T07:30Z'))
    expect(momentOfWall(wall('2027-03-14T01:59'), 'America/New_York')).toBe(at('2027-03-14T06:59Z'))
    expect(momentOfWall(wall('2027-03-14T03:00'), 'America/New_York')).toBe(at('2027-03-14T07:00Z'))
    // It passes 01:30 twice on 2027-11-07: the first one, still in summer time.
    expect(momentOfWall(wall('2027-11-07T01:30'), 'America/New_York')).toBe(at('2027-11-07T05:30Z'))
    expect(momentOfWall(wall('2027-11-07T02:00'), 'America/New_York')).toBe(at('2027-11-07T07:00Z'))
    // Every quarter hour of the night before, in and after both changes goes there and back.
    for (const night of ['2027-03-14', '2027-11-07'])
      for (let minutes = -60; minutes < 60 * 5; minutes += 15) {
        const moment = startOfDayIn(day(night), 'America/New_York') + minutes * 60_000
        const back = wallTimeOf(moment, 'America/New_York')
        expect(momentOfWall(back, 'America/New_York'), `${night} ${minutes}`).toBeLessThanOrEqual(
          moment,
        )
        expect(wallTimeOf(momentOfWall(back, 'America/New_York'), 'America/New_York')).toEqual(back)
      }
  })

  it('starts a day at its first moment, where midnight is skipped too', () => {
    expect(startOfDayIn(day('2027-01-05'), 'Asia/Tashkent')).toBe(at('2027-01-04T19:00Z'))
    expect(startOfDayIn(day('2027-03-14'), 'America/New_York')).toBe(at('2027-03-14T05:00Z'))
    // Santiago puts its clocks from 00:00 to 01:00 on 2026-09-06: the day starts at 01:00.
    expect(startOfDayIn(day('2026-09-06'), 'America/Santiago')).toBe(at('2026-09-06T04:00Z'))
    expect(dayInZone(at('2026-09-06T04:00Z'), 'America/Santiago')).toBe(day('2026-09-06'))
    expect(dayInZone(at('2026-09-06T03:59Z'), 'America/Santiago')).toBe(day('2026-09-05'))
  })

  it('finds the changes of the clocks in a year, to the second, as a minute-by-minute scan does', () => {
    const changes = (year: number, zone: string) =>
      clockChangesIn(year, zone).map(
        ({ ms, before, after }) =>
          `${new Date(ms).toISOString()} ${before / 60_000} ${after / 60_000}`,
      )
    // The changes a scan of every minute of the year with `longOffset`, run once outside of these
    // tests, found: another way of asking the browser.
    expect(changes(2027, 'Europe/Berlin')).toEqual([
      '2027-03-28T01:00:00.000Z 60 120',
      '2027-10-31T01:00:00.000Z 120 60',
    ])
    expect(changes(2027, 'America/New_York')).toEqual([
      '2027-03-14T07:00:00.000Z -300 -240',
      '2027-11-07T06:00:00.000Z -240 -300',
    ])
    // Half an hour, and at midnight.
    expect(changes(2027, 'Australia/Lord_Howe')).toEqual([
      '2027-04-03T15:00:00.000Z 660 630',
      '2027-10-02T15:30:00.000Z 630 660',
    ])
    expect(changes(2027, 'America/Santiago')).toEqual([
      '2027-04-04T03:00:00.000Z -180 -240',
      '2027-09-05T04:00:00.000Z -240 -180',
    ])
    // Once, for good: a zone that moved to another offset.
    expect(changes(2020, 'Europe/Volgograd')).toEqual(['2020-12-26T22:00:00.000Z 240 180'])
    expect(changes(2018, 'Asia/Pyongyang')).toEqual(['2018-05-04T15:00:00.000Z 510 540'])
    expect(changes(2016, 'America/Caracas')).toEqual(['2016-05-01T07:00:00.000Z -270 -240'])
    // The nearest two changes of any zone, a week apart, and a summer stopped for a month.
    expect(changes(2000, 'America/Boa_Vista')).toEqual([
      '2000-02-27T03:00:00.000Z -180 -240',
      '2000-10-08T04:00:00.000Z -240 -180',
      '2000-10-15T03:00:00.000Z -180 -240',
    ])
    expect(changes(2013, 'Africa/Casablanca')).toEqual([
      '2013-04-28T02:00:00.000Z 0 60',
      '2013-07-07T02:00:00.000Z 60 0',
      '2013-08-10T02:00:00.000Z 0 60',
      '2013-10-27T02:00:00.000Z 60 0',
    ])
    expect(changes(2027, 'Asia/Tashkent')).toEqual([])
    expect(changes(2027, 'UTC')).toEqual([])
  })

  it('puts a change at midnight of a new year in UTC in that year, not in the one before', () => {
    const years = (zone: string, year: number) =>
      [year - 1, year].map((one) =>
        clockChangesIn(one, zone).map(({ ms }) => new Date(ms).toISOString()),
      )
    // Casey went from UTC to UTC+8 as 1969 began in UTC.
    expect(years('Antarctica/Casey', 1969)).toEqual([[], ['1969-01-01T00:00:00.000Z']])
    expect(years('Europe/Madrid', 1901)).toEqual([[], ['1901-01-01T00:00:00.000Z']])
  })

  it('finds the changes of a zone and year once', () => {
    const format = vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts')
    const first = clockChangesIn(2031, 'Europe/Paris')
    const calls = format.mock.calls.length
    expect(calls).toBeGreaterThan(50)
    // A reading every five days, and about twenty for each change: a year is not read by the hour.
    expect(calls).toBeLessThan(150)
    expect(clockChangesIn(2031, 'Europe/Paris')).toBe(first)
    expect(format.mock.calls.length).toBe(calls)
    format.mockRestore()
  })

  it('keeps no more than 200 zones and years in memory', () => {
    const first = clockChangesIn(1000, 'UTC')
    expect(clockChangesIn(1000, 'UTC')).toBe(first)
    // 200 more years: the memory starts over, and the first is read again.
    for (let year = 1001; year <= 1200; year++) clockChangesIn(year, 'UTC')
    expect(clockChangesIn(1000, 'UTC')).not.toBe(first)
    expect(clockChangesIn(1000, 'UTC')).toEqual([])
  })

  it('tells the day and the time of a moment in a zone', () => {
    expect(isoOfDay(dayInZone(at('2027-01-05T20:00Z'), 'Asia/Tashkent'))).toBe('2027-01-06')
    expect(isoOfDay(dayInZone(at('2027-01-05T20:00Z'), 'America/New_York'))).toBe('2027-01-05')
    expect(timeOfDayIn(at('2027-01-05T20:05Z'), 'Asia/Tashkent')).toBe('01:05')
    expect(timeOfDayIn(at('2027-01-05T20:05Z'), 'Asia/Kathmandu')).toBe('01:50')
  })
})

describe('reading moments', () => {
  it('reads an instant with Z or an offset, in any zone the same', () => {
    for (const zone of ['Asia/Tashkent', 'America/New_York', 'UTC']) {
      expect(readMoment('2027-01-05T05:00:00Z', zone)).toEqual({
        ms: at('2027-01-05T05:00:00Z'),
        dateOnly: false,
      })
      for (const text of [
        '2027-01-05T10:00+05:00',
        '2027-01-05T10:00:00+0500',
        '2027-01-05T10:00+05',
        '2027-01-05 10:00+05:00',
        '2027-01-05t05:00z',
        '2027-01-05T00:00-05:00',
      ])
        expect(readMoment(text, zone)?.ms, text).toBe(at('2027-01-05T05:00Z'))
    }
    expect(readMoment('2027-01-05T05:00:00.250Z', 'UTC')?.ms).toBe(at('2027-01-05T05:00:00.250Z'))
  })

  it('reads a time with no offset as the wall time of the zone', () => {
    expect(readMoment('2027-01-05T10:00', 'Asia/Tashkent')?.ms).toBe(at('2027-01-05T05:00Z'))
    expect(readMoment('2027-01-05T10:00', 'America/New_York')?.ms).toBe(at('2027-01-05T15:00Z'))
    expect(readMoment('2027-03-14T02:30', 'America/New_York')?.ms).toBe(at('2027-03-14T07:30Z'))
    expect(readMoment('2027-01-05', 'Asia/Tashkent')).toEqual({
      ms: at('2027-01-04T19:00Z'),
      dateOnly: true,
    })
  })

  it('reads a Date as its instant', () => {
    expect(readMoment(new Date('2027-01-05T05:00:00Z'), 'Asia/Tashkent')).toEqual({
      ms: at('2027-01-05T05:00:00Z'),
      dateOnly: false,
    })
    expect(readMoment(new Date(Number.NaN), 'UTC')).toBeUndefined()
    expect(readMoment(new Date('0500-01-01T00:00:00Z'), 'UTC')).toBeUndefined()
  })

  it('takes nothing else', () => {
    for (const no of [
      '2027-01-05T24:00',
      '2027-01-05T10:60',
      '2027-01-05T10:00:60',
      '2027-01-05T10:00+24:00',
      '2027-01-05T10:00+05:60',
      '2027-02-30T10:00',
      '2027-01-05T10',
      '2027-01-05T1000',
      '2027-01-05T10:00 +05:00',
      '0999-12-31T10:00Z',
      '10:00',
      'tomorrow',
      `2027-01-05T10:00:00.${'1'.repeat(40)}Z`,
      '',
      1_800_000_000_000,
      null,
      undefined,
      {},
    ])
      expect(readMoment(no, 'UTC'), String(no)).toBeUndefined()
  })

  it('gives the same answer from memory', () => {
    const first = readMoment('2027-06-01T09:00', 'Europe/Moscow')
    expect(readMoment('2027-06-01T09:00', 'Europe/Moscow')).toBe(first)
    expect(readMoment('2027-06-01T09:00', 'Asia/Tashkent')?.ms).not.toBe(first?.ms)
  })
})
