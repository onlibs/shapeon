/**
 * A board of columns with cards: a card dragged within its column or to another one, a column
 * dragged along the board, with a mouse, a finger or a pen, or moved with the keys from its
 * handle. The board is the app's: the columns in order, each with its cards in order. With lanes,
 * rows across the board such as a team or a person, each column has a part in every lane.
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
import { visibleText } from './safe'
import type { Texts } from './texts'
import { type VirtualListOption, type VirtualListOptions, virtualListOf } from './virtual'

/** A column of the board. */
export interface KanbanColumnData<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  /** At most this many cards, in all its lanes: a full column takes no card from another column. */
  limit?: number | undefined
}

/** A card of the board. */
export interface KanbanCardData<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  /** The value of the column the card is in, when `value` does not place it. */
  column: ItemValue
  /** With `lanes`: the value of the lane the card is in, when `value` does not place it. */
  lane?: ItemValue | undefined
}

/** A lane of the board: a row across the columns, such as a team or a person. */
export type KanbanLaneData<Value extends ItemValue = ItemValue> = ItemData<Value>

/** One column of the board as values: the column, and its cards in order; with lanes, in one lane. */
export interface KanbanColumnValue {
  column: ItemValue
  /** With `lanes`: the lane this part of the column is in. */
  lane?: ItemValue | undefined
  cards: ItemValue[]
}

/** A column as it is shown: the column, and its cards in order. */
export interface KanbanColumnView<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  column: Column
  /** In a lane's `columns`: the lane this part of the column is in. */
  lane?: Lane | undefined
  cards: Card[]
}

/** A lane as it is shown: the lane, and its part of every column, in order. */
export interface KanbanLaneView<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  lane: Lane
  columns: KanbanColumnView<Column, Card, Lane>[]
}

/** Where a card stands: the value of its column, and its place there from 0. */
export interface KanbanPlace {
  column: ItemValue
  /** With `lanes`: the value of its lane; the place is then in that lane's part of the column. */
  lane?: ItemValue | undefined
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

/**
 * Several picked cards moved together (`multiple`): into one part of a column, one after another,
 * in the order of the board (lane after lane, column after column, down each part).
 */
export interface KanbanCardsMove<Card extends KanbanCardData = KanbanCardData> {
  type: 'cards'
  values: Card['value'][]
  items: Card[]
  /** Where each card was, in the order of `items`. */
  from: KanbanPlace[]
  /** Where each card is now, in the order of `items`: one place after another. */
  to: KanbanPlace[]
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
> = KanbanCardMove<Card> | KanbanCardsMove<Card> | KanbanColumnMove<Column>

/** A new card from the form under a column: its name, and where it goes. */
export interface KanbanNewCard<
  Column extends KanbanColumnData = KanbanColumnData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  /** What was typed, without the spaces around it: never empty. */
  text: string
  column: Column['value']
  /** With `lanes`: the lane whose part of the column it goes in. */
  lane?: Lane['value'] | undefined
}

/** What `onValueChange` tells besides the board: the columns with their cards, and the move. */
export interface KanbanChange<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  /** Each column with all its cards, lane after lane. */
  columns: KanbanColumnView<Column, Card>[]
  /** With `lanes`: each lane with its part of every column. Without, empty. */
  lanes: KanbanLaneView<Column, Card, Lane>[]
  /** The move; `null` when a move the app turned down is put back, or the board is set from outside. */
  move: KanbanMove<Column, Card> | null
}

export interface KanbanOptions<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  /** The columns, in any order: `value` puts them in order. */
  columns: readonly Column[]
  /** The cards: each in the column `value` puts it in, or else in its own `column`. */
  cards: readonly Card[]
  /**
   * Rows across the board, in order, such as a team or a person. Each card is in one lane, and
   * each column has a part in every lane. A card whose lane is not here is left out.
   */
  lanes?: readonly Lane[] | undefined
  /** The board: the columns in order, each with its cards in order, as values; with lanes, one entry for each lane's part of each column. */
  value?: KanbanColumnValue[] | undefined
  /** The board at first, when `value` is not set. Default: the columns and cards in their own order. */
  defaultValue?: KanbanColumnValue[] | undefined
  /** No card and no column can be moved. */
  disabled?: boolean | undefined
  /**
   * Whether a card or a column may go to a place; a place it may not go to is passed over. Picked
   * cards moved together go only where each of them may go: it is asked for each card.
   */
  canMove?: ((move: KanbanCardMove<Card> | KanbanColumnMove<Column>) => boolean) | undefined
  /**
   * Called once a move is shown. A promise it gives back that fails puts the card or the column
   * back where it was, and says so; until it settles, the card or the column cannot be moved.
   */
  onMove?: ((move: KanbanMove<Column, Card>) => unknown) | undefined
  /**
   * Gives each column, or each lane's part of it, a form for a new card under its cards, and is
   * called with the name typed there and the place. The app adds the card to `cards`, with that
   * `column` and `lane`: a card that `value` does not place comes last in its column. A promise
   * it gives back keeps the form waiting; one that fails keeps the name in the field, and says
   * so. A column at its `limit` takes no new card.
   */
  onAdd?: ((card: KanbanNewCard<Column, Lane>) => unknown) | undefined
  /** The columns whose cards are hidden, by value. */
  collapsed?: Column['value'][] | undefined
  /** The columns whose cards are hidden at first, when `collapsed` is not set. */
  defaultCollapsed?: Column['value'][] | undefined
  /** The lanes whose cards are hidden, by value. */
  collapsedLanes?: Lane['value'][] | undefined
  /** The lanes whose cards are hidden at first, when `collapsedLanes` is not set. */
  defaultCollapsedLanes?: Lane['value'][] | undefined
  /**
   * For columns of many cards: each column, or each lane's part of it, draws only the cards in
   * view and a few around them. All cards are then one height, measured from the first ones drawn
   * (`itemHeight` until then).
   */
  virtual?: VirtualListOption
  /**
   * Several cards can be picked and moved together: Ctrl or Command and a click picks a card or
   * lets it go, Shift and a click picks the cards between, Shift and Space does it by the keys,
   * Escape lets them all go. A drag that starts on a picked card moves all the picked cards.
   */
  multiple?: boolean | undefined
  /** With `multiple`: the picked cards, by value. */
  selected?: Card['value'][] | undefined
  /** With `multiple`: the picked cards at first, when `selected` is not set. */
  defaultSelected?: Card['value'][] | undefined
}

/** The options of a board, for an adapter to tell them from attributes. */
export const kanbanOptionKeys: Record<keyof KanbanOptions, true> = {
  columns: true,
  cards: true,
  lanes: true,
  value: true,
  defaultValue: true,
  disabled: true,
  canMove: true,
  onMove: true,
  onAdd: true,
  collapsed: true,
  defaultCollapsed: true,
  collapsedLanes: true,
  defaultCollapsedLanes: true,
  virtual: true,
  multiple: true,
  selected: true,
  defaultSelected: true,
}

/**
 * Where a drag stands: for a card, the key of a column's part, in its lane when the board has
 * lanes, and a place in it; for a column, its place.
 */
export interface KanbanSpot {
  cell: string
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
  /** Picked cards moved together: the keys of all of them, the dragged one too, in the order of the board. */
  group?: string[] | undefined
}

/** What a board shows, as the adapter keeps it. */
export interface KanbanState<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  /** A name for the ids of the parts. */
  id: string
  /** The board now: the app's, or the board's own while it is not controlled. */
  value: KanbanColumnValue[] | undefined
  /** The collapsed columns now: the app's, or the board's own. */
  collapsed: ItemValue[] | undefined
  /** The collapsed lanes now: the app's, or the board's own. */
  collapsedLanes: ItemValue[] | undefined
  /** With `multiple`, the picked cards now: the app's, or the board's own. */
  selected?: ItemValue[] | undefined
  drag: KanbanDrag | null
  /**
   * The cards (`card:` and the key) and columns (`column:`) whose move the app has not answered,
   * and the forms (`add:`) whose new card it has not.
   */
  pending: readonly string[]
  /** With `onAdd`: the column, or the lane's part of it, whose form for a new card is open, by its key. */
  adding?: string | null | undefined
  /** What the board last said to screen readers. */
  announcement: string
  options: KanbanOptions<Column, Card, Lane>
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
  setCollapsedLanes(lanes: ItemValue[]): void
  /** Takes the picked cards, by value, in the order of the board. */
  setSelected?(cards: ItemValue[]): void
  setPending(keys: string[]): void
  announce(text: string): void
  /** Opens the form for a new card of a column or a lane's part of it, by its key; `null` closes it. */
  setAdding?(key: string | null): void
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
  /** Where the lanes stood down the board when the drag began. */
  lanes?: DragSlot[] | undefined
  /** Where the cards stood down each column, or each lane's part of it, when the drag began. */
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
  /** The card that Shift and a click picks the cards from: the last one picked or let go. */
  anchor?: string | undefined
  /** The card that Ctrl and a click picked or let go: on a Mac, that click also asks for a menu. */
  toggled?: string | undefined
  /** The element that takes the focus once the board is drawn: a form's field as it opens, its button as it closes. */
  focusId?: string | undefined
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
const listOf = <Item>(items: readonly Item[] | undefined): readonly Item[] =>
  Array.isArray(items) ? items : []

/**
 * The board in full: the columns in order, the lanes (`null` without lanes), and each lane's part
 * of each column, lane after lane. Without lanes, one part for each column.
 */
interface Grid<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  columns: Column[]
  lanes: Lane[] | null
  cells: KanbanColumnView<Column, Card, Lane>[]
}

/**
 * The columns in the order of `value`, then the columns it does not name; the lanes in their own
 * order; in each lane's part of each column, the cards `value` puts there, then the cards it does
 * not place, in their own column and lane. A value that names nothing is left out, and so is a card
 * whose column or lane is not on the board. With no lanes (none given, or an empty list) the board
 * has one part for each column, and a card's `lane` is not looked at.
 */
