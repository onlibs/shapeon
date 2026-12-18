/**
 * Connects a label, a description and an error to a form control.
 *
 * @packageDocumentation
 */

import {
  connectField,
  type FieldApi,
  type FieldOptions,
  type FieldPart,
  fieldOptionKeys,
  missingRoot,
  splitProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import { type ReactNode, useContext, useId, useLayoutEffect, useMemo, useState } from 'react'
import { FieldContext } from './internal/field-context'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { FieldOptions }

function useField(part: string): { api: FieldApi; register: (part: FieldPart) => () => void } {
  const field = useContext(FieldContext)
  if (!field) throw missingRoot(part, 'FieldRoot')
  return field
}

// The server does not run effects; its warning about them would be noise here.
const useIsomorphicLayoutEffect = typeof document === 'undefined' ? () => {} : useLayoutEffect

export type FieldRootProps = PartProps<'div', FieldOptions>

interface FieldBaseOptions extends FieldOptions {
  /** Parts known before they mount, so that the server's HTML already points at them. */
  known?: Record<FieldPart, boolean> | undefined
}

const FieldBase: PartComponent<'div', FieldBaseOptions> = /* @__PURE__ */ definePart<
  'div',
  FieldBaseOptions
>('FieldRoot', ({ known, ...props }, ref) => {
  const [options, rest] = splitProps<FieldOptions>(props, fieldOptionKeys)
  const id = useId()
  const [parts, setParts] = useState<Record<FieldPart, number>>({ description: 0, error: 0 })
  const [register] = useState(() => (part: FieldPart) => {
    const add = (count: number) =>
      setParts((current) => ({ ...current, [part]: current[part] + count }))
    add(1)
    return () => add(-1)
  })
  const { controlId, disabled, readOnly, required, invalid } = options
  const { description, error } = (known ?? {}) as Partial<Record<FieldPart, boolean>>
  const hasDescription = description || parts.description > 0
  const hasError = error || parts.error > 0
  const value = useMemo(
    () => ({
      api: connectField(
        id,
        { controlId, disabled, readOnly, required, invalid },
        { description: hasDescription, error: hasError },
        normalizeProps,
      ),
      register,
    }),
    [id, controlId, disabled, readOnly, required, invalid, hasDescription, hasError, register],
  )
  return (
    <FieldContext.Provider value={value}>
      {renderPart('div', rest, value.api.getRootProps(), ref)}
    </FieldContext.Provider>
  )
})

/** Holds the state that the control and the other parts share. */
export const FieldRoot: PartComponent<'div', FieldOptions> = FieldBase

export type FieldLabelProps = PartProps<'label'>

/** The label of the control; a click on it moves focus there. */
export const FieldLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'FieldLabel',
  (props, ref) => renderPart('label', props, useField('FieldLabel').api.getLabelProps(), ref),
)

export type FieldDescriptionProps = PartProps<'div'>

/** A hint, read by screen readers after the label. */
export const FieldDescription: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'FieldDescription',
  (props, ref) => {
    const { api, register } = useField('FieldDescription')
    useIsomorphicLayoutEffect(() => register('description'), [register])
    return renderPart('div', props, api.getDescriptionProps(), ref)
  },
)

export type FieldErrorProps = PartProps<'div'>

/** The error message. On the page only while the field is `invalid`. */
export const FieldError: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'FieldError',
  (props, ref) => {
    const { api, register } = useField('FieldError')
    useIsomorphicLayoutEffect(() => register('error'), [register])
    return api.invalid ? renderPart('div', props, api.getErrorProps(), ref) : null
  },
)

export interface FieldTexts {
  /** Names the control inside. */
  label?: ReactNode
  /** A hint under the label; screen readers read it with the control. */
  description?: ReactNode
  /** The message. Any non-empty value makes the field `invalid`. */
  error?: ReactNode
}

export type FieldProps = PartProps<'div', FieldOptions & FieldTexts>

/**
 * A whole field in one element.
 *
 * @example
 * ```tsx
 * <Field label="Email" description="We never share it." error={errors.email}>
 *   <Input name="email" type="email" />
 * </Field>
 * ```
 */
export const Field: PartComponent<'div', FieldOptions & FieldTexts> = /* @__PURE__ */ definePart(
  'Field',
  (props, ref) => {
    const { label, description, error, invalid, children, ...rest } = props as FieldProps
    return (
      <FieldBase
        {...rest}
        ref={ref as never}
        invalid={invalid ?? Boolean(error)}
        known={{ description: isShown(description), error: true }}
      >
        {isShown(label) && <FieldLabel>{label}</FieldLabel>}
        {children}
        {isShown(description) && <FieldDescription>{description}</FieldDescription>}
        <FieldError>{error}</FieldError>
      </FieldBase>
    )
  },
)
