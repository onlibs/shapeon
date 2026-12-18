import { describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  connectNumberInput,
  createNumberSpinner,
  formatNumber,
  type NumberInputOptions,
  type NumberInputState,
  numberOf,
  numberText,
  toNumber,
} from './number-input'
import { ru, uz } from './texts'

const usd = { formatOptions: { style: 'currency', currency: 'USD' } as const }

/** A number input outside any framework: the changes are collected. */
function numberInput(options: NumberInputOptions, state: Partial<NumberInputState> = {}) {
  const changes = vi.fn()
  const spinner = createNumberSpinner()
  const api = connectNumberInput(
    'n',
    options,
    { text: '', value: null, focused: false, ...state },
    { onTextChange: changes, onFocusChange: () => {}, onDraft: () => {} },
    plain,
    undefined,
    spinner,
  )
  return { api, changes, spinner }
}

describe('number input', () => {
  it('takes a number, also as text, and nothing else', () => {
    expect([0, -1.5, '7', ' 2.5 ', '0'].map(toNumber)).toEqual([0, -1.5, 7, 2.5, 0])
    expect([null, undefined, '', ' ', 'x', NaN, Infinity, true, [], {}].map(toNumber)).toEqual(
      Array(10).fill(null),
    )
  })

  it('writes the plain number, or as the format says', () => {
    expect(formatNumber(null, {})).toBe('')
    expect(formatNumber(0, {})).toBe('0')
    expect(formatNumber(1234.5, {})).toBe('1234.5')
    expect(formatNumber(1234.5, usd)).toBe('$1,234.50')
    expect(formatNumber(1234.5, { ...usd, locale: 'de-DE' })).toBe('1.234,50\u00a0$')
  })

  it('writes and reads Uzbek and Russian itself, the same in every browser', () => {
    const sum = { locale: 'uz', formatOptions: { style: 'currency', currency: 'UZS' } as const }
    expect(formatNumber(1234567.5, sum, uz.number)).toBe('1\u00a0234\u00a0567,50\u00a0so‘m')
    expect(formatNumber(1234.5, { locale: 'uz' }, uz.number)).toBe('1234,5')
    expect(formatNumber(0.5, { formatOptions: { style: 'percent' } }, ru.number)).toBe('50\u00a0%')
    // As people type it: with a comma or a point, with spaces between thousands or none.
    for (const typed of ['1234,5', '1234.5', '1 234,5', '1\u00a0234,50 so‘m'])
      expect(numberOf(typed, sum, uz.number)).toBe(1234.5)
    // Not read at all, rather than read wrong.
    expect(numberOf('1,234.5', sum, uz.number)).toBeNull()
    // A name half deleted keeps the number.
    expect(numberOf('1 234,50 so‘', sum, uz.number)).toBe(1234.5)
    // Small numbers without a format round-trip.
    expect(formatNumber(1.5e-7, { locale: 'uz' }, uz.number)).toBe('1,5e-7')
    expect(numberOf('1,5e-7', { locale: 'uz' }, uz.number)).toBe(1.5e-7)
    expect(numberOf('12abc', { locale: 'uz' }, uz.number)).toBeNull()
  })

  it('keeps what was typed while it stands for the same number', () => {
    expect(numberText(1, { text: '1.', value: 1 }, {})).toBe('1.')
    expect(numberText(null, { text: '-', value: null }, {})).toBe('-')
    // Another number, or one that the app kept instead, is written anew.
    expect(numberText(1, { text: '12', value: 12 }, {})).toBe('1')
    expect(numberText(0, undefined, {})).toBe('0')
  })

  it('the value is always in range', () => {
    const of = (text: string, options = {}) => numberOf(text, options)
    expect(of('15', { min: 1, max: 10 })).toBe(10)
    expect(of('-3', { min: 1, max: 10 })).toBe(1)
    expect([of('5'), of('1.'), of('007'), of(' .5 '), of('1e3')]).toEqual([5, 1, 7, 0.5, 1000])
    // Without a bound, the safe integers: past them a number loses digits.
    expect(of('1e20')).toBe(Number.MAX_SAFE_INTEGER)
    expect(of('9'.repeat(400))).toBe(Number.MAX_SAFE_INTEGER)
    // Text that is no whole number, also pasted, is none.
    expect(['', '-', '.', 'abc', '12abc', '1,000', '0x10'].map((text) => of(text))).toEqual(
      Array(7).fill(null),
    )
    // A max below min counts as min.
    expect(of('7', { min: 5, max: 2 })).toBe(5)
  })

  it('thousands only where they belong, and notations read as plain numbers', () => {
    // `1,5` is a fraction to half the world: in English it is not read as 15.
    expect(numberOf('1,5', usd)).toBeNull()
    expect(numberOf('12,34,5', usd)).toBeNull()
    expect(numberOf('$1,234.5', usd)).toBe(1234.5)
    expect(numberOf('1,23,456', { locale: 'en-IN', ...usd })).toBe(123456)
    const scientific = { formatOptions: { notation: 'scientific' } as Intl.NumberFormatOptions }
    expect(formatNumber(1235, scientific)).toBe('1.235E3')
    expect(numberOf('1.235E3', scientific)).toBe(1235)
    expect(numberOf('1235', scientific)).toBe(1235)
    const compact = { formatOptions: { notation: 'compact' } as Intl.NumberFormatOptions }
    expect(numberOf('1.2K', compact)).toBeNull()
  })

  it('the value is rounded as it is shown', () => {
    const shown = (text: string, formatOptions: Intl.NumberFormatOptions) =>
      numberOf(text, { formatOptions })
    expect(shown('2.345', { maximumFractionDigits: 2 })).toBe(2.35)
    expect(shown('$9.999', { style: 'currency', currency: 'USD' })).toBe(10)
    expect(shown('12.345%', { style: 'percent' })).toBe(0.12)
    expect(shown('1234.5', { maximumSignificantDigits: 2 })).toBe(1200)
    expect(shown('abc', { style: 'currency', currency: 'USD' })).toBeNull()
  })

  it('sends the plain number, and the text goes to the input', () => {
    const options = { name: 'price', min: 0, ...usd }
    const { api, changes } = numberInput(options, { text: '$2.00', value: 2 })
    expect(api.getHiddenInputProps()).toEqual({
      type: 'hidden',
      name: 'price',
      form: undefined,
      value: '2',
      disabled: undefined,
    })
    expect(api.getInputProps()).toMatchObject({
      value: '$2.00',
      role: 'spinbutton',
      'aria-valuenow': 2,
      'aria-valuetext': '$2.00',
    })
    expect(numberInput({}).api.getHiddenInputProps()).toMatchObject({ value: '' })
    api.increment()
    expect(changes).toHaveBeenLastCalledWith({ text: '$3.00', value: 3 })
    api.setValue(-4)
    expect(changes).toHaveBeenLastCalledWith({ text: '$0.00', value: 0 })
    api.setValue(null)
    expect(changes).toHaveBeenLastCalledWith({ text: '', value: null })
  })

  it('a number from code or a step is rounded as it is shown', () => {
    const { api, changes } = numberInput({ formatOptions: { maximumFractionDigits: 2 } })
    api.setValue(1.23456)
    expect(changes).toHaveBeenLastCalledWith({ text: '1.23', value: 1.23 })
  })

  it('a held button stops when the app keeps its number', () => {
    const { spinner, changes } = numberInput({}, { text: '1', value: 1 })
    expect(spinner.step(1)).toBe(true)
    // The next render still has 1: the app refused the step.
    expect(spinner.step(1)).toBe(false)
    expect(changes).toHaveBeenCalledTimes(1)
  })

  it('steps without the errors of floating point, and stops at the bounds', () => {
    const { api, changes } = numberInput({ step: 0.1, max: 0.3 }, { text: '0.2', value: 0.2 })
    api.increment()
    expect(changes).toHaveBeenLastCalledWith({ text: '0.3', value: 0.3 })
    const top = numberInput({ step: 0.1, max: 0.3 }, { text: '0.3', value: 0.3 })
    top.api.increment()
    expect(top.changes).not.toHaveBeenCalled()
    expect(top.api.getIncrementTriggerProps()).toMatchObject({ disabled: true })
    // From empty, a step goes to the nearest number in range.
    const empty = numberInput({ min: 5, max: 9 })
    empty.api.decrement()
    expect(empty.changes).toHaveBeenLastCalledWith({ text: '5', value: 5 })
  })

  it('a click from the keyboard steps; one from the mouse is left to the pointer', () => {
    const { api, changes } = numberInput({}, { text: '1', value: 1 })
    const click = api.getIncrementTriggerProps() as { onClick: (event: { detail: number }) => void }
    click.onClick({ detail: 1 })
    expect(changes).not.toHaveBeenCalled()
    click.onClick({ detail: 0 })
    expect(changes).toHaveBeenCalledWith({ text: '2', value: 2 })
  })

  it('a held button steps on, from the newest number, until it is let go or can go no further', () => {
    vi.useFakeTimers()
    try {
      const spinner = createNumberSpinner()
      let value = 0
      spinner.step = (direction) => {
        if (value >= 3) return false
        value += direction
        return true
      }
      spinner.start(1)
      expect(value).toBe(1)
      vi.advanceTimersByTime(399)
      expect(value).toBe(1)
      vi.advanceTimersByTime(1 + 60)
      expect(value).toBe(3)
      vi.advanceTimersByTime(1000)
      expect(value).toBe(3)
      value = 0
      spinner.start(1)
      spinner.stop()
      vi.advanceTimersByTime(1000)
      expect(value).toBe(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('tells only a real range, shows a number out of it, and a read only one does not step', () => {
    const options = { readOnly: true, invalid: false, max: 3 }
    const { api, changes } = numberInput(options, { text: '5', value: 5 })
    expect(api.getInputProps()).toMatchObject({
      'aria-valuemin': undefined,
      'aria-valuemax': 3,
      // `invalid: false` from a field does not hide it.
      'aria-invalid': true,
    })
    api.increment()
    api.decrement()
    expect(changes).not.toHaveBeenCalled()
  })

  it('names its buttons with the words of the language, and a field gives the ids', () => {
    const field = { controlId: 'c', labelId: 'l', describedBy: 'd' } as never
    const api = connectNumberInput(
      'n',
      { incrementLabel: 'Plus' },
      { text: '', value: null, focused: false },
      { onTextChange: () => {}, onFocusChange: () => {}, onDraft: () => {} },
      plain,
      field,
      createNumberSpinner(),
      uz.numberInput,
    )
    expect(api.getIncrementTriggerProps()).toMatchObject({ 'aria-label': 'Plus', tabIndex: -1 })
    expect(api.getDecrementTriggerProps()).toMatchObject({ 'aria-label': 'Kamaytirish' })
    expect(api.getInputProps()).toMatchObject({ id: 'c', 'aria-describedby': 'd' })
    expect(api.getLabelProps()).toMatchObject({ id: 'l', htmlFor: 'c' })
  })
})
