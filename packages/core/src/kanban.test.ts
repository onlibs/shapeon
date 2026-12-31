import { describe, expect, it } from 'vitest'
import { plain } from './attrs'
import type { ItemValue } from './items'
import {
  connectKanban,
  createKanbanRuntime,
  type KanbanCardData,
  type KanbanColumnData,
  type KanbanColumnValue,
  type KanbanDrag,
  type KanbanMove,
  type KanbanOptions,
  kanbanBoard,
  kanbanColumnAt,
  kanbanMoveCard,
  kanbanValue,
} from './kanban'
import { en } from './texts'

const columns: KanbanColumnData<string>[] = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]

const cards: KanbanCardData<string>[] = [
  { value: 'a', label: 'Alpha', column: 'todo' },
  { value: 'b', label: 'Bravo', column: 'todo' },
  { value: 'c', label: 'Charlie', column: 'doing' },
  { value: 'd', label: 'Delta', column: 'done' },
]

type Options = KanbanOptions<KanbanColumnData<string>, KanbanCardData<string>>

/** A board without a framework: the state kept here, as an adapter keeps it. */
function board(options: Partial<Options> = {}) {
  const store = {
    value: undefined as KanbanColumnValue[] | undefined,
    collapsed: undefined as ItemValue[] | undefined,
    drag: null as KanbanDrag | null,
    pending: [] as string[],
    announcement: '',
  }
  const commits: [KanbanColumnValue[], KanbanMove | undefined][] = []
  const runtime = createKanbanRuntime()
  const all: Options = { columns, cards, ...options }
  const api = () =>
    connectKanban(
      {
        id: 'k',
        value: store.value ?? all.value ?? all.defaultValue,
        collapsed: store.collapsed ?? all.collapsed ?? all.defaultCollapsed,
        drag: store.drag,
        pending: store.pending,
        announcement: store.announcement,
        options: all,
        texts: en,
      },
      {
        setDrag: (drag) => {
          store.drag = drag
        },
        commit: (value, move) => {
          store.value = value
          commits.push([value, move as KanbanMove | undefined])
          // An adapter draws again once its state changes: the board then knows the new value.
          queueMicrotask(api)
        },
        setCollapsed: (keys) => {
          store.collapsed = keys
        },
        setPending: (keys) => {
          store.pending = keys
        },
        announce: (text) => {
          store.announcement = text
        },
      },
      runtime,
      plain,
    )
  const card = (value: string) =>
    all.cards.find((one) => one.value === value) as KanbanCardData<string>
  const column = (value: string) =>
    all.columns.find((one) => one.value === value) as KanbanColumnData<string>
  /** Presses a key on the handle of a card; tells whether the board took it. */
  const pressCard = (value: string, key: string, repeat = false) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, repeat })
    const handle = api().getCardHandleProps({ card: card(value) }) as {
      onKeyDown(event: KeyboardEvent): void
    }
    handle.onKeyDown(event)
    return event.defaultPrevented
  }
  const pressColumn = (value: string, key: string) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true })
    const handle = api().getColumnHandleProps({ column: column(value) }) as {
      onKeyDown(event: KeyboardEvent): void
    }
    handle.onKeyDown(event)
    return event.defaultPrevented
  }
  /** The board as shown: each column's value and its cards' values. */
  const shown = () =>
    api().columns.map(({ column, cards }) => [column.value, cards.map((one) => one.value)])
  return { store, commits, api, pressCard, pressColumn, shown, card, column }
}

