import type { Attrs } from './attrs'

/** Where a popup stands: next to which side of its trigger, and which edges are in line. */
export type Placement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end'

/** Options of every popup that stands next to a trigger. */
export interface PopupOptions {
  /** Whether it is open. Set it together with `onOpenChange` to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /** Space between the trigger and the popup, in pixels. Default 8. */
  offset?: number | undefined
  /** Direction of the text and of the arrow keys. Default: that of the page. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const popupOptionKeys: Record<keyof PopupOptions, true> = {
  open: true,
  defaultOpen: true,
  offset: true,
  dir: true,
}

/**
 * Style of the element around a popup. What the engine measures gets public names,
 * for `min-width` and `max-height` in CSS.
 */
/** Whether the engine has placed a popup: until then its size has no limit of the page. */
export function placed(content: Element): boolean {
  const positioner = content.parentElement
  return (
    !!positioner &&
    getComputedStyle(positioner).getPropertyValue('--available-height').trim() !== ''
  )
}

export function positionerStyle(attrs: Attrs): Attrs {
  return {
    style: {
      ...(attrs.style as object),
      '--shapeon-anchor-width': 'var(--reference-width)',
      '--shapeon-available-height': 'var(--available-height)',
    },
  }
}
