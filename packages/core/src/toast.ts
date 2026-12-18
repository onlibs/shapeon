import { type Attrs, flag, type Normalize, warn } from './attrs'
import { idOf } from './control'
import { afterExit } from './exit'
import { liveRole, type MessageType } from './live'
import { isModalOpen, modal } from './outside'
import type { Placement } from './popup'
import { en, type Texts } from './texts'

/** `loading` stays until you change or close it. */
export type ToastType = MessageType | 'loading'

/** The part of an event that decides whether a toast closes. */
export interface ToastClickEvent {
  readonly defaultPrevented: boolean
  preventDefault(): void
}

export interface ToastAction<Content = unknown> {
  label: Content
  /** The toast closes after it. `event.preventDefault()` keeps it open. */
  onClick: (event: ToastClickEvent) => void
}

export interface ToastOptions<Content = unknown> {
  /** Showing a toast with the same id again changes it in its place. */
  id?: string | undefined
  type?: ToastType | undefined
  title?: Content | undefined
  description?: Content | undefined
  /**
   * Milliseconds on the screen. The time stops under the pointer, with keyboard focus inside
   * and in a hidden tab. `Infinity` or `0`: it stays until it is closed. Default: that of the
   * `Toaster`.
   */
  duration?: number | undefined
  /** One button. What it does must be possible somewhere else too: the toast goes away. */
  action?: ToastAction<Content> | undefined
  /** Whether it has a button that closes it. Default true. */
  closable?: boolean | undefined
  /** Called once when it closes, whoever closed it. */
  onClose?: (() => void) | undefined
}

/** A text alone is the title. */
export type ToastInput<Content = unknown> = string | ToastOptions<Content>

/** A toast as it is drawn. */
export interface ToastData<Content = unknown> extends ToastOptions<Content> {
  id: string
  duration: number
  closable: boolean
  /** False while its closing animation runs. */
  open: boolean
}

type Result<Content, Value> =
  | ToastInput<Content>
  | ((value: Value) => ToastInput<Content> | undefined)

export interface ToastPromiseMessages<Content = unknown, Value = unknown> {
  loading: ToastInput<Content>
  /** Without it the toast closes. */
  success?: Result<Content, Value> | undefined
  /** Without it the toast closes, and an error that nobody handles reaches the app. */
  error?: Result<Content, unknown> | undefined
}

export interface ToasterState<Content = unknown> {
  /** Those on the page, the newest first. */
  toasts: readonly ToastData<Content>[]
  /** Whether their time is stopped. */
  paused: boolean
  /** The id of the region that shows them. */
  region: string | undefined
}

/** What the store needs to know from the region that shows its toasts. */
export interface ToasterTiming {
  /** Milliseconds on the screen. Default 5000. `Infinity` or `0`: until it is closed. */
  duration?: number | undefined
  /** How many are on the screen at once; the others wait for their turn. Default 5. */
  max?: number | undefined
  /** Keys that move the focus to the toasts, and Escape moves it back. Default `Alt+T`. */
  hotkey?: string | false | undefined
}

/** Shows messages from anywhere, also outside of components. */
export interface ToastStore<Content = unknown> {
  /** Returns the id of the toast. Does nothing on the server. */
  show(toast: ToastInput<Content>): string
  info(toast: ToastInput<Content>): string
  success(toast: ToastInput<Content>): string
  warning(toast: ToastInput<Content>): string
  error(toast: ToastInput<Content>): string
  loading(toast: ToastInput<Content>): string
  /** Changes a toast that is open and starts its time again. */
  update(id: string, options: Omit<ToastOptions<Content>, 'id'>): void
  /** Closes one toast, or all of them. */
  dismiss(id?: string): void
  /**
   * Shows how some work goes, in one toast; the result too if the toast was closed before. Returns
   * the result of the work, and its error. A Vue handler that returns it reports the error once
   * more: write `() => { toaster.promise(…) }`.
   */
  promise<Value>(
    work: PromiseLike<Value> | (() => PromiseLike<Value>),
    messages: ToastPromiseMessages<Content, Value>,
  ): Promise<Value>
  /** @internal */
  subscribe(listener: () => void): () => void
  /** @internal */
  getState(): ToasterState<Content>
  /** @internal A region is on the page, or its options have changed. The last one shows the toasts. */
  attach(region: string, timing: ToasterTiming): void
  /** @internal */
  detach(region: string): void
}