function kanbanGrid<
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData,
>(
  columns: readonly Column[],
  cards: readonly Card[],
  value: readonly KanbanColumnValue[] | undefined,
  lanes: readonly Lane[] | null | undefined,
): Grid<Column, Card, Lane> {
  const byColumn = new Map<string, Column>()
  for (const column of listOf(columns)) {
    if (isItem(column) && !byColumn.has(keyOf(column))) byColumn.set(keyOf(column), column)
  }
  const laneMap = new Map<string, Lane>()
  for (const lane of listOf(lanes ?? undefined)) {
    if (isItem(lane) && !laneMap.has(keyOf(lane))) laneMap.set(keyOf(lane), lane)
  }
  const byLane = laneMap.size ? laneMap : null
  const byCard = new Map<string, Card>()
  for (const card of listOf(cards)) {
    if (isItem(card) && !byCard.has(keyOf(card))) byCard.set(keyOf(card), card)
  }
  // The key of a lane, `''` without lanes, or `null` for a lane that is not on the board.
  const laneOf = (lane: unknown) =>
    !byLane ? '' : isValue(lane) && byLane.has(String(lane)) ? String(lane) : null
  const order = new Set<string>()
  const placed = new Map<string, Map<string, Card[]>>()
  const partOf = (lane: string, column: string) => {
    const row = placed.get(lane) ?? new Map<string, Card[]>()
    placed.set(lane, row)
    const list = row.get(column) ?? []
    row.set(column, list)
    return list
  }
  const named = new Set<string>()
  for (const entry of listOf(value)) {
    if (!isItem(entry) || !isValue(entry.column)) continue
    const column = String(entry.column)
    if (!byColumn.has(column)) continue
    order.add(column)
    const lane = laneOf(entry.lane)
    const part = JSON.stringify([lane, column])
    if (lane === null || named.has(part)) continue
    named.add(part)
    const list = partOf(lane, column)
    for (const one of listOf(entry.cards)) {
      const card = isValue(one) ? byCard.get(String(one)) : undefined
      if (!card) continue
      list.push(card)
      byCard.delete(String(one))
    }
  }
  for (const key of byColumn.keys()) order.add(key)
  for (const card of byCard.values()) {
    const lane = laneOf(card.lane)
    if (lane !== null && isValue(card.column) && byColumn.has(String(card.column)))
      partOf(lane, String(card.column)).push(card)
  }
  const list = [...order].map((key) => byColumn.get(key) as Column)
  const rows = byLane && [...byLane.values()]
  const cells = (rows ?? [undefined]).flatMap((lane) =>
    list.map((column) => ({
      column,
      ...(lane && { lane }),
      cards: placed.get(lane ? keyOf(lane) : '')?.get(keyOf(column)) ?? [],
    })),
  )
  return { columns: list, lanes: rows, cells }
}

/** Each column with all its cards, lane after lane. */
const merged = <Column extends KanbanColumnData, Card extends KanbanCardData>(
  grid: Grid<Column, Card, KanbanLaneData>,
): KanbanColumnView<Column, Card>[] =>
  grid.columns.map((column, at) => ({
    column,
    cards: grid.cells
      .filter((_, cell) => cell % grid.columns.length === at)
      .flatMap((view) => view.cards),
  }))

/** Each lane with its part of every column. */
const lanesOf = <
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData,
>(
  grid: Grid<Column, Card, Lane>,
): KanbanLaneView<Column, Card, Lane>[] => {
  const width = grid.columns.length
  return (grid.lanes ?? []).map((lane, at) => ({
    lane,
    columns: grid.cells.slice(at * width, at * width + width),
  }))
}

/**
 * The board: the columns in the order of `value`, then the columns it does not name; each with the
 * cards `value` puts there, then the cards it does not place, in their own column. A value that
 * names nothing is left out, and so is a card whose column is not on the board. With `lanes`, each
 * column has its cards lane after lane, and a card whose lane is not on the board is left out too.
 */
export function kanbanBoard<Column extends KanbanColumnData, Card extends KanbanCardData>(
  columns: readonly Column[],
  cards: readonly Card[],
  value: readonly KanbanColumnValue[] | undefined,
  lanes?: readonly KanbanLaneData[] | undefined,
): KanbanColumnView<Column, Card>[] {
  return merged(kanbanGrid(columns, cards, value, lanes))
}

/** The lanes of a board, each with its part of every column; empty without `lanes`. */
export function kanbanLanes<
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData,
>(
  columns: readonly Column[],
  cards: readonly Card[],
  value: readonly KanbanColumnValue[] | undefined,
  lanes: readonly Lane[] | undefined,
): KanbanLaneView<Column, Card, Lane>[] {
  return lanes ? lanesOf(kanbanGrid(columns, cards, value, lanes)) : []
}

/** The board as values, as `onValueChange` gives it: one entry for each column, or each lane's part of it. */
export function kanbanValue(board: readonly KanbanColumnView[]): KanbanColumnValue[] {
  return board.map(({ column, lane, cards }) => ({
    column: column.value,
    ...(lane && { lane: lane.value }),
    cards: cards.map((card) => card.value),
  }))
}

/** The value of a board; with lanes but none of them, the columns alone keep their order. */
const boardValue = (grid: Grid): KanbanColumnValue[] =>
  grid.lanes && !grid.lanes.length
    ? grid.columns.map((column) => ({ column: column.value, cards: [] }))
    : kanbanValue(grid.cells)

