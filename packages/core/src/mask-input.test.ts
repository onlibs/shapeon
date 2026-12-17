import { describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  connectMaskInput,
  editMask,
  formatMask,
  isComplete,
  maskValue,
  readMask,
} from './mask-input'

const phone = readMask('+998 (##) ###-##-##')
const card = readMask('#### #### #### ####')

/** Types `inserted` at the caret of `text`, as the browser would, and edits. */
function type(text: string, caret: number, inserted: string, removed = 0, inputType?: string) {
  const after = text.slice(0, caret - removed) + inserted + text.slice(caret)
  return editMask(phone, text, after, inputType)
}

describe('mask input', () => {
  it('reads a mask: places, signs, a pattern for the browser', () => {
    expect(phone.at).toEqual([6, 7, 10, 11, 12, 14, 15, 17, 18])
    expect(phone.digits).toBe(true)
    expect(phone.pattern).toBe('\\+998 \\(\\d\\d\\) \\d\\d\\d-\\d\\d-\\d\\d')
    expect(new RegExp(`^${phone.pattern}$`, 'v').test('+998 (90) 123-45-67')).toBe(true)
    expect(new RegExp(`^${phone.pattern}$`, 'v').test('+998 (90) 123-45')).toBe(false)
    const mixed = readMask('AA-*\\#')
    expect([mixed.digits, formatMask(mixed, 'ab3')]).toEqual([false, 'ab-3#'])
    expect(new RegExp(`^${mixed.pattern}$`, 'v').test('ўз-Q#')).toBe(true)
  })

  it('says when a mask has no place to type into', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    readMask('+998')
    expect(error).toHaveBeenCalledWith(expect.stringContaining('no place to type into'))
    error.mockRestore()
  })

  it('writes the signs only in front of typed characters', () => {
    expect(formatMask(phone, '')).toBe('')
    expect(formatMask(phone, '9')).toBe('+998 (9')
    expect(formatMask(phone, '90')).toBe('+998 (90')
    expect(formatMask(phone, '901')).toBe('+998 (90) 1')
    expect(formatMask(phone, '901234567')).toBe('+998 (90) 123-45-67')
    // The signs at the end, once it is full.
    const percent = readMask('##%')
    expect([formatMask(percent, '1'), formatMask(percent, '12')]).toEqual(['1', '12%'])
  })

  it('takes a value from the app with or without the signs', () => {
    expect(maskValue(phone, '+998 (90) 123-45-67')).toBe('901234567')
    expect(maskValue(phone, '+998901234567')).toBe('901234567')
    expect(maskValue(phone, '901234567')).toBe('901234567')
    // With the signs, also when short.
    expect(maskValue(phone, '+998 (90) 1')).toBe('901')
    expect(maskValue(phone, '+998 (90')).toBe('90')
    // Bare and short: the leading digits are typed ones.
    expect(maskValue(phone, '99812')).toBe('99812')
    // A number counts only as a whole one that is safe.
    expect([12.5, -5, 1e21].map((value) => maskValue(card, value))).toEqual(['', '', ''])
    expect(maskValue(card, 4242424242424242)).toBe('4242424242424242')
    expect(maskValue(card, '4242 4242 4242 4242 999')).toBe('4242424242424242')
    expect([null, undefined, {}, '', 'abc'].map((value) => maskValue(phone, value))).toEqual(
      Array(5).fill(''),
    )
    // Digits of another script.
    expect(maskValue(card, '１２３４')).toBe('1234')
  })

  it('typing: the caret goes after the new character, signs and all', () => {
    expect(type('', 0, '9')).toEqual({ value: '9', text: '+998 (9', caret: 7 })
    expect(type('+998 (90', 8, '1')).toEqual({ value: '901', text: '+998 (90) 1', caret: 11 })
    // In the middle: what follows moves on.
    expect(type('+998 (90) 123', 7, '5')).toEqual({
      value: '950123',
      text: '+998 (95) 012-3',
      caret: 8,
    })
    // A letter does not fit: nothing changes, and the caret stays.
    expect(type('+998 (90', 8, 'x')).toEqual({ value: '90', text: '+998 (90', caret: 8 })
    expect(type('', 0, '+')).toEqual({ value: '', text: '', caret: 0 })
  })

  it('deleting: a sign of the mask takes the typed character next to it', () => {
    // Backspace just after ") ".
    expect(type('+998 (90) 1', 10, '', 1, 'deleteContentBackward')).toEqual({
      value: '91',
      text: '+998 (91',
      caret: 7,
    })
    // Delete just before ") ".
    expect(editMask(phone, '+998 (90) 12', '+998 (90 12', 'deleteContentForward')).toMatchObject({
      value: '902',
    })
    // A typed character.
    expect(type('+998 (90) 1', 11, '', 1)).toEqual({ value: '90', text: '+998 (90', caret: 8 })
  })

  it('pasting and autofill: a whole number with its code fits', () => {
    expect(type('', 0, '+998 90 123 45 67')).toEqual({
      value: '901234567',
      text: '+998 (90) 123-45-67',
      caret: 19,
    })
    expect(type('', 0, '90-123-45-67')).toMatchObject({ value: '901234567' })
    // Too much: the rest is left out.
    expect(editMask(card, '', '4242 4242 4242 4242 1111')).toMatchObject({
      value: '4242424242424242',
    })
    // Over a selection.
    expect(editMask(card, '1234 5678', '1299 5678')).toEqual({
      value: '12995678',
      text: '1299 5678',
      caret: 4,
    })
  })

  it('the form gets the typed characters; the input has the text, a pattern and the right keyboard', () => {
    const change = vi.fn()
    const keeper = { draft: undefined, setDraft: vi.fn(), caret: { current: null } }
    const api = connectMaskInput(
      phone,
      { mask: '', name: 'phone' },
      '901',
      change,
      plain,
      undefined,
      keeper,
    )
    expect([api.text, api.complete]).toEqual(['+998 (90) 1', false])
    expect(api.getInputProps()).toMatchObject({
      value: '+998 (90) 1',
      inputMode: 'numeric',
      pattern: phone.pattern,
      'data-shapeon': 'mask-input',
    })
    expect((api.getInputProps() as { name?: string }).name).toBeUndefined()
    expect(api.getHiddenInputProps()).toMatchObject({ type: 'hidden', name: 'phone', value: '901' })
    document.body.innerHTML = '<input>'
    const input = document.querySelector('input') as HTMLInputElement
    input.value = '+998 (90) 12'
    input.focus()
    ;(api.getInputProps() as { onChange: (event: object) => void }).onChange({
      currentTarget: input,
    })
    expect(change).toHaveBeenCalledWith('9012')
    expect([input.value, input.selectionStart]).toEqual(['+998 (90) 12', 12])
    document.body.innerHTML = ''
  })

  it('a pasted whole number replaces the value; a forward delete of signs takes the one after', () => {
    expect(editMask(phone, '+998 (90', '+998 (90+998 90 123 45 67')).toMatchObject({
      value: '901234567',
    })
    // Option+Delete before ") ".
    expect(editMask(phone, '+998 (90) 12', '+998 (9012', 'deleteWordForward')).toMatchObject({
      value: '902',
    })
  })

  it('a letter outside the BMP is one character', () => {
    const two = readMask('AA')
    const first = editMask(two, '', '𠀀')
    expect(first).toEqual({ value: '𠀀', text: '𠀀', caret: 2 })
    expect(isComplete(two, first.value)).toBe(false)
    const second = editMask(two, first.text, '𠀀b')
    expect([second.value, second.text, isComplete(two, second.value)]).toEqual(['𠀀b', '𠀀b', true])
  })

  it('leaves a composition to the keyboard, and masks it when it ends', () => {
    const change = vi.fn()
    const keeper = { draft: undefined, setDraft: vi.fn(), caret: { current: null } }
    const api = connectMaskInput(
      readMask('AA-##'),
      { mask: '' },
      'a',
      change,
      plain,
      undefined,
      keeper,
    )
    document.body.innerHTML = '<input>'
    const input = document.querySelector('input') as HTMLInputElement
    const props = api.getInputProps() as Record<string, (event: object) => void>
    input.value = 'aか'
    props.onChange?.({ currentTarget: input, nativeEvent: { isComposing: true } })
    expect([keeper.setDraft.mock.calls, change.mock.calls, input.value]).toEqual([
      [['aか']],
      [],
      'aか',
    ])
    input.value = 'ab'
    props.onCompositionEnd?.({ currentTarget: input })
    expect(change).toHaveBeenCalledWith('ab')
    expect(input.value).toBe('ab')
    document.body.innerHTML = ''
  })
})
