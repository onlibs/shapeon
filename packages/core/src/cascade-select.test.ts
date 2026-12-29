import { describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  type CascadeItem,
  type CascadeLoads,
  type CascadeSelectOptions,
  type CascadeSelectState,
  cascadeColumns,
  cascadeItems,
  cascadeLast,
  cascadeLevel,
  cascadeSearch,
  cascadeSelectable,
  connectCascadeSelect,
  createCascadeLoader,
  foldText,
} from './cascade-select'
import type { ItemValue } from './items'
import { en } from './texts'

const tree: CascadeItem<string>[] = [
  {
    value: 'tashkent',
    label: 'Toshkent',
    children: [
      {
        value: 'chilanzar',
        label: 'Chilonzor',
        children: [
          { value: 'c12', label: '12-mahalla' },
          { value: 'c13', label: '13-mahalla', disabled: true },
          { value: 'c14', label: 'Oʻzbekiston' },
        ],
      },
      { value: 'yunusabad', label: 'Yunusobod' },
    ],
  },
  { value: 'samarkand', label: 'Samarqand', branch: true },
  { value: 'khiva', label: 'Xiva', disabled: true },
  { value: 'bukhara', label: 'Buxoro', children: [] },
]
const none: CascadeLoads = new Map()

describe('the tree', () => {
  it('the items along a path, and none for a path that is not there', () => {
    expect(cascadeItems(tree, ['tashkent', 'chilanzar'], none)?.map((item) => item.label)).toEqual([
      'Toshkent',
      'Chilonzor',
    ])
    expect(cascadeItems(tree, ['tashkent', 'c12'], none)).toBeUndefined()
    expect(cascadeItems(tree, ['samarkand', 'urgut'], none)).toBeUndefined()
    expect(cascadeItems(tree, [], none)).toEqual([])
  })

  it('a last item: no items under it, or loaded and none; a branch that has not loaded is not', () => {
    const [tashkent, samarkand, , bukhara] = tree as [
      CascadeItem,
      CascadeItem,
      CascadeItem,
      CascadeItem,
    ]
    expect(cascadeLast(tashkent, ['tashkent'], none)).toBe(false)
    expect(cascadeLast(bukhara, ['bukhara'], none)).toBe(true)
    expect(cascadeLast(samarkand, ['samarkand'], none)).toBe(false)
    const empty: CascadeLoads = new Map([['["samarkand"]', { status: 'ready', items: [] }]])
    expect(cascadeLast(samarkand, ['samarkand'], empty)).toBe(true)
  })

  it('the level under a path, or why it is not there yet', () => {
    expect(cascadeLevel(tree, ['samarkand'], none)).toEqual({ status: 'unloaded' })
    const loading: CascadeLoads = new Map([['["samarkand"]', { status: 'loading' }]])
    expect(cascadeLevel(tree, ['samarkand'], loading)).toEqual({ status: 'loading' })
    expect(cascadeLevel(tree, ['tashkent', 'yunusabad'], none)).toBeUndefined()
  })

  it('a path that can be the value: there, enabled all along, and ending on a last item', () => {
    expect(cascadeSelectable(tree, ['tashkent', 'chilanzar', 'c12'], none)).toBe(true)
    expect(cascadeSelectable(tree, ['tashkent', 'chilanzar', 'c13'], none)).toBe(false)
    expect(cascadeSelectable(tree, ['tashkent', 'chilanzar'], none)).toBe(false)
    expect(cascadeSelectable(tree, ['tashkent', 'chilanzar'], none, true)).toBe(true)
    expect(cascadeSelectable(tree, ['khiva'], none, true)).toBe(false)
    expect(cascadeSelectable(tree, ['bukhara'], none)).toBe(true)
    expect(cascadeSelectable(tree, [], none, true)).toBe(false)
    // A value is compared as a text: a number from a server finds the same item.
    const numbers: CascadeItem<number>[] = [{ value: 1, label: 'One' }]
    expect(cascadeSelectable(numbers, ['1' as unknown as number], none)).toBe(true)
  })

  it('the levels open along a trail', () => {
    const columns = cascadeColumns(tree, ['tashkent', 'chilanzar'], none)
    expect(columns.map((column) => column.path)).toEqual([
      [],
      ['tashkent'],
      ['tashkent', 'chilanzar'],
    ])
    // A trail that goes nowhere stops where it does.
    expect(cascadeColumns(tree, ['tashkent', 'nowhere'], none)).toHaveLength(2)
  })
})

