import { describe, expect, it } from 'vitest'
import {
  type RepeatRule,
  readRepeat,
  repeatDays,
  repeatScanLimit,
  shiftRule,
  writeRule,
} from './repeat'
import { dayNumber, isoOfDay } from './time'

const day = (iso: string) => dayNumber(iso) as number
const rule = (text: string): RepeatRule => {
  const read = readRepeat(text)
  if ('error' in read) throw new Error(read.error)
  return read.rule
}
/** The days of a rule from its start, as ISO texts, up to `to`. */
const days = (text: string, start: string, to = '2002-12-31') =>
  repeatDays(rule(text), day(start), day(start), day(to)).map(isoOfDay)
const compact = (list: string[]) => list.map((one) => one.replace(/^19|^20/u, ''))

describe('repeating, as the examples of RFC 5545 have it', () => {
  it('every day and every few days', () => {
    expect(compact(days('FREQ=DAILY;COUNT=10', '1997-09-02'))).toEqual(
      ['02', '03', '04', '05', '06', '07', '08', '09', '10', '11'].map((d) => `97-09-${d}`),
    )
    expect(days('FREQ=DAILY;INTERVAL=2', '1997-09-02', '1997-09-10')).toEqual([
      '1997-09-02',
      '1997-09-04',
      '1997-09-06',
      '1997-09-08',
      '1997-09-10',
    ])
    expect(days('FREQ=DAILY;INTERVAL=10;COUNT=5', '1997-09-02')).toEqual([
      '1997-09-02',
      '1997-09-12',
      '1997-09-22',
      '1997-10-02',
      '1997-10-12',
    ])
  })

  it('every week, on some days, every other week, and the first day of a week', () => {
    expect(days('FREQ=WEEKLY;COUNT=10', '1997-09-02')).toEqual([
      '1997-09-02',
      '1997-09-09',
      '1997-09-16',
      '1997-09-23',
      '1997-09-30',
      '1997-10-07',
      '1997-10-14',
      '1997-10-21',
      '1997-10-28',
      '1997-11-04',
    ])
    expect(days('FREQ=WEEKLY;COUNT=10;WKST=SU;BYDAY=TU,TH', '1997-09-02')).toEqual([
      '1997-09-02',
      '1997-09-04',
      '1997-09-09',
      '1997-09-11',
      '1997-09-16',
      '1997-09-18',
      '1997-09-23',
      '1997-09-25',
      '1997-09-30',
      '1997-10-02',
    ])
    const until = readRepeat(
      'FREQ=WEEKLY;INTERVAL=2;UNTIL=19971224T000000Z;WKST=SU;BYDAY=MO,WE,FR',
    ) as { rule: RepeatRule }
    expect(
      repeatDays(
        until.rule,
        day('1997-09-01'),
        day('1997-09-01'),
        day('1998-12-31'),
        day('1997-12-23'),
      ).map(isoOfDay),
    ).toEqual([
      '1997-09-01',
      '1997-09-03',
      '1997-09-05',
      '1997-09-15',
      '1997-09-17',
      '1997-09-19',
      '1997-09-29',
      '1997-10-01',
      '1997-10-03',
      '1997-10-13',
      '1997-10-15',
      '1997-10-17',
      '1997-10-27',
      '1997-10-29',
      '1997-10-31',
      '1997-11-10',
      '1997-11-12',
      '1997-11-14',
      '1997-11-24',
      '1997-11-26',
      '1997-11-28',
      '1997-12-08',
      '1997-12-10',
      '1997-12-12',
      '1997-12-22',
    ])
    // The first day of a week moves the weeks of a rule of every other week.
    expect(days('FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO', '1997-08-05')).toEqual([
      '1997-08-05',
      '1997-08-10',
      '1997-08-19',
      '1997-08-24',
    ])
    expect(days('FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU', '1997-08-05')).toEqual([
      '1997-08-05',
      '1997-08-17',
      '1997-08-19',
      '1997-08-31',
    ])
  })

  it('every month: a weekday by its place, days from the end, and several days', () => {
    expect(days('FREQ=MONTHLY;COUNT=10;BYDAY=1FR', '1997-09-05')).toEqual([
      '1997-09-05',
      '1997-10-03',
      '1997-11-07',
      '1997-12-05',
      '1998-01-02',
      '1998-02-06',
      '1998-03-06',
      '1998-04-03',
      '1998-05-01',
      '1998-06-05',
    ])
    expect(days('FREQ=MONTHLY;COUNT=6;BYDAY=-2MO', '1997-09-22')).toEqual([
      '1997-09-22',
      '1997-10-20',
      '1997-11-17',
      '1997-12-22',
      '1998-01-19',
      '1998-02-16',
    ])
    expect(days('FREQ=MONTHLY;BYMONTHDAY=-3', '1997-09-28', '1998-02-28')).toEqual([
      '1997-09-28',
      '1997-10-29',
      '1997-11-28',
      '1997-12-29',
      '1998-01-29',
      '1998-02-26',
    ])
    expect(days('FREQ=MONTHLY;COUNT=10;BYMONTHDAY=2,15', '1997-09-02')).toEqual([
      '1997-09-02',
      '1997-09-15',
      '1997-10-02',
      '1997-10-15',
      '1997-11-02',
      '1997-11-15',
      '1997-12-02',
      '1997-12-15',
      '1998-01-02',
      '1998-01-15',
    ])
    expect(days('FREQ=MONTHLY;COUNT=10;BYMONTHDAY=1,-1', '1997-09-30')).toEqual([
      '1997-09-30',
      '1997-10-01',
      '1997-10-31',
      '1997-11-01',
      '1997-11-30',
      '1997-12-01',
      '1997-12-31',
      '1998-01-01',
      '1998-01-31',
      '1998-02-01',
    ])
    // Friday the 13th: its first day, not one of them, comes first, as RFC 5545 counts it.
    expect(days('FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13', '1997-09-02', '2000-12-31')).toEqual([
      '1997-09-02',
      '1998-02-13',
      '1998-03-13',
      '1998-11-13',
      '1999-08-13',
      '2000-10-13',
    ])
    // A day a month does not have is not made up: no February 31.
    expect(days('FREQ=MONTHLY', '2027-01-31', '2027-08-31')).toEqual([
      '2027-01-31',
      '2027-03-31',
      '2027-05-31',
      '2027-07-31',
      '2027-08-31',
    ])
  })

  it('a place in the set of a month: the last workday, the third of some days', () => {
    expect(
      days('FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', '1997-09-30', '1998-03-31'),
    ).toEqual([
      '1997-09-30',
      '1997-10-31',
      '1997-11-28',
      '1997-12-31',
      '1998-01-30',
      '1998-02-27',
      '1998-03-31',
    ])
    expect(days('FREQ=MONTHLY;COUNT=3;BYDAY=TU,WE,TH;BYSETPOS=3', '1997-09-04')).toEqual([
      '1997-09-04',
      '1997-10-07',
      '1997-11-06',
    ])
  })

  it('every year: some months, a weekday by its place in the year, a leap day', () => {
    expect(days('FREQ=YEARLY;COUNT=10;BYMONTH=6,7', '1997-06-10')).toEqual([
      '1997-06-10',
      '1997-07-10',
      '1998-06-10',
      '1998-07-10',
      '1999-06-10',
      '1999-07-10',
      '2000-06-10',
      '2000-07-10',
      '2001-06-10',
      '2001-07-10',
    ])
    expect(days('FREQ=YEARLY;BYDAY=20MO', '1997-05-19', '1999-12-31')).toEqual([
      '1997-05-19',
      '1998-05-18',
      '1999-05-17',
    ])
    expect(days('FREQ=YEARLY;BYMONTH=3;BYDAY=TH', '1997-03-13', '1998-12-31')).toEqual([
      '1997-03-13',
      '1997-03-20',
      '1997-03-27',
      '1998-03-05',
      '1998-03-12',
      '1998-03-19',
      '1998-03-26',
    ])
    expect(days('FREQ=YEARLY', '2028-02-29', '2036-12-31')).toEqual([
      '2028-02-29',
      '2032-02-29',
      '2036-02-29',
    ])
  })
})