describe('kanbanBoard', () => {
  it('puts columns and cards where the value says, and the rest in their own columns after', () => {
    const value = [
      { column: 'done', cards: ['a'] },
      { column: 'todo', cards: ['kiwi', 'a', 'c'] },
    ]
    const shown = kanbanBoard(columns, cards, value).map(({ column, cards }) => [
      column.value,
      cards.map((one) => one.value),
    ])
    expect(shown).toEqual([
      ['done', ['a', 'd']],
      ['todo', ['c', 'b']],
      ['doing', []],
    ])
  })

  it('skips what is not a column, a card or a list, and cards of a column not on the board', () => {
    const stray = [...cards, { value: 'z', label: 'Zulu', column: 'nowhere' }, null]
    const odd = [null, 'x', { column: 'todo', cards: 'a' }] as unknown as KanbanColumnValue[]
    const shown = kanbanBoard([...columns, null] as never, stray as never, odd)
    expect(kanbanValue(shown)).toEqual([
      { column: 'todo', cards: ['a', 'b'] },
      { column: 'doing', cards: ['c'] },
      { column: 'done', cards: ['d'] },
    ])
    expect(kanbanBoard('x' as never, 1 as never, 'y' as never)).toEqual([])
  })

  it('places nothing for a value that is not text or a number', () => {
    const named = [...cards, { value: 'null', label: 'Null', column: 'done' }]
    const odd = [
      { column: 'todo', cards: [null, undefined, {}] },
      { column: null, cards: ['a'] },
    ]
    const shown = kanbanBoard(columns, named, odd as unknown as KanbanColumnValue[])
    expect(kanbanValue(shown)).toEqual([
      { column: 'todo', cards: ['a', 'b'] },
      { column: 'doing', cards: ['c'] },
      { column: 'done', cards: ['d', 'null'] },
    ])
  })
})

describe('kanbanMoveCard', () => {
  const start = kanbanBoard(columns, cards, undefined)
  const values = (list: typeof start) => kanbanValue(list).map((one) => one.cards)

  it('moves a card within its column and to another one', () => {
    expect(values(kanbanMoveCard(start, 0, 0, 0, 1))).toEqual([['b', 'a'], ['c'], ['d']])
    expect(values(kanbanMoveCard(start, 0, 1, 1, 0))).toEqual([['a'], ['b', 'c'], ['d']])
    expect(values(kanbanMoveCard(start, 0, 0, 2, 9))).toEqual([['b'], ['c'], ['d', 'a']])
  })

  it('leaves the board as it is for a card or a column that is not there', () => {
    expect(values(kanbanMoveCard(start, 0, 5, 1, 0))).toEqual(values(start))
    expect(values(kanbanMoveCard(start, 0, 0, 7, 0))).toEqual(values(start))
  })
})

describe('kanbanColumnAt', () => {
  const slots = [
    { start: 0, end: 100 },
    { start: 120, end: 220 },
    { start: 240, end: 340 },
  ]
  it('finds the column under a point, or the nearest one', () => {
    expect(kanbanColumnAt(slots, 50)).toBe(0)
    expect(kanbanColumnAt(slots, 130)).toBe(1)
    expect(kanbanColumnAt(slots, 112)).toBe(1)
    expect(kanbanColumnAt(slots, -40)).toBe(0)
    expect(kanbanColumnAt(slots, 900)).toBe(2)
  })
})

