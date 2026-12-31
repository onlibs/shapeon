import {
  type ListBox,
  measureList,
  type VirtualItem,
  type VirtualListOptions,
  virtualListItems,
} from '@shapeon/core'
import { useEffect, useState } from 'react'

const closed: ListBox = { offset: 0, viewport: 0, size: undefined }

const same = (a: ListBox, b: ListBox) =>
  a.offset === b.offset && a.viewport === b.viewport && a.size === b.size

/**
 * The items of an open list to draw: with `virtual`, those in view and a few around them, with
 * empty space for the rest; `undefined` without it, when every item is drawn. The list is found
 * by its id and read on scroll and on resize. `items` finds the items of a list that are not
 * options; they carry `aria-posinset`.
 */
export function useVirtualList(
  settings: VirtualListOptions | undefined,
  open: boolean,
  contentId: string,
  count: number,
  keep: number | undefined,
  items?: string,
): VirtualItem[] | undefined {
  const [box, setBox] = useState<ListBox>(closed)
  const on = !!settings && open
  useEffect(() => {
    if (!on) return
    const list = document.getElementById(contentId)
    if (!list) return
    const read = () =>
      setBox((old) => {
        const next = measureList(list, items)
        return same(old, next) ? old : next
      })
    read()
    list.addEventListener('scroll', read, { passive: true })
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(read) : undefined
    resize?.observe(list)
    return () => {
      list.removeEventListener('scroll', read)
      resize?.disconnect()
      // Opened again, the list starts at its top: no window of the last time.
      setBox(closed)
    }
  }, [on, contentId, items])
  // Fewer items (a search that narrows) can move the list up without a scroll event.
  // biome-ignore lint/correctness/useExhaustiveDependencies: read again when the count changes
  useEffect(() => {
    if (!on) return
    const list = document.getElementById(contentId)
    if (list)
      setBox((old) => {
        const next = measureList(list, items)
        return same(old, next) ? old : next
      })
  }, [on, contentId, count, items])
  // The first items are drawn at a guessed height: measured once they are on the page.
  useEffect(() => {
    if (!on || box.size !== undefined) return
    const list = document.getElementById(contentId)
    const next = list && measureList(list, items)
    if (next && next.size !== undefined) setBox(next)
  })
  return settings ? virtualListItems(settings, count, box, keep) : undefined
}