describe('repeating, bounded and in parts', () => {
  it('a part of the days is the same as all of them cut: the periods before it are skipped', () => {
    const rules = [
      'FREQ=DAILY;INTERVAL=3',
      'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH',
      'FREQ=WEEKLY;INTERVAL=3;WKST=SU;BYDAY=SU,SA',
      'FREQ=MONTHLY;INTERVAL=2;BYDAY=-1FR',
      'FREQ=MONTHLY;BYMONTHDAY=31',
      'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=1,-1',
      'FREQ=YEARLY;INTERVAL=4',
      'FREQ=YEARLY;BYMONTH=2,8;BYDAY=2WE',
      'FREQ=YEARLY;BYDAY=-1SU',
    ]
    for (const text of rules) {
      const start = day('2025-03-17')
      const all = repeatDays(rule(text), start, start, day('2031-12-31'))
      for (const [from, to] of [
        ['2027-01-01', '2027-01-31'],
        ['2028-02-26', '2028-04-08'],
        ['2030-12-29', '2031-02-08'],
      ] as const)
        expect(repeatDays(rule(text), start, day(from), day(to)), `${text} ${from}`).toEqual(
          all.filter((one) => one >= day(from) && one <= day(to)),
        )
    }
  })

  it('a count is the same as the rule without it, up to the day of its last time', () => {
    // The calendar counts once, and then reads the days of the rule up to that day.
    for (const text of [
      'FREQ=DAILY;INTERVAL=3;COUNT=400',
      'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;COUNT=150',
      'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=1,-1;COUNT=70',
      'FREQ=MONTHLY;BYMONTHDAY=31;COUNT=30',
      'FREQ=YEARLY;BYMONTH=2,8;BYDAY=2WE;COUNT=12',
    ]) {
      // A Monday that the rules do not all have: the start counts too.
      const start = day('2025-03-17')
      const counted = repeatDays(rule(text), start, start, day('9999-12-31'))
      const { count, ...uncounted } = rule(text)
      expect(counted, text).toHaveLength(count as number)
      const last = counted[counted.length - 1] as number
      for (const [from, to] of [
        [start, start + 40],
        [day('2027-01-01'), day('2027-02-10')],
        [last - 20, last + 400],
      ] as const)
        expect(repeatDays(uncounted, start, from, to, last), `${text} ${from}`).toEqual(
          counted.filter((one) => one >= from && one <= to),
        )
    }
  })

  it('a count counts from the first day; a rule that finds nothing is checked for so long only', () => {
    // Days before the ones asked for count too.
    expect(
      repeatDays(
        rule('FREQ=WEEKLY;COUNT=3'),
        day('2027-01-04'),
        day('2027-01-10'),
        day('2027-12-31'),
      ).map(isoOfDay),
    ).toEqual(['2027-01-11', '2027-01-18'])
    // February 30 never comes: the search ends, and quickly.
    const started = performance.now()
    expect(
      repeatDays(
        rule('FREQ=DAILY;COUNT=5;BYMONTH=2;BYMONTHDAY=30'),
        day('1000-01-01'),
        day('9999-01-01'),
        day('9999-12-31'),
      ),
    ).toEqual([])
    expect(performance.now() - started).toBeLessThan(2000)
    // The days checked are more than the 146 097 of the 400 years after which the calendar comes
    // round: a rule that finds nothing in them finds nothing ever. A huge count ends there too.
    expect(repeatScanLimit).toBeGreaterThan(146_097 + 366)
    expect(repeatScanLimit).toBeLessThan(200_000)
    const weekly = repeatDays(
      rule('FREQ=WEEKLY;COUNT=100000'),
      day('2027-01-04'),
      day('2027-01-04'),
      day('9999-12-31'),
    )
    expect(weekly).toHaveLength(Math.floor(repeatScanLimit / 7))
    // Nor does a rule go past the last day the engine knows.
    expect(
      repeatDays(
        rule('FREQ=YEARLY'),
        day('9998-06-01'),
        day('9998-01-01'),
        day('9999-12-31'),
        Number.MAX_SAFE_INTEGER,
      ).map(isoOfDay),
    ).toEqual(['9998-06-01', '9999-06-01'])
  })
})