describe('connectKanban by the keys', () => {
  it('moves a card down its column, to the next column and back, and puts it down', () => {
    const k = board()
    expect(k.pressCard('a', ' ')).toBe(true)
    expect(k.store.announcement).toBe('Picked up Alpha. To do, position 1 of 2.')
    expect(k.api().dragging).toEqual({ type: 'card', item: k.card('a') })
    k.pressCard('a', 'ArrowDown')
    expect(k.shown()).toEqual([
      ['todo', ['b', 'a']],
      ['doing', ['c']],
      ['done', ['d']],
    ])
    k.pressCard('a', 'ArrowRight')
    expect(k.store.announcement).toBe('Alpha: Doing, position 2 of 2.')
    k.pressCard('a', 'ArrowUp')
    k.pressCard('a', 'Enter')
    expect(k.store.drag).toBeNull()
    expect(k.commits).toHaveLength(1)
    expect(k.commits[0]?.[1]).toEqual({
      type: 'card',
      value: 'a',
      item: k.card('a'),
      from: { column: 'todo', index: 0 },
      to: { column: 'doing', index: 0 },
    })
    expect(k.store.announcement).toBe('Dropped Alpha in Doing at position 1 of 2.')
    expect(k.shown()).toEqual([
      ['todo', ['b']],
      ['doing', ['a', 'c']],
      ['done', ['d']],
    ])
  })

  it('calls a move off with Escape, and puts a card down where it was without a commit', () => {
    const k = board()
    k.pressCard('b', 'Enter')
    k.pressCard('b', 'ArrowRight')
    k.pressCard('b', 'Escape')
    expect(k.commits).toHaveLength(0)
    expect(k.store.announcement).toBe('Move cancelled. Bravo is back in To do at position 2 of 2.')
    k.pressCard('b', 'Enter')
    k.pressCard('b', 'Enter')
    expect(k.commits).toHaveLength(0)
    expect(k.store.announcement).toBe('Dropped Bravo in To do at position 2 of 2.')
  })

  it('passes over a full column and a disabled one, and keeps a held key from dropping', () => {
    const k = board({
      columns: [
        { value: 'todo', label: 'To do' },
        { value: 'doing', label: 'Doing', limit: 1 },
        { value: 'done', label: 'Done', disabled: true },
        { value: 'later', label: 'Later' },
      ],
    })
    k.pressCard('a', ' ')
    expect(k.pressCard('a', ' ', true)).toBe(true)
    expect(k.store.drag).not.toBeNull()
    k.pressCard('a', 'ArrowRight')
    expect(k.store.announcement).toBe('Alpha: Later, position 1 of 1.')
    k.pressCard('a', 'ArrowRight')
    expect(k.store.announcement).toBe('Alpha: Later, position 1 of 1.')
    k.pressCard('a', ' ')
    expect(k.commits[0]?.[1]).toMatchObject({ to: { column: 'later', index: 0 } })
  })

  it('asks canMove, and a card it turns down stays put', () => {
    const k = board({ canMove: (move) => !(move.type === 'card' && move.to.column === 'doing') })
    k.pressCard('a', ' ')
    k.pressCard('a', 'ArrowRight')
    expect(k.store.drag?.over).toEqual({ column: 'done', index: 0 })
  })

  it('moves a column along the board, Home and End included', () => {
    const k = board()
    expect(k.pressColumn('todo', 'Enter')).toBe(true)
    expect(k.store.announcement).toBe('Picked up column To do. Position 1 of 3.')
    k.pressColumn('todo', 'End')
    expect(k.shown().map(([column]) => column)).toEqual(['doing', 'done', 'todo'])
    k.pressColumn('todo', 'ArrowLeft')
    k.pressColumn('todo', 'Enter')
    expect(k.commits[0]?.[1]).toEqual({
      type: 'column',
      value: 'todo',
      item: k.column('todo'),
      from: 0,
      to: 1,
    })
    expect(k.store.announcement).toBe('Dropped column To do at position 2 of 3.')
  })

  it('moves nothing when the board, the card or its column is disabled', () => {
    expect(board({ disabled: true }).pressCard('a', ' ')).toBe(false)
    const off = board({
      cards: cards.map((one) => (one.value === 'a' ? { ...one, disabled: true } : one)),
    })
    expect(off.pressCard('a', ' ')).toBe(false)
    const shut = board({
      columns: columns.map((one) => ({ ...one, disabled: one.value === 'todo' })),
    })
    expect(shut.pressCard('b', ' ')).toBe(false)
    expect(shut.pressColumn('todo', ' ')).toBe(false)
  })

  it('calls the drag off when the board changes under it', () => {
    const k = board()
    k.pressCard('a', ' ')
    k.store.value = [
      { column: 'todo', cards: ['b'] },
      { column: 'doing', cards: ['a', 'c'] },
      { column: 'done', cards: ['d'] },
    ]
    k.api().settle()
    expect(k.store.drag).toBeNull()
    expect(k.commits).toHaveLength(0)
  })
})