describe('the search', () => {
  it('finds an item at any level by its label, with its path', () => {
    const found = cascadeSearch(tree, none, 'chilon', true)
    expect(found.map((match) => match.path)).toEqual([['tashkent', 'chilanzar']])
    expect(found[0]).toMatchObject({ from: 0, to: 6 })
    // Without `anyLevel`, only an item that can be the value.
    expect(cascadeSearch(tree, none, 'chilon')).toEqual([])
    expect(cascadeSearch(tree, none, 'mahalla').map((match) => match.path)).toEqual([
      ['tashkent', 'chilanzar', 'c12'],
    ])
  })

  it('takes every shape of the Uzbek apostrophe, and no case', () => {
    for (const typed of ["o'zbek", 'o‘zbek', 'oʻzbek', 'o`zbek', 'OʼZBEK'])
      expect(cascadeSearch(tree, none, typed).map((match) => match.items[2]?.label)).toEqual([
        'Oʻzbekiston',
      ])
    expect(foldText('Oʻ')).toBe("o'")
  })

  it('leaves out what is disabled, and finds nothing for spaces', () => {
    expect(cascadeSearch(tree, none, 'xiva', true)).toEqual([])
    expect(cascadeSearch(tree, none, '   ')).toEqual([])
  })

  it('looks among the items that loaded too', () => {
    const loads: CascadeLoads = new Map([
      ['["samarkand"]', { status: 'ready', items: [{ value: 'urgut', label: 'Urgut' }] }],
    ])
    expect(cascadeSearch(tree, loads, 'urg').map((match) => match.path)).toEqual([
      ['samarkand', 'urgut'],
    ])
  })
})

describe('the loader', () => {
  it('loads a level once, and keeps it', async () => {
    const load = vi.fn(async () => [{ value: 'urgut', label: 'Urgut' }])
    const seen: string[] = []
    const loader = createCascadeLoader(load, (loads) =>
      seen.push(loads.get('["samarkand"]')?.status ?? 'none'),
    )
    const samarkand = tree[1] as CascadeItem<string>
    await loader.request(samarkand, ['samarkand'])
    await loader.request(samarkand, ['samarkand'])
    expect(load).toHaveBeenCalledTimes(1)
    expect(seen).toEqual(['loading', 'ready'])
  })

  it('calls off the one left, and takes no late answer', async () => {
    const answers: ((items: CascadeItem[]) => void)[] = []
    const signals: AbortSignal[] = []
    const load = (_: CascadeItem, { signal }: { signal: AbortSignal }) =>
      new Promise<CascadeItem[]>((resolve) => {
        signals.push(signal)
        answers.push(resolve)
      })
    const loader = createCascadeLoader(load, () => {})
    const a = { value: 'a', label: 'A', branch: true }
    const b = { value: 'b', label: 'B', branch: true }
    const first = loader.request(a, ['a'])
    const second = loader.request(b, ['b'])
    expect(signals[0]?.aborted).toBe(true)
    // The first one left is not loading any more.
    expect(loader.loads.has('["a"]')).toBe(false)
    answers[0]?.([{ value: 'late', label: 'Late' }])
    answers[1]?.([{ value: 'b1', label: 'B1' }])
    await Promise.all([first, second])
    expect(loader.loads.has('["a"]')).toBe(false)
    expect(loader.loads.get('["b"]')).toEqual({
      status: 'ready',
      items: [{ value: 'b1', label: 'B1' }],
    })
  })

  it('a level that failed waits for a retry', async () => {
    let fail = true
    const load = vi.fn(async () => {
      if (fail) throw new Error('down')
      return [{ value: 'x', label: 'X' }]
    })
    const loader = createCascadeLoader(load, () => {})
    const item = { value: 'a', label: 'A', branch: true }
    await loader.request(item, ['a'])
    expect(loader.loads.get('["a"]')).toEqual({ status: 'error' })
    await loader.request(item, ['a'])
    expect(load).toHaveBeenCalledTimes(1)
    fail = false
    await loader.retry(item, ['a'])
    expect(loader.loads.get('["a"]')?.status).toBe('ready')
  })

  it('reaches a value at first, level by level', async () => {
    const items: CascadeItem<string>[] = [{ value: 'r', label: 'R', branch: true }]
    const load = vi.fn(async (item: CascadeItem) =>
      item.value === 'r'
        ? [{ value: 'd', label: 'D', branch: true }]
        : [{ value: 'm', label: 'M' }],
    )
    const loader = createCascadeLoader(load, () => {})
    await loader.reach(items, ['r', 'd', 'm'])
    expect(load.mock.calls.map(([item]) => item.value)).toEqual(['r', 'd'])
    expect(cascadeItems(items, ['r', 'd', 'm'], loader.loads)?.map((item) => item.label)).toEqual([
      'R',
      'D',
      'M',
    ])
  })
})

