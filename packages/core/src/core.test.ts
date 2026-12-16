import { normalizeProps, spreadProps, VanillaMachine } from '@zag-js/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  afterExit,
  attrsOver,
  buttonAttrs,
  connectSelect,
  joinIds,
  partName,
  type SelectItemData,
  selectCollection,
  selectMachine,
  selectMachineProps,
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
  const items: SelectItemData<number>[] = [
    { value: 0, label: 'Zero' },
    { value: 1, label: 'One' },
  ]

  /** The whole adapter for plain DOM. Another framework needs no more than this. */
  function mount(
    options: Partial<Parameters<typeof selectMachineProps<SelectItemData<number>>>[1]>,
  ) {
    document.body.innerHTML = '<div><button></button><select></select></div>'
    const onValueChange = vi.fn()
    const machine = new VanillaMachine(
      selectMachine,
      selectMachineProps<SelectItemData<number>>(
        's1',
        options,
        selectCollection(items),
        { onValueChange, onOpenChange: () => {} },
        undefined,
      ),
    )
    const api = () =>
      connectSelect<SelectItemData<number>>(machine.service, normalizeProps, undefined)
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
