/**
 * Drag and drop of our own, shared by SortableList and the components to come (Kanban, the
 * calendar, the resource timeline). A mouse, a finger and a pen come one way, by Pointer Events;
 * the keys come through the components. The data stays the app's: nothing here moves it.
 *
 * The sums are plain functions, tried without a page. The rest works on the page with no
 * framework: following a pointer, the copy under it, scrolling at an edge, sliding into place.
 */

/** Where an item stands along its list, from its start to its end. */
export interface DragSlot {
  start: number
  end: number
}

/** The direction a list runs in. */
export type DragAxis = 'vertical' | 'horizontal'

/** A point on the page, in the pixels of the viewport. */
export interface DragPoint {
  x: number
  y: number
}

/**
 * The place an item goes to among the items of a list, from where the items stood when the drag
 * began. `start` is where the dragged item begins now, along the list. `from` is its own place
 * when it comes from this list, `null` when it comes from another.
 *
 * The item takes the place where it stands nearest: it passes another once it begins past that
 * one's middle, measured as if it were out of the list. Worked out from fixed places, the target
 * does not shake while items slide or the list scrolls.
 */
export function dragTarget(slots: readonly DragSlot[], from: number | null, start: number): number {
  const own = from != null && from >= 0 && from < slots.length ? from : null
  const next = own == null ? undefined : slots[own + 1]
  const here = own == null ? undefined : slots[own]
  // How far the items after it move up when it is out of the list: its size and the gap after it.
  const shift = next && here ? next.start - here.start : 0
  let index = 0
  slots.forEach((slot, at) => {
    if (at === own) return
    const offset = own != null && at > own ? shift : 0
    if ((slot.start + slot.end) / 2 - offset < start) index++
  })
  return index
}

/**
 * The place a key moves an item to, in a list of `count` places: one back or on, the first or
 * the last. `null` for a key that does not move it. In a list that runs right to left, the
 * arrows follow the eye.
 */
export function dragStep(
  index: number,
  count: number,
  key: string,
  axis: DragAxis,
  rtl = false,
): number | null {
  const back = axis === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
  const on = axis === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
  if (key === back) return Math.max(0, index - 1)
  if (key === on) return Math.min(count - 1, index + 1)
  if (key === 'Home') return 0
  if (key === 'End') return Math.max(0, count - 1)
  return null
}

/** A list with the item at `from` moved to `to`. */
export function dragMove<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  if (from < 0 || from >= next.length) return next
  const [item] = next.splice(from, 1) as [T]
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item)
  return next
}

/** How far to scroll in one frame, in pixels, with the pointer `distance` from an edge. */
export function dragEdgeSpeed(distance: number, edge = 48, most = 16): number {
  if (!(distance < edge)) return 0
  const near = 1 - Math.max(0, distance) / edge
  return Math.ceil(most * near * near)
}

/** A point along a list: down the page, or along the line the way it is read. */
export const dragAlong = (point: DragPoint, axis: DragAxis, rtl: boolean): number =>
  axis === 'vertical' ? point.y : rtl ? -point.x : point.x

/** Where a box begins and ends along a list. */
function span(box: DOMRect, axis: DragAxis, rtl: boolean): DragSlot {
  if (axis === 'vertical') return { start: box.top, end: box.bottom }
  return rtl ? { start: -box.right, end: -box.left } : { start: box.left, end: box.right }
}

/** How far a list has scrolled its own items, along it. */
function scrolled(list: Element, axis: DragAxis, rtl: boolean): number {
  if (axis === 'vertical') return list.scrollTop
  return rtl ? -list.scrollLeft : list.scrollLeft
}

/**
 * The places of the items of a list, from the start of the list's content: they stay true while
 * the list, or a box around it, scrolls.
 */