/** A cascade select as an adapter keeps it: actions change the state, the api is made again. */
function harness(
  options: Partial<CascadeSelectOptions<CascadeItem<string>>> = {},
  value: string[] | null = null,
) {
  const state: CascadeSelectState<CascadeItem<string>> = {
    id: 'c',
    triggerId: 'c-trigger',
    value,
    open: false,
    trail: [],
    highlighted: null,
    search: '',
    match: 0,
    loads: new Map(),
    options: { items: tree, ...options },
    texts: en,
  }
  const load = vi.fn()
  const retry = vi.fn()
  const api = () =>
    connectCascadeSelect(
      state,
      {
        setValue: (next, items) => {
          state.value = next
          state.chosen = items
        },
        setOpen: (open) => {
          state.open = open
        },
        setTrail: (trail, highlighted) => {
          state.trail = trail
          state.highlighted = highlighted
        },
        setHighlighted: (next) => {
          state.highlighted = next
        },
        setSearch: (text) => {
          state.search = text
        },
        setMatch: (index) => {
          state.match = index
        },
        load,
        retry,
      },
      undefined,
      plain,
    )
  const press = (...keys: string[]) => {
    for (const key of keys) {
      const props = api().getTriggerProps() as { onKeyDown(event: object): void }
      props.onKeyDown({ key, currentTarget: {}, preventDefault() {} })
    }
  }
  return { state, api, press, load, retry }
}

const at = (state: CascadeSelectState<CascadeItem<string>>) => [
  ...state.trail,
  state.highlighted as ItemValue,
]

describe('the keys', () => {
  it('open on the first enabled item, go in and out of levels, and skip what is disabled', () => {
    const { state, press } = harness()
    press('ArrowDown')
    expect(state.open).toBe(true)
    expect(at(state)).toEqual(['tashkent'])
    press('ArrowRight')
    expect(at(state)).toEqual(['tashkent', 'chilanzar'])
    press('ArrowRight', 'ArrowDown')
    expect(at(state)).toEqual(['tashkent', 'chilanzar', 'c14'])
    press('ArrowLeft')
    expect(at(state)).toEqual(['tashkent', 'chilanzar'])
    press('ArrowRight', 'End', 'Enter')
    expect(state.value).toEqual(['tashkent', 'chilanzar', 'c14'])
    expect(state.open).toBe(false)
  })

  it('open where the value is, with the keys on it', () => {
    const { state, press } = harness({}, ['tashkent', 'chilanzar', 'c12'])
    press('Enter')
    expect(state.trail).toEqual(['tashkent', 'chilanzar'])
    expect(state.highlighted).toBe('c12')
  })

  it('Enter on a branch opens it; Space chooses as Enter does', () => {
    const { state, press } = harness()
    press('ArrowDown', 'Enter')
    expect(state.value).toBeNull()
    expect(at(state)).toEqual(['tashkent', 'chilanzar'])
    press('ArrowDown', ' ')
    expect(state.value).toEqual(['tashkent', 'yunusabad'])
  })

  it('with `anyLevel`, Enter on a branch takes it and opens it, and the levels stay open', () => {
    const { state, press } = harness({ anyLevel: true })
    press('ArrowDown', 'Enter')
    expect(state.value).toEqual(['tashkent'])
    expect(state.open).toBe(true)
    expect(at(state)).toEqual(['tashkent', 'chilanzar'])
  })

  it('a branch that loads asks for its items, and the keys wait on it', () => {
    const { state, press, load } = harness()
    press('ArrowDown', 'ArrowDown', 'ArrowRight')
    expect(load).toHaveBeenCalledWith(tree[1], ['samarkand'])
    expect(state.trail).toEqual(['samarkand'])
    expect(state.highlighted).toBeNull()
  })

  it('in a right-to-left page the arrows go the other way', () => {
    const { state, press } = harness({ dir: 'rtl' })
    press('ArrowDown', 'ArrowLeft')
    expect(at(state)).toEqual(['tashkent', 'chilanzar'])
    press('ArrowRight')
    expect(at(state)).toEqual(['tashkent'])
  })

  it('a letter goes to the next item whose label starts with it', () => {
    const { state, press } = harness()
    press('ArrowDown', 'b')
    expect(state.highlighted).toBe('bukhara')
    // Xiva is disabled: the keys never land on it.
    press('x')
    expect(state.highlighted).toBe('bukhara')
  })

  it('nothing opens while disabled or read only', () => {
    for (const locked of [{ disabled: true }, { readOnly: true }]) {
      const { state, press } = harness(locked)
      press('ArrowDown')
      expect(state.open).toBe(false)
    }
  })
})