/** The board with the card at `index` of column `from` moved to place `at` of column `to`. */
export function kanbanMoveCard<
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  View extends KanbanColumnView<Column, Card> = KanbanColumnView<Column, Card>,
>(board: readonly View[], from: number, index: number, to: number, at: number): View[] {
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

/**
 * The board with the cards of `keys` taken out of their parts and put, in that order, at place
 * `at` of part `to`, counted among the cards that stay there.
 */
const moveGroup = <View extends KanbanColumnView>(
  board: readonly View[],
  keys: readonly string[],
  to: number,
  at: number,
): View[] => {
  const moving = new Set(keys)
  const found = new Map<string, View['cards'][number]>()
  for (const view of board)
    for (const card of view.cards) if (moving.has(keyOf(card))) found.set(keyOf(card), card)
  const target = board[to]
  if (!target) return [...board]
  return board.map((view, cell) => {
    const has = view.cards.some((card) => moving.has(keyOf(card)))
    if (!has && cell !== to) return view
    const rest = view.cards.filter((card) => !moving.has(keyOf(card)))
    if (cell === to)
      rest.splice(
        Math.max(0, Math.min(at, rest.length)),
        0,
        ...keys.flatMap((key) => found.get(key) ?? []),
      )
    return { ...view, cards: rest }
  })
}

/** The board with the column at `from` moved to `to`, in every lane. */
const moveColumns = <G extends Grid>(grid: G, from: number, to: number): G => {
  const width = grid.columns.length
  const cells: G['cells'] = []
  for (let at = 0; width && at < grid.cells.length; at += width)
    cells.push(...dragMove(grid.cells.slice(at, at + width), from, to))
  return { ...grid, columns: dragMove(grid.columns, from, to), cells }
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
const keysOf = (grid: Grid): string =>
  JSON.stringify([
    grid.columns.map(keyOf),
    grid.cells.map(({ lane, cards }) => [lane ? keyOf(lane) : null, cards.map(keyOf)]),
  ])

/** The key of a column's part: the column's, or with a lane, the lane's and the column's. */
const cellKey = (view: KanbanColumnView): string =>
  view.lane === undefined
    ? keyOf(view.column)
    : JSON.stringify([keyOf(view.lane), keyOf(view.column)])

const columnAt = (grid: Grid, key: string) => grid.columns.findIndex((one) => keyOf(one) === key)
const cellAt = (grid: Grid, key: string) => grid.cells.findIndex((view) => cellKey(view) === key)

/** How many cards a column has, in all its lanes. */
const countIn = (grid: Grid, key: string) =>
  grid.cells.reduce((sum, view) => (keyOf(view.column) === key ? sum + view.cards.length : sum), 0)

/** Whether a part of a column stands where a place says. */
const isAt = (view: KanbanColumnView, place: KanbanPlace) =>
  keyOf(view.column) === String(place.column) &&
  (view.lane === undefined || keyOf(view.lane) === String(place.lane))

/** Where a card is in a part of a column, as the app is told. */
const placeOf = (view: KanbanColumnView, index: number): KanbanPlace => ({
  column: view.column.value,
  ...(view.lane && { lane: view.lane.value }),
  index,
})

/** Whether a list of values has the value of an item. */
const named = (list: readonly ItemValue[] | undefined, item: { value: ItemValue }) =>
  listOf(list).some((one) => String(one) === keyOf(item))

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

/** What a lane part needs: the lane it stands for. */
export interface KanbanLaneProps<Lane extends KanbanLaneData = KanbanLaneData> {
  /** The lane it stands for, one of `lanes`. */
  lane: Lane
}

/** What a part of a column in a lane needs: the lane and the column. */
export interface KanbanCellProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  lane: Lane
  column: Column
}

/** What a list of cards needs: its column, and with lanes its lane. */
export interface KanbanCardListProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Lane extends KanbanLaneData = KanbanLaneData,
> {
  column: Column
  /** With lanes, the lane: the list is then that lane's part of the column. */
  lane?: Lane | undefined
}

/** What a part of the form for a new card needs: its column, and with lanes its lane. */
export type KanbanAddProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Lane extends KanbanLaneData = KanbanLaneData,
> = KanbanCardListProps<Column, Lane>

/** The cards of a column, or of a lane's part of it, for an adapter to draw. */
export interface KanbanCardList<Card extends KanbanCardData = KanbanCardData> {
  /** The id of the element the cards are in. */
  id: string
  /** The cards, as they are shown. */
  cards: Card[]
  /**
   * With `virtual`, the place of the card to draw wherever it is, so that it keeps the focus: the
   * one being moved, else the one with the focus.
   */
  keep: number | undefined
}

/** The cards in a list of cards, for a virtual list to measure: each carries `aria-posinset`. */
export const kanbanCardItems = ':scope > [data-shapeon~="kanban-card"][aria-posinset]'

/** The card or the column being dragged; for a card, `items` has the picked cards moved with it. */
export type KanbanDragging<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = { type: 'card'; item: Card; items: Card[] } | { type: 'column'; item: Column }

export interface KanbanApi<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
  Props = Attrs,
> {
  /**
   * The columns with their cards as they are shown: in a drag, with the dragged one where it would
   * go. With lanes, each column has all its cards, lane after lane.
   */
  columns: KanbanColumnView<Column, Card>[]
  /**
   * With `lanes`: each lane with its part of every column, as they are shown. Without, or with no
   * lane, empty: the board is then drawn as columns.
   */
  lanes: KanbanLaneView<Column, Card, Lane>[]
  /** The board now, as values. */
  value: KanbanColumnValue[]
  /** The card or the column being dragged, or `null`. */
  dragging: KanbanDragging<Column, Card> | null
  /** The values of the collapsed columns. */
  collapsed: Column['value'][]
  /** The values of the collapsed lanes. */
  collapsedLanes: Lane['value'][]
  /** With `multiple`: the values of the picked cards on the board, in its order. */
  selected: Card['value'][]
  /** The settings of `virtual`, or `undefined` when every card is drawn. */
  virtual: VirtualListOptions | undefined
  /** The words of the instructions part: how to move a card or a column with the keys. */
  instructions: string
  /** The words of the status part: what the board last said. */
  announcement: string
  /** Whether a column's cards are hidden. */
  isCollapsed(column: Column): boolean
  /** Whether a lane's cards are hidden. */
  isLaneCollapsed(lane: Lane): boolean
  /** With `multiple`: whether a card is picked. */
  isSelected(card: Card): boolean
  /** Whether a column has as many cards as its `limit`, in all its lanes. */
  isFull(column: Column): boolean
  /** The count of a column's cards, with its limit when it has one: "3" or "3 / 5". */
  countOf(column: Column): string
  /** The count of a lane's cards: "3". */
  laneCountOf(lane: Lane): string
  /** Puts the board in an order, from outside. */
  setValue(value: KanbanColumnValue[]): void
  /** Hides or shows a column's cards. */
  setCollapsed(column: Column, collapsed: boolean): void
  /** Hides or shows a lane's cards. */
  setLaneCollapsed(lane: Lane, collapsed: boolean): void
  /** With `multiple`: picks the cards of these values, and lets the others go. */
  setSelected(values: Card['value'][]): void
  /** For the adapter, after the board is drawn: slides things into place and keeps the focus. */
  settle(): void
  /** The cards of a column, or of a lane's part of it, to draw: all of them, or with `virtual` some. */
  cardList(props: KanbanCardListProps<Column, Lane>): KanbanCardList<Card>
  /**
   * With `onAdd`: whether a column, or with lanes a lane's part of it, has a form for a new card
   * now. It has none while its cards are hidden.
   */
  canAdd(props: KanbanAddProps<Column, Lane>): boolean
  /** Whether its form for a new card is open. */
  isAdding(props: KanbanAddProps<Column, Lane>): boolean
  getRootProps(): Props
  getLabelProps(): Props
  getContentProps(): Props
  /** With lanes: the row of the columns, above the lanes. */
  getColumnRowProps(): Props
  getColumnProps(props: KanbanColumnProps<Column>): Props
  getColumnHeaderProps(props: KanbanColumnProps<Column>): Props
  getColumnTitleProps(props: KanbanColumnProps<Column>): Props
  /** How many cards a column has, and its limit: "3" or "3 / 5". */
  getColumnCountProps(props: KanbanColumnProps<Column>): Props
  getColumnHandleProps(props: KanbanColumnProps<Column>): Props
  getColumnToggleProps(props: KanbanColumnProps<Column>): Props
  /** Without lanes: the cards of a column. */
  getColumnContentProps(props: KanbanColumnProps<Column>): Props
  getLaneProps(props: KanbanLaneProps<Lane>): Props
  getLaneHeaderProps(props: KanbanLaneProps<Lane>): Props
  getLaneTitleProps(props: KanbanLaneProps<Lane>): Props
  getLaneCountProps(props: KanbanLaneProps<Lane>): Props
  getLaneToggleProps(props: KanbanLaneProps<Lane>): Props
  /** A lane's parts of the columns. */
  getLaneContentProps(props: KanbanLaneProps<Lane>): Props
  /** A lane's part of a column. */
  getCellProps(props: KanbanCellProps<Column, Lane>): Props
  /** The cards of a lane's part of a column. */
  getCellContentProps(props: KanbanCellProps<Column, Lane>): Props
  getCardProps(props: KanbanCardProps<Card>): Props
  getCardHandleProps(props: KanbanCardProps<Card>): Props
  /** Under the cards of a column, or with lanes of a lane's part of it: the place for a new card. */
  getAddProps(props: KanbanAddProps<Column, Lane>): Props
  /** The button that opens the form; off, and saying why, while the column is full. */
  getAddTriggerProps(props: KanbanAddProps<Column, Lane>): Props
  /** The form: its field and its buttons. Escape closes it. */
  getAddFormProps(props: KanbanAddProps<Column, Lane>): Props
  /** The field of the new card's name: an `<input>`, or a `<textarea>` where Enter adds it too. */
  getAddInputProps(props: KanbanAddProps<Column, Lane>): Props
  getAddSubmitProps(props: KanbanAddProps<Column, Lane>): Props
  getAddCancelProps(props: KanbanAddProps<Column, Lane>): Props
  getInstructionsProps(): Props
  getStatusProps(): Props
  getOverlayProps(): Props
}

const contentPart = '[data-shapeon~="kanban-content"]'
const rootPart = '[data-shapeon~="kanban-root"]'
const columnPart = '[data-shapeon~="kanban-column"]'
const columnContentPart = '[data-shapeon~="kanban-column-content"]'
const columnHandlePart = '[data-shapeon~="kanban-column-handle"]'
const lanePart = '[data-shapeon~="kanban-lane"]'
const cellPart = '[data-shapeon~="kanban-cell"]'
const cellContentPart = '[data-shapeon~="kanban-cell-content"]'
const boxPart = `${columnContentPart}, ${cellContentPart}`
const cardPart = '[data-shapeon~="kanban-card"]'
const cardHandlePart = '[data-shapeon~="kanban-card-handle"]'
const addInputPart = '[data-shapeon~="kanban-add-input"]'
/** The board's own buttons, where Escape lets the picked cards go. */
const ownKeys = [
  cardHandlePart,
  columnHandlePart,
  '[data-shapeon~="kanban-column-toggle"]',
  '[data-shapeon~="kanban-lane-toggle"]',
].join(', ')

/** The parts of a board, in their order on the page: not those of a board inside one. */
const ownParts = (content: Element, selector: string): HTMLElement[] =>
  [...content.querySelectorAll<HTMLElement>(selector)].filter(
    (element) => element.closest(contentPart) === content,
  )

/** The card elements in a box of cards, in their order on the page. */
const cardElements = (box: Element): HTMLElement[] =>
  [...box.querySelectorAll<HTMLElement>(cardPart)].filter((card) => card.closest(boxPart) === box)

/** The elements that hold the cards of each column, in the order of the columns on the page. */
const columnBoxes = (content: Element): (HTMLElement | undefined)[] =>
  ownParts(content, columnPart).map((column) =>
    [...column.querySelectorAll<HTMLElement>(columnContentPart)].find(
      (box) => box.closest(columnPart) === column,
    ),
  )

/**
 * Every column, lane's part of a column and card of a board by key: `column:`, `cell:` or `card:`
 * and its value, from the elements that hold the cards.
 */
function byKey(content: Element, boxes: (HTMLElement | undefined)[]): [string, HTMLElement][] {
  const all: [string, HTMLElement][] = ownParts(content, columnPart).map((column) => [
    `column:${column.getAttribute('data-value') ?? ''}`,
    column,
  ])
  for (const box of boxes) {
    const cell = box?.closest<HTMLElement>(cellPart)
    if (cell)
      all.push([
        `cell:${JSON.stringify([cell.getAttribute('data-lane'), cell.getAttribute('data-column')])}`,
        cell,
      ])
    for (const card of box ? cardElements(box) : [])
      all.push([`card:${card.getAttribute('data-value') ?? ''}`, card])
  }
  return all
}

const isThenable = (one: unknown): one is PromiseLike<unknown> =>
  !!one && typeof (one as { then?: unknown }).then === 'function'

export function connectKanban<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
  Props = Attrs,
>(
  state: KanbanState<Column, Card, Lane>,
  actions: KanbanActions<Column, Card>,
  runtime: KanbanRuntime,
  normalize: Normalize,
): KanbanApi<Column, Card, Lane, Props> {
  runtime.latest = {
    state: state as unknown as KanbanState,
    actions: actions as unknown as KanbanActions,
  }
  type View = KanbanColumnView<Column, Card, Lane>
  type Board = Grid<Column, Card, Lane>
  const part = partsOf<Props>('kanban', normalize)
  const { options, texts, id } = state
  const words = texts.kanban
  const columns = listOf(options.columns)
  const cards = listOf(options.cards)
  const lanes = Array.isArray(options.lanes) ? options.lanes : null
  checkItems('Kanban columns', columns)
  checkItems('Kanban cards', cards)
  if (lanes) checkItems('Kanban lanes', lanes)
  const grid = kanbanGrid(columns, cards, state.value, lanes)
  const board = grid.cells
  const locked = !!options.disabled
  const folded = new Set(listOf(state.collapsed).map(String))
  const foldedLanes = new Set(listOf(state.collapsedLanes).map(String))
  const waiting = new Set(state.pending)
  const multiple = !!options.multiple
  const picked = new Set(multiple ? listOf(state.selected).map(String) : [])
  const virtual = virtualListOf(options.virtual)
  // A list drawn in part scrolls on its own: without a height it would be as tall as all its cards,
  // and the page would scroll past the space where none are drawn.
  const scrolls = virtual && {
    style: { maxBlockSize: 'var(--shapeon-kanban-height, 32rem)', overflowY: 'auto' },
  }
  const ids = {
    label: `${id}-label`,
    content: `${id}-content`,
    instructions: `${id}-instructions`,
    status: `${id}-status`,
    overlay: `${id}-overlay`,
  }
  const columnId = (column: Column, name: string) => `${id}-column-${idPart(keyOf(column))}-${name}`
  const laneId = (lane: Lane, name: string) => `${id}-lane-${idPart(keyOf(lane))}-${name}`
  // `idPart` never gives a `.`: the two keys cannot run into each other.
  const cellId = (lane: Lane, column: Column) =>
    `${id}-cell-${idPart(keyOf(lane))}.${idPart(keyOf(column))}`
  /**
   * The elements that hold the cards, in the order of the board's parts: each column's, or with
   * lanes, each lane's part of each column, found by its id.
   */
  const cardBoxes = (list: Element, of: Board): (HTMLElement | undefined)[] =>
    of.lanes
      ? of.cells.map(
          (view) => document.getElementById(cellId(view.lane as Lane, view.column)) ?? undefined,
        )
      : columnBoxes(list)

  /**
   * Where the cards of a list stand down it. With `virtual` only some are drawn: the others stand
   * where the list's spaces put them, one pitch apart, counted from the first card drawn.
   */
  const cardSlots = (box: Element, count: number): DragSlot[] => {
    const elements = cardElements(box)
    const slots = dragSlots(box, elements, 'vertical')
    const first = slots[0]
    if (!virtual || !first || elements.length >= count) return slots
    const places = new Map<number, DragSlot>()
    elements.forEach((element, at) => {
      const slot = slots[at]
      const place = Number(element.getAttribute('aria-posinset')) - 1
      if (slot && Number.isInteger(place) && place >= 0) places.set(place, slot)
    })
    const sorted = [...places.keys()].sort((a, b) => a - b)
    const start = sorted[0]
    const base = start === undefined ? undefined : places.get(start)
    if (start === undefined || !base) return slots
    // The pitch: from two cards drawn one after the other (the card kept out of its place may be
    // the first, away from the others), else the height of one.
    const pair = sorted.find((place) => places.has(place + 1))
    const one = pair === undefined ? undefined : places.get(pair)
    const two = pair === undefined ? undefined : places.get(pair + 1)
    const pitch = one && two ? two.start - one.start : base.end - base.start
    const height = base.end - base.start
    return Array.from({ length: count }, (_, place) => {
      const top = base.start + (place - start) * pitch
      return places.get(place) ?? { start: top, end: top + height }
    })
  }

  // A drag whose card or column is gone, or has moved meanwhile, is read again from the board.
  const drag = ((): KanbanDrag | null => {
    const now = state.drag
    if (!now) return null
    if (now.type === 'column') {
      const from = columnAt(grid, now.key)
      if (from < 0) return null
      const over = Math.min(Math.max(0, now.over.index), grid.columns.length - 1)
      return { ...now, from: { cell: '', index: from }, over: { cell: '', index: over } }
    }
    const home = board.findIndex(({ cards: list }) => list.some((card) => keyOf(card) === now.key))
    if (home < 0) return null
    const index = board[home]?.cards.findIndex((card) => keyOf(card) === now.key) ?? -1
    const target = cellAt(grid, now.over.cell)
    const at = target < 0 ? home : target
    // Picked cards moved with it: those still on the board, the dragged one among them.
    const all = now.group && new Set(board.flatMap((view) => view.cards.map(keyOf)))
    const group = now.group?.filter((key) => all?.has(key))
    const keys = group && group.length > 1 && group.includes(now.key) ? group : [now.key]
    const room = (board[at]?.cards ?? []).filter((card) => !keys.includes(keyOf(card))).length
    return {
      ...now,
      group: keys.length > 1 ? keys : undefined,
      from: { cell: cellKey(board[home] as View), index },
      over: {
        cell: cellKey(board[at] as View),
        index: Math.min(Math.max(0, now.over.index), room),
      },
    }
  })()

  const shownGrid = ((): Board => {
    if (!drag) return grid
    if (drag.type === 'column') return moveColumns(grid, drag.from.index, drag.over.index)
    if (drag.group)
      return {
        ...grid,
        cells: moveGroup(board, drag.group, cellAt(grid, drag.over.cell), drag.over.index),
      }
    return {
      ...grid,
      cells: kanbanMoveCard(
        board,
        cellAt(grid, drag.from.cell),
        drag.from.index,
        cellAt(grid, drag.over.cell),
        drag.over.index,
      ),
    }
  })()
  const shown = shownGrid.cells
  // The parts the dragged card comes from and would go to.
  const fromView = drag?.type === 'card' ? board[cellAt(grid, drag.from.cell)] : undefined
  const overView = drag?.type === 'card' ? board[cellAt(grid, drag.over.cell)] : undefined
  const dragging = ((): KanbanDragging<Column, Card> | null => {
    if (!drag) return null
    if (drag.type === 'column') {
      const item = grid.columns[drag.from.index]
      return item ? { type: 'column', item } : null
    }
    const item = fromView?.cards[drag.from.index]
    if (!item) return null
    const byValue = new Map(board.flatMap((view) => view.cards.map((card) => [keyOf(card), card])))
    const items = drag.group?.flatMap((key) => byValue.get(key) ?? []) ?? [item]
    return { type: 'card', item, items }
  })()
  /** The keys of the cards being dragged: one, or the picked cards moved together. */
  const draggedKeys = new Set(drag?.type === 'card' ? (drag.group ?? [drag.key]) : [])
  /** Whether a column, as the board has it, has as many cards as its limit, in all its lanes. */
  const full = (list: Board, key: string) => {
    const limit = list.columns.find((column) => keyOf(column) === key)?.limit
    return typeof limit === 'number' && limit >= 0 && countIn(list, key) >= limit
  }

  /** The board as it is when an event comes, which may be after this render. */
  const now = () => {
    const latest = runtime.latest as unknown as {
      state: KanbanState<Column, Card, Lane>
      actions: KanbanActions<Column, Card>
    }
    const { options: given } = latest.state
    const list = kanbanGrid(
      listOf(given.columns),
      listOf(given.cards),
      latest.state.value,
      Array.isArray(given.lanes) ? given.lanes : null,
    )
    return { ...latest, grid: list }
  }
  const content = () => document.getElementById(ids.content)
  const busy = () => (runtime.pending ??= new Set(state.pending))
  /** Whether a part's cards are hidden: its column or its lane is collapsed. */
  const closed = (latest: KanbanState<Column, Card, Lane>, view: View) =>
    named(latest.collapsed, view.column) || (!!view.lane && named(latest.collapsedLanes, view.lane))
  /** Whether a card may be picked up, by the board as it is now: an old handler may come late. */
  const cardMovable = (view: View, card: Card) =>
    !now().state.options.disabled &&
    !card.disabled &&
    !view.column.disabled &&
    !view.lane?.disabled &&
    !busy().has(`card:${keyOf(card)}`)
  const columnMovable = (column: Column) =>
    !now().state.options.disabled && !column.disabled && !busy().has(`column:${keyOf(column)}`)
  const location = (list: readonly View[], key: string) => {
    for (const [at, view] of list.entries()) {
      const index = view.cards.findIndex((card) => keyOf(card) === key)
      if (index >= 0) return { at, index, view, card: view.cards[index] as Card }
    }
    return null
  }
  const cardAllowed = (list: Board, from: number, index: number, to: number, at: number) => {
    if (from === to && index === at) return true
    const source = list.cells[from]
    const target = list.cells[to]
    const card = source?.cards[index]
    if (!source || !target || !card) return false
    if (target.column.disabled || target.lane?.disabled) return false
    // Another lane of its own column does not change the column's count.
    const into = keyOf(target.column)
    if (keyOf(source.column) !== into && full(list, into)) return false
    const canMove = now().state.options.canMove
    return (
      !canMove ||
      canMove({
        type: 'card',
        value: card.value,
        item: card,
        from: placeOf(source, index),
        to: placeOf(target, at),
      })
    )
  }
  const columnAllowed = (list: Board, from: number, to: number) => {
    if (from === to) return true
    const column = list.columns[from]
    if (!column) return false
    const canMove = now().state.options.canMove
    return !canMove || canMove({ type: 'column', value: column.value, item: column, from, to })
  }
  /** The cards of a part that stay in it while the cards of `keys` move. */
  const restOf = (view: View | undefined, keys: readonly string[]) =>
    (view?.cards ?? []).filter((card) => !keys.includes(keyOf(card)))
  /** The cards a drag moves, by the board as it is: the dragged one, or the picked cards still on it. */
  const movingOf = (current: KanbanDrag, list: Board) => {
    const group = current.group?.filter((key) => !!location(list.cells, key))
    return group && group.length > 1 && group.includes(current.key) ? group : [current.key]
  }
  /** Where each card of `keys` is now, in that order. */
  const spotsOf = (list: Board, keys: readonly string[]) =>
    keys.map((key) => location(list.cells, key))
  /** Whether the cards of `keys` already stand at place `at` of part `to`, one after another. */
  const inPlace = (spots: ReturnType<typeof spotsOf>, to: number, at: number) =>
    spots.every((spot, i) => spot?.at === to && spot.index === at + i)
  /**
   * Whether the cards of `keys` may go to place `at` of part `to`, by the board as it is: one card
   * as `cardAllowed` says; picked cards together only where each of them may go, and into a column
   * with room for all of them that come from other columns.
   */
  const ruleFor = (list: Board, keys: readonly string[]) => {
    const spots = spotsOf(list, keys)
    const [one] = spots
    if (keys.length === 1)
      return (to: number, at: number) => !!one && cardAllowed(list, one.at, one.index, to, at)
    return (to: number, at: number) => {
      const target = list.cells[to]
      if (!target || spots.some((spot) => !spot)) return false
      if (inPlace(spots, to, at)) return true
      if (target.column.disabled || target.lane?.disabled) return false
      const into = keyOf(target.column)
      const coming = spots.filter((spot) => spot && keyOf(spot.view.column) !== into).length
      const limit = target.column.limit
      if (coming && typeof limit === 'number' && limit >= 0 && countIn(list, into) + coming > limit)
        return false
      const canMove = now().state.options.canMove
      return (
        !canMove ||
        spots.every(
          (spot, i) =>
            !!spot &&
            ((spot.at === to && spot.index === at + i) ||
              canMove({
                type: 'card',
                value: spot.card.value,
                item: spot.card,
                from: placeOf(spot.view, spot.index),
                to: placeOf(target, at + i),
              })),
        )
      )
    }
  }
  /** Says where the dragged cards are: one card by its name, picked cards by how many. */
  const told = (
    one: typeof words.cardMoved,
    several: typeof words.cardsMoved,
    keys: readonly string[],
    card: Card,
    target: View,
    at: number,
    size: number,
  ) =>
    keys.length > 1
      ? several(keys.length, target.column.label, at, size, target.lane?.label)
      : one(card.label, target.column.label, at, size, target.lane?.label)

  /** The picked cards now, by key; none without `multiple`. */
  const pickedNow = () => {
    const { state: latest } = now()
    return new Set(latest.options.multiple ? listOf(latest.selected).map(String) : [])
  }
  /** Takes the cards of `keys` as the picked ones, in the order of the board; tells how many. */
  const choose = (keys: ReadonlySet<string>) => {
    const { grid: list, actions: act } = now()
    const values = list.cells.flatMap((view) =>
      view.cards.filter((card) => keys.has(keyOf(card))).map((card) => card.value),
    )
    act.setSelected?.(values)
    return values.length
  }
  /** Picks a card or lets it go: Ctrl or Command and a click, or Shift and Space. */
  const toggleCard = (key: string) => {
    const here = location(now().grid.cells, key)
    if (!here) return
    const keys = pickedNow()
    const on = !keys.has(key)
    // A card that may not move, or waits for the app, is not picked; a picked one can be let go.
    if (on && !cardMovable(here.view, here.card)) return
    if (on) keys.add(key)
    else keys.delete(key)
    runtime.anchor = key
    const count = choose(keys)
    say(
      on
        ? words.cardSelected(here.card.label, count)
        : words.cardUnselected(here.card.label, count),
    )
  }
  /**
   * Picks the cards from the one last picked or let go to this one, in their part of a column:
   * Shift and a click. With no such card in the same part, it picks this one.
   */
  const pickRange = (key: string) => {
    const { grid: list } = now()
    const here = location(list.cells, key)
    if (!here) return
    const from = runtime.anchor === undefined ? null : location(list.cells, runtime.anchor)
    const keys = pickedNow()
    if (!from || from.at !== here.at) {
      if (keys.has(key)) runtime.anchor = key
      else toggleCard(key)
      return
    }
    const low = Math.min(from.index, here.index)
    const high = Math.max(from.index, here.index)
    for (const card of here.view.cards.slice(low, high + 1))
      if (cardMovable(here.view, card)) keys.add(keyOf(card))
    say(words.selectedCount(choose(keys)))
  }
  /** Lets all the picked cards go; tells whether there were any. */
  const clearPicked = () => {
    if (!pickedNow().size) return false
    runtime.anchor = undefined
    choose(new Set())
    say(words.selectedCount(0))
    return true
  }
  /**
   * The cards that go with a card picked up: when it is one of the picked cards, all of them that
   * may move, in the order of the board.
   */
  const groupOf = (key: string): string[] | undefined => {
    const keys = pickedNow()
    if (!keys.has(key)) return undefined
    const group = now().grid.cells.flatMap((view) =>
      view.cards
        .filter((card) => keyOf(card) === key || (keys.has(keyOf(card)) && cardMovable(view, card)))
        .map(keyOf),
    )
    return group.length > 1 ? group : undefined
  }
  /** Where a group picked up stands at first: where the dragged card is, among the cards that stay. */
  const gathered = (view: View, index: number, keys: readonly string[]) =>
    restOf({ ...view, cards: view.cards.slice(0, index) }, keys).length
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
    if (list) runtime.before = dragMeasure(byKey(list, cardBoxes(list, now().grid)))
  }
  /** Puts back a move that the app turned down, if nothing moved it since. */
  const putBack = (move: KanbanMove<Column, Card>) => {
    const { grid: list, actions: act } = now()
    if (move.type === 'cards') {
      // Put back while each card is in the part the move put it in, wherever in it.
      const keys = move.items.map(keyOf)
      const spots = spotsOf(list, keys)
      const homes = move.from.map((place) => list.cells.findIndex((view) => isAt(view, place)))
      const there = spots.every((spot, i) => {
        const place = move.to[i]
        return !!spot && !!place && isAt(spot.view, place)
      })
      if (!there || homes.some((home) => home < 0)) return
      const moving = new Set(keys)
      const cells = list.cells.map((view) => ({
        ...view,
        cards: view.cards.filter((card) => !moving.has(keyOf(card))),
      }))
      // Each part takes its cards back from its first place on: each goes where it was.
      const order = keys.map((_, i) => i)
      order.sort((a, b) => (move.from[a]?.index ?? 0) - (move.from[b]?.index ?? 0))
      for (const i of order) {
        const view = cells[homes[i] as number]
        const card = spots[i]?.card
        if (view && card)
          view.cards.splice(Math.min(move.from[i]?.index ?? 0, view.cards.length), 0, card)
      }
      act.commit(boardValue({ ...list, cells }))
      say(words.cardsFailed(keys.length))
      return
    }
    if (move.type === 'column') {
      // A column moved since, or moved by others, stays: its place is all it has.
      const at = columnAt(list, keyOf(move.item))
      if (at !== move.to) return
      const back = moveColumns(list, at, move.from)
      act.commit(boardValue(back))
      say(
        words.columnFailed(move.item.label, columnAt(back, keyOf(move.item)), back.columns.length),
      )
      return
    }
    // A card is put back while it is in the part the move put it in, wherever in it.
    const here = location(list.cells, keyOf(move.item))
    const home = list.cells.findIndex((view) => isAt(view, move.from))
    if (!here || home < 0 || !isAt(here.view, move.to)) return
    const back = {
      ...list,
      cells: kanbanMoveCard(list.cells, here.at, here.index, home, move.from.index),
    }
    act.commit(boardValue(back))
    const placed = location(back.cells, keyOf(move.item))
    if (placed)
      say(
        words.cardFailed(
          move.item.label,
          placed.view.column.label,
          placed.index,
          placed.view.cards.length,
          placed.view.lane?.label,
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
    const keys =
      move.type === 'cards'
        ? move.items.map((item) => `card:${keyOf(item)}`)
        : [`${move.type}:${keyOf(move.item)}`]
    const waiting = busy()
    for (const key of keys) waiting.add(key)
    now().actions.setPending([...waiting])
    const done = () => {
      for (const key of keys) waiting.delete(key)
      now().actions.setPending([...waiting])
    }
    answer.then(done, () => {
      done()
      putBack(move)
    })
  }

  /** Puts the card or the column down where the drag is, or back where it was. */
  const finish = (drop: boolean) => {
    const { state: latest, actions: act, grid: list } = now()
    const current = runtime.drag
    runtime.outside?.()
    runtime.outside = undefined
    if (!current) return
    slideNext()
    setDrag(null)
    const same = runtime.board === keysOf(list)
    const go = drop && same && !latest.options.disabled
    const count = list.columns.length
    if (current.type === 'column') {
      const from = columnAt(list, current.key)
      const column = list.columns[from]
      if (!column) return
      const to = Math.min(Math.max(0, current.over.index), count - 1)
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
          act.commit(boardValue(moveColumns(list, from, to)), move)
          tell(move)
        }
        say(words.columnDropped(column.label, to, count))
      } else say(words.columnCanceled(column.label, from, count))
      return
    }
    const cells = list.cells
    const here = location(cells, current.key)
    if (!here) return
    const keys = movingOf(current, list)
    const to = cellAt(list, current.over.cell)
    const room = restOf(cells[to], keys).length
    const at = Math.min(Math.max(0, current.over.index), room)
    if (go && to >= 0 && ruleFor(list, keys)(to, at)) {
      const target = cells[to] as View
      if (keys.length > 1) {
        const spots = spotsOf(list, keys).flatMap((spot) => spot ?? [])
        if (!inPlace(spots, to, at)) {
          const move: KanbanCardsMove<Card> = {
            type: 'cards',
            values: spots.map((spot) => spot.card.value),
            items: spots.map((spot) => spot.card),
            from: spots.map((spot) => placeOf(spot.view, spot.index)),
            to: spots.map((_, i) => placeOf(target, at + i)),
          }
          act.commit(boardValue({ ...list, cells: moveGroup(cells, keys, to, at) }), move)
          tell(move)
        }
      } else if (to !== here.at || at !== here.index) {
        const move: KanbanCardMove<Card> = {
          type: 'card',
          value: here.card.value,
          item: here.card,
          from: placeOf(here.view, here.index),
          to: placeOf(target, at),
        }
        act.commit(
          boardValue({ ...list, cells: kanbanMoveCard(cells, here.at, here.index, to, at) }),
          move,
        )
        tell(move)
      }
      say(
        told(
          words.cardDropped,
          words.cardsDropped,
          keys,
          here.card,
          target,
          at,
          room + keys.length,
        ),
      )
    } else if (keys.length > 1) say(words.cardsCanceled(keys.length))
    else
      say(
        words.cardCanceled(
          here.card.label,
          here.view.column.label,
          here.index,
          here.view.cards.length,
          here.view.lane?.label,
        ),
      )
  }

  /** Where the dragged card or column would go for the pointer now, and the board drawn that way. */
  const aim = () => {
    const list = content()
    const current = runtime.drag
    const point = runtime.point
    if (!list || !current || !point || !runtime.columns) return
    const { state: latest, grid: now_ } = now()
    const rtl = dragRtl(list)
    const along = dragOffset(list, point, 'horizontal', rtl)
    if (current.type === 'column') {
      const from = columnAt(now_, current.key)
      const to = dragTarget(runtime.columns, from, along - (runtime.grab ?? 0))
      if (from < 0 || to === current.over.index || !columnAllowed(now_, from, to)) return
      slideNext()
      setDrag({ ...current, over: { cell: '', index: to } })
      const column = now_.columns[from]
      if (column) say(words.columnMoved(column.label, to, now_.columns.length))
      return
    }
    const cells = now_.cells
    const here = location(cells, current.key)
    if (!here) return
    const keys = movingOf(current, now_)
    // The column under the pointer, and with lanes, the lane: the part of the column in it.
    const lane = now_.lanes
      ? kanbanColumnAt(runtime.lanes ?? [], dragOffset(list, point, 'vertical'))
      : 0
    const to = lane * now_.columns.length + kanbanColumnAt(runtime.columns, along)
    const target = cells[to]
    if (!target) return
    const box = cardBoxes(list, now_)[to]
    const room = restOf(target, keys).length
    const slots = runtime.cards?.[to] ?? []
    const start = box ? dragOffset(box, point, 'vertical') - (runtime.grab ?? 0) : 0
    // A collapsed column or lane shows no cards: a card goes to its end. Picked cards moved together
    // go among the cards that stay, as they stood when the drag began.
    const at =
      !box || box.hidden || closed(latest, target)
        ? room
        : keys.length > 1
          ? dragTarget(
              slots.filter((_, i) => {
                const card = target.cards[i]
                return !card || !keys.includes(keyOf(card))
              }),
              null,
              start,
            )
          : dragTarget(slots, to === here.at ? here.index : null, start)
    const key = cellKey(target)
    if (key === current.over.cell && at === current.over.index) return
    if (!ruleFor(now_, keys)(to, at)) return
    slideNext()
    setDrag({ ...current, over: { cell: key, index: at } })
    say(told(words.cardMoved, words.cardsMoved, keys, here.card, target, at, room + keys.length))
  }

  const begin = (type: 'card' | 'column', key: string, element: HTMLElement, point: DragPoint) => {
    const list = content()
    // Without its overlay part on the page, the copy goes to the end of the page.
    const host = document.getElementById(ids.overlay) ?? document.body
    if (!list || !host) return
    const { grid: now_ } = now()
    const rtl = dragRtl(list)
    const laned = !!now_.lanes
    let from: KanbanSpot
    let over: KanbanSpot
    let group: string[] | undefined
    runtime.columns = dragSlots(list, ownParts(list, columnPart), 'horizontal', rtl)
    if (type === 'column') {
      const index = columnAt(now_, key)
      const column = now_.columns[index]
      if (!column || !columnMovable(column)) return
      from = { cell: '', index }
      over = from
      runtime.grab =
        dragOffset(list, point, 'horizontal', rtl) - (runtime.columns[index]?.start ?? 0)
      say(words.columnPicked(column.label, index, now_.columns.length))
    } else {
      const here = location(now_.cells, key)
      if (!here || !cardMovable(here.view, here.card)) return
      from = { cell: cellKey(here.view), index: here.index }
      group = groupOf(key)
      const keys = group ?? [key]
      over = group ? { cell: from.cell, index: gathered(here.view, here.index, keys) } : from
      runtime.lanes = laned ? dragSlots(list, ownParts(list, lanePart), 'vertical') : undefined
      const boxes = cardBoxes(list, now_)
      runtime.cards = boxes.map((box, at) =>
        box ? cardSlots(box, now_.cells[at]?.cards.length ?? 0) : [],
      )
      const box = boxes[here.at]
      runtime.grab = box
        ? dragOffset(box, point, 'vertical') - (runtime.cards[here.at]?.[here.index]?.start ?? 0)
        : 0
      say(
        told(
          words.cardPicked,
          words.cardsPicked,
          keys,
          here.card,
          here.view,
          over.index,
          restOf(here.view, keys).length + keys.length,
        ),
      )
    }
    runtime.point = point
    runtime.copy = dragCopy(element, host, point, group?.length)
    runtime.board = keysOf(now_)
    // Picked cards gather where the dragged one is: they slide there.
    if (group) slideNext()
    setDrag({ type, key, from, over, mode: 'pointer', group })
    const across = dragScrollBox(list, 'horizontal')
    // At an edge the board, or the column under the pointer, scrolls on its own; the target follows.
    // With lanes, the parts of the columns do not scroll: the page does.
    const tick = () => {
      const at = runtime.point
      if (at) {
        let moved = dragScrollEdge(across, at, 'horizontal')
        const over = runtime.drag
        if (over?.type === 'card') {
          const { grid: latest } = now()
          const box = cardBoxes(list, latest)[cellAt(latest, over.over.cell)]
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
    const { grid: now_ } = now()
    let from: KanbanSpot
    let over: KanbanSpot
    let group: string[] | undefined
    if (type === 'column') {
      const index = columnAt(now_, key)
      const column = now_.columns[index]
      if (!column || !columnMovable(column)) return false
      from = { cell: '', index }
      over = from
      say(words.columnPicked(column.label, index, now_.columns.length))
    } else {
      const here = location(now_.cells, key)
      if (!here || !cardMovable(here.view, here.card)) return false
      from = { cell: cellKey(here.view), index: here.index }
      group = groupOf(key)
      const keys = group ?? [key]
      over = group ? { cell: from.cell, index: gathered(here.view, here.index, keys) } : from
      say(
        told(
          words.cardPicked,
          words.cardsPicked,
          keys,
          here.card,
          here.view,
          over.index,
          restOf(here.view, keys).length + keys.length,
        ),
      )
    }
    runtime.board = keysOf(now_)
    runtime.focus = `${type}:${key}`
    // Picked cards gather where the dragged one is: they slide there.
    if (group) slideNext()
    setDrag({ type, key, from, over, mode: 'keyboard', group })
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

  /**
   * The place a key takes the moved cards to in a part of a column of `count` places, from `over`,
   * passing over the places they may not go.
   */
  const stepDown = (count: number, over: number, key: string, allowed: (at: number) => boolean) => {
    const target = dragStep(over, count, key, 'vertical')
    if (target === null) return null
    if (key === 'Home' || key === 'End') {
      // From the far end back toward where it is: the first place it may go.
      const toward = Math.sign(over - target)
      for (let at = target; at !== over; at += toward) if (allowed(at)) return at
      return over
    }
    const toward = Math.sign(target - over)
    if (!toward) return over
    for (let at = target; at >= 0 && at < count; at += toward) if (allowed(at)) return at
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
      // With `multiple`, Shift and Space picks the card or lets it go.
      if (type === 'card' && event.key === ' ' && event.shiftKey && now().state.options.multiple) {
        event.preventDefault()
        toggleCard(key)
        return null
      }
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
    const { state: latest, grid: list } = now()
    const cells = list.cells
    const here = location(cells, key)
    const over = cellAt(list, current.over.cell)
    if (!here || over < 0) return
    const keys = movingOf(current, list)
    const allowed = ruleFor(list, keys)
    // How many cards of a part stay there: the moved ones may go to one more place.
    const room = (cell: number) => restOf(cells[cell], keys).length
    const width = list.columns.length
    const box = content()
    const rtl = !!box && dragRtl(box)
    let to = over
    const down = stepDown(room(over) + 1, current.over.index, event.key, (at) => allowed(over, at))
    let at = down ?? current.over.index
    if (down !== null) {
      event.preventDefault()
      // With lanes, up past the first place and down past the last go on to the next lane.
      const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
      if (list.lanes && step && at === current.over.index) {
        for (
          let lane = Math.floor(over / width) + step;
          lane >= 0 && lane < list.lanes.length;
          lane += step
        ) {
          const cell = lane * width + (over % width)
          // Coming up, it goes to the end of the lane above; coming down, to the top of the one below.
          const place = step < 0 || closed(latest, cells[cell] as View) ? room(cell) : 0
          if (allowed(cell, place)) {
            to = cell
            at = place
            break
          }
        }
      }
    } else {
      const side = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
      if (!side) return
      event.preventDefault()
      const step = rtl ? -side : side
      const lane = Math.floor(over / width)
      for (let column = (over % width) + step; column >= 0 && column < width; column += step) {
        const cell = lane * width + column
        const place = closed(latest, cells[cell] as View)
          ? room(cell)
          : Math.min(current.over.index, room(cell))
        if (allowed(cell, place)) {
          to = cell
          at = place
          break
        }
      }
      if (to === over) return
    }
    const target = cells[to] as View
    if (cellKey(target) === current.over.cell && at === current.over.index) return
    slideNext()
    setDrag({ ...current, over: { cell: cellKey(target), index: at } })
    say(
      told(words.cardMoved, words.cardsMoved, keys, here.card, target, at, room(to) + keys.length),
    )
  }

  const onColumnKey = (key: string, event: KeyboardEvent) => {
    const current = keyHandled(event, 'column', key)
    if (!current) return
    const { grid: list } = now()
    const count = list.columns.length
    const from = columnAt(list, key)
    const box = content()
    const over = current.over.index
    const target = dragStep(over, count, event.key, 'horizontal', !!box && dragRtl(box))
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
      for (let at = target; toward && at >= 0 && at < count; at += toward)
        if (columnAllowed(list, from, at)) {
          to = at
          break
        }
    }
    if (to === over) return
    slideNext()
    setDrag({ ...current, over: { cell: '', index: to } })
    const column = list.columns[from]
    if (column) say(words.columnMoved(column.label, to, count))
  }

  /** Hides or shows the cards of a column (`lane` false) or of a lane, by the board as it is now. */
  const toggle = (item: Column | Lane, hide: boolean, lane: boolean) => {
    const { state: latest, actions: act, grid: list } = now()
    const keys = new Set(listOf(lane ? latest.collapsedLanes : latest.collapsed).map(String))
    if (hide) keys.add(keyOf(item))
    else keys.delete(keyOf(item))
    const values = (all: readonly { value: ItemValue }[]) =>
      all.filter((one) => keys.has(keyOf(one))).map((one) => one.value)
    if (lane) act.setCollapsedLanes(values(list.lanes ?? []))
    else act.setCollapsed(values(list.columns))
    // The form under the cards it hides closes with them.
    const open = hide && list.cells.find((view) => cellKey(view) === latest.adding)
    const of = open && (lane ? open.lane : open.column)
    if (of && keyOf(of) === keyOf(item)) act.setAdding?.(null)
  }

  const isFull = (column: Column) => full(grid, keyOf(column))

  // The form for a new card: under a column, or with lanes under a lane's part of it.
  const addKey = (column: Column, lane: Lane | undefined) =>
    lane ? JSON.stringify([keyOf(lane), keyOf(column)]) : keyOf(column)
  const addId = (column: Column, lane: Lane | undefined, name: string) =>
    lane ? `${cellId(lane, column)}-add-${name}` : columnId(column, `add-${name}`)
  /** The part of the board a form is for; none for a column without its lane on a board with lanes. */
  const addView = (list: Board, column: Column, lane: Lane | undefined) =>
    list.cells.find((view) => cellKey(view) === addKey(column, lane))
  /** Whether a part has a form now: with `onAdd`, while its cards are shown. */
  const addable = (latest: KanbanState<Column, Card, Lane>, view: View | undefined) =>
    !!latest.options.onAdd && !!view && !closed(latest, view)
  /** Whether a part takes no new card at all: the board, its column or its lane is off. */
  const addOff = (latest: KanbanState<Column, Card, Lane>, view: View) =>
    !!latest.options.disabled || !!view.column.disabled || !!view.lane?.disabled
  const isAdding = (column: Column, lane: Lane | undefined) =>
    addable(state, addView(grid, column, lane)) && state.adding === addKey(column, lane)
  const openAdd = (column: Column, lane: Lane | undefined) => {
    const { state: latest, actions: act, grid: list } = now()
    const view = addView(list, column, lane)
    if (!view || !addable(latest, view) || addOff(latest, view)) return
    if (full(list, keyOf(view.column))) {
      say(words.columnFull(view.column.label))
      return
    }
    const field = addId(column, lane, 'input')
    if (latest.adding === addKey(column, lane)) {
      document.getElementById(field)?.focus()
      return
    }
    runtime.focusId = field
    act.setAdding?.(addKey(column, lane))
  }
  const closeAdd = (column: Column, lane: Lane | undefined) => {
    const { state: latest, actions: act } = now()
    if (latest.adding !== addKey(column, lane)) return
    runtime.focusId = addId(column, lane, 'trigger')
    act.setAdding?.(null)
  }
  /** Gives the app the name typed in a form, checked against the board as it is now. */
  const submitAdd = (
    column: Column,
    lane: Lane | undefined,
    field: HTMLInputElement | HTMLTextAreaElement | null,
  ) => {
    const { state: latest, grid: list } = now()
    const onAdd = latest.options.onAdd
    const view = addView(list, column, lane)
    const key = `add:${addKey(column, lane)}`
    // One card at a time: a second press while the app has not answered is not a second card.
    if (!onAdd || !view || !addable(latest, view) || addOff(latest, view) || busy().has(key)) return
    // Spaces, or marks that are not drawn, are no name: nothing is sent, the field keeps the focus.
    const text = (field?.value ?? '').trim()
    if (!visibleText(text)) {
      field?.focus()
      return
    }
    if (full(list, keyOf(view.column))) {
      say(words.columnFull(view.column.label))
      return
    }
    const added = () => {
      // Emptied for the next card, unless it has other words by now.
      if (field && field.value.trim() === text) field.value = ''
      say(words.cardAdded(text, view.column.label, view.lane?.label))
    }
    // The name is said to stay only while its field is on the page: the form may have closed.
    const failed = () =>
      say(words.cardNotAdded(view.column.label, view.lane?.label, !!field?.isConnected))
    let answer: unknown
    try {
      answer = onAdd({
        text,
        column: view.column.value,
        ...(view.lane && { lane: view.lane.value }),
      })
    } catch (error) {
      failed()
      throw error
    }
    if (!isThenable(answer)) {
      added()
      return
    }
    const waiting = busy()
    waiting.add(key)
    now().actions.setPending([...waiting])
    const done = () => {
      waiting.delete(key)
      now().actions.setPending([...waiting])
    }
    answer.then(
      () => {
        done()
        added()
      },
      () => {
        done()
        failed()
      },
    )
  }

  /** The card of this board that has the focus, by its key. */
  const focusedCard = () => {
    if (typeof document === 'undefined') return undefined
    const card = document.activeElement?.closest?.(cardPart)
    return card?.closest(rootPart)?.id === id
      ? (card.getAttribute('data-value') ?? undefined)
      : undefined
  }
  /** With `virtual`, the place in a list of the card to draw wherever it is. */
  const keepIn = (list: readonly Card[]) => {
    if (!virtual) return undefined
    const moved = runtime.focus?.startsWith('card:') ? runtime.focus.slice(5) : undefined
    const key = drag?.type === 'card' ? drag.key : (moved ?? focusedCard())
    const index = key === undefined ? -1 : list.findIndex((card) => keyOf(card) === key)
    return index < 0 ? undefined : index
  }

  const api: KanbanApi<Column, Card, Lane, Props> = {
    columns: merged(shownGrid),
    lanes: lanesOf(shownGrid),
    value: boardValue(grid),
    dragging,
    collapsed: grid.columns.filter((column) => folded.has(keyOf(column))).map((one) => one.value),
    collapsedLanes: (grid.lanes ?? [])
      .filter((lane) => foldedLanes.has(keyOf(lane)))
      .map((one) => one.value),
    selected: grid.cells.flatMap((view) =>
      view.cards.filter((card) => picked.has(keyOf(card))).map((card) => card.value),
    ),
    virtual,
    instructions: `${grid.lanes?.length ? words.laneInstructions : words.instructions}${
      multiple ? ` ${words.multipleInstructions}` : ''
    }`,
    announcement: state.announcement,
    isCollapsed: (column) => folded.has(keyOf(column)),
    isLaneCollapsed: (lane) => foldedLanes.has(keyOf(lane)),
    isSelected: (card) => picked.has(keyOf(card)),
    isFull,
    countOf(column) {
      const count = countIn(grid, keyOf(column))
      const limit = column.limit
      return typeof limit === 'number' && limit >= 0 ? `${count} / ${limit}` : String(count)
    },
    laneCountOf: (lane) =>
      String(
        board.reduce(
          (sum, view) =>
            view.lane && keyOf(view.lane) === keyOf(lane) ? sum + view.cards.length : sum,
          0,
        ),
      ),
    setValue(value) {
      now().actions.commit(value)
    },
    setCollapsed: (column, hide) => toggle(column, hide, false),
    setLaneCollapsed: (lane, hide) => toggle(lane, hide, true),
    setSelected(values) {
      choose(new Set(listOf(values).filter(isValue).map(String)))
    },
    cardList: ({ column, lane }) => {
      const key = keyOf(column)
      const list = lane
        ? (shown.find(
            (view) => keyOf(view.column) === key && !!view.lane && keyOf(view.lane) === keyOf(lane),
          )?.cards ?? [])
        : (api.columns.find((view) => keyOf(view.column) === key)?.cards ?? [])
      return {
        id: lane ? cellId(lane, column) : columnId(column, 'content'),
        cards: list,
        keep: keepIn(list),
      }
    },
    canAdd: ({ column, lane }) => addable(state, addView(grid, column, lane)),
    isAdding: ({ column, lane }) => isAdding(column, lane),
    settle() {
      // A form that opened gives its field the focus; one that closed, its button.
      const focusId = runtime.focusId
      runtime.focusId = undefined
      if (focusId !== undefined) document.getElementById(focusId)?.focus()
      const current = runtime.drag
      const { grid: latest } = now()
      // The places the drag was measured on are gone: it is called off, and things slide and the
      // copy lands once the board is drawn again without it.
      if (current && runtime.board && runtime.board !== keysOf(latest)) {
        if (current.mode === 'pointer') {
          runtime.stop?.()
          endPointer(false)
        } else finish(false)
        return
      }
      const list = content()
      if (!list) return
      const parts = byKey(list, cardBoxes(list, latest))
      /** Moved by the keys, it stays in view and keeps the focus, if moving it lost the focus. */
      const keepFocus = () => {
        const focus = runtime.focus
        if (focus === undefined) return
        const element = parts.find(([key]) => key === focus)?.[1]
        const handle = [
          ...(element?.querySelectorAll<HTMLElement>(
            focus.startsWith('card:') ? cardHandlePart : columnHandlePart,
          ) ?? []),
        ].find((one) => one.closest(focus.startsWith('card:') ? cardPart : columnPart) === element)
        const active = document.activeElement
        const lost = !active || active === document.body || list.contains(active)
        if (handle && lost && active !== handle) handle.focus({ preventScroll: true })
        element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
        if (!runtime.drag) runtime.focus = undefined
      }
      // Scrolled to before it slides: a slide shows it where it was, and the scroll would stop there.
      if (runtime.before) {
        dragSlide(runtime.before, parts, keepFocus)
        runtime.before = undefined
      } else keepFocus()
      const landing = runtime.landing
      if (landing && !runtime.drag) {
        runtime.landing = undefined
        landing.copy.land(parts.find(([key]) => key === landing.key)?.[1] ?? null)
      }
    },
    getRootProps: () =>
      part('root', {
        id,
        'data-dragging': drag ? drag.mode : undefined,
        'data-disabled': flag(locked),
        ...(multiple && {
          onKeyDown(event: KeyboardEvent) {
            // Escape lets the picked cards go, unless a drag or the app's own handler took it. Only
            // on the board's own parts: in a field of the app inside a card it is the field's.
            if (event.key !== 'Escape' || event.defaultPrevented || runtime.drag) return
            const target = event.target as Element | null
            if (target !== event.currentTarget && !target?.matches?.(ownKeys)) return
            if (clearPicked()) event.preventDefault()
          },
        }),
      }),
    getLabelProps: () => part('label', { id: ids.label }),
    getContentProps: () =>
      part('content', {
        id: ids.content,
        'aria-labelledby': state.labelled ? ids.label : undefined,
        // The parts of the columns are drawn in lanes: there is at least one.
        'data-lanes': flag(!!grid.lanes?.length),
      }),
    getColumnRowProps: () => part('column-row', {}),
    getColumnProps: ({ column }) => {
      const key = keyOf(column)
      return part('column', {
        role: 'group',
        'aria-labelledby': columnId(column, 'title'),
        'data-value': key,
        'data-dragging': drag?.type === 'column' && drag.key === key ? drag.mode : undefined,
        // A card dragged from another column would go here.
        'data-over': flag(
          !!overView &&
            keyOf(overView.column) === key &&
            !!fromView &&
            keyOf(fromView.column) !== key,
        ),
        'data-collapsed': flag(folded.has(key)),
        'data-full': flag(isFull(column)),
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
      part('column-count', { 'data-full': flag(isFull(column)) }),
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
        // With lanes, the column's cards are in a part of it in every lane.
        'aria-controls': grid.lanes
          ? grid.lanes.map((lane) => cellId(lane, column)).join(' ') || undefined
          : columnId(column, 'content'),
        onClick(event: MouseEvent) {
          if (!event.defaultPrevented) toggle(column, !hidden, false)
        },
      })
    },
    getColumnContentProps: ({ column }) =>
      part('column-content', {
        id: columnId(column, 'content'),
        'aria-labelledby': columnId(column, 'title'),
        hidden: folded.has(keyOf(column)),
        'data-virtual': flag(!!virtual),
        ...scrolls,
      }),
    getLaneProps: ({ lane }) => {
      const key = keyOf(lane)
      return part('lane', {
        role: 'group',
        'aria-labelledby': laneId(lane, 'title'),
        'data-value': key,
        // A card dragged from another lane would go here.
        'data-over': flag(
          !!overView?.lane &&
            keyOf(overView.lane) === key &&
            !!fromView?.lane &&
            keyOf(fromView.lane) !== key,
        ),
        'data-collapsed': flag(foldedLanes.has(key)),
        'data-disabled': flag(locked || !!lane.disabled),
      })
    },
    getLaneHeaderProps: () => part('lane-header', {}),
    getLaneTitleProps: ({ lane }) => part('lane-title', { id: laneId(lane, 'title') }),
    getLaneCountProps: () => part('lane-count', {}),
    getLaneToggleProps: ({ lane }) => {
      const hidden = foldedLanes.has(keyOf(lane))
      return part('lane-toggle', {
        type: 'button',
        'aria-label': words.laneCards(lane.label),
        'aria-expanded': hidden ? 'false' : 'true',
        'aria-controls': laneId(lane, 'content'),
        onClick(event: MouseEvent) {
          if (!event.defaultPrevented) toggle(lane, !hidden, true)
        },
      })
    },
    getLaneContentProps: ({ lane }) =>
      part('lane-content', { id: laneId(lane, 'content'), hidden: foldedLanes.has(keyOf(lane)) }),
    getCellProps: ({ lane, column }) => {
      const key = JSON.stringify([keyOf(lane), keyOf(column)])
      return part('cell', {
        'data-column': keyOf(column),
        'data-lane': keyOf(lane),
        // Its column is being dragged: the part goes along with it.
        'data-dragging':
          drag?.type === 'column' && drag.key === keyOf(column) ? drag.mode : undefined,
        // A card dragged from another part would go here.
        'data-over': flag(
          drag?.type === 'card' && drag.over.cell === key && drag.from.cell !== key,
        ),
        'data-collapsed': flag(folded.has(keyOf(column))),
        'data-full': flag(isFull(column)),
        'data-disabled': flag(locked || !!column.disabled || !!lane.disabled),
      })
    },
    getCellContentProps: ({ lane, column }) =>
      part('cell-content', {
        id: cellId(lane, column),
        'aria-labelledby': `${columnId(column, 'title')} ${laneId(lane, 'title')}`,
        hidden: folded.has(keyOf(column)),
        'data-virtual': flag(!!virtual),
        ...scrolls,
      }),
    getCardProps: ({ card }) => {
      const key = keyOf(card)
      const view = shown.find((one) => one.cards.some((other) => keyOf(other) === key))
      const off = locked || !!card.disabled || !!view?.column.disabled || !!view?.lane?.disabled
      // Drawn in part, a list says where each card is and how many there are.
      const index = virtual && view ? view.cards.findIndex((other) => keyOf(other) === key) : -1
      return part('card', {
        ...(view &&
          index >= 0 && { 'aria-posinset': index + 1, 'aria-setsize': view.cards.length }),
        'data-value': key,
        // How it is moved: under a copy that follows the pointer, or itself by the keys; picked
        // cards moved with it, the same way.
        'data-dragging': drag && draggedKeys.has(key) ? drag.mode : undefined,
        'data-selected': flag(picked.has(key)),
        'data-disabled': flag(off),
        'data-pending': flag(waiting.has(`card:${key}`)),
        ...(multiple && {
          onContextMenu(event: MouseEvent) {
            // On a Mac, Ctrl and a click also asks for the menu: the card was picked instead.
            if (runtime.toggled !== key) return
            runtime.toggled = undefined
            event.preventDefault()
          },
        }),
        onPointerDown(event: PointerEvent) {
          runtime.toggled = undefined
          // The app's own handler called it off.
          if (off || event.defaultPrevented || event.button !== 0 || runtime.drag) return
          const element = event.currentTarget as HTMLElement
          // A press on a card of a board inside this card is that card's own.
          if ((event.target as Element | null)?.closest?.(cardPart) !== element) return
          if (!dragStartsFrom(event.target, element, cardHandlePart)) return
          // With `multiple`, Ctrl or Command and a click picks the card or lets it go; Shift and a
          // click picks the cards between. Neither starts a drag.
          if (now().state.options.multiple && (event.metaKey || event.ctrlKey || event.shiftKey)) {
            event.preventDefault()
            if (event.shiftKey) pickRange(key)
            else {
              toggleCard(key)
              if (event.ctrlKey && !event.metaKey) runtime.toggled = key
            }
            return
          }
          follow('card', key, event, element, cardHandlePart)
        },
      })
    },
    getCardHandleProps: ({ card }) => {
      const key = keyOf(card)
      const view = shown.find((one) => one.cards.some((other) => keyOf(other) === key))
      const off = locked || !!card.disabled || !!view?.column.disabled || !!view?.lane?.disabled
      return part('card-handle', {
        type: 'button',
        'aria-label': words.cardHandle(card.label, picked.has(key)),
        'aria-describedby': ids.instructions,
        disabled: off,
        'data-disabled': flag(off),
        style: { touchAction: 'none' },
        onKeyDown(event: KeyboardEvent) {
          if (!off && !event.defaultPrevented) onCardKey(key, event)
        },
      })
    },
    getAddProps: ({ column, lane }) =>
      part('add', {
        hidden: !addable(state, addView(grid, column, lane)),
        'data-open': flag(isAdding(column, lane)),
      }),
    getAddTriggerProps: ({ column, lane }) => {
      const view = addView(grid, column, lane)
      const off = !view || addOff(state, view)
      const filled = !!view && isFull(view.column)
      const open = isAdding(column, lane)
      return part('add-trigger', {
        type: 'button',
        id: addId(column, lane, 'trigger'),
        'aria-label': words.addCardTo(
          (view?.column ?? column).label,
          (view?.lane ?? lane)?.label,
          filled,
        ),
        'aria-expanded': open ? 'true' : 'false',
        'aria-controls': open ? addId(column, lane, 'form') : undefined,
        // A full column says why it takes no card: the button keeps the focus, and does nothing.
        'aria-disabled': filled && !off ? 'true' : undefined,
        disabled: off,
        'data-disabled': flag(off || filled),
        onClick(event: MouseEvent) {
          if (!event.defaultPrevented) openAdd(column, lane)
        },
      })
    },
    getAddFormProps: ({ column, lane }) =>
      part('add-form', {
        id: addId(column, lane, 'form'),
        'data-pending': flag(waiting.has(`add:${addKey(column, lane)}`)),
        onSubmit(event: Event) {
          // The page goes nowhere, whatever the app's own handler did.
          const stopped = event.defaultPrevented
          event.preventDefault()
          if (stopped) return
          const form = event.currentTarget as HTMLFormElement
          const field = [
            ...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(addInputPart),
          ].find((one) => one.form === form)
          submitAdd(column, lane, field ?? null)
        },
        onKeyDown(event: KeyboardEvent & { nativeEvent?: { isComposing?: boolean } }) {
          // Escape that ends the typing of a word is the input method's: Safari's has code 229.
          if (event.key !== 'Escape' || event.defaultPrevented) return
          if ((event.nativeEvent ?? event).isComposing || event.keyCode === 229) return
          event.preventDefault()
          event.stopPropagation()
          closeAdd(column, lane)
        },
      }),
    getAddInputProps: ({ column, lane }) => {
      const view = addView(grid, column, lane)
      return part('add-input', {
        id: addId(column, lane, 'input'),
        'aria-label': words.newCard((view?.column ?? column).label, (view?.lane ?? lane)?.label),
        autoComplete: 'off',
        // Waiting for the app, the name stays as it was sent; the field keeps the focus.
        readOnly: waiting.has(`add:${addKey(column, lane)}`),
        onKeyDown(event: KeyboardEvent & { nativeEvent?: { isComposing?: boolean } }) {
          // In a text area Enter adds the card too, as it does in a field; Shift and Enter is a new line.
          const field = event.currentTarget as HTMLTextAreaElement
          if (event.key !== 'Enter' || event.shiftKey || event.defaultPrevented) return
          // Safari ends the typing of a word with an Enter that is not composing, but has 229.
          if (field.tagName !== 'TEXTAREA' || (event.nativeEvent ?? event).isComposing) return
          if (event.keyCode === 229) return
          event.preventDefault()
          field.form?.requestSubmit()
        },
      })
    },
    getAddSubmitProps: ({ column, lane }) =>
      part('add-submit', {
        type: 'submit',
        'aria-disabled': waiting.has(`add:${addKey(column, lane)}`) ? 'true' : undefined,
      }),
    getAddCancelProps: ({ column, lane }) =>
      part('add-cancel', {
        type: 'button',
        onClick(event: MouseEvent) {
          if (!event.defaultPrevented) closeAdd(column, lane)
        },
      }),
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