interface Item<Content> {
  options: ToastOptions<Content>
  toast: ToastData<Content>
  shown: boolean
  /** Milliseconds that are left, not counting since `since`. */
  left: number
  since: number
  timer: ReturnType<typeof setTimeout> | undefined
  cancelExit: (() => void) | undefined
}

/** A longer timer fires at once. */
const maxDelay = 2 ** 31 - 1

const toastId = (region: string, id: string) => idOf(region, id)

/** Whether a key press is the one described as `Alt+T`. */
export function isHotkey(hotkey: string, event: KeyboardEvent): boolean {
  const keys = hotkey.toLowerCase().split(/\s*\+\s*/)
  const key = keys.pop()
  // With Alt a Mac types another character, and other alphabets have no such letter. A browser
  // that fills a form in sends presses without a key.
  const code = event.code?.toLowerCase()
  return (
    (code === `key${key}` || code === `digit${key}` || event.key?.toLowerCase() === key) &&
    keys.includes('alt') === event.altKey &&
    keys.includes('ctrl') === event.ctrlKey &&
    keys.includes('meta') === event.metaKey &&
    keys.includes('shift') === event.shiftKey
  )
}

/** Makes a place for messages. A `Toaster` shows them. */
export function createToastStore<Content>(): ToastStore<Content> {
  /** The oldest first. */
  const items: Item<Content>[] = []
  const regions: { id: string; timing: ToasterTiming }[] = []
  const listeners = new Set<() => void>()
  /** The work that each toast shows now. */
  const works = new Map<string, object>()
  let state: ToasterState<Content> = { toasts: [], paused: false, region: undefined }
  let count = 0
  let hovered = false
  /** With the keyboard. A click leaves focus too, and the time would stop for good. */
  let focused = false
  /** What had the focus before the toasts. */
  let previous: HTMLElement | null = null
  let releaseTrap: (() => void) | undefined
  let unlisten: (() => void) | undefined

  const find = (id: string) => items.find((item) => item.toast.id === id)
  const current = () => regions[regions.length - 1]
  const regionElement = () => document.getElementById(current()?.id ?? '')
  const isInside = (target: EventTarget | null) =>
    target instanceof Node && Boolean(regionElement()?.contains(target))

  /** The toast that options describe. */
  const resolve = (id: string, options: ToastOptions<Content>): ToastData<Content> => ({
    ...options,
    id,
    duration:
      options.duration ??
      (options.type === 'loading'
        ? Number.POSITIVE_INFINITY
        : (current()?.timing.duration ?? 5000)),
    closable: options.closable ?? true,
    open: true,
  })

  const stopTimer = (item: Item<Content>) => {
    if (item.timer === undefined) return
    clearTimeout(item.timer)
    item.timer = undefined
    item.left -= performance.now() - item.since
  }

  /** Makes everything follow the list: what is shown, the timers, the listeners. */
  const sync = () => {
    const region = current()
    if (region) {
      const max = Math.max(1, region.timing.max ?? 5) || 1
      let shown = items.filter((item) => item.shown).length
      for (const item of items) {
        if (item.shown || shown >= max) continue
        item.shown = true
        item.toast = resolve(item.toast.id, item.options)
        item.left = item.toast.duration
        shown++
      }
    }
    const visible = region ? items.filter((item) => item.shown) : []
    if (visible.length === 0) {
      hovered = focused = false
      previous = null
      releaseTrap?.()
      releaseTrap = undefined
      unlisten?.()
      unlisten = undefined
    } else unlisten ??= listen()
    const paused = visible.length > 0 && (hovered || focused || document.hidden)
    for (const item of items) {
      const { open, duration } = item.toast
      if (!region || !item.shown || !open || paused || !(duration > 0 && duration <= maxDelay))
        stopTimer(item)
      else if (item.timer === undefined) {
        item.since = performance.now()
        item.timer = setTimeout(() => close(item), item.left)
      }
    }
    const toasts = visible.map((item) => item.toast).reverse()
    if (
      state.paused === paused &&
      state.region === region?.id &&
      state.toasts.length === toasts.length &&
      state.toasts.every((toast, index) => toast === toasts[index])
    )
      return
    state = { toasts, paused, region: region?.id }
    for (const listener of [...listeners]) listener()
  }

  const remove = (item: Item<Content>) => {
    const index = items.indexOf(item)
    if (index >= 0) items.splice(index, 1)
    sync()
  }

  const close = (item: Item<Content>) => {
    if (!item.toast.open) return
    stopTimer(item)
    item.toast = { ...item.toast, open: false }
    const region = item.shown ? current() : undefined
    const element = region && document.getElementById(toastId(region.id, item.toast.id))
    if (element) {
      keepFocus(element)
      item.cancelExit = afterExit(element, () => remove(item))
      sync()
    } else remove(item)
    try {
      item.options.onClose?.()
    } catch (error) {
      // The app hears of it, but other toasts still close and the result of a work stays.
      queueMicrotask(() => {
        throw error
      })
    }
  }

  /** The focus returns to where it was before the toasts. */
  const leave = () => {
    const target = previous
    previous = null
    releaseTrap?.()
    releaseTrap = undefined
    if (target?.isConnected) target.focus({ preventScroll: true })
    else if (isInside(document.activeElement)) (document.activeElement as HTMLElement).blur()
  }

  /** A toast that closes takes its buttons away: somebody on them must not lose their place. */
  const keepFocus = (element: Element) => {
    if (!element.contains(document.activeElement)) return
    if (focused && items.some((item) => item.shown && item.toast.open)) regionElement()?.focus()
    else leave()
  }

  const enter = () => {
    const region = regionElement()
    const active = document.activeElement as HTMLElement | null
    if (!region || region.contains(active)) return
    previous = active === document.body ? null : active
    releaseTrap?.()
    // A modal dialog pulls the focus back, unless the toasts hold it the same way.
    releaseTrap = isModalOpen()
      ? modal.trapFocus?.(region, { initialFocus: () => region, returnFocusOnDeactivate: false })
      : undefined
    if (!releaseTrap) region.focus()
  }

  /** On the window: before every handler of the page, also those of an open dialog. */
  const listen = () => {
    const set = (nextHovered: boolean, nextFocused: boolean) => {
      if (hovered === nextHovered && focused === nextFocused) return
      hovered = nextHovered
      focused = nextFocused
      sync()
    }
    const handlers: { [Type in keyof WindowEventMap]?: (event: WindowEventMap[Type]) => void } = {
      // Enter and leave events do not come when the element under the pointer is removed.
      pointerover: (event) => set(isInside(event.target), focused),
      pointerout: (event) => set(isInside(event.relatedTarget), focused),
      pointerdown: (event) => {
        if (!releaseTrap || isInside(event.target)) return
        releaseTrap()
        releaseTrap = undefined
      },
      focusin: (event) => {
        if (!isInside(event.target)) {
          previous = null
          set(hovered, false)
          return
        }
        if (event.relatedTarget && !isInside(event.relatedTarget))
          previous = event.relatedTarget as HTMLElement
        set(hovered, (event.target as Element).matches(':focus-visible'))
      },
      focusout: (event) => set(hovered, focused && event.relatedTarget !== null),
      keydown: (event) => {
        if (event.isComposing) return
        const hotkey = current()?.timing.hotkey ?? 'Alt+T'
        if (event.key === 'Escape' && isInside(event.target)) {
          // Only this: an open dialog under the toasts stays.
          event.stopPropagation()
          leave()
        } else if (hotkey && isHotkey(hotkey, event)) {
          event.preventDefault()
          enter()
        }
      },
    }
    const entries = Object.entries(handlers) as [string, (event: Event) => void][]
    for (const [type, handler] of entries) window.addEventListener(type, handler, true)
    document.addEventListener('visibilitychange', sync)
    return () => {
      for (const [type, handler] of entries) window.removeEventListener(type, handler, true)
      document.removeEventListener('visibilitychange', sync)
    }
  }

  const show = (input: ToastInput<Content>, type?: ToastType, replaced?: string): string => {
    const given: ToastOptions<Content> =
      typeof input === 'string' ? { title: input as Content } : input
    const options = { ...given, type: given.type ?? type }
    const id = replaced ?? options.id ?? `toast-${++count}`
    // One server answers many people: a message that stays there would reach somebody else.
    if (typeof document === 'undefined') return id
    const toast = resolve(id, options)
    const item = find(id)
    if (item) change(item, options)
    else {
      items.push({
        options,
        toast,
        shown: false,
        left: 0,
        since: 0,
        timer: undefined,
        cancelExit: undefined,
      })
      sync()
      if (regions.length === 0) warnLater()
    }
    return id
  }

  /** Also opens a toast again that was closing. */
  const change = (item: Item<Content>, options: ToastOptions<Content>) => {
    item.cancelExit?.()
    item.cancelExit = undefined
    stopTimer(item)
    item.options = options
    item.toast = resolve(item.toast.id, options)
    item.left = item.toast.duration
    sync()
  }

  let waiting = false
  const warnLater = () => {
    if (waiting) return
    waiting = true
    setTimeout(() => {
      waiting = false
      if (regions.length === 0 && items.length > 0)
        warn('A toast was shown, but there is no <Toaster> on the page.')
    }, 2000)
  }

  return {
    show: (toast) => show(toast),
    info: (toast) => show(toast, 'info'),
    success: (toast) => show(toast, 'success'),
    warning: (toast) => show(toast, 'warning'),
    error: (toast) => show(toast, 'error'),
    loading: (toast) => show(toast, 'loading'),
    update: (id, options) => {
      const item = find(id)
      if (item?.toast.open) change(item, { ...item.options, ...options })
    },
    dismiss: (id) => {
      // The newest first: those that wait for a place must not get one now.
      for (const item of [...items].reverse())
        if (id === undefined || item.toast.id === id) close(item)
    },
    promise: <Value>(
      work: PromiseLike<Value> | (() => PromiseLike<Value>),
      { loading, success, error }: ToastPromiseMessages<Content, Value>,
    ) => {
      // What `work` throws before its promise is a failure of the work too.
      const promise = new Promise<Value>((done) => {
        done(typeof work === 'function' ? work() : work)
      })
      const id = show(loading, 'loading')
      const own = {}
      works.set(id, own)
      const finish = <Value>(
        type: ToastType,
        result: Result<Content, Value> | undefined,
        value: Value,
      ) => {
        // The toast shows newer work now.
        if (works.get(id) !== own) return
        works.delete(id)
        let input: ToastInput<Content> | undefined
        try {
          input = typeof result === 'function' ? result(value) : result
        } finally {
          const item = find(id)
          if (input === undefined && item) close(item)
        }
        if (input !== undefined) show(input, type, id)
      }
      const shown = promise.then(
        (value) => {
          finish('success', success, value)
          return value
        },
        (reason) => {
          finish('error', error, reason)
          throw reason
        },
      )
      // Said by the toast. Without one, the app hears of it, unless it waits for the result.
      if (error !== undefined) shown.catch(() => {})
      return shown
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getState: () => state,
    attach: (id, timing) => {
      const region = regions.find((one) => one.id === id)
      if (region) region.timing = timing
      else regions.push({ id, timing })
      sync()
    },
    detach: (id) => {
      const index = regions.findIndex((one) => one.id === id)
      if (index < 0) return
      regions.splice(index, 1)
      // Nobody draws their closing any more.
      for (const item of items.filter((one) => !one.toast.open)) {
        item.cancelExit?.()
        items.splice(items.indexOf(item), 1)
      }
      sync()
    },
  }
}

/** Where the toasts stand on the screen. */
export type ToasterPlacement = Extract<Placement, `top${string}` | `bottom${string}`>

export interface ToasterOptions extends ToasterTiming {
  /** Default `bottom-end`. The newest toast is the nearest to the edge. */
  placement?: ToasterPlacement | undefined
  /** The name of the region for screen readers. Default: the provider's texts, else `Notifications`. */
  label?: string | undefined
  /** The name of the button that closes a toast. Default: the provider's texts, else `Close`. */
  closeLabel?: string | undefined
}

export const toasterOptionKeys: Record<keyof ToasterOptions, true> = {
  duration: true,
  max: true,
  hotkey: true,
  placement: true,
  label: true,
  closeLabel: true,
}

export interface ToasterApi<Content = unknown, Props = Attrs> {
  /** Those on the page, the newest first. */
  toasts: readonly ToastData<Content>[]
  /** The element around all toasts. Keep it on the page also when there are none. */
  getRegionProps(): Props
  getToastProps(toast: ToastData<Content>): Props
  getTitleProps(): Props
  getDescriptionProps(): Props
  getActionProps(toast: ToastData<Content>): Props
  getCloseProps(toast: ToastData<Content>): Props
}

const alignments = { start: 'flex-start', end: 'flex-end' }

/** A press with the mouse leaves the focus where it is, for example in a text being written. */
const stayFocused = (event: Event) => event.preventDefault()

export function connectToaster<Content, Props = Attrs>(
  store: ToastStore<Content>,
  id: string,
  state: ToasterState<Content>,
  options: ToasterOptions,
  normalize: Normalize,
  texts: Texts['toast'] = en.toast,
): ToasterApi<Content, Props> {
  const { placement = 'bottom-end', label = texts.region, hotkey = 'Alt+T' } = options
  const toasts = state.region === id ? state.toasts : []
  const [side, align] = placement.split('-') as ['top' | 'bottom', ('start' | 'end')?]
  const part = (name: string, attrs: Attrs) =>
    normalize.element({ ...attrs, 'data-shapeon': name }) as Props
  /** For the buttons of a toast. A second click, while it closes, does nothing. */
  const button = (toast: ToastData<Content>, onClick?: (event: ToastClickEvent) => void) => ({
    type: 'button',
    onMouseDown: stayFocused,
    onClick: (event: ToastClickEvent) => {
      if (event.defaultPrevented || !toast.open) return
      onClick?.(event)
      if (!event.defaultPrevented) store.dismiss(toast.id)
    },
  })
  return {
    toasts,
    getRegionProps: () =>
      part('toaster', {
        id,
        role: 'region',
        'aria-label': hotkey ? `${label} (${hotkey})` : label,
        'aria-live': 'polite',
        tabIndex: -1,
        'data-placement': placement,
        'data-paused': flag(state.paused && toasts.length > 0),
        style: {
          position: 'fixed',
          insetInline: 0,
          [side]: 0,
          zIndex: 'var(--shapeon-toaster-z-index, 2147483647)',
          display: 'flex',
          flexDirection: side === 'top' ? 'column' : 'column-reverse',
          alignItems: align ? alignments[align] : 'center',
          // The page under an empty place of the region can be used.
          pointerEvents: 'none',
        },
      }),
    getToastProps: (toast) =>
      part('toast-root', {
        id: toastId(id, toast.id),
        role: liveRole(toast.type),
        'aria-atomic': true,
        'data-type': toast.type,
        'data-state': toast.open ? 'open' : 'closed',
        style: {
          pointerEvents: 'auto',
          '--shapeon-toast-index': toasts.indexOf(toast),
          '--shapeon-toast-duration':
            toast.duration > 0 && toast.duration <= maxDelay ? `${toast.duration}ms` : undefined,
        },
      }),
    getTitleProps: () => part('toast-title', {}),
    getDescriptionProps: () => part('toast-description', {}),
    getActionProps: (toast) => part('toast-action', button(toast, toast.action?.onClick)),
    getCloseProps: (toast) =>
      part('toast-close', { ...button(toast), 'aria-label': options.closeLabel ?? texts.close }),
  }
}
