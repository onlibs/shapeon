import {
  type ListBox,
  measureList,
  type VirtualItem,
  type VirtualListOptions,
  virtualListItems,
} from '@shapeon/core'
import { type ComputedRef, computed, onBeforeUnmount, onUpdated, ref, watch } from 'vue'

const same = (a: ListBox, b: ListBox) =>
  a.offset === b.offset && a.viewport === b.viewport && a.size === b.size

/**
 * The items of an open list to draw: with `virtual`, those in view and a few around them, with
 * empty space for the rest; `undefined` without it, when every item is drawn. The list is found
 * by its id and read on scroll and on resize. `items` finds the items of a list that are not
 * options; they carry `aria-posinset`.
 */
export function useVirtualList(
  settings: () => VirtualListOptions | undefined,
  open: () => boolean,
  contentId: () => string,
  count: () => number,
  keep: () => number | undefined,
  items?: string,
): ComputedRef<VirtualItem[] | undefined> {
  const box = ref<ListBox>({ offset: 0, viewport: 0, size: undefined })
  const read = (list: HTMLElement) => {
    const next = measureList(list, items)
    if (!same(box.value, next)) box.value = next
  }
  let stop: (() => void) | undefined
  let attached: HTMLElement | undefined
  /** Listens to the list on the page now: a portal may draw it again as another element. */
  const attach = () => {
    const on = !!settings() && open() && typeof document !== 'undefined'
    const list = on ? document.getElementById(contentId()) : null
    if (list === (attached ?? null)) return
    stop?.()
    stop = undefined
    attached = list ?? undefined
    if (!list) return
    // Read in the next frame: a change of the page in the scroll event itself is what Firefox
    // calls a scroll-linked effect, and warns about.
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        read(list)
      })
    }
    read(list)
    list.addEventListener('scroll', onScroll, { passive: true })
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(onScroll) : undefined
    resize?.observe(list)
    stop = () => {
      cancelAnimationFrame(frame)
      list.removeEventListener('scroll', onScroll)
      resize?.disconnect()
    }
  }
  watch(
    [() => !!settings() && open(), contentId],
    ([on]) => {
      // Opened again, the list starts at its top: no window of the last time.
      if (!on) box.value = { offset: 0, viewport: 0, size: undefined }
      attach()
    },
    { flush: 'post', immediate: true },
  )
  // Fewer items (a search that narrows) can move the list up without a scroll event.
  watch(
    count,
    () => {
      if (attached) read(attached)
    },
    { flush: 'post' },
  )
  // After each change on the page: the list may be a new element, and the first items are drawn
  // at a guessed height, measured once they are on the page.
  onUpdated(() => {
    attach()
    if (attached && box.value.size === undefined) read(attached)
  })
  onBeforeUnmount(() => stop?.())
  return computed(() => {
    const on = settings()
    return on ? virtualListItems(on, count(), box.value, keep()) : undefined
  })
}
