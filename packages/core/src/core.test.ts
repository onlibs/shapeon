import { normalizeProps, spreadProps, VanillaMachine } from '@zag-js/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  afterExit,
  attrsOver,
  buttonAttrs,
  checkboxMachineProps,
  connectRadioGroup,
  connectSelect,
  findItem,
  growWithText,
  type ItemData,
  idOf,
  joinIds,
  keepUserName,
  partName,
  radioGroupMachine,
  radioGroupMachineProps,
  selectCollection,
  selectMachine,
  selectMachineProps,
  splitFocusAttrs,
} from './index'

afterEach(() => vi.restoreAllMocks())

describe('attributes', () => {
  it('joins part names and ids', () => {
    expect(partName('button', 'dialog-trigger')).toBe('button dialog-trigger')
    expect(partName('button', '')).toBe('button')
    expect(joinIds(undefined, '', false, 'a', 'b')).toBe('a b')
    expect(joinIds(undefined)).toBeUndefined()
  })

  it('"not set" does not remove what the user set', () => {
    expect(attrsOver({ title: 'x', 'aria-describedby': 'a' }, { title: undefined })).toEqual({})
    expect(attrsOver({ 'aria-describedby': 'a' }, { 'aria-describedby': 'b' })).toEqual({
      'aria-describedby': 'a b',
    })
  })

  it('a loading button keeps focus, a disabled one does not', () => {
    expect(buttonAttrs({ loading: true }, true)).toMatchObject({
      'aria-disabled': true,
      'aria-busy': true,
      disabled: undefined,
    })
    expect(buttonAttrs({ disabled: true, loading: true }, true).disabled).toBe(true)
    expect(buttonAttrs({ disabled: true }, false)).toMatchObject({
      'aria-disabled': true,
      disabled: undefined,
    })
  })
})

describe('controls', () => {
  it('sends ARIA and focus attributes to the element with focus', () => {
    const on = () => {}
    const user = { class: 'a', 'aria-label': 'A', onFocus: on, onBlur: on, tabindex: 1 }
    expect(splitFocusAttrs({ ...user, autoFocus: true, onFocusLost: on })).toEqual([
      { 'aria-label': 'A', onFocus: on, onBlur: on, tabindex: 1, autoFocus: true },
      { class: 'a', onFocusLost: on },
    ])
  })

  it('a name from the user replaces the text next to the control', () => {
    expect(keepUserName({ 'aria-label': 'A' }, { 'aria-labelledby': 'x' })).toEqual({})
    expect(keepUserName({}, { 'aria-labelledby': 'x' })).toEqual({ 'aria-labelledby': 'x' })
  })

  it('ids have no spaces, and different values have different ids', () => {
    expect(idOf('r1', 'label', 'New York')).toBe('r1-label-New%20York')
    expect(idOf('a b')).not.toBe(idOf('a\tb'))
    expect(idOf('a b')).not.toBe(idOf('a%20b'))
  })

  it('finds items by value: zero, missing, none', () => {
    const items = [{ value: 0 }, { value: 'a' }]
    expect(findItem(items, '0')).toBe(items[0])
    expect(findItem(items, 'b')).toBeNull()
    expect(findItem(items, null)).toBeNull()
    expect(findItem([], '')).toBeNull()
  })

  it('a checkbox is indeterminate for good only when it is controlled', () => {
    const props = (options: object) =>
      checkboxMachineProps('c1', { ...options, indeterminate: true }, () => {}, undefined)
    expect(props({ checked: false }).checked).toBe('indeterminate')
    expect(props({}).checked).toBeUndefined()
    expect(props({}).defaultChecked).toBe('indeterminate')
  })
})

it('a radio group gives numbers back, and the whole item', async () => {
  const items: ItemData<number>[] = [
    { value: 0, label: 'Zero' },
    { value: 1, label: 'One' },
  ]
  const onValueChange = vi.fn()
  const machine = new VanillaMachine(
    radioGroupMachine,
    radioGroupMachineProps('r1', { items, defaultValue: 0 }, onValueChange, undefined),
  )
  machine.start()
  const api = () => connectRadioGroup(machine.service, items, normalizeProps, undefined)
  expect(api().value).toBe(0)
  expect(api().getItemInputProps(items[0] as ItemData<number>).name).toBe('shapeon-r1')
  api().setValue(1)
  await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(1, { item: items[1] }))
  api().setValue(null)
  await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(null, { item: null }))
  machine.stop()
})

