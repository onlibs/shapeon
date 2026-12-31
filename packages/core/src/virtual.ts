/**
 * Long lists drawn in part: only the rows in view, a few around them, and one that must stay
 * (the row that has the focus), with empty space for the rest. Rows have one height. Shared by
 * DataTable, and made to serve long lists of choices too.
 */

export interface VirtualOptions {
  /** How many rows there are. */
  count: number
  /** The height of one row, in pixels. */
  size: number
  /** The height of the box the rows scroll in, in pixels; 0 before it is measured. */
  viewport: number
  /** How far the rows are scrolled, in pixels. */
  offset: number
  /** Rows drawn above and below those in view. Default 6. */
  overscan?: number | undefined
  /** A row drawn wherever it is: the one with the focus, so that the focus stays. */
  keep?: number | undefined
}

/** A row to draw, by its place, or empty space of a height in pixels from the place `at`. */
export type VirtualItem = { index: number } | { space: number; at: number }

/**
 * The height of a row in a box, from the first two rows drawn one after the other: two rows that
 * share a border are less than twice the height of one. Else the height of the first.
 */
export function rowPitch(box: Element): number | undefined {
  const rows = box.querySelectorAll('tbody [aria-rowindex]')
  const [first, second] = [rows[0], rows[1]]
  if (!first) return undefined
  const top = first.getBoundingClientRect().top
  const next = Number(first.getAttribute('aria-rowindex')) + 1
  const pitch =
    second && Number(second.getAttribute('aria-rowindex')) === next
      ? second.getBoundingClientRect().top - top
      : first.getBoundingClientRect().height
  // To a hundredth of a pixel: the same rows measure the same, and draw nothing again.
  return Math.round(pitch * 100) / 100
}

/** Before the box is measured (and on the server): rows for a box this high. */
export const virtualFirstViewport = 600

const whole = (value: number, least: number) =>
  Number.isFinite(value) ? Math.max(least, Math.floor(value)) : least

/** The places of the rows to draw, in order. */
export function virtualIndexes(options: VirtualOptions): number[] {
  const count = whole(options.count, 0)
  if (count === 0) return []
  const size = Math.max(1, Number.isFinite(options.size) ? options.size : 1)
  const viewport = options.viewport > 0 ? options.viewport : virtualFirstViewport
  const overscan = whole(options.overscan ?? 6, 0)
  // Past the end, as while rows go away before the box says so: the last rows.
  const offset = Math.min(
    Math.max(0, Number.isFinite(options.offset) ? options.offset : 0),
    Math.max(0, count * size - viewport),
  )
  const first = Math.min(count - 1, Math.floor(offset / size))
  const start = Math.max(0, first - overscan)
  const end = Math.min(count, Math.ceil((offset + viewport) / size) + overscan)
  const indexes: number[] = []
  for (let index = start; index < end; index++) indexes.push(index)
  const keep = options.keep
  if (keep !== undefined && Number.isInteger(keep) && keep >= 0 && keep < count) {
    if (keep < start) indexes.unshift(keep)
    else if (keep >= end) indexes.push(keep)
  }
  return indexes
}

/**
 * The rows to draw and the empty space between them, so that the whole scrolls as one. In a list
 * with a `gap` between its rows, a space gets the gap too: it is that much shorter.
 */
export function virtualItems(
  indexes: readonly number[],
  count: number,
  size: number,
  gap: number = 0,
): VirtualItem[] {
  const pitch = Math.max(1, Number.isFinite(size) ? size : 1)
  const less = Number.isFinite(gap) && gap > 0 ? gap : 0
  const space = (rows: number) => Math.max(0, rows * pitch - less)
  const items: VirtualItem[] = []
  let next = 0
  for (const index of indexes) {
    if (index > next) items.push({ space: space(index - next), at: next })
    items.push({ index })
    next = index + 1
  }
  if (count > next) items.push({ space: space(count - next), at: next })
  return items
}