describe('writing a rule, and moving it by days', () => {
  it('writes what it reads, in the order of RFC 5545', () => {
    for (const text of [
      'FREQ=DAILY',
      'FREQ=WEEKLY;INTERVAL=2;COUNT=10;BYDAY=MO,WE;WKST=SU',
      'FREQ=MONTHLY;UNTIL=20271231T235959Z;BYDAY=-1FR',
      'FREQ=MONTHLY;BYMONTHDAY=1,-1',
      'FREQ=YEARLY;UNTIL=20300101;BYMONTH=1,7;BYDAY=2MO;BYSETPOS=1',
    ]) {
      expect(writeRule(rule(text))).toBe(text)
      expect(rule(writeRule(rule(text)))).toEqual(rule(text))
    }
  })

  it('moves weekdays and days of the month, and not past the ends of a month', () => {
    const write = (text: string, by: number) => {
      const moved = shiftRule(rule(text), by)
      return moved && writeRule(moved)
    }
    expect(write('FREQ=WEEKLY;BYDAY=SA,SU', 1)).toBe('FREQ=WEEKLY;BYDAY=SU,MO')
    expect(write('FREQ=WEEKLY;BYDAY=MO', -1)).toBe('FREQ=WEEKLY;BYDAY=SU')
    expect(write('FREQ=MONTHLY;BYDAY=2MO', 8)).toBe('FREQ=MONTHLY;BYDAY=2TU')
    expect(write('FREQ=MONTHLY;BYMONTHDAY=30', 1)).toBe('FREQ=MONTHLY;BYMONTHDAY=31')
    expect(write('FREQ=MONTHLY;BYMONTHDAY=31', 1)).toBeUndefined()
    expect(write('FREQ=MONTHLY;BYMONTHDAY=1', -1)).toBeUndefined()
    expect(write('FREQ=MONTHLY;BYMONTHDAY=-1', 1)).toBeUndefined()
    expect(write('FREQ=MONTHLY;BYMONTHDAY=-2', 1)).toBe('FREQ=MONTHLY;BYMONTHDAY=-1')
    const same = rule('FREQ=DAILY')
    expect(shiftRule(same, 0)).toBe(same)
  })
})

