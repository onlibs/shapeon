/**
 * A board of columns with cards: a card dragged within its column or to another one, a column
 * dragged along the board, with a mouse, a finger or a pen, or moved with the keys from its
 * handle. The board is the app's: the columns in order, each with its cards in order.
 */

import { type Attrs, flag, type Normalize, partsOf, visuallyHidden } from './attrs'
import {
  type DragCopy,
  type DragPoint,
  type DragSlot,
  dragCopy,
  dragFollow,
  dragMeasure,
  dragMove,
  dragOffset,
  dragRtl,
  dragScrollBox,
  dragScrollEdge,
  dragSlide,
  dragSlots,
  dragStartsFrom,
  dragStep,
  dragTarget,
} from './drag'
import { checkItems, type ItemData, type ItemValue, keyOf } from './items'
import type { Texts } from './texts'

/** A column of the board. */
export interface KanbanColumnData<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  /** At most this many cards: a full column takes no card from another column. */
  limit?: number | undefined
}

/** A card of the board. */
export interface KanbanCardData<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  /** The value of the column the card is in, when `value` does not place it. */
  column: ItemValue
}

/** One column of the board as values: the column, and its cards in order. */
export interface KanbanColumnValue {
  column: ItemValue
  cards: ItemValue[]
}

/** A column as it is shown: the column, and its cards in order. */
export interface KanbanColumnView<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> {
  column: Column
  cards: Card[]
}

/** Where a card stands: the value of its column, and its place there from 0. */
export interface KanbanPlace {
  column: ItemValue
  index: number
}

/** A card moved: from one place to another, in its column or in another one. */
export interface KanbanCardMove<Card extends KanbanCardData = KanbanCardData> {
  type: 'card'
  value: Card['value']
  item: Card
  from: KanbanPlace
  to: KanbanPlace
}

/** A column moved along the board: its places from 0. */
export interface KanbanColumnMove<Column extends KanbanColumnData = KanbanColumnData> {
  type: 'column'
  value: Column['value']
  item: Column
  from: number
  to: number
}

export type KanbanMove<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = KanbanCardMove<Card> | KanbanColumnMove<Column>

/** What `onValueChange` tells besides the board: the columns with their cards, and the move. */
export interface KanbanChange<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> {
  columns: KanbanColumnView<Column, Card>[]
  /** The move; `null` when a move the app turned down is put back, or the board is set from outside. */
  move: KanbanMove<Column, Card> | null
}

export interface KanbanOptions<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> {
  /** The columns, in any order: `value` puts them in order. */
  columns: readonly Column[]
  /** The cards: each in the column `value` puts it in, or else in its own `column`. */
  cards: readonly Card[]
  /** The board: the columns in order, each with its cards in order, as values. */
  value?: KanbanColumnValue[] | undefined
  /** The board at first, when `value` is not set. Default: the columns and cards in their own order. */
  defaultValue?: KanbanColumnValue[] | undefined
  /** No card and no column can be moved. */
  disabled?: boolean | undefined
  /** Whether a card or a column may go to a place; a place it may not go to is passed over. */
  canMove?: ((move: KanbanMove<Column, Card>) => boolean) | undefined
  /**
   * Called once a move is shown. A promise it gives back that fails puts the card or the column
   * back where it was, and says so; until it settles, the card or the column cannot be moved.
   */
  onMove?: ((move: KanbanMove<Column, Card>) => unknown) | undefined
  /** The columns whose cards are hidden, by value. */
  collapsed?: Column['value'][] | undefined
  /** The columns whose cards are hidden at first, when `collapsed` is not set. */
  defaultCollapsed?: Column['value'][] | undefined
}

/** The options of a board, for an adapter to tell them from attributes. */
export const kanbanOptionKeys: Record<keyof KanbanOptions, true> = {
  columns: true,
  cards: true,
  value: true,
  defaultValue: true,
  disabled: true,
  canMove: true,
  onMove: true,
  collapsed: true,
  defaultCollapsed: true,
}

/** Where a drag stands: for a card, the key of a column and a place in it; for a column, its place. */
export interface KanbanSpot {
  column: string
  index: number
}

/** A drag going on: the card or the column, by its key, where it was and where it would go now. */
export interface KanbanDrag {
  type: 'card' | 'column'
  key: string
  from: KanbanSpot
  over: KanbanSpot
  /** A pointer drag has a copy under the pointer; a drag by the keys moves the card or column itself. */
  mode: 'pointer' | 'keyboard'
}

/** What a board shows, as the adapter keeps it. */
export interface KanbanState<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> {
  /** A name for the ids of the parts. */
  id: string
  /** The board now: the app's, or the board's own while it is not controlled. */
  value: KanbanColumnValue[] | undefined
  /** The collapsed columns now: the app's, or the board's own. */
  collapsed: ItemValue[] | undefined
  drag: KanbanDrag | null
  /** The cards (`card:` and the key) and columns (`column:`) whose move the app has not answered. */
  pending: readonly string[]
  /** What the board last said to screen readers. */
  announcement: string
  options: KanbanOptions<Column, Card>
  texts: Texts
  /** Whether the board has a label part, which then names it. */
  labelled?: boolean | undefined
}

/** How the adapter changes what it keeps. */
export interface KanbanActions<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> {
  setDrag(drag: KanbanDrag | null): void
  /** Takes a new board: after a move, or without one when a move is put back or set from outside. */
  commit(value: KanbanColumnValue[], move?: KanbanMove<Column, Card>): void
  setCollapsed(columns: ItemValue[]): void
  setPending(keys: string[]): void
  announce(text: string): void
}

/**
 * What a board keeps between renders and does not draw: the pointer being followed, the copy
 * under it, where things stood before they move. The adapter makes one per board and keeps it.
 */