export function dragSlots(
  list: Element,
  items: readonly Element[],
  axis: DragAxis,
  rtl = false,
): DragSlot[] {
  const origin = span(list.getBoundingClientRect(), axis, rtl).start - scrolled(list, axis, rtl)
  return items.map((item) => {
    const box = span(item.getBoundingClientRect(), axis, rtl)
    return { start: box.start - origin, end: box.end - origin }
  })
}

/** A point along a list, from the start of the list's content, as `dragSlots` measures. */
export function dragOffset(list: Element, point: DragPoint, axis: DragAxis, rtl = false): number {
  const origin = span(list.getBoundingClientRect(), axis, rtl).start - scrolled(list, axis, rtl)
  return dragAlong(point, axis, rtl) - origin
}

/** Whether text runs right to left where the element is. */
export const dragRtl = (element: Element): boolean => getComputedStyle(element).direction === 'rtl'

/** The nearest box that scrolls along the axis: the element itself, one around it, or the page. */
export function dragScrollBox(element: Element, axis: DragAxis): Element {
  const page = document.scrollingElement ?? document.documentElement
  for (let box: Element | null = element; box && box !== page; box = box.parentElement) {
    const style = getComputedStyle(box)
    const overflow = axis === 'vertical' ? style.overflowY : style.overflowX
    const room =
      axis === 'vertical' ? box.scrollHeight > box.clientHeight : box.scrollWidth > box.clientWidth
    if (room && /auto|scroll|overlay/.test(overflow)) return box
  }
  return page
}

/**
 * Scrolls the box a little when the pointer is near one of its edges along the axis. Tells
 * whether it scrolled.
 */
export function dragScrollEdge(box: Element, point: DragPoint, axis: DragAxis): boolean {
  const page = box === (document.scrollingElement ?? document.documentElement)
  const rect = page
    ? { top: 0, left: 0, bottom: innerHeight, right: innerWidth }
    : box.getBoundingClientRect()
  const [low, high, at] =
    axis === 'vertical' ? [rect.top, rect.bottom, point.y] : [rect.left, rect.right, point.x]
  const back = dragEdgeSpeed(at - low)
  const on = dragEdgeSpeed(high - at)
  const by = on > back ? on : -back
  if (!by) return false
  const before = axis === 'vertical' ? box.scrollTop : box.scrollLeft
  if (axis === 'vertical') box.scrollTop += by
  else box.scrollLeft += by
  return (axis === 'vertical' ? box.scrollTop : box.scrollLeft) !== before
}

/** Elements that take a press of their own: a drag does not start from them. */
const ownPress =
  'input, textarea, select, button, a[href], [contenteditable=""], [contenteditable="true"], [role="button"], [role="link"]'

/** Whether a press on `target` may start a drag of an item: not on a control inside it. */
export function dragStartsFrom(
  target: EventTarget | null,
  item: Element,
  handle?: string,
): boolean {
  if (!(target instanceof Element)) return false
  if (handle && target.closest(handle)) return true
  const own = target.closest(ownPress)
  return !own || !item.contains(own) || own === item
}

/** How a pointer drag starts and ends. */
export interface DragFollowOptions {
  /** Starts at once after a short move, for any pointer: from a handle, which does not scroll. */
  handle: boolean
  /** Called when the drag starts, with the point it starts from. */
  onStart(point: DragPoint): void
  /** Called with every move after the start. */
  onMove(point: DragPoint): void
  /** Called once at the end: `true` when the item is put down, `false` when the drag is called off. */
  onEnd(drop: boolean): void
}

/** How far a mouse or a handle is moved before a drag starts, and how long a finger holds. */
export const dragStartDistance = 4
export const dragTouchDelay = 250
/** How far a finger may move while it holds: further, it scrolls the page. */
export const dragTouchTolerance = 8

/**
 * Follows a pointer from its press. A mouse, a pen, and any pointer on a handle start the drag
 * once they move a few pixels; a finger elsewhere holds still for a moment first, or the page
 * scrolls as usual. Once it starts, the page does not scroll under the finger, no menu shows on
 * a long press and no text is selected. Escape, a lost window and a cancelled pointer call it
 * off. Gives back a way to stop following.
 */