describe('connectKanban moves the app answers', () => {
  const settle = () => new Promise((done) => setTimeout(done, 0))

  it('puts a card back when the promise of onMove fails, and keeps it until then', async () => {
    let fail = (_: unknown) => {}
    const k = board({ onMove: () => new Promise((_, no) => (fail = no)) })
    k.pressCard('a', ' ')
    k.pressCard('a', 'ArrowRight')
    k.pressCard('a', ' ')
    expect(k.store.pending).toEqual(['card:a'])
    expect(
      (k.api().getCardProps({ card: k.card('a') }) as Record<string, unknown>)['data-pending'],
    ).toBe('')
    expect(k.pressCard('a', ' ')).toBe(false)
    expect(k.store.drag).toBeNull()
    fail(new Error('offline'))
    await settle()
    expect(k.store.pending).toEqual([])
    expect(k.shown()).toEqual([
      ['todo', ['a', 'b']],
      ['doing', ['c']],
      ['done', ['d']],
    ])
    expect(k.commits[k.commits.length - 1]?.[1]).toBeUndefined()
    expect(k.store.announcement).toBe(
      'The move did not go through. Alpha is back in To do at position 1 of 2.',
    )
  })

  it('keeps the move when the promise holds, and when the card moved again meanwhile', async () => {
    const k = board({ onMove: () => Promise.resolve() })
    k.pressCard('a', ' ')
    k.pressCard('a', 'ArrowRight')
    k.pressCard('a', ' ')
    await settle()
    expect(k.store.pending).toEqual([])
    expect(k.shown()[1]).toEqual(['doing', ['a', 'c']])
  })

  it('leaves a column that moved again, and puts back a card moved within its new column', async () => {
    const fails: ((error: Error) => void)[] = []
    const k = board({ onMove: () => new Promise((_, no) => fails.push(no)) })
    k.pressColumn('todo', ' ')
    k.pressColumn('todo', 'End')
    k.pressColumn('todo', ' ')
    k.pressColumn('doing', ' ')
    k.pressColumn('doing', 'End')
    k.pressColumn('doing', ' ')
    expect(k.shown().map(([column]) => column)).toEqual(['done', 'todo', 'doing'])
    fails[0]?.(new Error('offline'))
    await settle()
    // To do is no longer where its move put it: the later move stays.
    expect(k.shown().map(([column]) => column)).toEqual(['done', 'todo', 'doing'])
    const c = board({ onMove: () => new Promise((_, no) => fails.push(no)) })
    c.pressCard('a', ' ')
    c.pressCard('a', 'ArrowRight')
    c.pressCard('a', ' ')
    c.pressCard('b', ' ')
    c.pressCard('b', 'ArrowRight')
    c.pressCard('b', 'ArrowUp')
    c.pressCard('b', ' ')
    expect(c.shown()[1]).toEqual(['doing', ['b', 'a', 'c']])
    fails[fails.length - 2]?.(new Error('offline'))
    await settle()
    expect(c.shown()).toEqual([
      ['todo', ['a']],
      ['doing', ['b', 'c']],
      ['done', ['d']],
    ])
  })

  it('puts a column back when its move fails', async () => {
    const k = board({ onMove: () => Promise.reject(new Error('offline')) })
    k.pressColumn('done', ' ')
    k.pressColumn('done', 'Home')
    k.pressColumn('done', ' ')
    await settle()
    expect(k.shown().map(([column]) => column)).toEqual(['todo', 'doing', 'done'])
    expect(k.store.announcement).toBe(
      'The move did not go through. Column Done is back at position 3 of 3.',
    )
  })
})

describe('connectKanban parts', () => {
  it('collapses a column with its toggle and tells of it on the parts', () => {
    const k = board()
    const toggle = () =>
      k.api().getColumnToggleProps({ column: k.column('doing') }) as Record<string, unknown> & {
        onClick(event: MouseEvent): void
      }
    expect(toggle()['aria-expanded']).toBe('true')
    toggle().onClick(new MouseEvent('click'))
    expect(k.api().collapsed).toEqual(['doing'])
    expect(toggle()['aria-expanded']).toBe('false')
    expect(k.api().getColumnContentProps({ column: k.column('doing') })).toMatchObject({
      hidden: true,
      id: 'k-column-doing-content',
    })
    expect(k.api().getColumnProps({ column: k.column('doing') })).toMatchObject({
      'data-collapsed': '',
    })
  })

  it('marks a full column and spells a value out in ids', () => {
    const k = board({
      columns: [{ value: 'to do"/>', label: 'Odd', limit: 1 }],
      cards: [{ value: 'a', label: 'Alpha', column: 'to do"/>' }],
    })
    const column = { value: 'to do"/>', label: 'Odd', limit: 1 }
    expect(k.api().isFull(column)).toBe(true)
    expect(k.api().getColumnTitleProps({ column })).toMatchObject({
      id: 'k-column-to_20_do_22__2f__3e_-title',
    })
    const twins = board({
      columns: [
        { value: 'a.b', label: 'Dot' },
        { value: 'a_2e_b', label: 'Line' },
      ],
    })
    const ids = twins
      .api()
      .columns.map(
        ({ column }) => (twins.api().getColumnTitleProps({ column }) as { id: string }).id,
      )
    expect(new Set(ids).size).toBe(2)
  })
})