export interface KanbanRuntime {
  /** The latest state and actions: event handlers that live across renders read them. */
  latest?: { state: KanbanState; actions: KanbanActions } | undefined
  stop?: (() => void) | undefined
  copy?: DragCopy | undefined
  frame?: number | undefined
  point?: DragPoint | undefined
  /** Where the columns stood along the board when the drag began. */
  columns?: DragSlot[] | undefined
  /** Where the cards stood down each column when the drag began. */
  cards?: DragSlot[][] | undefined
  /** How far into the card or the column it was pressed. */
  grab?: number | undefined
  /** Where things stood before the last change, to slide them from there. */
  before?: Map<string, DOMRect> | undefined
  /** The card (`card:` and the key) or column (`column:`) whose handle keeps the focus after a move by the keys. */
  focus?: string | undefined
  /** The copy that slides onto its card or column once it is drawn in its place. */
  landing?: { copy: DragCopy; key: string } | undefined
  /** Stops listening for a press elsewhere, which ends a drag by the keys. */
  outside?: (() => void) | undefined
  /** The drag as events have left it: several pointer moves can come before the adapter draws again. */
  drag?: KanbanDrag | null | undefined
  /** The words last said, for the same reason. */
  said?: string | undefined
  /** The board, as keys, when the drag began: a drag ends if the board changes under it. */
  board?: string | undefined
  /** The moves the app has not answered yet, as in the state. */
  pending?: Set<string> | undefined
  /** Set by the adapter: how a label part tells the board that it is there. */
  labelled?: ((on: boolean) => void) | undefined
}

/** A runtime for a new board. */
export const createKanbanRuntime = (): KanbanRuntime => ({})

/** Ends all that a board has going on the page: when it goes away. */
export function stopKanban(runtime: KanbanRuntime): void {
  runtime.stop?.()
  runtime.stop = undefined
  runtime.outside?.()
  runtime.outside = undefined
  if (runtime.frame !== undefined) cancelAnimationFrame(runtime.frame)
  runtime.frame = undefined
  runtime.copy?.remove()
  runtime.copy = undefined
  runtime.landing?.copy.remove()
  runtime.landing = undefined
  runtime.drag = null
}

const runtimes = new WeakMap<object, KanbanRuntime>()

/**
 * The runtime of a board, from its api: for the parts an adapter draws apart from the root.
 * @internal
 */
export const kanbanRuntime = (api: object): KanbanRuntime | undefined => runtimes.get(api)

const isItem = (one: unknown): boolean => !!one && typeof one === 'object'
const isValue = (one: unknown): one is ItemValue =>
  typeof one === 'string' || typeof one === 'number'

/**
 * The board: the columns in the order of `value`, then the columns it does not name; each with the
 * cards `value` puts there, then the cards it does not place, in their own column. A value that
 * names nothing is left out, and so is a card whose column is not on the board.
 */
export function kanbanBoard<Column extends KanbanColumnData, Card extends KanbanCardData>(
  columns: readonly Column[],
  cards: readonly Card[],
  value: readonly KanbanColumnValue[] | undefined,
): KanbanColumnView<Column, Card>[] {
  const byColumn = new Map<string, Column>()
  for (const column of Array.isArray(columns) ? columns : []) {
    if (isItem(column) && !byColumn.has(keyOf(column))) byColumn.set(keyOf(column), column)
  }
  const byCard = new Map<string, Card>()
  for (const card of Array.isArray(cards) ? cards : []) {
    if (isItem(card) && !byCard.has(keyOf(card))) byCard.set(keyOf(card), card)
  }
  const placed = new Map<string, Card[]>()
  for (const entry of Array.isArray(value) ? value : []) {
    if (!isItem(entry) || !isValue(entry.column)) continue
    const key = String(entry.column)
    if (!byColumn.has(key) || placed.has(key)) continue
    const list: Card[] = []
    for (const one of Array.isArray(entry.cards) ? entry.cards : []) {
      const card = isValue(one) ? byCard.get(String(one)) : undefined
      if (!card) continue
      list.push(card)
      byCard.delete(String(one))
    }
    placed.set(key, list)
  }
  for (const key of byColumn.keys()) if (!placed.has(key)) placed.set(key, [])
  for (const card of byCard.values()) placed.get(String(card.column))?.push(card)
  return [...placed].map(([key, list]) => ({ column: byColumn.get(key) as Column, cards: list }))
}

/** The board as values, as `onValueChange` gives it. */
export function kanbanValue(board: readonly KanbanColumnView[]): KanbanColumnValue[] {
  return board.map(({ column, cards }) => ({
    column: column.value,
    cards: cards.map((card) => card.value),
  }))
}

/** The board with the card at `index` of column `from` moved to place `at` of column `to`. */
export function kanbanMoveCard<Column extends KanbanColumnData, Card extends KanbanCardData>(
  board: readonly KanbanColumnView<Column, Card>[],
  from: number,
  index: number,
  to: number,
  at: number,
): KanbanColumnView<Column, Card>[] {
  const card = board[from]?.cards[index]
  if (!card || !board[to]) return [...board]
  if (from === to)
    return board.map((one, i) =>
      i === from ? { ...one, cards: dragMove(one.cards, index, at) } : one,
    )
  return board.map((one, i) => {
    if (i === from) return { ...one, cards: one.cards.filter((_, c) => c !== index) }
    if (i !== to) return one
    const next = [...one.cards]
    next.splice(Math.max(0, Math.min(at, next.length)), 0, card)
    return { ...one, cards: next }
  })
}

/** The column under a point along the board: the one it is in, or else the nearest. */
export function kanbanColumnAt(slots: readonly DragSlot[], offset: number): number {
  let best = 0
  let gap = Number.POSITIVE_INFINITY
  slots.forEach((slot, at) => {
    const away =
      offset < slot.start ? slot.start - offset : offset > slot.end ? offset - slot.end : 0
    if (away < gap) {
      gap = away
      best = at
    }
  })
  return best
}

