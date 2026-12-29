import { describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import { en } from './texts'
import {
  connectTimeInput,
  editTimeText,
  formatTime,
  parseTime,
  stepTime,
  type TimeInputOptions,
  type TimeShape,
  timeOptions,
  timePartAt,
  timeShapeOf,
  toIsoTime,
} from './time-input'

const h24: TimeShape = timeShapeOf('uz')
const h12: TimeShape = timeShapeOf('en-US')
const withSeconds: TimeShape = timeShapeOf('uz', 24, true)

const last = (list: string[]) => list[list.length - 1]

/** Types the keys one by one at the end, as a person does; each text after its key. */
function type(shape: TimeShape, keys: string, from = '') {
  const seen: string[] = []
  let text = from
  for (const key of keys) {
    const next = editTimeText(shape, text + key, text.length + 1)
    text = next.text
    seen.push(text)
  }
  return seen
}

describe('time shapes', () => {
  it('the clock and the words of a language, or those the app asks for', () => {
    expect([h24.hour12, h24.sign]).toEqual([false, ':'])
    expect(timeShapeOf('ru').hour12).toBe(false)
    expect([h12.hour12, h12.periods]).toEqual([true, ['AM', 'PM']])
    expect(timeShapeOf('uz', 12).hour12).toBe(true)
    expect(timeShapeOf('en-US', 24).hour12).toBe(false)
    expect(timeShapeOf('xx-not-a-language').sign).toBe(':')
  })

  it('a time in its text, and the text read back', () => {
    expect(formatTime('14:30', h24)).toBe('14:30')
    expect(formatTime('14:30', h12)).toBe('02:30 PM')
    expect(formatTime('00:05', h12)).toBe('12:05 AM')
    expect(formatTime('12:00', h12)).toBe('12:00 PM')
    expect(formatTime('09:30:05', withSeconds)).toBe('09:30:05')
    expect(toIsoTime('9:30')).toBeUndefined()
    expect([toIsoTime('09:30:05'), toIsoTime('09:30', true)]).toEqual(['09:30', '09:30:00'])
  })

  it('reads a time loosely, as pasted', () => {
    for (const [text, time] of [
      ['9:5', '09:05'],
      ['0930', '09:30'],
      ['930', '09:30'],
      ['9.30', '09:30'],
      ['9 30', '09:30'],
      ['23:59', '23:59'],
    ] as const)
      expect(parseTime(text, h24)).toBe(time)
    for (const text of ['', '9', '25:00', '12:60', '1:2:3', 'abc', '123456'])
      expect(parseTime(text, h24)).toBeUndefined()
    expect(parseTime('2:30 pm', h12)).toBe('14:30')
    expect(parseTime('12:00 am', h12)).toBe('00:00')
    expect(parseTime('14:30', h12)).toBe('14:30')
    // A 12-hour time without its period says nothing about the half of the day.
    expect(parseTime('02:30', h12)).toBeUndefined()
    expect(parseTime('093005', withSeconds)).toBe('09:30:05')
  })
})

describe('typing a time', () => {
  it('fills the parts and puts the sign in', () => {
    expect(type(h24, '1430')).toEqual(['1', '14', '14:3', '14:30'])
    expect(type(h24, '14305')).toEqual(['1', '14', '14:3', '14:30', '14:30'])
  })

  it('a first digit that no second can follow goes in with its zero', () => {
    expect(type(h24, '7')).toEqual(['07:'])
    expect(type(h24, '1')).toEqual(['1'])
    expect(type(h24, '127')).toEqual(['1', '12', '12:07'])
  })

  it('a second digit that makes no hour or minute is not taken', () => {
    expect(type(h24, '25')).toEqual(['2', '2'])
    expect(type(h24, '2359')).toEqual(['2', '23', '23:5', '23:59'])
  })

  it('a sign after one digit closes the part', () => {
    expect(type(h24, '9:')).toEqual(['09:', '09:'])
    expect(type(h24, '1:5')).toEqual(['1', '01:', '01:5'])
  })

  it('a 12-hour clock: the period shows once the time is whole, and a letter changes it', () => {
    expect(type(h12, '0230')).toEqual(['0', '02', '02:3', '02:30 AM'])
    expect(type(h12, 'p', '02:30 AM')).toEqual(['02:30 PM'])
    expect(type(h12, 'a', '02:30 PM')).toEqual(['02:30 AM'])
    expect(type(h12, 'x', '02:30 PM')).toEqual(['02:30 PM'])
  })

  it('a 12-hour clock takes hours of a 24-hour one', () => {
    expect(last(type(h12, '1800'))).toBe('06:00 PM')
    expect(last(type(h12, '0015'))).toBe('12:15 AM')
    expect(last(type(h12, '1200'))).toBe('12:00 PM')
  })

  it('Backspace at the end takes the period and the digit before it', () => {
    const text = '02:30 PM'
    expect(editTimeText(h12, text.slice(0, -1), text.length - 1, false, true)).toEqual({
      text: '02:3',
      caret: 4,
    })
  })

  it('a deleted sign comes back, the caret over it', () => {
    expect(editTimeText(h24, '1430', 2, false, true)).toEqual({ text: '14:30', caret: 2 })
  })

  it('a digit typed into a full part takes the place of the next one', () => {
    expect(editTimeText(h24, '154:30', 2)).toEqual({ text: '15:30', caret: 2 })
  })

  it('a paste is read loosely; digits with no place fill the parts in turn', () => {
    expect(editTimeText(h24, '9:5', 3, true)).toEqual({ text: '09:05', caret: 5 })
    expect(editTimeText(h12, '2:30 pm', 7, true)).toEqual({ text: '02:30 PM', caret: 8 })
    expect(editTimeText(h24, '99999', 5, true).text).toBe('99:99')
    expect(editTimeText(h24, 'abc', 3, true)).toEqual({ text: '', caret: 0 })
  })

  it('seconds are a third part', () => {
    expect(last(type(withSeconds, '093005'))).toBe('09:30:05')
  })
})

describe('stepping a time', () => {
  const step = (
    time: string | undefined,
    part: Parameters<typeof stepTime>[1],
    delta: 1 | -1,
    options = {},
  ) => stepTime(time, part, delta, options)

  it('minutes by the step, onto its multiples, round the hour on their own', () => {
    expect(step('09:07', 'minute', 1, { step: 15 })).toBe('09:15')
    expect(step('09:07', 'minute', -1, { step: 15 })).toBe('09:00')
    expect(step('09:45', 'minute', 1, { step: 15 })).toBe('09:00')
    expect(step('09:59', 'minute', 1)).toBe('09:00')
    expect(step('09:00', 'minute', -1)).toBe('09:59')
  })

  it('hours round the day, or the half of it on a 12-hour clock', () => {
    expect(step('23:30', 'hour', 1)).toBe('00:30')
    expect(step('00:30', 'hour', -1)).toBe('23:30')
    expect(step('11:30', 'hour', 1, { hour12: true })).toBe('00:30')
    expect(step('23:30', 'hour', 1, { hour12: true })).toBe('12:30')
    expect(step('09:00', 'period', 1)).toBe('21:00')
  })

  it('with no time, the first allowed one', () => {
    expect(step(undefined, 'hour', 1)).toBe('00:00')
    expect(step(undefined, 'minute', -1, { min: '08:30' })).toBe('08:30')
  })

  it('the part at the caret', () => {
    expect([0, 2, 3, 5].map((at) => timePartAt('14:30', at, h24))).toEqual([
      'hour',
      'hour',
      'minute',
      'minute',
    ])
    expect(timePartAt('02:30 PM', 7, h12)).toBe('period')
  })
})

describe('the list of times', () => {
  it('every step minutes of a day, within min and max', () => {
    const half = timeOptions(30)
    expect([half.length, half[0], last(half)]).toEqual([48, '00:00', '23:30'])
    expect(timeOptions(15, '09:00', '10:00')).toEqual(['09:00', '09:15', '09:30', '09:45', '10:00'])
    expect(timeOptions(15, '09:05', '09:40')).toEqual(['09:15', '09:30'])
    expect(timeOptions(0).length).toBe(1440)
    expect(timeOptions(Number.NaN).length).toBe(1440)
    expect(timeOptions(5000)).toEqual(['00:00', '12:00'])
    expect(timeOptions(60, undefined, undefined, true)[1]).toBe('01:00:00')
  })
})

describe('the input', () => {
  const connect = (options: TimeInputOptions) => {
    const actions = {
      setValue: vi.fn(),
      setText: vi.fn(),
      setWrong: vi.fn(),
      setOpen: vi.fn(),
      setHighlighted: vi.fn(),
    }
    const state = { id: 't', inputId: 't-input', value: null, wrong: false, open: false }
    const api = connectTimeInput(
      { ...state, highlighted: null, options, locale: 'uz', texts: en },
      actions,
      undefined,
      plain,
    )
    return { api, actions }
  }
  /** An input on the page with the text, as typing left it, then the input's own handler. */
  const typed = (
    options: TimeInputOptions,
    text: string,
    event: 'onBlur' | 'onInput' | 'onCompositionEnd',
  ) => {
    const { api, actions } = connect(options)
    const input = document.createElement('input')
    input.id = 't-input'
    input.value = text
    document.body.append(input)
    const handler = (api.getInputProps() as Record<string, (event: object) => void>)[event]
    handler?.({ currentTarget: input, inputType: 'insertText', data: text.slice(-1) })
    input.remove()
    return { input, actions }
  }
  /** The same with the key pressed in it, the caret at `at`. */
  const pressed = (options: TimeInputOptions, text: string, key: string, at: number) => {
    const { api } = connect(options)
    const input = document.createElement('input')
    input.id = 't-input'
    input.value = text
    document.body.append(input)
    input.setSelectionRange(at, at)
    const handler = (api.getInputProps() as Record<string, (event: object) => void>).onKeyDown
    handler?.({ key, currentTarget: input, preventDefault: () => {} })
    input.remove()
    return input
  }

  it("the app's own times: each once, whole, within min and max, in their order", () => {
    const times = ['16:00', '08:00', '8:00', 'soon', '23:00', '16:00:00'] as string[]
    expect(connect({ list: true, times, max: '20:00' }).api.times).toEqual(['16:00', '08:00'])
    expect(connect({ times }).api.times).toEqual([])
    expect(connect({ list: true, times: 'no' as never }).api.times).toHaveLength(48)
  })

  it('an item the app draws with a time that cannot be chosen is never taken', () => {
    const { api, actions } = connect({ list: true, min: '09:00' })
    const item = (time: string) =>
      api.getItemProps(time) as { id?: string; 'aria-disabled'?: boolean; onClick(): void }
    item('08:00').onClick()
    item('soon').onClick()
    expect(actions.setValue).not.toHaveBeenCalled()
    expect(item('08:00')['aria-disabled']).toBe(true)
    expect(item('soon').id).toBeUndefined()
    item('10:00').onClick()
    expect(actions.setValue).toHaveBeenLastCalledWith('10:00')
    expect(item('10:00')['aria-disabled']).toBeUndefined()
  })

  it('a composed digit is checked as a typed one; the arrows leave a part of a time', () => {
    expect(typed({ hourCycle: 24 }, '7', 'onCompositionEnd').input.value).toBe('07:')
    expect(pressed({ hourCycle: 24 }, '14:', 'ArrowUp', 3).value).toBe('14:')
    expect(pressed({ hourCycle: 12 }, '02:3', 'ArrowUp', 4).value).toBe('02:3')
    // Read loosely, as a paste: the hour stays.
    expect(pressed({ hourCycle: 24 }, '14:3', 'ArrowUp', 4).value).toBe('14:04')
    expect(pressed({ hourCycle: 24 }, '', 'ArrowUp', 0).value).toBe('00:00')
    expect(pressed({ hourCycle: 24 }, '14:30', 'ArrowUp', 4).value).toBe('14:31')
  })

  it('a text not taken keeps the form from going, and says why', () => {
    const early = typed({ min: '09:00' }, '08:30', 'onBlur')
    expect(early.input.validationMessage).toBe(en.timeInput.unavailable)
    expect(early.actions.setValue).toHaveBeenLastCalledWith(null)
    expect(early.actions.setWrong).toHaveBeenLastCalledWith(true)
    const part = typed({}, '14:', 'onBlur')
    expect(part.input.validationMessage).toBe(en.timeInput.incomplete)
    // While it is typed, a part of a time is not marked yet; one too early is.
    expect(typed({}, '14:', 'onInput').input.validationMessage).toBe('')
    expect(typed({ min: '09:00' }, '08:30', 'onInput').input.validationMessage).toBe(
      en.timeInput.unavailable,
    )
    const fine = typed({ min: '09:00' }, '09:30', 'onBlur')
    expect(fine.input.validationMessage).toBe('')
    expect(fine.actions.setValue).toHaveBeenLastCalledWith('09:30')
    expect(typed({}, '', 'onBlur').input.validationMessage).toBe('')
  })
})