export function dragFollow(event: PointerEvent, options: DragFollowOptions): () => void {
  const id = event.pointerId
  const from = { x: event.clientX, y: event.clientY }
  const hold = event.pointerType === 'touch' && !options.handle
  let started = false
  let ended = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let unlock: (() => void) | undefined
  const point = (e: PointerEvent): DragPoint => ({ x: e.clientX, y: e.clientY })
  const start = (at: DragPoint) => {
    started = true
    unlock = lockSelection()
    options.onStart(at)
  }
  const stop = () => {
    clearTimeout(timer)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', lost)
    removeEventListener('keydown', key, true)
    removeEventListener('blur', cancel)
    removeEventListener('dragstart', native, true)
    removeEventListener('touchmove', still)
    removeEventListener('contextmenu', menu, true)
    unlock?.()
  }
  const end = (drop: boolean) => {
    if (ended) return
    ended = true
    stop()
    if (started) options.onEnd(drop)
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== id) return
    const at = point(e)
    const far = Math.hypot(at.x - from.x, at.y - from.y)
    if (!started) {
      if (hold) {
        // The finger moved before the hold was over: it scrolls.
        if (far > dragTouchTolerance) end(false)
        return
      }
      if (far < dragStartDistance) return
      start(from)
    }
    options.onMove(at)
  }
  function up(e: PointerEvent) {
    if (e.pointerId === id) end(true)
  }
  function cancel() {
    end(false)
  }
  // The page took this pointer for its own: to scroll, or a gesture.
  function lost(e: PointerEvent) {
    if (e.pointerId === id) end(false)
  }
  // A picture or a link would start the browser's own drag before ours.
  function native(e: Event) {
    e.preventDefault()
  }
  function key(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !started) return
    e.preventDefault()
    e.stopPropagation()
    end(false)
  }
  // Once the drag holds the finger, the page under it stays.
  function still(e: TouchEvent) {
    if (started && e.cancelable) e.preventDefault()
  }
  function menu(e: Event) {
    if (started || hold) e.preventDefault()
  }
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', lost)
  addEventListener('keydown', key, true)
  addEventListener('blur', cancel)
  addEventListener('dragstart', native, true)
  addEventListener('touchmove', still, { passive: false })
  addEventListener('contextmenu', menu, true)
  if (hold) timer = setTimeout(() => !ended && start(from), dragTouchDelay)
  return () => {
    ended = true
    stop()
  }
}

/**
 * Stops text from being selected on the page while a drag goes on, and shows a hand that holds.
 * Gives back the undo.
 */
function lockSelection(): () => void {
  const style = document.documentElement.style
  const before = [style.userSelect, style.webkitUserSelect, style.cursor]
  style.userSelect = 'none'
  style.webkitUserSelect = 'none'
  style.cursor = 'grabbing'
  // What the first pixels of the move selected.
  getSelection()?.removeAllRanges()
  return () => {
    style.userSelect = before[0] ?? ''
    style.webkitUserSelect = before[1] ?? ''
    style.cursor = before[2] ?? ''
  }
}

/** Whether the user asked the system for less motion. */
export const dragLessMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** The copy of an item that follows the pointer. */
export interface DragCopy {
  /** Moves the copy so that the point of the item that was pressed stays under the pointer. */
  move(point: DragPoint): void
  /** Slides the copy onto the item's place and takes it away. */
  land(onto: Element | null): void
  /** Takes it away at once. */
  remove(): void
}

/**
 * A copy of the item, in the host the component draws for it, that follows the pointer. Fixed to
 * the viewport; where an element around it makes `fixed` follow that element instead, the place
 * is measured and set right, so the copy stays under the pointer. With `count` above one it stands
 * for that many items, as its `data-count` says.
 */