/** The board as keys, to tell whether it changed. */
const keysOf = (board: readonly KanbanColumnView[]): string =>
  JSON.stringify(board.map(({ column, cards }) => [keyOf(column), cards.map(keyOf)]))

/** A key as a part of an id: letters, digits and `-` stay, the rest is spelled out, `_` too. */
const idPart = (key: string): string =>
  key.replace(/[^A-Za-z0-9-]/gu, (sign) => `_${sign.codePointAt(0)?.toString(16)}_`)

/** What a column part needs: the column it stands for. */
export interface KanbanColumnProps<Column extends KanbanColumnData = KanbanColumnData> {
  /** The column it stands for, one of `columns`. */
  column: Column
}

/** What a card part needs: the card it stands for. */
export interface KanbanCardProps<Card extends KanbanCardData = KanbanCardData> {
  /** The card it stands for, one of `cards`. */
  card: Card
}

/** The card or the column being dragged. */
export type KanbanDragging<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = { type: 'card'; item: Card } | { type: 'column'; item: Column }

export interface KanbanApi<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Props = Attrs,
> {
  /** The columns with their cards as they are shown: in a drag, with the dragged one where it would go. */
  columns: KanbanColumnView<Column, Card>[]
  /** The board now, as values. */
  value: KanbanColumnValue[]
  /** The card or the column being dragged, or `null`. */
  dragging: KanbanDragging<Column, Card> | null
  /** The values of the collapsed columns. */
  collapsed: Column['value'][]
  /** The words of the instructions part: how to move a card or a column with the keys. */
  instructions: string
  /** The words of the status part: what the board last said. */
  announcement: string
  /** Whether a column's cards are hidden. */
  isCollapsed(column: Column): boolean
  /** Whether a column has as many cards as its `limit`. */
  isFull(column: Column): boolean
  /** The count of a column's cards, with its limit when it has one: "3" or "3 / 5". */
  countOf(column: Column): string
  /** Puts the board in an order, from outside. */
  setValue(value: KanbanColumnValue[]): void
  /** Hides or shows a column's cards. */
  setCollapsed(column: Column, collapsed: boolean): void
  /** For the adapter, after the board is drawn: slides things into place and keeps the focus. */
  settle(): void
  getRootProps(): Props
  getLabelProps(): Props
  getContentProps(): Props
  getColumnProps(props: KanbanColumnProps<Column>): Props
  getColumnHeaderProps(props: KanbanColumnProps<Column>): Props
  getColumnTitleProps(props: KanbanColumnProps<Column>): Props
  /** How many cards a column has, and its limit: "3" or "3 / 5". */
  getColumnCountProps(props: KanbanColumnProps<Column>): Props
  getColumnHandleProps(props: KanbanColumnProps<Column>): Props
  getColumnToggleProps(props: KanbanColumnProps<Column>): Props
  getColumnContentProps(props: KanbanColumnProps<Column>): Props
  getCardProps(props: KanbanCardProps<Card>): Props
  getCardHandleProps(props: KanbanCardProps<Card>): Props
  getInstructionsProps(): Props
  getStatusProps(): Props
  getOverlayProps(): Props
}

const contentPart = '[data-shapeon~="kanban-content"]'
const columnPart = '[data-shapeon~="kanban-column"]'
const columnContentPart = '[data-shapeon~="kanban-column-content"]'
const columnHandlePart = '[data-shapeon~="kanban-column-handle"]'
const cardPart = '[data-shapeon~="kanban-card"]'
const cardHandlePart = '[data-shapeon~="kanban-card-handle"]'

/** The column elements of a board, in their order on the page: not those of a board inside one. */
const columnElements = (content: Element): HTMLElement[] =>
  [...content.querySelectorAll<HTMLElement>(columnPart)].filter(
    (column) => column.closest(contentPart) === content,
  )

/** The card elements of a column, in their order on the page. */
const cardElements = (column: Element): HTMLElement[] =>
  [...column.querySelectorAll<HTMLElement>(cardPart)].filter(
    (card) => card.closest(columnPart) === column,
  )

/** The element of a column that holds its cards. */
const cardBox = (column: Element): HTMLElement | undefined =>
  [...column.querySelectorAll<HTMLElement>(columnContentPart)].find(
    (box) => box.closest(columnPart) === column,
  )

/** Every column and card of a board by key, `column:` or `card:` and its value. */
function byKey(content: Element): [string, HTMLElement][] {
  const all: [string, HTMLElement][] = []
  for (const column of columnElements(content)) {
    all.push([`column:${column.getAttribute('data-value') ?? ''}`, column])
    for (const card of cardElements(column))
      all.push([`card:${card.getAttribute('data-value') ?? ''}`, card])
  }
  return all
}

const isThenable = (one: unknown): one is PromiseLike<unknown> =>
  !!one && typeof (one as { then?: unknown }).then === 'function'

