import { placed } from './popup'

/**
 * More items for a long list as it is scrolled to its end, one page at a time. The app's handler
 * is asked once per page, and the request that runs ends when it is no longer needed.
 */

/** Asks the app for more items, for one list. Kept across renders. */
export interface MoreLoader {
  /**
   * Asks for the items after `items`, unless they were already asked for. `force`, for a button
   * that someone pressed, asks again.
   */
  request(items: readonly unknown[], force?: boolean): void
  /** Tells whether a request is running: when one ends, the next one may go, also after an error. */
  loading(running: boolean): void
  /**
   * Ends the request that runs. With `stale`, as after a new search: nothing more is asked until
   * the app gives another list than this one.
   */
  abort(stale?: readonly unknown[]): void
  /** Looks again in a frame, while the list cannot be measured yet; a few frames at most. */
  later(): void
  /** The look of the newest render, for `later()`. */
  check: (() => void) | undefined
  /** Ends everything: the list is gone. */
  dispose(): void
  /** The app's handler, of the newest render. */
  onLoadMore: ((details: { signal: AbortSignal }) => void) | undefined
}

/** A list that is never laid out (no browser, no styles) is not waited for longer than this. */
const frames = 60

export function createMoreLoader(): MoreLoader {
  // The number of items when they were last asked for: one request per page.
  let asked: number | undefined
  let stale: readonly unknown[] | undefined
  let running = false
  let controller: AbortController | undefined
  let frame: number | undefined
  let waited = 0
  const loader: MoreLoader = {
    onLoadMore: undefined,
    check: undefined,
    request: (items, force = false) => {
      if (!loader.onLoadMore || running || items === stale) return
      if (!force && asked === items.length) return
      stale = undefined
      asked = items.length
      controller?.abort()
      controller = new AbortController()
      loader.onLoadMore({ signal: controller.signal })
    },
    loading: (now) => {
      if (running && !now) asked = undefined
      running = now
    },
    abort: (old) => {
      controller?.abort()
      controller = undefined
      asked = undefined
      stale = old
    },
    later: () => {
      if (frame !== undefined || waited >= frames) return
      waited += 1
      frame = requestAnimationFrame(() => {
        frame = undefined
        loader.check?.()
      })
    },
    dispose: () => {
      loader.abort()
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
    },
  }
  return loader
}

/**
 * Whether the end of a list is in view or near it. A list too short to scroll is at its end; one
 * not laid out yet, with no height, is not.
 */
export function nearEnd(element: Element | null | undefined, margin = 48): boolean {
  return (
    !!element &&
    element.clientHeight > 0 &&
    element.scrollHeight - element.scrollTop - element.clientHeight <= margin
  )
}

/** What a list knows, to ask for more of it. */
export interface MoreState {
  /** The loader of the list, kept across renders; without one nothing is asked. */
  more: MoreLoader | undefined
  open: boolean
  hasMore: boolean
  loading: boolean
  /** All the items so far: pages count them. */
  items: readonly unknown[]
  /** Whether the highlighted item is the last one. */
  atLast: boolean
  /** The element of the list that scrolls. */
  content: () => Element | null
}

/** Asking a list for more: on demand, when its end is in view, and as it scrolls. */
export interface MoreList {
  /** Asks for the next page; `force`, for a button that someone pressed, asks again. */
  loadMore(force?: boolean): void
  /** Asks when the end of the open list is in view. The parts call it after each render. */
  checkMore(): void
  /** For the list's own scroll. */
  onScroll(event: { currentTarget: unknown }): void
}

export function moreOf(state: MoreState): MoreList {
  const { more } = state
  more?.loading(state.loading)
  const loadMore = (force = false) => {
    if (state.hasMore && !state.loading) more?.request(state.items, force)
  }
  const checkMore = (): void => {
    if (!state.open || !state.hasMore || state.loading) return
    if (state.atLast) {
      loadMore()
      return
    }
    const content = state.content()
    // Before a popup is placed it has no height limit yet, and any list looks short.
    if (content && !placed(content)) {
      more?.later()
      return
    }
    if (nearEnd(content)) loadMore()
  }
  if (more) more.check = checkMore
  return {
    loadMore,
    checkMore,
    onScroll: (event) => {
      if (nearEnd(event.currentTarget as Element)) loadMore()
    },
  }
}
