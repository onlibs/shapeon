import { describe, expect, it, vi } from 'vitest'
import { pinCells, pinCount, pinInputMachineProps } from './pin-input'

describe('pin input', () => {
  it('a sane number of boxes, also from a Vue attribute', () => {
    expect([pinCount(6), pinCount('6'), pinCount(undefined), pinCount(0), pinCount(2.5)]).toEqual([
      6, 6, 4, 4, 4,
    ])
    expect([pinCount(''), pinCount('x'), pinCount(-1)]).toEqual([4, 4, 4])
  })

  it('the boxes keep a gap while the code is the same, and fill anew for another', () => {
    expect(pinCells('12', [], 4)).toEqual(['1', '2', '', ''])
    expect(pinCells('123456', [], 4)).toEqual(['1', '2', '3', '4'])
    expect(pinCells(null, [], 3)).toEqual(['', '', ''])
    expect(pinCells(42, [], 3)).toEqual(['4', '2', ''])
    const gap = ['1', '', '3', '']
    expect(pinCells('13', [gap], 4)).toBe(gap)
    expect(pinCells('14', [gap], 4)).toEqual(['1', '4', '', ''])
    // After a refused change, the boxes from before it.
    const typed = ['1', '2', '3', '']
    expect(pinCells('13', [typed, gap], 4)).toBe(gap)
    expect(pinCells('13', [undefined, undefined], 4)).toEqual(['1', '3', '', ''])
  })

  it('names the boxes, leaves the empty ones blank, and cleans what comes in', () => {
    const changes = vi.fn()
    const props = pinInputMachineProps('p', { count: 6, autoSubmit: true }, [], changes, undefined)
    expect([props.count, props.placeholder, 'autoSubmit' in props]).toEqual([6, '', false])
    expect(props.translations?.inputLabel?.(0, 6)).toBe('1 of 6')
    // A code from an SMS: a space, a line break, a dash.
    expect(props.sanitizeValue?.(' 123-456\n')).toBe('123456')
    // Autofill skips the engine's check: what does not fit stays out.
    props.onValueChange?.({ value: ['1', 'a', '3', ' ', '', '6'], valueAsString: '' })
    expect(changes).toHaveBeenCalledWith(['1', '', '3', '', '', '6'])
    const letters = pinInputMachineProps('p', { type: 'alphabetic' }, [], changes, undefined)
    letters.onValueChange?.({ value: ['a', '1', 'B', ''], valueAsString: '' })
    expect(changes).toHaveBeenLastCalledWith(['a', '', 'B', ''])
    const own = pinInputMachineProps(
      'p',
      { inputLabel: (index, count) => `${index + 1}/${count}` },
      [],
      () => {},
      { controlId: 'c', labelId: 'l', describedBy: 'd' } as never,
    )
    expect(own.translations?.inputLabel?.(1, 4)).toBe('2/4')
    // The label of a field points at the hidden input, which passes focus on.
    expect(own.ids).toEqual({ hiddenInput: 'c', label: 'l' })
  })
})