export function connectKanban<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Props = Attrs,
>(
  state: KanbanState<Column, Card>,
  actions: KanbanActions<Column, Card>,
  runtime: KanbanRuntime,
  normalize: Normalize,
): KanbanApi<Column, Card, Props> {
  runtime.latest = {
    state: state as unknown as KanbanState,
    actions: actions as unknown as KanbanActions,
  }
  const part = partsOf<Props>('kanban', normalize)
  const { options, texts, id } = state
  const words = texts.kanban
  const columns = Array.isArray(options.columns) ? options.columns : []
  const cards = Array.isArray(options.cards) ? options.cards : []
  checkItems('Kanban columns', columns)
  checkItems('Kanban cards', cards)
  const board = kanbanBoard(columns, cards, state.value)
  const locked = !!options.disabled
  const folded = new Set((Array.isArray(state.collapsed) ? state.collapsed : []).map(String))
  const waiting = new Set(state.pending)
  const ids = {
    label: `${id}-label`,
    content: `${id}-content`,
    instructions: `${id}-instructions`,
    status: `${id}-status`,
    overlay: `${id}-overlay`,
  }
  const columnId = (column: Column, name: string) => `${id}-column-${idPart(keyOf(column))}-${name}`

  // A drag whose card or column is gone, or has moved meanwhile, is read again from the board.
  const drag = ((): KanbanDrag | null => {
    const now = state.drag
    if (!now) return null
    if (now.type === 'column') {
      const from = board.findIndex(({ column }) => keyOf(column) === now.key)
      if (from < 0) return null
      const over = Math.min(Math.max(0, now.over.index), board.length - 1)
      return { ...now, from: { column: '', index: from }, over: { column: '', index: over } }
    }
    const home = board.findIndex(({ cards: list }) => list.some((card) => keyOf(card) === now.key))
    if (home < 0) return null
    const index = board[home]?.cards.findIndex((card) => keyOf(card) === now.key) ?? -1
    const target = board.findIndex(({ column }) => keyOf(column) === now.over.column)
    const at = target < 0 ? home : target
    const room = (board[at]?.cards.length ?? 0) - (at === home ? 1 : 0)
    const homeKey = keyOf((board[home] as KanbanColumnView<Column, Card>).column)
    const atKey = keyOf((board[at] as KanbanColumnView<Column, Card>).column)
    return {
      ...now,
      from: { column: homeKey, index },
      over: { column: atKey, index: Math.min(Math.max(0, now.over.index), room) },
    }
  })()

  const columnIndex = (board: readonly KanbanColumnView<Column, Card>[], key: string) =>
    board.findIndex(({ column }) => keyOf(column) === key)
  const shown = (() => {
    if (!drag) return board
    if (drag.type === 'column') return dragMove(board, drag.from.index, drag.over.index)
    const from = columnIndex(board, drag.from.column)
    return kanbanMoveCard(
      board,
      from,
      drag.from.index,
      columnIndex(board, drag.over.column),
      drag.over.index,
    )
  })()
  const dragging = ((): KanbanDragging<Column, Card> | null => {
    if (!drag) return null
    if (drag.type === 'column') {
      const item = board[drag.from.index]?.column
      return item ? { type: 'column', item } : null
    }
    const item = board[columnIndex(board, drag.from.column)]?.cards[drag.from.index]
    return item ? { type: 'card', item } : null
  })()
  const full = (view: KanbanColumnView<Column, Card> | undefined) => {
    const limit = view?.column.limit
    return !!view && typeof limit === 'number' && limit >= 0 && view.cards.length >= limit
  }

  /** The board as it is when an event comes, which may be after this render. */
  const now = () => {
    const latest = runtime.latest as unknown as {
      state: KanbanState<Column, Card>
      actions: KanbanActions<Column, Card>
    }
    const { options: given } = latest.state
    const list = kanbanBoard(
      Array.isArray(given.columns) ? given.columns : [],
      Array.isArray(given.cards) ? given.cards : [],
      latest.state.value,
    )
    return { ...latest, board: list }
  }
  const content = () => document.getElementById(ids.content)
  const busy = () => (runtime.pending ??= new Set(state.pending))
  /** Whether a card may be picked up, by the board as it is now: an old handler may come late. */
  const cardMovable = (view: KanbanColumnView<Column, Card>, card: Card) =>
    !now().state.options.disabled &&
    !card.disabled &&
    !view.column.disabled &&
    !busy().has(`card:${keyOf(card)}`)
  const columnMovable = (column: Column) =>
    !now().state.options.disabled && !column.disabled && !busy().has(`column:${keyOf(column)}`)
  const location = (list: readonly KanbanColumnView<Column, Card>[], key: string) => {
    for (const [at, view] of list.entries()) {
      const index = view.cards.findIndex((card) => keyOf(card) === key)
      if (index >= 0) return { at, index, view, card: view.cards[index] as Card }
    }
    return null
  }
  const cardAllowed = (
    list: readonly KanbanColumnView<Column, Card>[],
    from: number,
    index: number,
    to: number,
    at: number,
  ) => {
    if (from === to && index === at) return true
    const source = list[from]
    const target = list[to]
    const card = source?.cards[index]
    if (!source || !target || !card) return false
    if (target.column.disabled) return false
    if (from !== to && full(target)) return false
    const canMove = now().state.options.canMove
    return (
      !canMove ||
      canMove({
        type: 'card',
        value: card.value,
        item: card,
        from: { column: source.column.value, index },
        to: { column: target.column.value, index: at },
      })
    )
  }
  const columnAllowed = (
    list: readonly KanbanColumnView<Column, Card>[],
    from: number,
    to: number,
  ) => {
    if (from === to) return true
    const column = list[from]?.column
    if (!column) return false
    const canMove = now().state.options.canMove
    return !canMove || canMove({ type: 'column', value: column.value, item: column, from, to })
  }
  const say = (text: string) => {
    const { state: latest, actions: act } = now()
    // The same words again would not be said: a space at the end makes them new.
    const next = text === (runtime.said ?? latest.announcement) ? `${text}\u00a0` : text
    runtime.said = next
    act.announce(next)
  }
  const setDrag = (next: KanbanDrag | null) => {
    runtime.drag = next
    now().actions.setDrag(next)
  }
  const slideNext = () => {
    const list = content()
    if (list) runtime.before = dragMeasure(byKey(list))
  }
  /** How many places a column has for a card that would go there. */
  const places = (list: readonly KanbanColumnView<Column, Card>[], from: number, to: number) =>
    (list[to]?.cards.length ?? 0) + (from === to ? 0 : 1)

  /** Puts back a move that the app turned down, if nothing moved it since. */
  const putBack = (move: KanbanMove<Column, Card>) => {
    const { board: list, actions: act } = now()
    if (move.type === 'column') {
      // A column moved since, or moved by others, stays: its place is all it has.
      const at = columnIndex(list, keyOf(move.item))
      if (at !== move.to) return
      const back = dragMove(list, at, move.from)
      act.commit(kanbanValue(back))
      const to = columnIndex(back, keyOf(move.item))
      say(words.columnFailed(move.item.label, to, back.length))
      return
    }
    // A card is put back while it is in the column the move put it in, wherever in it.
    const here = location(list, keyOf(move.item))
    const home = columnIndex(list, String(move.from.column))
    if (!here || home < 0 || keyOf(here.view.column) !== String(move.to.column)) return
    const back = kanbanMoveCard(list, here.at, here.index, home, move.from.index)
    act.commit(kanbanValue(back))
    const placed = location(back, keyOf(move.item))
    if (placed)
      say(
        words.cardFailed(
          move.item.label,
          placed.view.column.label,
          placed.index,
          placed.view.cards.length,
        ),
      )
  }
  /** Tells the app of a move; a promise it gives back keeps the card or column waiting. */
  const tell = (move: KanbanMove<Column, Card>) => {
    const onMove = now().state.options.onMove
    if (!onMove) return
    let answer: unknown
    try {
      answer = onMove(move)
    } catch (error) {
      putBack(move)
      throw error
    }
    if (!isThenable(answer)) return
    const key = `${move.type}:${keyOf(move.item)}`
    const waiting = busy()
    waiting.add(key)
    now().actions.setPending([...waiting])
    const done = () => {
      waiting.delete(key)
      now().actions.setPending([...waiting])
    }
    answer.then(done, () => {
      done()
      putBack(move)
    })
  }

  /** Puts the card or the column down where the drag is, or back where it was. */
  const finish = (drop: boolean) => {
    const { state: latest, actions: act, board: list } = now()
    const current = runtime.drag
    runtime.outside?.()
    runtime.outside = undefined
    if (!current) return
    slideNext()
    setDrag(null)
    const same = runtime.board === keysOf(list)
    const go = drop && same && !latest.options.disabled
    if (current.type === 'column') {
      const from = columnIndex(list, current.key)
      const column = list[from]?.column
      if (!column) return
      const to = Math.min(Math.max(0, current.over.index), list.length - 1)
      if (go && columnAllowed(list, from, to)) {
        // Put down where it was picked up, it is put down all the same: the board stays.
        if (to !== from) {
          const move: KanbanColumnMove<Column> = {
            type: 'column',
            value: column.value,
            item: column,
            from,
            to,
          }
          act.commit(kanbanValue(dragMove(list, from, to)), move)
          tell(move)
        }
        say(words.columnDropped(column.label, to, list.length))
      } else say(words.columnCanceled(column.label, from, list.length))
      return
    }
    const here = location(list, current.key)
    if (!here) return
    const to = columnIndex(list, current.over.column)
    const room = places(list, here.at, to) - 1
    const at = Math.min(Math.max(0, current.over.index), Math.max(0, room))
    if (go && to >= 0 && cardAllowed(list, here.at, here.index, to, at)) {
      const target = list[to] as KanbanColumnView<Column, Card>
      if (to !== here.at || at !== here.index) {
        const move: KanbanCardMove<Card> = {
          type: 'card',
          value: here.card.value,
          item: here.card,
          from: { column: here.view.column.value, index: here.index },
          to: { column: target.column.value, index: at },
        }
        act.commit(kanbanValue(kanbanMoveCard(list, here.at, here.index, to, at)), move)
        tell(move)
      }
      say(words.cardDropped(here.card.label, target.column.label, at, places(list, here.at, to)))
    } else
      say(
        words.cardCanceled(
          here.card.label,
          here.view.column.label,
          here.index,
          here.view.cards.length,
        ),
      )
  }

  /** Where the dragged card or column would go for the pointer now, and the board drawn that way. */
  const aim = () => {
    const list = content()
    const current = runtime.drag
    const point = runtime.point
    if (!list || !current || !point || !runtime.columns) return
    const { board: now_ } = now()
    const rtl = dragRtl(list)
    const along = dragOffset(list, point, 'horizontal', rtl)
    if (current.type === 'column') {
      const from = columnIndex(now_, current.key)
      const to = dragTarget(runtime.columns, from, along - (runtime.grab ?? 0))
      if (from < 0 || to === current.over.index || !columnAllowed(now_, from, to)) return
      slideNext()
      setDrag({ ...current, over: { column: '', index: to } })
      const column = now_[from]?.column
      if (column) say(words.columnMoved(column.label, to, now_.length))
      return
    }
    const here = location(now_, current.key)
    if (!here) return
    const to = kanbanColumnAt(runtime.columns, along)
    const target = now_[to]
    if (!target) return
    const box = cardBox(columnElements(list)[to] ?? list)
    const room = places(now_, here.at, to) - 1
    // A collapsed column shows no cards: a card goes to its end.
    const at =
      !box || box.hidden
        ? room
        : dragTarget(
            runtime.cards?.[to] ?? [],
            to === here.at ? here.index : null,
            dragOffset(box, point, 'vertical') - (runtime.grab ?? 0),
          )
    const key = keyOf(target.column)
    if (key === current.over.column && at === current.over.index) return
    if (!cardAllowed(now_, here.at, here.index, to, at)) return
    slideNext()
    setDrag({ ...current, over: { column: key, index: at } })
    say(words.cardMoved(here.card.label, target.column.label, at, room + 1))
  }

  const begin = (type: 'card' | 'column', key: string, element: HTMLElement, point: DragPoint) => {
    const list = content()
    // Without its overlay part on the page, the copy goes to the end of the page.
    const host = document.getElementById(ids.overlay) ?? document.body
    if (!list || !host) return
    const { board: now_ } = now()
    const rtl = dragRtl(list)
    const columnBoxes = columnElements(list)
    let from: KanbanSpot
    if (type === 'column') {
      const index = columnIndex(now_, key)
      const column = now_[index]?.column
      if (!column || !columnMovable(column)) return
      from = { column: '', index }
      runtime.columns = dragSlots(list, columnBoxes, 'horizontal', rtl)
      runtime.grab =
        dragOffset(list, point, 'horizontal', rtl) - (runtime.columns[index]?.start ?? 0)
      say(words.columnPicked(column.label, index, now_.length))
    } else {
      const here = location(now_, key)
      if (!here || !cardMovable(here.view, here.card)) return
      from = { column: keyOf(here.view.column), index: here.index }
      runtime.columns = dragSlots(list, columnBoxes, 'horizontal', rtl)
      runtime.cards = columnBoxes.map((column) => {
        const box = cardBox(column)
        return box ? dragSlots(box, cardElements(column), 'vertical') : []
      })
      const box = cardBox(columnBoxes[here.at] ?? list)
      runtime.grab = box
        ? dragOffset(box, point, 'vertical') - (runtime.cards[here.at]?.[here.index]?.start ?? 0)
        : 0
      say(
        words.cardPicked(
          here.card.label,
          here.view.column.label,
          here.index,
          here.view.cards.length,
        ),
      )
    }
    runtime.point = point
    runtime.copy = dragCopy(element, host, point)
    runtime.board = keysOf(now_)
    setDrag({ type, key, from, over: from, mode: 'pointer' })
    const across = dragScrollBox(list, 'horizontal')
    // At an edge the board, or the column under the pointer, scrolls on its own; the target follows.
    const tick = () => {
      const at = runtime.point
      if (at) {
        let moved = dragScrollEdge(across, at, 'horizontal')
        const over = runtime.drag
        if (over?.type === 'card') {
          const column = columnElements(list)[columnIndex(now().board, over.over.column)]
          const box = column && cardBox(column)
          if (box) moved = dragScrollEdge(dragScrollBox(box, 'vertical'), at, 'vertical') || moved
        }
        if (moved) aim()
      }
      runtime.frame = requestAnimationFrame(tick)
    }
    runtime.frame = requestAnimationFrame(tick)
  }

  const endPointer = (drop: boolean) => {
    if (runtime.frame !== undefined) cancelAnimationFrame(runtime.frame)
    runtime.frame = undefined
    const current = runtime.drag
    if (runtime.copy && current)
      runtime.landing = { copy: runtime.copy, key: `${current.type}:${current.key}` }
    runtime.copy = undefined
    runtime.point = undefined
    runtime.stop = undefined
    finish(drop)
  }

  /** Follows a press on a card or a column header that may become a drag. */
  const follow = (
    type: 'card' | 'column',
    key: string,
    event: PointerEvent,
    element: HTMLElement,
    handle: string,
  ) => {
    const target = event.target as Element | null
    const onHandle = !!target?.closest?.(handle)
    // A mouse would select text and drag pictures before the drag starts.
    if (event.pointerType !== 'touch') event.preventDefault()
    // React gives its own event; the pointer is followed on the page's.
    const native = (event as { nativeEvent?: PointerEvent }).nativeEvent ?? event
    // A press that never became a drag stops being followed now.
    runtime.stop?.()
    runtime.stop = dragFollow(native, {
      handle: onHandle,
      onStart: (point) => begin(type, key, element, point),
      onMove: (point) => {
        runtime.point = point
        runtime.copy?.move(point)
        aim()
      },
      onEnd: endPointer,
    })
  }

  /** Picks a card or a column up by the keys; tells whether it did. */
  const beginKeys = (type: 'card' | 'column', key: string): boolean => {
    const { board: now_ } = now()
    let from: KanbanSpot
    if (type === 'column') {
      const index = columnIndex(now_, key)
      const column = now_[index]?.column
      if (!column || !columnMovable(column)) return false
      from = { column: '', index }
      say(words.columnPicked(column.label, index, now_.length))
    } else {
      const here = location(now_, key)
      if (!here || !cardMovable(here.view, here.card)) return false
      from = { column: keyOf(here.view.column), index: here.index }
      say(
        words.cardPicked(
          here.card.label,
          here.view.column.label,
          here.index,
          here.view.cards.length,
        ),
      )
    }
    runtime.board = keysOf(now_)
    runtime.focus = `${type}:${key}`
    setDrag({ type, key, from, over: from, mode: 'keyboard' })
    // A press anywhere else ends it, as if the move were called off.
    const handlePart = type === 'card' ? cardHandlePart : columnHandlePart
    const ownPart = type === 'card' ? cardPart : columnPart
    const elsewhere = (event: Event) => {
      const handle = (event.target as Element | null)?.closest?.(handlePart)
      if (handle?.closest(ownPart)?.getAttribute('data-value') === key) return
      // The focus goes where the press puts it.
      runtime.focus = undefined
      finish(false)
    }
    addEventListener('pointerdown', elsewhere, true)
    runtime.outside = () => removeEventListener('pointerdown', elsewhere, true)
    return true
  }

  /** The place a key takes a card to in its column now, passing over the places it may not go. */
  const stepDown = (
    list: readonly KanbanColumnView<Column, Card>[],
    from: number,
    index: number,
    to: number,
    over: number,
    key: string,
  ) => {
    const count = places(list, from, to)
    const target = dragStep(over, count, key, 'vertical')
    if (target === null) return null
    if (key === 'Home' || key === 'End') {
      // From the far end back toward where it is: the first place it may go.
      const toward = Math.sign(over - target)
      for (let at = target; at !== over; at += toward)
        if (cardAllowed(list, from, index, to, at)) return at
      return over
    }
    const toward = Math.sign(target - over)
    if (!toward) return over
    for (let at = target; at >= 0 && at < count; at += toward)
      if (cardAllowed(list, from, index, to, at)) return at
    return over
  }

  const keyHandled = (event: KeyboardEvent, type: 'card' | 'column', key: string) => {
    const current = runtime.drag
    const press = event.key === ' ' || event.key === 'Enter'
    // A held key would put it down and pick it up again, over and over.
    if (press && event.repeat) {
      event.preventDefault()
      return null
    }
    if (!current) {
      if (press && beginKeys(type, key)) event.preventDefault()
      return null
    }
    if (current.type !== type || current.key !== key || current.mode !== 'keyboard') return null
    if (press) {
      event.preventDefault()
      finish(true)
      return null
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      finish(false)
      return null
    }
    if (event.key === 'Tab') {
      // The focus goes on as Tab takes it.
      runtime.focus = undefined
      finish(false)
      return null
    }
    return current
  }

  const onCardKey = (key: string, event: KeyboardEvent) => {
    const current = keyHandled(event, 'card', key)
    if (!current) return
    const { board: list } = now()
    const here = location(list, key)
    const over = columnIndex(list, current.over.column)
    if (!here || over < 0) return
    const box = content()
    const rtl = !!box && dragRtl(box)
    let to = over
    let at: number | null = stepDown(list, here.at, here.index, over, current.over.index, event.key)
    if (at === null) {
      const side = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
      if (!side) return
      event.preventDefault()
      const step = rtl ? -side : side
      at = null
      for (let column = over + step; column >= 0 && column < list.length; column += step) {
        const room = places(list, here.at, column) - 1
        const place = folded.has(keyOf((list[column] as KanbanColumnView<Column, Card>).column))
          ? room
          : Math.min(current.over.index, room)
        if (cardAllowed(list, here.at, here.index, column, place)) {
          to = column
          at = place
          break
        }
      }
      if (at === null) return
    } else event.preventDefault()
    const target = list[to] as KanbanColumnView<Column, Card>
    if (keyOf(target.column) === current.over.column && at === current.over.index) return
    slideNext()
    setDrag({ ...current, over: { column: keyOf(target.column), index: at } })
    say(words.cardMoved(here.card.label, target.column.label, at, places(list, here.at, to)))
  }

  const onColumnKey = (key: string, event: KeyboardEvent) => {
    const current = keyHandled(event, 'column', key)
    if (!current) return
    const { board: list } = now()
    const from = columnIndex(list, key)
    const box = content()
    const over = current.over.index
    const target = dragStep(over, list.length, event.key, 'horizontal', !!box && dragRtl(box))
    if (target === null || from < 0) return
    event.preventDefault()
    let to = over
    if (event.key === 'Home' || event.key === 'End') {
      const toward = Math.sign(over - target)
      for (let at = target; at !== over; at += toward)
        if (columnAllowed(list, from, at)) {
          to = at
          break
        }
    } else {
      const toward = Math.sign(target - over)
      for (let at = target; toward && at >= 0 && at < list.length; at += toward)
        if (columnAllowed(list, from, at)) {
          to = at
          break
        }
    }
    if (to === over) return
    slideNext()
    setDrag({ ...current, over: { column: '', index: to } })
    const column = list[from]?.column
    if (column) say(words.columnMoved(column.label, to, list.length))
  }

  const toggle = (column: Column, hide: boolean) => {
    const { state: latest, actions: act, board: list } = now()
    const keys = new Set((Array.isArray(latest.collapsed) ? latest.collapsed : []).map(String))
    if (hide) keys.add(keyOf(column))
    else keys.delete(keyOf(column))
    act.setCollapsed(
      list.filter((view) => keys.has(keyOf(view.column))).map((view) => view.column.value),
    )
  }

  const api: KanbanApi<Column, Card, Props> = {
    columns: shown,
    value: kanbanValue(board),
    dragging,
    collapsed: board
      .filter(({ column }) => folded.has(keyOf(column)))
      .map(({ column }) => column.value),
    instructions: words.instructions,
    announcement: state.announcement,
    isCollapsed: (column) => folded.has(keyOf(column)),
    isFull: (column) => full(board.find((view) => keyOf(view.column) === keyOf(column))),
    countOf(column) {
      const count = board.find((view) => keyOf(view.column) === keyOf(column))?.cards.length ?? 0
      const limit = column.limit
      return typeof limit === 'number' && limit >= 0 ? `${count} / ${limit}` : String(count)
    },
    setValue(value) {
      now().actions.commit(value)
    },
    setCollapsed: toggle,
    settle() {
      const current = runtime.drag
      // The places the drag was measured on are gone: it is called off, and things slide and the
      // copy lands once the board is drawn again without it.
      if (current && runtime.board && runtime.board !== keysOf(now().board)) {
        if (current.mode === 'pointer') {
          runtime.stop?.()
          endPointer(false)
        } else finish(false)
        return
      }
      const list = content()
      if (!list) return
      if (runtime.before) {
        dragSlide(runtime.before, byKey(list))
        runtime.before = undefined
      }
      const landing = runtime.landing
      if (landing && !runtime.drag) {
        runtime.landing = undefined
        landing.copy.land(byKey(list).find(([key]) => key === landing.key)?.[1] ?? null)
      }
      const focus = runtime.focus
      if (focus !== undefined) {
        const element = byKey(list).find(([key]) => key === focus)?.[1]
        const handle = [
          ...(element?.querySelectorAll<HTMLElement>(
            focus.startsWith('card:') ? cardHandlePart : columnHandlePart,
          ) ?? []),
        ].find((one) => one.closest(focus.startsWith('card:') ? cardPart : columnPart) === element)
        // Moved by the keys, it stays in view and keeps the focus, if moving it lost the focus.
        const active = document.activeElement
        const lost = !active || active === document.body || list.contains(active)
        if (handle && lost && active !== handle) handle.focus({ preventScroll: true })
        element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
        if (!runtime.drag) runtime.focus = undefined
      }
    },
    getRootProps: () =>
      part('root', {
        id,
        'data-dragging': drag ? drag.mode : undefined,
        'data-disabled': flag(locked),
      }),
    getLabelProps: () => part('label', { id: ids.label }),
    getContentProps: () =>
      part('content', {
        id: ids.content,
        'aria-labelledby': state.labelled ? ids.label : undefined,
      }),
    getColumnProps: ({ column }) => {
      const key = keyOf(column)
      return part('column', {
        role: 'group',
        'aria-labelledby': columnId(column, 'title'),
        'data-value': key,
        'data-dragging': drag?.type === 'column' && drag.key === key ? drag.mode : undefined,
        // A card dragged from another column would go here.
        'data-over': flag(
          drag?.type === 'card' && drag.over.column === key && drag.from.column !== key,
        ),
        'data-collapsed': flag(folded.has(key)),
        'data-full': flag(full(board.find((view) => keyOf(view.column) === key))),
        'data-disabled': flag(locked || !!column.disabled),
        'data-pending': flag(waiting.has(`column:${key}`)),
      })
    },
    getColumnHeaderProps: ({ column }) => {
      const key = keyOf(column)
      const off = locked || !!column.disabled
      return part('column-header', {
        onPointerDown(event: PointerEvent) {
          // The app's own handler called it off.
          if (off || event.defaultPrevented || event.button !== 0 || runtime.drag) return
          const element = (event.currentTarget as HTMLElement).closest<HTMLElement>(columnPart)
          if (!element || (event.target as Element | null)?.closest?.(columnPart) !== element)
            return
          if (!dragStartsFrom(event.target, event.currentTarget as Element, columnHandlePart))
            return
          follow('column', key, event, element, columnHandlePart)
        },
      })
    },
    getColumnTitleProps: ({ column }) => part('column-title', { id: columnId(column, 'title') }),
    getColumnCountProps: ({ column }) =>
      part('column-count', { 'data-full': flag(api.isFull(column)) }),
    getColumnHandleProps: ({ column }) => {
      const key = keyOf(column)
      const off = locked || !!column.disabled
      return part('column-handle', {
        type: 'button',
        'aria-label': words.columnHandle(column.label),
        'aria-describedby': ids.instructions,
        disabled: off,
        'data-disabled': flag(off),
        // A finger on the handle drags at once instead of scrolling the page.
        style: { touchAction: 'none' },
        onKeyDown(event: KeyboardEvent) {
          if (!off && !event.defaultPrevented) onColumnKey(key, event)
        },
      })
    },
    getColumnToggleProps: ({ column }) => {
      const hidden = folded.has(keyOf(column))
      return part('column-toggle', {
        type: 'button',
        'aria-label': words.columnCards(column.label),
        'aria-expanded': hidden ? 'false' : 'true',
        'aria-controls': columnId(column, 'content'),
        onClick(event: MouseEvent) {
          if (!event.defaultPrevented) toggle(column, !hidden)
        },
      })
    },
    getColumnContentProps: ({ column }) =>
      part('column-content', {
        id: columnId(column, 'content'),
        'aria-labelledby': columnId(column, 'title'),
        hidden: folded.has(keyOf(column)),
      }),
    getCardProps: ({ card }) => {
      const key = keyOf(card)
      const view = shown.find((one) => one.cards.some((other) => keyOf(other) === key))
      const off = locked || !!card.disabled || !!view?.column.disabled
      return part('card', {
        'data-value': key,
        // How it is moved: under a copy that follows the pointer, or itself by the keys.
        'data-dragging': drag?.type === 'card' && drag.key === key ? drag.mode : undefined,
        'data-disabled': flag(off),
        'data-pending': flag(waiting.has(`card:${key}`)),
        onPointerDown(event: PointerEvent) {
          // The app's own handler called it off.
          if (off || event.defaultPrevented || event.button !== 0 || runtime.drag) return
          const element = event.currentTarget as HTMLElement
          // A press on a card of a board inside this card is that card's own.
          if ((event.target as Element | null)?.closest?.(cardPart) !== element) return
          if (!dragStartsFrom(event.target, element, cardHandlePart)) return
          follow('card', key, event, element, cardHandlePart)
        },
      })
    },
    getCardHandleProps: ({ card }) => {
      const key = keyOf(card)
      const view = shown.find((one) => one.cards.some((other) => keyOf(other) === key))
      const off = locked || !!card.disabled || !!view?.column.disabled
      return part('card-handle', {
        type: 'button',
        'aria-label': words.cardHandle(card.label),
        'aria-describedby': ids.instructions,
        disabled: off,
        'data-disabled': flag(off),
        style: { touchAction: 'none' },
        onKeyDown(event: KeyboardEvent) {
          if (!off && !event.defaultPrevented) onCardKey(key, event)
        },
      })
    },
    getInstructionsProps: () => part('instructions', { id: ids.instructions, hidden: true }),
    getStatusProps: () =>
      part('status', {
        id: ids.status,
        role: 'status',
        'aria-live': 'assertive',
        'aria-atomic': 'true',
        style: visuallyHidden,
      }),
    getOverlayProps: () => part('overlay', { id: ids.overlay, 'aria-hidden': 'true' }),
  }
  runtimes.set(api, runtime)
  return api
}
