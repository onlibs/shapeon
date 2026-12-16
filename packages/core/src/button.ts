import type { Attrs } from './attrs'

export interface ButtonOptions {
  /** The button cannot be used. */
  disabled?: boolean | undefined
  /**
   * Work started by the button is running: it keeps focus, is announced as busy and
   * ignores clicks, so a second click cannot send a form twice.
   */
  loading?: boolean | undefined
}

export const buttonOptionKeys: Record<keyof ButtonOptions, true> = { disabled: true, loading: true }

/**
 * @param native Whether the element is a real `<button>`. A link or a component has
 *   no `disabled`, so it is marked with ARIA and its clicks are stopped.
 */
export function buttonAttrs(options: ButtonOptions, native: boolean): Attrs {
  const { disabled = false, loading = false } = options
  const blocked = disabled || loading
  return {
    'data-shapeon': 'button',
    'data-loading': loading ? '' : undefined,
    'data-disabled': disabled ? '' : undefined,
    'aria-busy': loading || undefined,
    // `disabled` would drop focus while loading, so only the ARIA state is set then.
    'aria-disabled': (native ? loading && !disabled : blocked) || undefined,
    disabled: native && disabled ? true : undefined,
    // Capture: runs before every other click handler, also those of the button's content.
    onClickCapture: blocked
      ? (event: Event) => {
          event.preventDefault()
          event.stopPropagation()
        }
      : undefined,
  }
}
