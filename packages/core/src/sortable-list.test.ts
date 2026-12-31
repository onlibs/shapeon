import { describe, expect, it } from 'vitest'
import { plain } from './attrs'
import type { ItemData, ItemValue } from './items'
import {
  connectSortableList,
  createSortableListRuntime,
  type SortableDrag,
  type SortableListOptions,
  type SortableMove,
  sortableListItems,
} from './sortable-list'
import { en } from './texts'

const fruits: ItemData<string>[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'date', label: 'Date' },
]

/** A list without a framework: the state kept here, as an adapter keeps it. */
function sortable(options: Partial<SortableListOptions<ItemData<string>>> = {}, labelled = false) {
  const store = {
    value: undefined as ItemValue[] | undefined,
    drag: null as SortableDrag | null,
    announcement: '',
  }
  const commits: [ItemValue[], SortableMove | undefined][] = []
  const runtime = createSortableListRuntime()
  const all = { items: fruits, ...options }
  const api = () =>
    connectSortableList(
      {
        id: 's',
        value: (store.value ?? all.value ?? all.defaultValue) as string[] | undefined,
        drag: store.drag,
        announcement: store.announcement,
        options: all,
        texts: en,
        labelled,
      },
      {
        setDrag: (drag) => {
          store.drag = drag
        },
        commit: (order, move) => {
          store.value = order
          commits.push([order, move as SortableMove | undefined])
        },
        announce: (text) => {
          store.announcement = text
        },
      },
      runtime,
      plain,
    )
  /** Presses a key on the handle of an item; tells whether the list took it. */
  const press = (value: string, key: string) => {
    const item = api().items.find((one) => one.value === value) as ItemData<string>
    const event = new KeyboardEvent('keydown', { key, cancelable: true })
    const handle = api().getHandleProps({ item }) as { onKeyDown(event: KeyboardEvent): void }
    handle.onKeyDown(event)
    return event.defaultPrevented
  }
  const labels = () => api().items.map((item) => item.label)
  return { store, commits, api, press, labels, runtime }
}

describe('sortableListItems', () => {
  it('puts the items in the order of the values, each once, and the rest after', () => {
    const order = sortableListItems(fruits, ['cherry', 'apple', 'cherry', 'kiwi'])
    expect(order.map((item) => item.value)).toEqual(['cherry', 'apple', 'banana', 'date'])
  })

  it('keeps the items in their own order with no values, and compares values as text', () => {
    expect(sortableListItems(fruits, undefined).map((item) => item.value)).toEqual([
      'apple',
      'banana',
      'cherry',
      'date',
    ])
    const ids = [
      { value: 1, label: 'One' },
      { value: 2, label: 'Two' },
    ]
    expect(sortableListItems(ids, ['2']).map((item) => item.value)).toEqual([2, 1])
  })

  it('takes no order from a value that is not a list, and leaves out what is not an item', () => {
    const values = (items: unknown[], value: unknown) =>
      sortableListItems(items as ItemData[], value as ItemValue[]).map((item) => item.value)
    for (const value of [5, 'cherry', {}, null, true])
      expect(values(fruits, value)).toEqual(['apple', 'banana', 'cherry', 'date'])
    expect(values([null, fruits[1], undefined, 7, fruits[0]], ['apple'])).toEqual([
      'apple',
      'banana',
    ])
  })
})

