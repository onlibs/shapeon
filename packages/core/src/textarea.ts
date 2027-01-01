/**
 * Makes a `<textarea>` as high as its text, from its `rows` up to its `max-height`. Returns a
 * function that stops and puts back the styles it changed.
 *
 * Its corner can still be dragged. While the pointer is held, the height is the pointer's, and
 * never less than the text needs. A drag that makes it taller keeps that height as its least, and
 * more text grows it past that; a drag back down to the text gives the height to the text again.
 */
export function growWithText(element: HTMLTextAreaElement | null): (() => void) | undefined {
  if (!element) return
  const view = element.ownerDocument.defaultView
  if (!view) return
  const style = element.style
  // What was there before: put back when it stops.
  const before = { height: style.height, overflowY: style.overflowY, minHeight: style.minHeight }
  const ownValue = Object.getOwnPropertyDescriptor(element, 'value')
  /** The height it last set, to tell it from a height that a drag of the corner set. */
  let set = ''
  /** The height a drag left, in pixels: the least it is from then on. */
  let least = 0
  /** The height of the text when it was last measured: a drag does not go under it. */
  let floor = 0
  let frame = 0
  let held = false
  let stopped = false

  /** How high the text is, and the `max-height`. Leaves the height at `auto`. */
  const natural = () => {
    const computed = view.getComputedStyle(element)
    const px = (value: string) => Number.parseFloat(value) || 0
    style.minHeight = before.minHeight
    style.height = 'auto'
    const text =
      computed.boxSizing === 'content-box'
        ? element.scrollHeight - px(computed.paddingTop) - px(computed.paddingBottom)
        : element.scrollHeight + px(computed.borderTopWidth) + px(computed.borderBottomWidth)
    const most = Number.parseFloat(computed.maxHeight)
    return { text, most: Number.isFinite(most) ? most : Number.POSITIVE_INFINITY }
  }

  const measure = () => {
    frame = 0
    // While the corner is dragged, the height is the pointer's. A text area that is not drawn
    // (`display: none`, or not on the page) has no height to read: it is measured once it shows.
    if (stopped || held || !element.isConnected || !element.scrollHeight) return
    const { text, most } = natural()
    // Past its `max-height`, it scrolls.
    style.overflowY = text > most ? 'auto' : 'hidden'
    floor = Math.min(text, most)
    set = `${Math.min(Math.max(text, least), most)}px`
    style.height = set
  }
  /** Measures once, in the next frame, however many changes come before it. */
  const fit = () => {
    if (stopped || frame) return
    frame = view.requestAnimationFrame(measure)
  }

  const listen = (on: boolean) => {
    const method = on ? 'addEventListener' : 'removeEventListener'
    view[method]('pointerup', release, true)
    view[method]('pointercancel', release, true)
    // A pointer let go outside a window that lost focus, or over a menu (Ctrl and a click on a
    // Mac), may never say so.
    view[method]('blur', release)
    view[method]('contextmenu', release, true)
  }
  function release() {
    listen(false)
    if (!held) return
    held = false
    style.minHeight = before.minHeight
    const dragged = style.height
    if (dragged !== set) {
      const height = Number.parseFloat(dragged)
      least = height > floor ? height : 0
    }
    fit()
  }
  const press = (event: PointerEvent) => {
    // Only the main button drags the corner; another one may never be let go of here.
    if (event.button !== 0 || held || stopped) return
    held = true
    // The height the text had when it was last measured. Measured here, at `auto`, it would let
    // Chromium make the text area no smaller during this drag.
    if (floor) style.minHeight = `${floor}px`
    listen(true)
  }

  // A value set by the app fires no `input`: its setter measures too. An own `value` that may not
  // be changed is left as it is.
  const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')
  const base = ownValue?.set ? ownValue : proto
  const hook: PropertyDescriptor | undefined =
    base?.set && ownValue?.configurable !== false
      ? {
          configurable: true,
          enumerable: base.enumerable ?? true,
          get() {
            return base.get?.call(this)
          },
          set(next: string) {
            base.set?.call(this, next)
            fit()
          },
        }
      : undefined
  if (hook) Object.defineProperty(element, 'value', hook)

  element.addEventListener('input', fit)
  element.addEventListener('pointerdown', press)
  element.form?.addEventListener('reset', fit)
  // A new width wraps the text again; so do new `rows`, a new placeholder and fonts that load.
  const resized = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(fit) : null
  resized?.observe(element)
  const changed =
    typeof view.MutationObserver === 'function' ? new view.MutationObserver(fit) : null
  changed?.observe(element, { attributes: true, attributeFilter: ['rows', 'placeholder'] })
  const fonts = element.ownerDocument.fonts
  fonts?.addEventListener?.('loadingdone', fit)
  fit()

  return () => {
    if (stopped) return
    stopped = true
    if (frame) view.cancelAnimationFrame(frame)
    listen(false)
    element.removeEventListener('input', fit)
    element.removeEventListener('pointerdown', press)
    element.form?.removeEventListener('reset', fit)
    resized?.disconnect()
    changed?.disconnect()
    fonts?.removeEventListener?.('loadingdone', fit)
    // Put back only its own hook: one set on it later (a second `growWithText`) stays.
    if (hook && Object.getOwnPropertyDescriptor(element, 'value')?.set === hook.set) {
      if (ownValue) Object.defineProperty(element, 'value', ownValue)
      else Reflect.deleteProperty(element, 'value')
    }
    Object.assign(style, before)
  }
}
