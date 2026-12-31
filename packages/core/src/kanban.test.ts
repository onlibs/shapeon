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
  type KanbanLaneData,
  type KanbanMove,
  type KanbanOptions,
  kanbanBoard,
  kanbanColumnAt,
  kanbanLanes,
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
    collapsedLanes: undefined as ItemValue[] | undefined,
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
        collapsedLanes: store.collapsedLanes ?? all.collapsedLanes ?? all.defaultCollapsedLanes,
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
        setCollapsedLanes: (keys) => {
          store.collapsedLanes = keys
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
  /** With lanes: each lane's value and its parts' cards' values. */
  const cells = () =>
    api().lanes.map(({ lane, columns }) => [
      lane.value,
      columns.map(({ cards }) => cards.map((one) => one.value)),
    ])
  const lane = (value: string) =>
    (all.lanes ?? []).find((one) => one.value === value) as KanbanLaneData<string>
  return { store, commits, api, pressCard, pressColumn, shown, cells, card, column, lane }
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
    expect(k.store.drag?.over).toEqual({ cell: 'done', index: 0 })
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

const lanes: KanbanLaneData<string>[] = [
  { value: 'design', label: 'Design' },
  { value: 'dev', label: 'Dev' },
]

const laneCards: KanbanCardData<string>[] = [
  { value: 'a', label: 'Alpha', column: 'todo', lane: 'design' },
  { value: 'b', label: 'Bravo', column: 'todo', lane: 'dev' },
  { value: 'c', label: 'Charlie', column: 'doing', lane: 'design' },
  { value: 'd', label: 'Delta', column: 'done', lane: 'dev' },
  { value: 'e', label: 'Echo', column: 'todo', lane: 'design' },
]

describe('connectKanban drawn in part', () => {
  it('says where each card is only with virtual, and gives each list with its id', () => {
    const plainBoard = board()
    expect(plainBoard.api().virtual).toBeUndefined()
    const card = plainBoard.api().getCardProps({ card: plainBoard.card('b') })
    expect(card['aria-posinset']).toBeUndefined()
    expect(
      plainBoard.api().getColumnContentProps({ column: plainBoard.column('todo') })['data-virtual'],
    ).toBeUndefined()
    const k = board({ virtual: { itemHeight: 40 } })
    expect(k.api().virtual).toEqual({ itemHeight: 40 })
    expect(k.api().getCardProps({ card: k.card('b') })).toMatchObject({
      'aria-posinset': 2,
      'aria-setsize': 2,
    })
    expect(k.api().getColumnContentProps({ column: k.column('todo') })).toMatchObject({
      'data-virtual': '',
      style: { maxBlockSize: 'var(--shapeon-kanban-height, 32rem)', overflowY: 'auto' },
    })
    expect(
      plainBoard.api().getColumnContentProps({ column: plainBoard.column('todo') }).style,
    ).toBeUndefined()
    const list = k.api().cardList({ column: k.column('todo') })
    expect(list.id).toBe('k-column-todo-content')
    expect(list.cards.map((one) => one.value)).toEqual(['a', 'b'])
    expect(list.keep).toBeUndefined()
  })

  it('keeps the card being moved, where it is shown, and gives a lane its part', () => {
    const k = board({ virtual: true })
    k.pressCard('a', ' ')
    k.pressCard('a', 'ArrowRight')
    const doing = k.api().cardList({ column: k.column('doing') })
    expect(doing.cards.map((one) => one.value)).toEqual(['a', 'c'])
    expect(doing.keep).toBe(0)
    k.pressCard('a', 'ArrowDown')
    expect(k.api().cardList({ column: k.column('doing') }).keep).toBe(1)
    expect(k.api().cardList({ column: k.column('todo') }).keep).toBeUndefined()
    // Without virtual, nothing is kept: every card is drawn.
    const plainBoard = board()
    plainBoard.pressCard('a', ' ')
    expect(plainBoard.api().cardList({ column: plainBoard.column('todo') }).keep).toBeUndefined()
    const teams: KanbanLaneData<string>[] = [
      { value: 'ux', label: 'UX' },
      { value: 'api', label: 'API' },
    ]
    const laned = board({
      virtual: true,
      lanes: teams,
      cards: [
        { value: 'a', label: 'Alpha', column: 'todo', lane: 'ux' },
        { value: 'b', label: 'Bravo', column: 'todo', lane: 'api' },
      ],
    })
    const part = laned.api().cardList({ column: laned.column('todo'), lane: laned.lane('api') })
    expect(part.id).toBe('k-cell-api.todo')
    expect(part.cards.map((one) => one.value)).toEqual(['b'])
    expect(
      laned.api().getCellContentProps({ column: laned.column('todo'), lane: laned.lane('api') }),
    ).toMatchObject({ 'data-virtual': '' })
  })
})

describe('kanbanLanes', () => {
  const values = (list: ReturnType<typeof kanbanLanes>) =>
    list.map(({ lane, columns }) => [
      lane.value,
      columns.map(({ column, cards }) => [column.value, cards.map((one) => one.value)]),
    ])

  it('puts each card in its lane and column, and the columns in the order of the value', () => {
    const value = [
      { column: 'done', lane: 'dev', cards: ['d'] },
      // A lane that is not on the board places nothing, but the column keeps its place.
      { column: 'todo', lane: 'nowhere', cards: ['b'] },
      { column: 'todo', lane: 'design', cards: ['e', 'a'] },
      { column: 'todo', lane: 'design', cards: ['a'] },
    ]
    const stray = [
      ...laneCards,
      { value: 'x', label: 'Xray', column: 'todo', lane: 'nowhere' },
      { value: 'y', label: 'Yankee', column: 'todo' },
    ]
    expect(values(kanbanLanes(columns, stray, value, lanes))).toEqual([
      [
        'design',
        [
          ['done', []],
          ['todo', ['e', 'a']],
          ['doing', ['c']],
        ],
      ],
      [
        'dev',
        [
          ['done', ['d']],
          ['todo', ['b']],
          ['doing', []],
        ],
      ],
    ])
    expect(
      kanbanBoard(columns, stray, value, lanes).map(({ column, cards }) => [
        column.value,
        cards.map((one) => one.value),
      ]),
    ).toEqual([
      ['done', ['d']],
      ['todo', ['e', 'a', 'b']],
      ['doing', ['c']],
    ])
    expect(
      kanbanValue(kanbanLanes(columns, laneCards, undefined, lanes)[1]?.columns ?? []),
    ).toEqual([
      { column: 'todo', lane: 'dev', cards: ['b'] },
      { column: 'doing', lane: 'dev', cards: [] },
      { column: 'done', lane: 'dev', cards: ['d'] },
    ])
  })

  it('has no lanes without them, and an empty list of lanes is a board without lanes', () => {
    expect(kanbanLanes(columns, laneCards, undefined, undefined)).toEqual([])
    expect(kanbanLanes(columns, laneCards, undefined, [])).toEqual([])
    const plain = board({ cards: laneCards })
    const k = board({ cards: laneCards, lanes: [] })
    expect(k.api().lanes).toEqual([])
    expect(k.shown()).toEqual(plain.shown())
    expect(k.shown()).toEqual([
      ['todo', ['a', 'b', 'e']],
      ['doing', ['c']],
      ['done', ['d']],
    ])
    expect(k.api().value).toEqual(plain.api().value)
    expect(k.api().getContentProps()['data-lanes']).toBeUndefined()
    // A column moved with the keys keeps its cards.
    k.pressColumn('done', ' ')
    k.pressColumn('done', 'Home')
    k.pressColumn('done', ' ')
    expect(k.commits[0]?.[0]).toEqual([
      { column: 'done', cards: ['d'] },
      { column: 'todo', cards: ['a', 'b', 'e'] },
      { column: 'doing', cards: ['c'] },
    ])
  })
})

describe('connectKanban with lanes', () => {
  const laned = (options: Partial<Options> = {}) => board({ cards: laneCards, lanes, ...options })

  it('moves a card down past its column into the next lane, and back up to the end', () => {
    const k = laned()
    k.pressCard('a', ' ')
    expect(k.store.announcement).toBe('Picked up Alpha. To do, lane Design, position 1 of 2.')
    k.pressCard('a', 'ArrowDown')
    k.pressCard('a', 'ArrowDown')
    expect(k.store.announcement).toBe('Alpha: To do, lane Dev, position 1 of 2.')
    expect(k.cells()).toEqual([
      ['design', [['e'], ['c'], []]],
      ['dev', [['a', 'b'], [], ['d']]],
    ])
    k.pressCard('a', 'ArrowUp')
    expect(k.store.announcement).toBe('Alpha: To do, lane Design, position 2 of 2.')
    k.pressCard('a', 'ArrowDown')
    k.pressCard('a', 'ArrowRight')
    expect(k.store.announcement).toBe('Alpha: Doing, lane Dev, position 1 of 1.')
    k.pressCard('a', 'Enter')
    expect(k.commits[0]?.[1]).toEqual({
      type: 'card',
      value: 'a',
      item: k.card('a'),
      from: { column: 'todo', lane: 'design', index: 0 },
      to: { column: 'doing', lane: 'dev', index: 0 },
    })
    expect(k.store.announcement).toBe('Dropped Alpha in Doing, lane Dev, at position 1 of 1.')
    expect(k.commits[0]?.[0]).toEqual([
      { column: 'todo', lane: 'design', cards: ['e'] },
      { column: 'doing', lane: 'design', cards: ['c'] },
      { column: 'done', lane: 'design', cards: [] },
      { column: 'todo', lane: 'dev', cards: ['b'] },
      { column: 'doing', lane: 'dev', cards: ['a'] },
      { column: 'done', lane: 'dev', cards: ['d'] },
    ])
  })

  it('counts a limit over all lanes, but lets a card change lanes in its full column', () => {
    const k = laned({
      columns: columns.map((one) => (one.value === 'doing' ? { ...one, limit: 1 } : one)),
    })
    expect(k.api().countOf(k.column('doing'))).toBe('1 / 1')
    k.pressCard('b', ' ')
    k.pressCard('b', 'ArrowRight')
    expect(k.store.announcement).toBe('Bravo: Done, lane Dev, position 1 of 2.')
    k.pressCard('b', 'Escape')
    k.pressCard('c', ' ')
    k.pressCard('c', 'ArrowDown')
    expect(k.store.announcement).toBe('Charlie: Doing, lane Dev, position 1 of 1.')
  })

  it('passes over a disabled lane and keeps its cards still', () => {
    const k = laned({
      lanes: [...lanes, { value: 'qa', label: 'QA' }].map((one) => ({
        ...one,
        disabled: one.value === 'dev',
      })),
    })
    expect(k.pressCard('b', ' ')).toBe(false)
    k.pressCard('a', ' ')
    k.pressCard('a', 'ArrowDown')
    k.pressCard('a', 'ArrowDown')
    expect(k.store.announcement).toBe('Alpha: To do, lane QA, position 1 of 1.')
    // Nothing below the last lane: the card stays.
    expect(k.pressCard('a', 'ArrowDown')).toBe(true)
    expect(k.store.announcement).toBe('Alpha: To do, lane QA, position 1 of 1.')
    expect(
      (k.api().getCardHandleProps({ card: k.card('b') }) as Record<string, unknown>).disabled,
    ).toBe(true)
  })

  it('collapses a lane, and a card that goes into it goes to its end', () => {
    const k = laned()
    const toggle = () =>
      k.api().getLaneToggleProps({ lane: k.lane('dev') }) as Record<string, unknown> & {
        onClick(event: MouseEvent): void
      }
    expect(toggle()).toMatchObject({
      'aria-expanded': 'true',
      'aria-controls': 'k-lane-dev-content',
      'aria-label': 'Cards in lane Dev',
    })
    toggle().onClick(new MouseEvent('click'))
    expect(k.api().collapsedLanes).toEqual(['dev'])
    expect(k.api().isLaneCollapsed(k.lane('dev'))).toBe(true)
    expect(toggle()['aria-expanded']).toBe('false')
    expect(k.api().getLaneContentProps({ lane: k.lane('dev') })).toMatchObject({ hidden: true })
    expect(k.api().getLaneProps({ lane: k.lane('dev') })).toMatchObject({ 'data-collapsed': '' })
    k.pressCard('e', ' ')
    k.pressCard('e', 'ArrowDown')
    expect(k.store.announcement).toBe('Echo: To do, lane Dev, position 2 of 2.')
  })

  it('moves a column in every lane', () => {
    const k = laned()
    k.pressColumn('todo', ' ')
    k.pressColumn('todo', 'End')
    k.pressColumn('todo', ' ')
    expect(k.commits[0]?.[0]).toEqual([
      { column: 'doing', lane: 'design', cards: ['c'] },
      { column: 'done', lane: 'design', cards: [] },
      { column: 'todo', lane: 'design', cards: ['a', 'e'] },
      { column: 'doing', lane: 'dev', cards: [] },
      { column: 'done', lane: 'dev', cards: ['d'] },
      { column: 'todo', lane: 'dev', cards: ['b'] },
    ])
  })

  it('puts a card back in its lane when the move fails', async () => {
    const k = laned({ onMove: () => Promise.reject(new Error('offline')) })
    k.pressCard('a', ' ')
    k.pressCard('a', 'ArrowDown')
    k.pressCard('a', 'ArrowDown')
    k.pressCard('a', ' ')
    await new Promise((done) => setTimeout(done, 0))
    expect(k.cells()).toEqual([
      ['design', [['a', 'e'], ['c'], []]],
      ['dev', [['b'], [], ['d']]],
    ])
    expect(k.store.announcement).toBe(
      'The move did not go through. Alpha is back in To do, lane Design, at position 1 of 2.',
    )
  })

  it('names the parts of a lane and ties each column to its parts in every lane', () => {
    const k = laned()
    const api = k.api()
    expect(api.instructions).toBe(en.kanban.laneInstructions)
    expect(api.getContentProps()).toMatchObject({ 'data-lanes': '' })
    expect(api.laneCountOf(k.lane('design'))).toBe('3')
    expect(api.getLaneProps({ lane: k.lane('design') })).toMatchObject({
      role: 'group',
      'aria-labelledby': 'k-lane-design-title',
      'data-value': 'design',
    })
    expect(
      api.getCellContentProps({ lane: k.lane('dev'), column: k.column('todo') }),
    ).toMatchObject({
      id: 'k-cell-dev.todo',
      'aria-labelledby': 'k-column-todo-title k-lane-dev-title',
      hidden: false,
    })
    expect(api.getColumnToggleProps({ column: k.column('todo') })).toMatchObject({
      'aria-controls': 'k-cell-design.todo k-cell-dev.todo',
    })
    k.pressCard('a', ' ')
    k.pressCard('a', 'ArrowDown')
    k.pressCard('a', 'ArrowDown')
    expect(k.api().getLaneProps({ lane: k.lane('dev') })).toMatchObject({ 'data-over': '' })
    expect(k.api().getCellProps({ lane: k.lane('dev'), column: k.column('todo') })).toMatchObject({
      'data-over': '',
    })
    expect(k.api().getColumnProps({ column: k.column('todo') })).not.toHaveProperty('data-over', '')
  })
})
