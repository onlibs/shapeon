import { type Attrs, flag, joinIds, keysOf } from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'
import type { ItemValue } from './items'

/** What a checkbox and a switch have in common. */
export interface ToggleOptions extends ControlOptions {
  /** Whether it is on. Set it together with the change handler to control it. */
  checked?: boolean | undefined
  /** On at first, when `checked` is not set. A form reset returns to it. */
  defaultChecked?: boolean | undefined
  /** What a form sends while it is on. Default `on`, as in HTML. Nothing is sent while it is off. */
  value?: ItemValue | undefined
}

export const toggleOptionKeys: Record<keyof ToggleOptions, true> =
  /* @__PURE__ */ keysOf<ToggleOptions>(() => ({
    ...controlOptionKeys,
    checked: true,
    defaultChecked: true,
    value: true,
  }))

/** The label is around the input, so the browser measures the hidden input from it. */
export const around: Attrs = { style: { position: 'relative' } }

/**
 * The native input lies over the whole label, not seen and not pressed itself. As a dot of one
 * pixel it has no place on the screen: the browser puts its "fill this in" bubble over the text
 * and screen readers do not find it by touch.
 */
export const overLabel: Attrs = {
  style: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    margin: 0,
    opacity: 0,
    pointerEvents: 'none',
  },
}

/**
 * The browser changes an input on a click before the app agrees. When the app keeps the old
 * value, the input has to go back: a form would send it, and the next click would do nothing.
 */
export function afterClick(
  onClick: unknown,
  restore: (input: HTMLInputElement) => void,
): (event: Event) => void {
  return (event) => {
    const input = event.currentTarget as HTMLInputElement
    ;(onClick as (event: Event) => void)(event)
    // Later than the render that the handler of the app asks for.
    setTimeout(() => restore(input))
  }
}

/** Attributes of the native input inside a checkbox or a switch. */
export function toggleInput(
  attrs: Attrs,
  options: { invalid?: boolean | undefined; readOnly?: boolean | undefined },
  field: FieldControl | undefined,
  state: () => boolean | 'indeterminate',
): Attrs {
  return {
    ...attrs,
    ...overLabel,
    'aria-invalid': options.invalid || undefined,
    'aria-readonly': options.readOnly || undefined,
    'aria-describedby': joinIds(field?.describedBy),
    onClick: afterClick(attrs.onClick, (input) => {
      input.checked = state() === true
      input.indeterminate = state() === 'indeterminate'
    }),
  }
}

/** A disabled `<fieldset>` around the control disables it too. */
export const disabledBy = (disabled: unknown): Attrs => ({ 'data-disabled': flag(disabled) })
