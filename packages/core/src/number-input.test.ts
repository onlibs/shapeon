import { normalizeProps, VanillaMachine } from '@zag-js/vanilla'
import { describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  connectNumberInput,
  formatNumber,
  numberInputMachine,
  numberInputMachineProps,
  numberOf,
  numberText,
  toNumber,
} from './number-input'

const usd = { formatOptions: { style: 'currency', currency: 'USD' } as const }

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

  it('keeps what was typed while it stands for the same number', () => {
    expect(numberText(1, { text: '1.', value: 1 }, {})).toBe('1.')
    expect(numberText(null, { text: '-', value: null }, {})).toBe('-')
    // Another number, or one that the app kept instead, is written anew.
    expect(numberText(1, { text: '12', value: 12 }, {})).toBe('1')
    expect(numberText(0, undefined, {})).toBe('0')
  })

  it('the value is always in range', () => {
    const of = (text: string, options = {}) => numberOf(text, Number.parseFloat(text), options)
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

  it('the value is rounded as it is shown', () => {
    const shown = (parsed: number, formatOptions: Intl.NumberFormatOptions) =>
      numberOf('', parsed, { formatOptions })
    expect(shown(2.345, { maximumFractionDigits: 2 })).toBe(2.35)
    expect(shown(9.999, { style: 'currency', currency: 'USD' })).toBe(10)
    expect(shown(0.12345, { style: 'percent' })).toBe(0.12)
    expect(shown(1234.5, { maximumSignificantDigits: 2 })).toBe(1200)
    expect(shown(Number.NaN, { style: 'currency', currency: 'USD' })).toBeNull()
  })

  it('gives the engine a sane range and step, and English names for the buttons', () => {
    const props = numberInputMachineProps(
      'n',
      { min: 5, max: 2, step: -1, name: 'n', incrementLabel: 'Plus' },
      '',
      () => {},
      undefined,
    )
    expect([props.min, props.max, props.step, 'name' in props]).toEqual([5, 5, undefined, false])
    expect(props.translations).toEqual({ incrementLabel: 'Plus', decrementLabel: 'Decrease' })
    const field = { controlId: 'c', labelId: 'l', describedBy: 'd' } as never
    expect(numberInputMachineProps('n', {}, '', () => {}, field).ids).toEqual({ input: 'c' })
  })

  it('sends the plain number, and the text goes to the input', async () => {
    const changes = vi.fn()
    const options = { name: 'price', min: 0, ...usd }
    const machine = new VanillaMachine(
      numberInputMachine,
      numberInputMachineProps('p', options, '$2.00', changes, undefined),
    )
    machine.start()
    const api = connectNumberInput(machine.service, options, 2, plain, undefined)
    expect(api.getHiddenInputProps()).toEqual({
      type: 'hidden',
      name: 'price',
      form: undefined,
      value: '2',
      disabled: undefined,
    })
    expect(api.getInputProps()).toMatchObject({ defaultValue: '$2.00', role: 'spinbutton' })
    expect(
      connectNumberInput(
        machine.service,
        {},
        null,
        normalizeProps,
        undefined,
      ).getHiddenInputProps(),
    ).toMatchObject({ value: '' })
    api.increment()
    await vi.waitFor(() => expect(changes).toHaveBeenCalledWith({ text: '$3.00', value: 3 }))
    api.setValue(-4)
    await vi.waitFor(() => expect(changes).toHaveBeenLastCalledWith({ text: '$0.00', value: 0 }))
    api.setValue(null)
    await vi.waitFor(() => expect(changes).toHaveBeenLastCalledWith({ text: '', value: null }))
    machine.stop()
  })

  it('a click from the keyboard steps; one from the mouse is left to the engine', async () => {
    const changes = vi.fn()
    const machine = new VanillaMachine(
      numberInputMachine,
      numberInputMachineProps('k', {}, '1', changes, undefined),
    )
    machine.start()
    const api = connectNumberInput(machine.service, {}, 1, plain, undefined)
    const click = api.getIncrementTriggerProps() as { onClick: (event: { detail: number }) => void }
    click.onClick({ detail: 1 })
    await new Promise((done) => setTimeout(done))
    expect(changes).not.toHaveBeenCalled()
    click.onClick({ detail: 0 })
    await vi.waitFor(() => expect(changes).toHaveBeenCalledWith({ text: '2', value: 2 }))
    machine.stop()
  })

  it('tells only a real range, shows a number out of it, and a read only one does not step', async () => {
    const changes = vi.fn()
    const options = { readOnly: true, invalid: false, max: 3 }
    const machine = new VanillaMachine(
      numberInputMachine,
      numberInputMachineProps('r', options, '5', changes, undefined),
    )
    machine.start()
    const api = connectNumberInput(machine.service, options, 5, plain, undefined)
    expect(api.getInputProps()).toMatchObject({
      'aria-valuemin': undefined,
      'aria-valuemax': 3,
      // `invalid: false` from a field does not hide it.
      'aria-invalid': 'true',
    })
    api.increment()
    api.decrement()
    await new Promise((done) => setTimeout(done))
    expect(changes).not.toHaveBeenCalled()
    machine.stop()
  })
})