it('a text area that stops growing is as it was before', async () => {
  class Observer {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', Observer)
  const area = document.body.appendChild(document.createElement('textarea'))
  area.style.height = '40px'
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const stop = growWithText(area)
  area.value = 'Text'
  await frame()
  expect(area.style.height).toBe('0px')
  area.value = 'More text'
  stop?.()
  await frame()
  expect(area.style.height).toBe('40px')
  expect(area.style.overflowY).toBe('')
  area.value = 'Again'
  await frame()
  expect(area.style.height).toBe('40px')
  area.remove()
  vi.unstubAllGlobals()
})

it('says once that an id is ignored', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(attrsOver({ id: 'mine' }, { id: 'ours' })).toEqual({ id: 'ours' })
  attrsOver({ id: 'mine' }, { id: 'ours' })
  attrsOver({ id: 'same' }, { id: 'same' })
  expect(error).toHaveBeenCalledOnce()
})

describe('waiting for the closing animation', () => {
  const closed = (animation: object) => {
    const done = vi.fn()
    const element = document.createElement('div')
    element.getAnimations = () => [animation as Animation]
    const cancel = afterExit(element, done)
    return { done, cancel }
  }
  const timing = (endTime: number) => ({ getComputedTiming: () => ({ endTime }) })
  const frames = () => new Promise((resolve) => setTimeout(resolve, 60))

  it('waits for a running one, unless cancelled', async () => {
    let end = () => {}
    const finished = new Promise<void>((resolve) => {
      end = resolve
    })
    const running = { playState: 'running', effect: timing(100), finished }
    const waiting = closed(running)
    const cancelled = closed(running)
    await frames()
    expect(waiting.done).not.toHaveBeenCalled()
    cancelled.cancel()
    end()
    await frames()
    expect(waiting.done).toHaveBeenCalledOnce()
    expect(cancelled.done).not.toHaveBeenCalled()
  })

  it('does not wait for one that never ends', async () => {
    const never = new Promise(() => {})
    const paused = closed({ playState: 'paused', effect: timing(100), finished: never })
    const endless = closed({ playState: 'running', effect: timing(Infinity), finished: never })
    await frames()
    expect(paused.done).toHaveBeenCalledOnce()
    expect(endless.done).toHaveBeenCalledOnce()
  })
})

describe('select without a framework', () => {
  const items: ItemData<number>[] = [
    { value: 0, label: 'Zero' },
    { value: 1, label: 'One' },
  ]

  /** The whole adapter for plain DOM. Another framework needs no more than this. */
  function mount(options: Partial<Parameters<typeof selectMachineProps<ItemData<number>>>[1]>) {
    document.body.innerHTML = '<div><button></button><select></select></div>'
    const onValueChange = vi.fn()
    const machine = new VanillaMachine(
      selectMachine,
      selectMachineProps<ItemData<number>>(
        's1',
        options,
        selectCollection(items),
        { onValueChange, onOpenChange: () => {} },
        undefined,
      ),
    )
    const api = () => connectSelect<ItemData<number>>(machine.service, normalizeProps, undefined)
    const render = () => {
      spreadProps(document.querySelector('div') as HTMLElement, api().getRootProps())
      spreadProps(document.querySelector('button') as HTMLElement, api().getTriggerProps())
    }
    machine.subscribe(render)
    machine.start()
    render()
    return { api, onValueChange, stop: () => machine.stop() }
  }

  it('keeps numbers, also zero', async () => {
    const { api, onValueChange, stop } = mount({ defaultValue: 0 })
    expect(api().value).toBe(0)
    expect(document.querySelector('button')?.getAttribute('role')).toBe('combobox')
    api().setValue(1)
    await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(1, { item: items[1] }))
    api().setValue(null)
    await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(null, { item: null }))
    stop()
  })

  it('always has an empty option, and sends nothing while empty', () => {
    const empty = mount({ name: 'n' })
    expect(empty.api().hiddenOptions.map((o) => o.value)).toEqual(['', '0', '1'])
    expect(empty.api().getHiddenSelectProps().name).toBeUndefined()
    empty.stop()
    const chosen = mount({ name: 'n', value: 1 })
    expect(chosen.api().getHiddenSelectProps().name).toBe('n')
    chosen.stop()
  })

  it('keeps a value whose item is not loaded yet', () => {
    const { api, stop } = mount({ name: 'n', value: 7 })
    expect(api().value).toBeNull()
    expect(api().hiddenOptions.map((o) => o.value)).toEqual(['', '7', '0', '1'])
    stop()
  })
})

it('tells about items with the same or an empty value', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  selectCollection([
    { value: 1, label: 'a' },
    { value: '1', label: 'b' },
    { value: '', label: 'c' },
  ])
  expect(error).toHaveBeenCalledTimes(2)
})
