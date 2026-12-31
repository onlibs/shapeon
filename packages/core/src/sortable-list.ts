/**
 * A list put in order by hand: an item dragged with a mouse, a finger or a pen, or moved with the
 * keys from its handle. The order is a list of the items' values; the app keeps it.
 */

import { type Attrs, flag, type Normalize, partsOf, visuallyHidden } from './attrs'
import {
  type DragAxis,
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
import { checkItems, type ItemData, type ItemValue, keyOf, sameKeys } from './items'
import type { Texts } from './texts'

/** One move: the item, the place it had and the place it goes to, both from 0. */
export interface SortableMove<Item extends ItemData = ItemData> {
  value: Item['value']
  item: Item
  from: number
  to: number
}

/** What `onValueChange` tells besides the order: the items in it, and the move, or `null` for a form reset. */
export interface SortableListChange<Item extends ItemData = ItemData> {
  items: Item[]
  move: SortableMove<Item> | null
}

export interface SortableListOptions<Item extends ItemData = ItemData> {
  /** The items, in any order: `value` puts them in order. */
  items: readonly Item[]
  /** The order, as the items' values. Items it leaves out come after it, in their own order. */
  value?: Item['value'][] | undefined
  /** The order at first, when `value` is not set. A form reset returns to it. Default: the items' own order. */
  defaultValue?: Item['value'][] | undefined
  /** The way the list runs. Default `vertical`. */
  orientation?: DragAxis | undefined
  /** No item can be moved. */
  disabled?: boolean | undefined
  /** Whether an item may go to a place; a place it may not go to is passed over. */
  canMove?: ((move: SortableMove<Item>) => boolean) | undefined
  /** Sends the order with a form: one value per item, in order, under this name. */
  name?: string | undefined
  /** The id of the form it belongs to, when it is not inside it. */
  form?: string | undefined
}

/** The options of a sortable list, for an adapter to tell them from attributes. */
export const sortableListOptionKeys: Record<keyof SortableListOptions, true> = {
  items: true,
  value: true,
  defaultValue: true,
  orientation: true,
  disabled: true,
  canMove: true,
  name: true,
  form: true,
}

/** A drag going on: the item, by its key, where it was and where it would go now. */
export interface SortableDrag {
  key: string
  from: number
  over: number
  /** A pointer drag has a copy under the pointer; a drag by the keys moves the item itself. */
  mode: 'pointer' | 'keyboard'
}

/** What a sortable list shows, as the adapter keeps it. */
export interface SortableListState<Item extends ItemData = ItemData> {
  /** A name for the ids of the parts. */
  id: string
  /** The order now: the app's, or the list's own while it is not controlled. */
  value: Item['value'][] | undefined
  drag: SortableDrag | null
  /** What the list last said to screen readers. */
  announcement: string
  options: SortableListOptions<Item>
  texts: Texts
  /** Whether the list has a label part, which then names it. */
  labelled?: boolean | undefined
}

/** How the adapter changes what it keeps. */
export interface SortableListActions<Item extends ItemData = ItemData> {
  setDrag(drag: SortableDrag | null): void
  /** Takes a new order: after a move, or without one from a form reset. */
  commit(order: Item['value'][], move?: SortableMove<Item>): void
  announce(text: string): void
}

/**
 * What a list keeps between renders and does not draw: the pointer being followed, the copy
 * under it, where items stood before they move. The adapter makes one per list and keeps it.
 */
export interface SortableListRuntime {
  /** The latest state and actions: event handlers that live across renders read them. */
  latest?: { state: SortableListState; actions: SortableListActions } | undefined
  stop?: (() => void) | undefined
  copy?: DragCopy | undefined
  frame?: number | undefined
  point?: DragPoint | undefined
  slots?: DragSlot[] | undefined
  /** How far into the item it was pressed, along the list. */
  grab?: number | undefined
  /** Where items stood before the last change, to slide them from there. */
  before?: Map<string, DOMRect> | undefined
  /** The item whose handle keeps the focus after it moves by the keys. */
  focus?: string | undefined
  /** The copy that slides onto its item once the item is drawn in its place. */
  landing?: { copy: DragCopy; key: string } | undefined
  /** Stops listening for a press elsewhere, which ends a drag by the keys. */
  outside?: (() => void) | undefined
  /**
   * The drag as events have left it. Events read this, not the state: several pointer moves
   * can come before the adapter draws again.
   */
  drag?: SortableDrag | null | undefined
  /** The words last said, for the same reason. */
  said?: string | undefined
  /** The order, as keys, when the drag began: a drag ends if the list changes under it. */
  order?: string[] | undefined
  /** Set by the adapter: how a label part tells the list that it is there. */
  labelled?: ((on: boolean) => void) | undefined
}

/** A runtime for a new list. */
export const createSortableListRuntime = (): SortableListRuntime => ({})

/** Ends all that a list has going on the page: when it goes away. */
export function stopSortableList(runtime: SortableListRuntime): void {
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

const runtimes = new WeakMap<object, SortableListRuntime>()

/**
 * The runtime of the list an api comes from, for the parts of an adapter.
 *
 * @internal
 */
export const sortableListRuntime = (api: object): SortableListRuntime | undefined =>
  runtimes.get(api)

/**
 * The items in the order of `value`: each value once, those that name no item left out, then
 * the items it does not name, in their own order.
 */
export function sortableListItems<Item extends ItemData>(
  items: readonly Item[],
  value: readonly ItemValue[] | undefined,
): Item[] {
  const byKey = new Map<string, Item>()
  for (const item of items) {
    // An entry that is not an item is left out, and so is a second item with the same value.
    if (!item || typeof item !== 'object') continue
    if (!byKey.has(keyOf(item))) byKey.set(keyOf(item), item)
  }
  const ordered: Item[] = []
  // A value that is not a list is no order: the items keep their own.
  for (const one of Array.isArray(value) ? value : []) {
    const item = byKey.get(String(one))
    if (!item) continue
    ordered.push(item)
    byKey.delete(String(one))
  }
  return [...ordered, ...byKey.values()]
}

/** What an item part and a handle part need: the item they stand for. */
export interface SortableItemProps<Item extends ItemData = ItemData> {
  /** The item it stands for, one of `items`. */
  item: Item
}

export interface SortableListApi<Item extends ItemData = ItemData, Props = Attrs> {
  /** The items as they are shown: in a drag, with the dragged one where it would go. */
  items: Item[]
  /** The order now, as values. */
  value: Item['value'][]
  /** The item being dragged, or `null`. */
  dragging: Item | null
  /** What the form gets: the values in order, as texts; none without `name`. */
  formValues: string[]
  /** The words of the instructions part: how to move an item with the keys. */
  instructions: string
  /** The words of the status part: what the list last said. */
  announcement: string
  /** Puts the list in an order, as a form reset does. */
  setValue(order: Item['value'][]): void
  /** For the adapter, after the list is drawn: slides items into place and keeps the focus. */
  settle(): void
  getRootProps(): Props
  getLabelProps(): Props
  getContentProps(): Props
  getItemProps(props: SortableItemProps<Item>): Props
  getHandleProps(props: SortableItemProps<Item>): Props
  getInstructionsProps(): Props
  getStatusProps(): Props
  getOverlayProps(): Props
  getHiddenInputProps(value: string): Props
}

const itemPart = '[data-shapeon~="sortable-list-item"]'
const handlePart = '[data-shapeon~="sortable-list-handle"]'

/** The item elements of a list, in their order on the page: not those of a list inside one. */
function itemElements(content: Element): HTMLElement[] {
  return [...content.querySelectorAll<HTMLElement>(itemPart)].filter(
    (item) => item.closest('[data-shapeon~="sortable-list-content"]') === content,
  )
}

const byKey = (content: Element): [string, HTMLElement][] =>
  itemElements(content).map((item) => [item.getAttribute('data-value') ?? '', item])

export function connectSortableList<Item extends ItemData = ItemData, Props = Attrs>(
  state: SortableListState<Item>,
  actions: SortableListActions<Item>,
  runtime: SortableListRuntime,
  normalize: Normalize,
): SortableListApi<Item, Props> {
  runtime.latest = {
    state: state as unknown as SortableListState,
    actions: actions as unknown as SortableListActions,
  }
  const part = partsOf<Props>('sortable-list', normalize)
  const { options, texts, id } = state
  const words = texts.sortableList
  const axis: DragAxis = options.orientation === 'horizontal' ? 'horizontal' : 'vertical'
  const items = Array.isArray(options.items) ? options.items : []
  checkItems('SortableList', items)
  const ordered = sortableListItems(items, state.value)
  const keys = ordered.map(keyOf)
  const count = ordered.length
  const locked = !!options.disabled
  // A drag whose item is gone, or has moved meanwhile, is read again from the list as it is.
  const drag = (() => {
    const now = state.drag
    if (!now) return null
    const from = keys.indexOf(now.key)
    if (from < 0) return null
    return { ...now, from, over: Math.min(Math.max(0, now.over), count - 1) }
  })()
  const shown = drag ? dragMove(ordered, drag.from, drag.over) : ordered
  const dragging = drag ? (ordered[drag.from] ?? null) : null
  const ids = {
    label: `${id}-label`,
    content: `${id}-content`,
    instructions: `${id}-instructions`,
    status: `${id}-status`,
    overlay: `${id}-overlay`,
  }
  const value = ordered.map((item) => item.value)

  /** The list as it is when an event comes, which may be after this render. */
  const now = () => {
    const latest = runtime.latest as unknown as {
      state: SortableListState<Item>
      actions: SortableListActions<Item>
    }
    const list = sortableListItems(
      Array.isArray(latest.state.options.items) ? latest.state.options.items : [],
      latest.state.value,
    )
    return { ...latest, list, keys: list.map(keyOf) }
  }
  const content = () => document.getElementById(ids.content)
  /** Whether the item may be picked up, by the list as it is now: an old handler may come late. */
  const movable = (item: Item) => !now().state.options.disabled && !item.disabled
  const allowed = (list: Item[], from: number, to: number) => {
    if (from === to) return true
    const item = list[from]
    const canMove = now().state.options.canMove
    return !item || !canMove || canMove({ value: item.value, item, from, to })
  }
  const say = (text: string) => {
    const { state: latest, actions: act } = now()
    // The same words again would not be said: a space at the end makes them new.
    const next = text === (runtime.said ?? latest.announcement) ? `${text}\u00a0` : text
    runtime.said = next
    act.announce(next)
  }
  const setDrag = (next: SortableDrag | null) => {
    runtime.drag = next
    now().actions.setDrag(next)
  }
  const slideNext = () => {
    const list = content()
    if (list) runtime.before = dragMeasure(byKey(list))
  }

  /** Puts the item down where the drag is, or back where it was. */
  const finish = (drop: boolean) => {
    const { state: latest, actions: act, list } = now()
    const current = runtime.drag
    runtime.outside?.()
    runtime.outside = undefined
    if (!current) return
    const from = list.findIndex((item) => keyOf(item) === current.key)
    const item = list[from]
    slideNext()
    setDrag(null)
    if (!item) return
    const to = current.over
    // A list disabled while the item was held does not take it, nor one that changed meanwhile.
    const same = !!runtime.order && sameKeys(runtime.order, list.map(keyOf))
    if (drop && same && !latest.options.disabled && allowed(list, from, to)) {
      // Put down where it was picked up, it is put down all the same: the order stays.
      if (to !== from)
        act.commit(
          dragMove(list, from, to).map((one) => one.value),
          { value: item.value, item, from, to },
        )
      say(words.dropped(item.label, to, list.length))
    } else say(words.canceled(item.label, from, list.length))
  }

  /** Where the dragged item would go for the pointer now, and the list drawn that way. */
  const aim = () => {
    const list = content()
    const { list: items } = now()
    const current = runtime.drag
    if (!list || !current || !runtime.point || !runtime.slots) return
    const rtl = dragRtl(list)
    const start = dragOffset(list, runtime.point, axis, rtl) - (runtime.grab ?? 0)
    const to = dragTarget(runtime.slots, current.from, start)
    if (to === current.over || !allowed(items, current.from, to)) return
    slideNext()
    setDrag({ ...current, over: to })
    const item = items[current.from]
    if (item) say(words.moved(item.label, to, items.length))
  }

  const beginPointer = (key: string, element: HTMLElement, point: DragPoint) => {
    const list = content()
    // Without its overlay part on the page, the copy goes to the end of the page.
    const host = document.getElementById(ids.overlay) ?? document.body
    const { list: items, keys: order } = now()
    const from = order.indexOf(key)
    const item = items[from]
    if (!list || !host || !item || !movable(item)) return
    const rtl = dragRtl(list)
    runtime.slots = dragSlots(list, itemElements(list), axis, rtl)
    runtime.grab = dragOffset(list, point, axis, rtl) - (runtime.slots[from]?.start ?? 0)
    runtime.point = point
    runtime.copy = dragCopy(element, host, point)
    const box = dragScrollBox(list, axis)
    runtime.order = order
    setDrag({ key, from, over: from, mode: 'pointer' })
    say(words.picked(item.label, from, items.length))
    // At an edge the list scrolls on its own, and the target follows it.
    const tick = () => {
      if (runtime.point && dragScrollEdge(box, runtime.point, axis)) aim()
      runtime.frame = requestAnimationFrame(tick)
    }
    runtime.frame = requestAnimationFrame(tick)
  }

  const endPointer = (drop: boolean) => {
    if (runtime.frame !== undefined) cancelAnimationFrame(runtime.frame)
    runtime.frame = undefined
    const key = runtime.drag?.key
    if (runtime.copy && key !== undefined) runtime.landing = { copy: runtime.copy, key }
    runtime.copy = undefined
    runtime.point = undefined
    runtime.stop = undefined
    finish(drop)
  }

  const beginKeys = (key: string) => {
    const { list: items, keys: order } = now()
    const from = order.indexOf(key)
    const item = items[from]
    if (!item || !movable(item)) return
    runtime.order = order
    setDrag({ key, from, over: from, mode: 'keyboard' })
    runtime.focus = key
    say(words.picked(item.label, from, items.length))
    // A press anywhere else ends it, as if the move were called off.
    const elsewhere = (event: Event) => {
      const handle = (event.target as Element | null)?.closest?.(handlePart)
      if (handle?.closest(itemPart)?.getAttribute('data-value') === key) return
      // The focus goes where the press puts it.
      runtime.focus = undefined
      finish(false)
    }
    addEventListener('pointerdown', elsewhere, true)
    runtime.outside = () => removeEventListener('pointerdown', elsewhere, true)
  }

  /** The place a key takes the item to, passing over the places it may not go. */
  const stepTo = (key: string, from: number, over: number, list: Item[], rtl: boolean) => {
    const target = dragStep(over, list.length, key, axis, rtl)
    if (target === null) return null
    if (key === 'Home' || key === 'End') {
      // From the far end back toward where it is: the first place it may go.
      const toward = Math.sign(over - target)
      for (let at = target; at !== over; at += toward) if (allowed(list, from, at)) return at
      return over
    }
    const toward = Math.sign(target - over)
    if (!toward) return over
    for (let at = target; at >= 0 && at < list.length; at += toward)
      if (allowed(list, from, at)) return at
    return over
  }

  const onHandleKey = (key: string, event: KeyboardEvent) => {
    const { list } = now()
    const current = runtime.drag
    const press = event.key === ' ' || event.key === 'Enter'
    // A held key would put the item down and pick it up again, over and over.
    if (press && event.repeat) {
      event.preventDefault()
      return
    }
    if (!current) {
      if (!press) return
      event.preventDefault()
      beginKeys(key)
      return
    }
    if (current.key !== key || current.mode !== 'keyboard') return
    if (press) {
      event.preventDefault()
      finish(true)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      finish(false)
      return
    }
    if (event.key === 'Tab') {
      // The focus goes on as Tab takes it.
      runtime.focus = undefined
      finish(false)
      return
    }
    const box = content()
    const to = stepTo(event.key, current.from, current.over, list, !!box && dragRtl(box))
    if (to === null) return
    event.preventDefault()
    if (to === current.over) return
    slideNext()
    setDrag({ ...current, over: to })
    const item = list[current.from]
    if (item) say(words.moved(item.label, to, list.length))
  }

  const api: SortableListApi<Item, Props> = {
    items: shown,
    value,
    dragging,
    formValues: options.name ? value.map(String) : [],
    instructions: words.instructions,
    announcement: state.announcement,
    setValue(order) {
      now().actions.commit(order)
    },
    settle() {
      const current = runtime.drag
      // The places the drag was measured on are gone: it is called off, and the items slide
      // and the copy lands once the list is drawn again without it.
      if (current && runtime.order && !sameKeys(runtime.order, now().keys)) {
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
        const item = byKey(list).find(([key]) => key === focus)?.[1]
        const handle = item?.querySelector<HTMLElement>(handlePart)
        // Moved by the keys, it stays in view and keeps the focus, if moving it lost the focus.
        const active = document.activeElement
        const lost = !active || active === document.body || list.contains(active)
        if (handle && lost && active !== handle) handle.focus({ preventScroll: true })
        item?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
        if (!runtime.drag) runtime.focus = undefined
      }
    },
    getRootProps: () =>
      part('root', {
        id,
        'data-orientation': axis,
        'data-dragging': drag ? drag.mode : undefined,
        'data-disabled': flag(locked),
      }),
    getLabelProps: () => part('label', { id: ids.label }),
    getContentProps: () =>
      part('content', {
        id: ids.content,
        'aria-labelledby': state.labelled ? ids.label : undefined,
        'data-orientation': axis,
      }),
    getItemProps: ({ item }) => {
      const key = keyOf(item)
      const off = locked || !!item.disabled
      return part('item', {
        'data-value': key,
        // How it is moved: under a copy that follows the pointer, or itself by the keys.
        'data-dragging': drag && drag.key === key ? drag.mode : undefined,
        'data-disabled': flag(off),
        onPointerDown(event: PointerEvent) {
          // The app's own handler called it off.
          if (off || event.defaultPrevented || event.button !== 0 || runtime.drag) return
          const element = event.currentTarget as HTMLElement
          // A press on an item of a list inside this item is that item's own.
          if ((event.target as Element | null)?.closest?.(itemPart) !== element) return
          if (!dragStartsFrom(event.target, element, handlePart)) return
          const onHandle = !!(event.target as Element).closest(handlePart)
          // A mouse would select text and drag pictures before the drag starts.
          if (event.pointerType !== 'touch') event.preventDefault()
          // React gives its own event; the pointer is followed on the page's.
          const native = (event as { nativeEvent?: PointerEvent }).nativeEvent ?? event
          // A press that never became a drag stops being followed now.
          runtime.stop?.()
          runtime.stop = dragFollow(native, {
            handle: onHandle,
            onStart: (point) => beginPointer(key, element, point),
            onMove: (point) => {
              runtime.point = point
              runtime.copy?.move(point)
              aim()
            },
            onEnd: endPointer,
          })
        },
      })
    },
    getHandleProps: ({ item }) => {
      const key = keyOf(item)
      const off = locked || !!item.disabled
      return part('handle', {
        type: 'button',
        'aria-label': words.handle(item.label),
        'aria-describedby': ids.instructions,
        disabled: off,
        'data-disabled': flag(off),
        // A finger on the handle drags at once instead of scrolling the page.
        style: { touchAction: 'none' },
        onKeyDown(event: KeyboardEvent) {
          if (!off && !event.defaultPrevented) onHandleKey(key, event)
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
    getHiddenInputProps: (one) =>
      part('hidden-input', { type: 'hidden', name: options.name, form: options.form, value: one }),
  }
  runtimes.set(api, runtime)
  return api
}