describe('the parts', () => {
  it('the trigger names the path chosen, and points at the item the keys are on', () => {
    const { api, press } = harness({}, ['tashkent', 'chilanzar', 'c12'])
    expect(api().text).toBe('Toshkent / Chilonzor / 12-mahalla')
    press('Enter')
    const trigger = api().getTriggerProps() as Record<string, unknown>
    expect(trigger).toMatchObject({
      role: 'combobox',
      'aria-expanded': true,
      'aria-controls': 'c-level-2',
      'aria-activedescendant': 'c-2-0',
    })
  })

  it('a level is a listbox named by the item it belongs to; an item on the value is selected', () => {
    const { api, press } = harness({}, ['tashkent', 'chilanzar', 'c12'])
    press('Enter')
    expect(api().getColumnProps(1)).toMatchObject({ role: 'listbox', 'aria-label': 'Toshkent' })
    const tashkent = tree[0] as CascadeItem<string>
    expect(api().getItemProps({ column: 0, item: tashkent })).toMatchObject({
      'aria-selected': true,
      'data-open': '',
      'data-has-children': '',
    })
    expect(api().getItemMoreProps({ column: 0, item: tashkent })).toMatchObject({
      hidden: undefined,
    })
    expect(api().more).toBe(', more inside')
  })

  it('a press on a branch of an earlier level opens it in place of what was open after it', () => {
    const { state, api, press } = harness({}, ['tashkent', 'chilanzar', 'c12'])
    press('Enter')
    const samarkand = tree[1] as CascadeItem<string>
    ;(api().getItemProps({ column: 0, item: samarkand }) as { onClick(): void }).onClick()
    expect(state.trail).toEqual(['samarkand'])
    const bukhara = tree[3] as CascadeItem<string>
    ;(api().getItemProps({ column: 0, item: bukhara }) as { onClick(): void }).onClick()
    expect(state.value).toEqual(['bukhara'])
    expect(state.open).toBe(false)
  })

  it('a value that cannot be chosen is not taken', () => {
    const { state, api } = harness()
    api().setValue(['tashkent', 'chilanzar', 'c13'])
    api().setValue(['tashkent'])
    expect(state.value).toBeNull()
    api().setValue(['tashkent', 'yunusabad'])
    expect(state.value).toEqual(['tashkent', 'yunusabad'])
  })

  it('the form gets the last value of the path, and is asked for one when required', () => {
    const { api } = harness({ name: 'place', required: true }, ['tashkent', 'yunusabad'])
    expect(api().getHiddenSelectProps()).toMatchObject({
      name: 'place',
      required: true,
      tabIndex: -1,
      'aria-hidden': true,
    })
    expect(api().formValue).toBe('yunusabad')
    expect(harness().api().formValue).toBe('')
  })
})

describe('a search', () => {
  it('shows the matches instead of the levels, and Enter takes the one the keys are on', () => {
    const { state, api } = harness({ searchable: true })
    api().setOpen(true)
    const input = document.createElement('input')
    input.id = 'c-search'
    document.body.append(input)
    const search = api().getSearchProps() as {
      onInput(event: object): void
      onKeyDown(event: object): void
    }
    search.onInput({ currentTarget: { value: 'mahalla' } })
    expect(api().searching).toBe(true)
    expect(api().matches.map((match) => match.path)).toEqual([['tashkent', 'chilanzar', 'c12']])
    expect(api().getSearchProps()).toMatchObject({ 'aria-activedescendant': 'c-match-0' })
    ;(api().getSearchProps() as { onKeyDown(event: object): void }).onKeyDown({
      key: 'Enter',
      currentTarget: input,
      preventDefault() {},
    })
    expect(state.value).toEqual(['tashkent', 'chilanzar', 'c12'])
    expect(state.search).toBe('')
    input.remove()
  })

  it('matches of a server: their paths, with nothing disabled on them', () => {
    const { state, api } = harness({ searchable: true, searchItems: async () => [] })
    state.open = true
    state.search = 'urg'
    expect(api().matchesStatus).toBe('loading')
    state.found = {
      status: 'ready',
      paths: [
        [
          { value: 'samarkand', label: 'Samarqand' },
          { value: 'urgut', label: 'Urgut' },
        ],
        [{ value: 'khiva', label: 'Xiva', disabled: true }],
      ],
    }
    expect(api().matches.map((match) => match.path)).toEqual([['samarkand', 'urgut']])
  })
})

