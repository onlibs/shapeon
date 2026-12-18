import type { Attrs } from './attrs'
import type { FieldControl } from './field'

/** Options that every form control has. */
export interface ControlOptions {
  /** Id of the control, for a `<label for>` somewhere else. Inside a `Field` the field sets it. */
  id?: string | undefined
  /** Takes no focus and no input, and the form does not send the value. */
  disabled?: boolean | undefined
  /** The value is shown and sent, but cannot be changed. */
  readOnly?: boolean | undefined
  /** The browser does not send the form while there is no value. */
  required?: boolean | undefined
  /** Marks the value as wrong, for screen readers and for your CSS (`data-invalid`). Inside a `Field`, an error sets it. */
  invalid?: boolean | undefined
  /** Sends the value with the form under this name. */
  name?: string | undefined
  /** Id of the form, when the control is outside of it. */
  form?: string | undefined
  /** Direction of the text and of the arrow keys. Default: that of the page. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const controlOptionKeys: Record<keyof ControlOptions, true> = {
  id: true,
  disabled: true,
  readOnly: true,
  required: true,
  invalid: true,
  name: true,
  form: true,
  dir: true,
}

/** Takes over from the field what the control does not set itself. */
export function inField<Options extends ControlOptions>(
  options: Options,
  field: FieldControl | undefined,
): Options {
  if (!field) return options
  return {
    ...options,
    disabled: options.disabled ?? field.disabled,
    readOnly: options.readOnly ?? field.readOnly,
    required: options.required ?? field.required,
    invalid: options.invalid ?? field.invalid,
  }
}

const focusKey = /^(aria-.*|on(focus|blur)|autofocus|tabindex)$/i

/**
 * Takes out the attributes that belong to the element with focus. A whole component is
 * written as one element, but `aria-label` on the one around the control says nothing.
 */
export function splitFocusAttrs(attrs: Attrs): [focus: Attrs, rest: Attrs] {
  const focus: Attrs = {}
  const rest: Attrs = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (focusKey.test(key)) focus[key] = value
    else rest[key] = value
  }
  return [focus, rest]
}

/** The name that the user gives counts more than ours or the text next to it. */
export function keepUserName(user: Attrs, own: Attrs): Attrs {
  return user['aria-label'] || user['aria-labelledby']
    ? { ...own, 'aria-label': undefined, 'aria-labelledby': undefined }
    : own
}

/** Values can have spaces, and a list of ids is split at spaces. */
export function idOf(...parts: string[]): string {
  return parts.join('-').replace(/[\s%]/g, (char) => `%${char.charCodeAt(0).toString(16)}`)
}