describe('connectSortableList', () => {
  it('shows the order it is given and sends it with a form', () => {
    const { api } = sortable({ value: ['date', 'apple'], name: 'fruits' })
    expect(api().value).toEqual(['date', 'apple', 'banana', 'cherry'])
    expect(api().formValues).toEqual(['date', 'apple', 'banana', 'cherry'])
    expect(api().getHiddenInputProps('date')).toMatchObject({ type: 'hidden', name: 'fruits' })
    expect(sortable().api().formValues).toEqual([])
  })

  it('names its parts for screen readers', () => {
    const { api } = sortable({}, true)
    const item = fruits[0] as ItemData<string>
    expect(api().getContentProps()).toMatchObject({
      id: 's-content',
      'aria-labelledby': 's-label',
      'data-orientation': 'vertical',
    })
    expect(api().getHandleProps({ item })).toMatchObject({
      type: 'button',
      'aria-label': 'Move Apple',
      'aria-describedby': 's-instructions',
    })
    expect(api().getStatusProps()).toMatchObject({ role: 'status', 'aria-live': 'assertive' })
    expect(api().getOverlayProps()).toMatchObject({ 'aria-hidden': 'true' })
    expect(sortable().api().getContentProps()['aria-labelledby' as never]).toBeUndefined()
  })

  it('picks an item up, moves it with the arrows and puts it down', () => {
    const { store, commits, press, labels, api } = sortable()
    expect(press('banana', ' ')).toBe(true)
    expect(store.drag).toMatchObject({ key: 'banana', from: 1, over: 1, mode: 'keyboard' })
    expect(store.announcement).toBe('Picked up Banana. Position 2 of 4.')
    expect(api().getItemProps({ item: fruits[1] as ItemData<string> })).toMatchObject({
      'data-dragging': 'keyboard',
    })
    expect(press('banana', 'ArrowDown')).toBe(true)
    expect(labels()).toEqual(['Apple', 'Cherry', 'Banana', 'Date'])
    expect(store.announcement).toBe('Banana: position 3 of 4.')
    expect(press('banana', 'Enter')).toBe(true)
    expect(store.drag).toBeNull()
    expect(commits).toEqual([
      [['apple', 'cherry', 'banana', 'date'], { value: 'banana', item: fruits[1], from: 1, to: 2 }],
    ])
    expect(store.announcement).toBe('Dropped Banana at position 3 of 4.')
  })

  it('goes to the ends with Home and End, and stays inside the list', () => {
    const { press, labels } = sortable()
    press('banana', 'Enter')
    press('banana', 'End')
    expect(labels()).toEqual(['Apple', 'Cherry', 'Date', 'Banana'])
    expect(press('banana', 'ArrowDown')).toBe(true)
    expect(labels()).toEqual(['Apple', 'Cherry', 'Date', 'Banana'])
    press('banana', 'Home')
    expect(labels()).toEqual(['Banana', 'Apple', 'Cherry', 'Date'])
  })

  it('puts the item back with Escape, and on Tab lets the focus go on', () => {
    const { store, commits, press, labels } = sortable()
    press('cherry', ' ')
    press('cherry', 'ArrowUp')
    expect(press('cherry', 'Escape')).toBe(true)
    expect(labels()).toEqual(['Apple', 'Banana', 'Cherry', 'Date'])
    expect(store.announcement).toBe('Move cancelled. Cherry is back at position 3 of 4.')
    press('cherry', ' ')
    press('cherry', 'ArrowUp')
    expect(press('cherry', 'Tab')).toBe(false)
    expect(store.drag).toBeNull()
    expect(commits).toEqual([])
  })

  it('puts an item down where it was picked up with no new order', () => {
    const { commits, press, store } = sortable()
    press('apple', ' ')
    press('apple', ' ')
    expect(commits).toEqual([])
    expect(store.announcement).toBe('Dropped Apple at position 1 of 4.')
  })

  it('passes over the places canMove refuses', () => {
    // Nothing may go to the second place.
    const { press, labels } = sortable({ canMove: ({ to }) => to !== 1 })
    press('apple', ' ')
    press('apple', 'ArrowDown')
    expect(labels()).toEqual(['Banana', 'Cherry', 'Apple', 'Date'])
    press('apple', 'ArrowUp')
    press('apple', 'ArrowUp')
    expect(labels()).toEqual(['Apple', 'Banana', 'Cherry', 'Date'])
  })

  it('stops End at the last place it may go to', () => {
    const { press, labels } = sortable({ canMove: ({ to }) => to !== 3 })
    press('apple', ' ')
    press('apple', 'End')
    expect(labels()).toEqual(['Banana', 'Cherry', 'Apple', 'Date'])
  })

  it('leaves a disabled item, and a disabled list, where they are', () => {
    const items = fruits.map((item) => ({ ...item, disabled: item.value === 'banana' }))
    const one = sortable({ items })
    expect(one.press('banana', ' ')).toBe(false)
    expect(one.store.drag).toBeNull()
    expect(one.api().getHandleProps({ item: items[1] as ItemData<string> })).toMatchObject({
      disabled: true,
    })
    const all = sortable({ disabled: true })
    expect(all.press('apple', ' ')).toBe(false)
    expect(all.api().getRootProps()).toMatchObject({ 'data-disabled': '' })
  })

  it('moves with the arrows of a list that runs across', () => {
    const { press, labels } = sortable({ orientation: 'horizontal' })
    press('apple', ' ')
    expect(press('apple', 'ArrowDown')).toBe(false)
    press('apple', 'ArrowRight')
    expect(labels()).toEqual(['Banana', 'Apple', 'Cherry', 'Date'])
  })

  it('says the same words again when they come twice', () => {
    const { store, press } = sortable()
    store.announcement = 'Picked up Apple. Position 1 of 4.'
    press('apple', ' ')
    expect(store.announcement).toBe('Picked up Apple. Position 1 of 4.\u00a0')
  })

  it('does not pick up an item that became disabled after it was drawn', () => {
    const { store, api } = sortable({ items: fruits.map((item) => ({ ...item, disabled: true })) })
    // A handle drawn while it could still move: its handler reads the list as it is now.
    const handle = api().getHandleProps({ item: fruits[0] as ItemData<string> }) as {
      onKeyDown(event: KeyboardEvent): void
    }
    handle.onKeyDown(new KeyboardEvent('keydown', { key: ' ', cancelable: true }))
    expect(store.drag).toBeNull()
  })

  it('reads the drag as events left it, before the list is drawn again', () => {
    const { store, api } = sortable()
    // One render's handle, pressed three times: the adapter has not drawn in between.
    const handle = api().getHandleProps({ item: fruits[0] as ItemData<string> }) as {
      onKeyDown(event: KeyboardEvent): void
    }
    for (const key of [' ', 'ArrowDown', 'ArrowDown'])
      handle.onKeyDown(new KeyboardEvent('keydown', { key, cancelable: true }))
    expect(store.drag).toMatchObject({ key: 'apple', over: 2 })
    expect(store.announcement).toBe('Apple: position 3 of 4.')
  })

  it('does not drop and pick up again while Space is held', () => {
    const { store, press, api } = sortable()
    press('banana', ' ')
    const item = fruits[1] as ItemData<string>
    const handle = api().getHandleProps({ item }) as { onKeyDown(event: KeyboardEvent): void }
    const held = new KeyboardEvent('keydown', { key: ' ', repeat: true, cancelable: true })
    handle.onKeyDown(held)
    // The key would scroll the page or press the button again.
    expect(held.defaultPrevented).toBe(true)
    expect(store.drag).toMatchObject({ key: 'banana', mode: 'keyboard' })
  })

  it('calls the drag off when the list changes under it', () => {
    const { store, commits, press, api } = sortable()
    press('cherry', ' ')
    press('cherry', 'ArrowUp')
    // The app takes an item away meanwhile: the places the drag counted are gone.
    store.value = ['banana', 'cherry', 'date', 'apple']
    api().settle()
    expect(store.drag).toBeNull()
    expect(commits).toEqual([])
    expect(store.announcement).toBe('Move cancelled. Cherry is back at position 2 of 4.')
    // The same order in a new array is the same list: the drag goes on.
    press('cherry', ' ')
    store.value = ['banana', 'cherry', 'date', 'apple']
    api().settle()
    expect(store.drag).toMatchObject({ key: 'cherry' })
  })

  it('leaves a press on an item of a list inside an item to that item', () => {
    const { api } = sortable()
    const outer = document.createElement('li')
    outer.setAttribute('data-shapeon', 'sortable-list-item')
    const inner = outer.appendChild(document.createElement('li'))
    inner.setAttribute('data-shapeon', 'sortable-list-item')
    const text = inner.appendChild(document.createElement('span'))
    const item = api().getItemProps({ item: fruits[0] as ItemData<string> }) as {
      onPointerDown(event: unknown): void
    }
    let prevented = 0
    const down = (target: Element) =>
      item.onPointerDown({
        target,
        currentTarget: outer,
        button: 0,
        pointerType: 'mouse',
        defaultPrevented: false,
        preventDefault: () => prevented++,
      })
    down(text)
    expect(prevented).toBe(0)
    // Its own body still starts a drag.
    const own = outer.appendChild(document.createElement('span'))
    down(own)
    expect(prevented).toBe(1)
  })

  it('takes an order from a form reset without a move', () => {
    const { commits, api } = sortable()
    api().setValue(['date', 'cherry', 'banana', 'apple'])
    expect(commits).toEqual([[['date', 'cherry', 'banana', 'apple'], undefined]])
  })
})