describe('the review', () => {
  it("takes a server's match with its own items, and names it: the tree need not have them", () => {
    const { state, api } = harness({ searchable: true, searchItems: async () => [] })
    state.open = true
    state.search = 'chust'
    const namangan = { value: 'namangan', label: 'Namangan', branch: true }
    const chust = { value: 'chust', label: 'Chust' }
    state.found = { status: 'ready', paths: [[namangan, chust], [namangan]] }
    // A match that ends on a branch cannot be the value: it is left out.
    expect(api().matches.map((match) => match.path)).toEqual([['namangan', 'chust']])
    ;(api().getMatchProps(0) as { onClick(): void }).onClick()
    expect(state.value).toEqual(['namangan', 'chust'])
    expect(api().text).toBe('Namangan / Chust')
    expect(api().formValue).toBe('chust')
  })

  it('points at no match when there is none', () => {
    const { state, api } = harness({ searchable: true })
    state.open = true
    state.search = 'zzz'
    state.match = 3
    expect(api().getSearchProps()).toMatchObject({ 'aria-activedescendant': undefined })
  })

  it('a trail whose branch the items lost goes on from the levels that are still there', () => {
    const { state, api, press } = harness({}, ['tashkent', 'chilanzar', 'c12'])
    press('Enter')
    // The app's items change while the levels are open: Chilonzor is gone.
    state.options = {
      ...state.options,
      items: [
        { value: 'tashkent', label: 'Toshkent', children: [{ value: 'mirzo', label: 'Mirzo' }] },
      ],
    }
    expect(api().columns).toHaveLength(2)
    press('Enter')
    expect(state.value).toEqual(['tashkent', 'mirzo'])
  })

  it('a value that is no path of the tree sends nothing with a form', () => {
    expect(harness({}, ['tashkent', 'nowhere']).api().formValue).toBe('')
    expect(harness({}, ['khiva']).api().formValue).toBe('')
  })

  it('a level that loads, failed, or is empty is a group that says so; one with items, a listbox', () => {
    const { state, api } = harness()
    state.open = true
    state.trail = ['samarkand']
    state.loads = new Map([['["samarkand"]', { status: 'loading' }]])
    expect(api().getColumnProps(1)).toMatchObject({ role: 'group', 'aria-busy': true })
    state.loads = new Map([['["samarkand"]', { status: 'ready', items: [] }]])
    expect(api().getColumnProps(1)).toMatchObject({ role: 'group' })
    expect(api().getColumnStatusProps(1)).toMatchObject({
      hidden: undefined,
      'data-state': 'empty',
    })
    expect(api().getColumnProps(0)).toMatchObject({ role: 'listbox' })
  })

  it('a space in the middle of a typed label types on; alone, it chooses', () => {
    const items: CascadeItem<string>[] = [
      { value: 'y1', label: 'Yangi Yer' },
      { value: 'y2', label: 'Yangi Hayot' },
    ]
    const { state, api } = harness({ items })
    api().setOpen(true)
    const trigger = {}
    const key = (value: string) =>
      (api().getTriggerProps() as { onKeyDown(event: object): void }).onKeyDown({
        key: value,
        currentTarget: trigger,
        preventDefault() {},
      })
    for (const letter of 'yangi h') key(letter)
    expect(state.highlighted).toBe('y2')
    expect(state.value).toBeNull()
  })
})

describe('the loader, as the review asked', () => {
  it('a value being reached is not called off by a level the user opens', async () => {
    const answers = new Map<string, (items: CascadeItem[]) => void>()
    const load = (item: CascadeItem) =>
      new Promise<CascadeItem[]>((resolve) => answers.set(String(item.value), resolve))
    const loader = createCascadeLoader(load, () => {})
    const items: CascadeItem<string>[] = [
      { value: 'r', label: 'R', branch: true },
      { value: 'other', label: 'Other', branch: true },
    ]
    const reaching = loader.reach(items, ['r', 'm'])
    void loader.request(items[1] as CascadeItem, ['other'])
    answers.get('r')?.([{ value: 'm', label: 'M' }])
    await reaching
    expect(cascadeItems(items, ['r', 'm'], loader.loads)?.map((item) => item.label)).toEqual([
      'R',
      'M',
    ])
    loader.cancel()
    expect(loader.loads.has('["other"]')).toBe(false)
  })
})