export function dragCopy(
  item: HTMLElement,
  host: HTMLElement,
  from: DragPoint,
  count?: number,
): DragCopy {
  const box = item.getBoundingClientRect()
  const grab = { x: from.x - box.left, y: from.y - box.top }
  const copy = item.cloneNode(true) as HTMLElement
  copy.removeAttribute('id')
  for (const inner of copy.querySelectorAll('[id]')) inner.removeAttribute('id')
  copy.setAttribute('aria-hidden', 'true')
  copy.setAttribute('inert', '')
  copy.setAttribute('data-drag-copy', '')
  copy.removeAttribute('data-dragging')
  // It stands for several items: a style can show how many.
  if (count !== undefined && count > 1) copy.setAttribute('data-count', String(count))
  Object.assign(copy.style, {
    position: 'fixed',
    top: '0px',
    left: '0px',
    width: `${box.width}px`,
    height: `${box.height}px`,
    margin: '0',
    boxSizing: 'border-box',
    pointerEvents: 'none',
    zIndex: '2147483000',
    transform: `translate(${box.left}px, ${box.top}px)`,
  })
  host.append(copy)
  // Where `fixed` puts it when an element around it moves its frame.
  const placed = copy.getBoundingClientRect()
  const off = { x: placed.left - box.left, y: placed.top - box.top }
  let at = { x: box.left, y: box.top }
  const place = (x: number, y: number) => {
    at = { x, y }
    copy.style.transform = `translate(${x - off.x}px, ${y - off.y}px)`
  }
  return {
    move(point) {
      place(point.x - grab.x, point.y - grab.y)
    },
    land(onto) {
      const target = onto?.getBoundingClientRect()
      if (!target || dragLessMotion() || typeof copy.animate !== 'function') {
        copy.remove()
        return
      }
      const motion = copy.animate(
        [
          { transform: `translate(${at.x - off.x}px, ${at.y - off.y}px)` },
          { transform: `translate(${target.left - off.x}px, ${target.top - off.y}px)` },
        ],
        { duration: 150, easing: 'ease-out', fill: 'forwards' },
      )
      motion.onfinish = () => copy.remove()
      motion.oncancel = () => copy.remove()
    },
    remove() {
      copy.remove()
    },
  }
}

/** Where elements stand before a change, by a key, to slide them from there after it. */
export function dragMeasure(elements: Iterable<[string, Element]>): Map<string, DOMRect> {
  const boxes = new Map<string, DOMRect>()
  for (const [key, element] of elements) boxes.set(key, element.getBoundingClientRect())
  return boxes
}

/**
 * Slides each element from where it stood before the change to where it stands now (FLIP), in
 * 150 ms. An element inside another one that slides goes along with it, and slides only by the
 * rest. Nothing moves for a user who asked for less motion. `between` runs once the elements are
 * measured and before they slide: a slide shows an element where it was, so whatever scrolls to
 * one, scrolls there; the slide, from the element's own place, is not changed by it.
 */
export function dragSlide(
  before: Map<string, DOMRect>,
  now: Iterable<[string, Element]>,
  between?: () => void,
): void {
  if (dragLessMotion()) {
    between?.()
    return
  }
  const moved = new Map<Element, [number, number]>()
  for (const [key, element] of now) {
    const was = before.get(key)
    if (!was) continue
    const box = element.getBoundingClientRect()
    moved.set(element, [was.left - box.left, was.top - box.top])
  }
  between?.()
  for (const [element, [x, y]] of moved) {
    let dx = x
    let dy = y
    for (let up = element.parentElement; up; up = up.parentElement) {
      const outer = moved.get(up)
      if (!outer) continue
      dx -= outer[0]
      dy -= outer[1]
      break
    }
    if (typeof element.animate !== 'function') continue
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue
    element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
      duration: 150,
      easing: 'ease',
    })
  }
}
