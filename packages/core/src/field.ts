import { type Attrs, flag, joinIds, type Normalize } from './attrs'

export interface FieldOptions {
  /** Id of the control (input, select). Default: generated. */
  controlId?: string | undefined
  /** Disables the control inside, unless it sets `disabled` itself. */
  disabled?: boolean | undefined
  /** Makes the control inside read-only, unless it sets that itself. */
  readOnly?: boolean | undefined
  /** Makes the control inside required, unless it sets that itself; the label gets `data-required`. */
  required?: boolean | undefined
  /** The value has an error: `FieldError` shows and the control is marked invalid. */
  invalid?: boolean | undefined
}

export const fieldOptionKeys: Record<keyof FieldOptions, true> = {
  controlId: true,
  disabled: true,
  readOnly: true,
  required: true,
  invalid: true,
}

/** Parts of a field that only count once they are on the page. */
export type FieldPart = 'description' | 'error'

/** What a control inside a field takes over from it. */
export interface FieldControl {
  controlId: string
  labelId: string
  describedBy: string | undefined
  disabled: boolean | undefined
  readOnly: boolean | undefined
  required: boolean | undefined
  invalid: boolean | undefined
}

export interface FieldApi {
  invalid: boolean
  control: FieldControl
  getRootProps(): Attrs
  getLabelProps(): Attrs
  getDescriptionProps(): Attrs
  getErrorProps(): Attrs
}

export function connectField(
  id: string,
  options: FieldOptions,
  rendered: Record<FieldPart, boolean>,
  normalize: Normalize,
): FieldApi {
  const { disabled, readOnly, required, invalid } = options
  const controlId = options.controlId ?? `${id}-control`
  const labelId = `${id}-label`
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`
  const state = {
    'data-disabled': flag(disabled),
    'data-readonly': flag(readOnly),
    'data-required': flag(required),
    'data-invalid': flag(invalid),
  }
  return {
    invalid: Boolean(invalid),
    control: {
      controlId,
      labelId,
      describedBy: joinIds(
        rendered.description && descriptionId,
        invalid && rendered.error && errorId,
      ),
      disabled,
      readOnly,
      required,
      invalid,
    },
    getRootProps: () => ({ 'data-shapeon': 'field', ...state }),
    getLabelProps: () =>
      normalize.label({
        'data-shapeon': 'field-label',
        id: labelId,
        htmlFor: controlId,
        ...state,
      }) as Attrs,
    getDescriptionProps: () => ({
      'data-shapeon': 'field-description',
      id: descriptionId,
      ...state,
    }),
    // Polite: an error that appears while typing does not interrupt the screen reader.
    getErrorProps: () => ({ 'data-shapeon': 'field-error', id: errorId, 'aria-live': 'polite' }),
  }
}

export interface InputState {
  id?: unknown
  disabled?: unknown
  readOnly?: unknown
  required?: unknown
  describedBy?: unknown
}

/** Attributes of a text control. Its own attributes win over those of the field. */
export function inputAttrs(
  part: 'input' | 'textarea',
  own: InputState,
  field: FieldControl | undefined,
  normalize: Normalize,
): Attrs {
  const pick = (value: unknown, inherited: boolean | undefined) =>
    ((value ?? inherited) as boolean | undefined) || undefined
  const disabled = pick(own.disabled, field?.disabled)
  const readOnly = pick(own.readOnly, field?.readOnly)
  return normalize.input({
    'data-shapeon': part,
    // The label of the field points at this id, so inside a field it always wins.
    id: field?.controlId ?? (own.id as string | undefined),
    disabled,
    readOnly,
    required: pick(own.required, field?.required),
    'aria-invalid': field?.invalid || undefined,
    'aria-describedby': joinIds(own.describedBy, field?.describedBy),
    'data-disabled': flag(disabled),
    'data-readonly': flag(readOnly),
    'data-invalid': flag(field?.invalid),
  }) as Attrs
}