describe('reading a repeat', () => {
  it('a rule with or without RRULE:, in any case, and the lines Google gives', () => {
    expect(readRepeat('RRULE:FREQ=WEEKLY;BYDAY=MO')).toMatchObject({
      rule: { frequency: 'weekly', interval: 1, byDay: [{ weekday: 1, nth: 0 }] },
      except: [],
    })
    expect(readRepeat('freq=monthly;byday=-1fr;interval=2')).toMatchObject({
      rule: { frequency: 'monthly', interval: 2, byDay: [{ weekday: 5, nth: -1 }] },
    })
    expect(readRepeat('RRULE;X-NAME=1:FREQ=DAILY')).toMatchObject({ rule: { frequency: 'daily' } })
    const google = readRepeat([
      'RRULE:FREQ=WEEKLY;UNTIL=20270301T045959Z;BYDAY=MO',
      'EXDATE;TZID=Asia/Tashkent:20270111T100000,20270118T100000',
      'EXDATE;VALUE=DATE:20270125',
      'EXDATE:20270201T050000Z',
    ])
    expect(google).toEqual({
      rule: {
        frequency: 'weekly',
        interval: 1,
        weekStart: 1,
        until: { ms: Date.UTC(2027, 2, 1, 4, 59, 59) },
        byDay: [{ weekday: 1, nth: 0 }],
      },
      except: [
        {
          wall: { year: 2027, month: 1, day: 11, hour: 10, minute: 0, second: 0 },
          zone: 'Asia/Tashkent',
        },
        {
          wall: { year: 2027, month: 1, day: 18, hour: 10, minute: 0, second: 0 },
          zone: 'Asia/Tashkent',
        },
        { day: day('2027-01-25') },
        { ms: Date.UTC(2027, 1, 1, 5) },
      ],
      notes: [],
    })
    // One text of several lines, folded as iCalendar folds them.
    expect(readRepeat('RRULE:FREQ=DAILY;CO\r\n UNT=3\nEXDATE:20270105')).toMatchObject({
      rule: { count: 3 },
      except: [{ day: day('2027-01-05') }],
    })
    expect(readRepeat('DTSTART:20270105T100000\nRRULE:FREQ=DAILY\nRDATE:20270110')).toMatchObject({
      notes: ['RDATE is not supported and is left out'],
    })
  })

  it('refuses what it does not support or what is wrong, and says why', () => {
    const errors = {
      'FREQ=HOURLY': 'FREQ=HOURLY is not supported',
      'FREQ=DAILY;BYHOUR=9': 'BYHOUR is not supported',
      'FREQ=DAILY;COUNT=2;COUNT=3': 'COUNT comes twice',
      'FREQ=DAILY;COUNT=2;UNTIL=20270101': 'it has both COUNT and UNTIL',
      'FREQ=WEEKLY;BYDAY=2MO':
        'BYDAY=2MO has a number, which only a monthly or yearly rule may have',
      'FREQ=MONTHLY;BYDAY=6MO': 'BYDAY=6MO: a month has no more than 5 of a day',
      'FREQ=MONTHLY;BYDAY=0MO': 'BYDAY=0MO: 0 is not a place',
      'FREQ=WEEKLY;BYMONTHDAY=1': 'BYMONTHDAY does not go with a weekly rule',
      'FREQ=MONTHLY;BYMONTHDAY=0': 'BYMONTHDAY=0 is not a list of days of a month',
      'FREQ=MONTHLY;BYMONTHDAY=32': 'BYMONTHDAY=32 is not a list of days of a month',
      'FREQ=YEARLY;BYMONTH=13': 'BYMONTH=13 is not a list of months',
      'FREQ=DAILY;INTERVAL=0': 'INTERVAL=0 is not a number from 1 to 10000',
      'FREQ=DAILY;INTERVAL=1e3': 'INTERVAL=1E3 is not a number from 1 to 10000',
      'FREQ=DAILY;COUNT=100001': 'COUNT=100001 is not a number from 1 to 100000',
      'FREQ=DAILY;UNTIL=20270230': 'UNTIL=20270230 is not a date',
      'FREQ=DAILY;UNTIL=09990101': 'UNTIL=09990101 is not a date',
      'FREQ=DAILY;WKST=XX': 'WKST=XX is not a day',
      'FREQ=DAILY;;': '"" is not a part of a rule',
      'RRULE FREQ=DAILY': 'its RRULE has no ":"',
      'EXDATE:20270105': 'it has no RRULE',
    }
    for (const [text, error] of Object.entries(errors))
      expect(readRepeat(text), text).toEqual({ error })
    expect(readRepeat(42)).toEqual({ error: 'it is not a text or a list of texts' })
    expect(readRepeat(['FREQ=DAILY', 7])).toEqual({ error: 'a line is not a text' })
    expect(readRepeat(`FREQ=DAILY;X=${'a'.repeat(9000)}`)).toEqual({
      error: 'it is longer than 8000 characters',
    })
    expect(readRepeat(Array.from({ length: 101 }, () => 'EXDATE:20270105'))).toEqual({
      error: 'it has more than 100 lines',
    })
    expect(
      readRepeat(`FREQ=MONTHLY;BYMONTHDAY=${Array.from({ length: 61 }, () => 1).join(',')}`),
    ).toEqual({
      error: `BYMONTHDAY=${Array.from({ length: 40 }, () => '1')
        .join(',')
        .slice(0, 40)} is not a list of days of a month`,
    })
    // A rule that is fine with an exception that is not: the rule stays, the developer is told.
    expect(readRepeat(['FREQ=DAILY', 'EXDATE:2027-01-05'])).toMatchObject({
      rule: { frequency: 'daily' },
      except: [],
      notes: ['EXDATE value "2027-01-05" is not a date'],
    })
  })

  it('never throws and ends soon, whatever text it gets', () => {
    const pieces = [
      'FREQ=',
      'DAILY',
      'WEEKLY',
      'MONTHLY',
      'YEARLY',
      ';',
      ',',
      '=',
      ':',
      'RRULE',
      'EXDATE',
      'TZID=',
      'BYDAY=',
      '-1FR',
      '53MO',
      'BYMONTHDAY=',
      '-31',
      'BYSETPOS=',
      'COUNT=',
      'UNTIL=',
      '20270105T100000Z',
      '99999999',
      'INTERVAL=',
      '\n',
      ' ',
      '\u0000',
      '__proto__',
      'constructor',
    ]
    let seed = 7
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    const started = performance.now()
    for (let round = 0; round < 3000; round++) {
      let text = ''
      const length = Math.floor(random() * 14)
      for (let at = 0; at < length; at++) text += pieces[Math.floor(random() * pieces.length)]
      const read = readRepeat(round % 5 === 0 ? text.split('\n') : text)
      if ('rule' in read) {
        // Whatever it read, its days come, bounded.
        const list = repeatDays(read.rule, day('2027-01-05'), day('2027-01-01'), day('2027-12-31'))
        expect(list.length).toBeLessThanOrEqual(366)
        expect(Object.getPrototypeOf(read.rule)).toBe(Object.prototype)
      } else expect(typeof read.error).toBe('string')
    }
    expect(performance.now() - started).toBeLessThan(5000)
  })
})