/** A long list of choices drawn in part: `virtual` of Select, Combobox and MultiSelect. */
export interface VirtualListOptions {
  /** The height of one item in pixels, until it is measured. Default 36. */
  itemHeight?: number | undefined
  /** Items drawn above and below those in view. Default 6. */
  overscan?: number | undefined
}

/** `virtual` as the app gives it: on, off, or on with settings. */
export type VirtualListOption = boolean | VirtualListOptions | undefined

/** The settings of a virtual list, or `undefined` when the list draws every item. */
export function virtualListOf(option: VirtualListOption): VirtualListOptions | undefined {
  if (!option) return undefined
  return option === true ? {} : option
}

/** The height of an item before one is measured. */
export const virtualItemHeight = 36

/** The items of a list of choices, by their place. */
const optionItems = '[role="option"][aria-posinset]'

/**
 * The height of an option in a list, from the first two drawn one after the other (by
 * `aria-posinset`), else the height of the first. Read from the layout, not from the screen: a
 * list that opens with a scale animation is not smaller for it. `items` finds the items of another
 * kind of list, which also carry `aria-posinset`. An item kept out of its place (the one with the
 * focus) may come first, away from the others: the two are looked for among all drawn.
 */
export function optionPitch(list: Element, items: string = optionItems): number | undefined {
  const options = [...list.querySelectorAll<HTMLElement>(items)]
  const first = options[0]
  if (!first) return undefined
  const place = (option: HTMLElement) => Number(option.getAttribute('aria-posinset'))
  const at = options.findIndex(
    (option, index) => index > 0 && place(option) === place(options[index - 1] as HTMLElement) + 1,
  )
  const before = options[at - 1]
  const pitch =
    at > 0 && before
      ? (options[at] as HTMLElement).offsetTop - before.offsetTop
      : first.offsetHeight
  // Less than a few pixels is no item that someone can click: not laid out yet.
  return pitch >= 4 ? pitch : undefined
}

/** What a list says of itself, for the items to draw: where it is scrolled and how high it is. */
export interface ListBox {
  offset: number
  viewport: number
  /** The measured height of an item, if one is drawn. */
  size: number | undefined
  /** The `gap` between the items of a flex or grid list, which a space gets too. */
  gap?: number | undefined
}

/**
 * Reads a list. A list is never taller than the window: before its `max-height` applies (in the
 * first frame of a popup, in some browsers) it is as tall as all its items, and would draw them.
 */
export function measureList(list: HTMLElement, items?: string): ListBox {
  const window = list.ownerDocument.defaultView
  const tallest = window && window.innerHeight > 0 ? window.innerHeight : Number.POSITIVE_INFINITY
  const box: ListBox = {
    offset: list.scrollTop,
    viewport: Math.min(list.clientHeight, tallest),
    size: optionPitch(list, items),
  }
  const style = window?.getComputedStyle(list)
  const gap = style && /flex|grid/.test(style.display) ? Number.parseFloat(style.rowGap) : 0
  if (gap > 0) box.gap = gap
  return box
}

/** Scrolls a list as little as it takes for the item at `index` to be in view, for the keyboard. */
export function scrollToItem(
  list: HTMLElement | null,
  index: number,
  fallback?: number | undefined,
): void {
  if (!list || !Number.isInteger(index) || index < 0) return
  const size = optionPitch(list) ?? fallback ?? virtualItemHeight
  // The items start below the padding of the list.
  const top = (Number.parseFloat(getComputedStyle(list).paddingTop) || 0) + index * size
  if (top < list.scrollTop) list.scrollTop = top
  else if (top + size > list.scrollTop + list.clientHeight)
    list.scrollTop = top + size - list.clientHeight
}

/** The items of a virtual list to draw, with the empty space around them. */
export function virtualListItems(
  settings: VirtualListOptions,
  count: number,
  box: ListBox,
  keep: number | undefined,
): VirtualItem[] {
  const size = box.size ?? settings.itemHeight ?? virtualItemHeight
  const indexes = virtualIndexes({
    count,
    size,
    viewport: box.viewport,
    offset: box.offset,
    overscan: settings.overscan,
    keep,
  })
  return virtualItems(indexes, count, size, box.gap)
}
