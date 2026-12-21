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

/** The rows to draw and the empty space between them, so that the whole scrolls as one. */
export function virtualItems(
  indexes: readonly number[],
  count: number,
  size: number,
): VirtualItem[] {
  const pitch = Math.max(1, Number.isFinite(size) ? size : 1)
  const items: VirtualItem[] = []
  let next = 0
  for (const index of indexes) {
    if (index > next) items.push({ space: (index - next) * pitch, at: next })
    items.push({ index })
    next = index + 1
  }
  if (count > next) items.push({ space: (count - next) * pitch, at: next })
  return items
}
