import { describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  type CheckboxGroupState,
  connectCheckboxGroup,
  inGroup,
  nextValue,
  trackGroupReset,
} from './checkbox-group'
import type { ItemValue } from './items'

const items = [
  { value: 1, label: 'One' },
  { value: 2, label: 'Two' },
  { value: 3, label: 'Three' },
]

const group = (setChecked = vi.fn(), resetting = false): CheckboxGroupState => ({
  name: 'days',
  form: 'f',
  disabled: true,
  readOnly: undefined,
  invalid: true,
  isChecked: (value) => value === 2,
  setChecked,
  resetting: () => resetting,
})

const tick = () => new Promise((done) => setTimeout(done))

describe('checkbox group', () => {
  it('the next values: in the order of the items, and numbers stay numbers', () => {
    expect(nextValue([3], 1, true, items)).toEqual([1, 3])
    expect(nextValue([3, 1], 1, true, items)).toEqual([1, 3])
    expect(nextValue([1, 3], 3, false, items)).toEqual([1])
    // One that is not an item stays, at the end.
    expect(nextValue<ItemValue>(['9', 2], 1, true, items)).toEqual([1, 2, '9'])
    // Without items, in the order they were ticked.
    expect(nextValue(['b'], 'a', true)).toEqual(['b', 'a'])
    // A number and its text are one value, and the item's own one is kept.
    expect(nextValue<ItemValue>([1], '1', false, items)).toEqual([])
    expect(nextValue<ItemValue>(['1'], '3', true, items)).toEqual([1, 3])
  })

  it('changes before the next render go on from each other; a refused one is forgotten', async () => {
    const onChange = vi.fn()
    const api = connectCheckboxGroup('g', { items }, [1, 3], onChange, plain, undefined)
    api.state.setChecked(1, false)
    api.state.setChecked(2, true)
    api.state.setChecked(3, false)
    expect(onChange).toHaveBeenLastCalledWith([2])
    expect(api.items).toEqual([items[0], items[2]])
    // The app kept [1, 3] and did not render again.
    await Promise.resolve()
    api.state.setChecked(2, true)
    expect(onChange).toHaveBeenLastCalledWith([1, 2, 3])
  })

  it('a value that is no list is none', () => {
    for (const current of [undefined, null, 'x', 5])
      expect(
        connectCheckboxGroup('g', {}, current as never, vi.fn(), plain, undefined).value,
      ).toEqual([])
  })

  it('in a field the field names and describes it', () => {
    const field = {
      controlId: 'c',
      labelId: 'l',
      describedBy: 'd',
      disabled: undefined,
      readOnly: undefined,
      required: true,
      invalid: true,
    }
    expect(
      connectCheckboxGroup('g', { invalid: true }, [], vi.fn(), plain, field).getRootProps(),
    ).toMatchObject({
      role: 'group',
      id: 'c',
      'aria-labelledby': 'l',
      'aria-describedby': 'd',
      'data-invalid': '',
    })
    expect(
      connectCheckboxGroup('g', { id: 'own' }, [], vi.fn(), plain, undefined).getRootProps(),
    ).toMatchObject({ id: 'own', 'aria-labelledby': 'g-label', 'data-orientation': 'vertical' })
    expect(connectCheckboxGroup('g', {}, [], vi.fn(), plain, undefined).getRootProps().id).toBe('g')
  })

  it('a checkbox takes from its group what it does not set itself', () => {
    const setChecked = vi.fn()
    const own = vi.fn()
    const box = inGroup({ value: 2, disabled: false, onCheckedChange: own }, group(setChecked))
    expect(box).toMatchObject({
      checked: true,
      name: 'days',
      form: 'f',
      disabled: false,
      invalid: true,
    })
    box.onCheckedChange?.(false)
    expect(setChecked).toHaveBeenCalledWith(2, false)
    expect(own).toHaveBeenCalledWith(false)
    // One that the app controls, like a box for all, only stands in the group.
    const all = { checked: true }
    expect(inGroup(all, group())).toBe(all)
    expect(inGroup({ value: 1 }, null)).toEqual({ value: 1 })
    // During a form reset the group resets, not the checkbox.
    const late = vi.fn()
    inGroup({ value: 1, onCheckedChange: own }, group(late, true)).onCheckedChange?.(true)
    expect(late).not.toHaveBeenCalled()
    expect(own).toHaveBeenCalledTimes(1)
  })

  it('says that a checkbox in a group needs a value', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const options = {}
    expect(inGroup(options, group())).toBe(options)
    expect(error).toHaveBeenCalledWith(expect.stringContaining('needs a `value`'))
    error.mockRestore()
  })

  it('a value that the app sets comes in item order, and the same one changes nothing', () => {
    const onChange = vi.fn()
    const api = connectCheckboxGroup('g', { items }, [1, 3], onChange, plain, undefined)
    api.setValue([3, 1])
    api.state.setChecked(1, true)
    expect(onChange).not.toHaveBeenCalled()
    api.setValue(['3', 2] as never)
    expect(onChange).toHaveBeenLastCalledWith([2, 3])
  })

  it('a reset of its own form resets the group, after the checkboxes', async () => {
    document.body.innerHTML =
      '<form id="a"><div id="g"><input type="checkbox"></div><div id="none"></div></form>' +
      '<form id="b"></form><div id="out"></div>'
    const form = document.getElementById('a') as HTMLFormElement
    const other = document.getElementById('b') as HTMLFormElement
    const resetting = { current: false }
    // A checkbox listens on the form.
    const seen: boolean[] = []
    form.addEventListener('reset', () => seen.push(resetting.current))
    const onReset = vi.fn()
    const track = (rootId: string, owner?: string) =>
      trackGroupReset(() => ({ rootId, form: owner, onReset: () => onReset(rootId) }), resetting)
    const stops = [track('g'), track('none'), track('out', 'b')]
    other.reset()
    await tick()
    expect(onReset.mock.calls).toEqual([['out']])
    onReset.mockClear()
    form.reset()
    expect(seen).toEqual([true])
    expect(onReset).not.toHaveBeenCalled()
    await tick()
    // Also a group with no checkbox yet.
    expect([resetting.current, onReset.mock.calls]).toEqual([false, [['g'], ['none']]])
    // A reset that the app stops changes nothing.
    const stop = (event: Event) => event.preventDefault()
    form.addEventListener('reset', stop)
    form.reset()
    await tick()
    expect(onReset).toHaveBeenCalledTimes(2)
    form.removeEventListener('reset', stop)
    // Nothing after the group is gone.
    form.reset()
    for (const one of stops) one()
    await tick()
    expect([resetting.current, onReset.mock.calls.length]).toEqual([false, 2])
    document.body.innerHTML = ''
  })
})
