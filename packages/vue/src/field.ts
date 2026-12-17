/**
 * Connects a label, a description and an error to a form control.
 *
 * @packageDocumentation
 */

import {
  type FieldOptions as CoreFieldOptions,
  connectField,
  type FieldPart,
  missingRoot,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  Comment,
  computed,
  Fragment,
  h,
  inject,
  isVNode,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  Text,
  useId,
  type VNodeChild,
} from 'vue'
import { type FieldContextValue, fieldKey } from './internal/field-context'
import {
  anyProp,
  type DefaultSlot,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export interface FieldOptions extends Omit<CoreFieldOptions, 'readOnly'> {
  readonly?: boolean | undefined
}

const fieldProps = {
  controlId: anyProp,
  disabled: optionalBoolean,
  readonly: optionalBoolean,
  required: optionalBoolean,
  invalid: optionalBoolean,
}

function useField(part: string): FieldContextValue {
  const field = inject(fieldKey, null)
  if (!field) throw missingRoot(part, 'FieldRoot')
  return field
}

function useRegister(field: FieldContextValue, part: FieldPart): void {
  onMounted(() => field.count(part, 1))
  onBeforeUnmount(() => field.count(part, -1))
}

export type FieldRootProps = PartProps<'div', FieldOptions>

interface FieldBaseOptions extends FieldOptions {
  /** Parts known before they mount, so that the server's HTML already points at them. */
  known?: Record<FieldPart, boolean> | undefined
}

const FieldBase: PartComponent<'div', FieldBaseOptions> = /* @__PURE__ */ define(
  'FieldRoot',
  { ...fieldProps, known: anyProp },
  [],
  (props, { attrs, slots }) => {
    const id = useId()
    const parts = reactive<Record<FieldPart, number>>({ description: 0, error: 0 })
    const api = computed(() => {
      const { controlId, disabled, readonly, required, invalid, known } = props as FieldBaseOptions
      return connectField(
        id,
        { controlId, disabled, readOnly: readonly, required, invalid },
        {
          description: known?.description || parts.description > 0,
          error: known?.error || parts.error > 0,
        },
        normalizeProps,
      )
    })
    provide(fieldKey, {
      api,
      count: (part, change) => {
        parts[part] += change
      },
    })
    return () => renderPart('div', props.as, attrs, api.value.getRootProps(), slots.default)
  },
)

/** Holds the state that the control and the other parts share. */
export const FieldRoot: PartComponent<'div', FieldOptions> = FieldBase

export type FieldLabelProps = PartProps<'label'>

/** The label of the control; a click on it moves focus there. */
export const FieldLabel: PartComponent<'label'> = /* @__PURE__ */ define(
  'FieldLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const { api } = useField('FieldLabel')
    return () => renderPart('label', props.as, attrs, api.value.getLabelProps(), slots.default)
  },
)

export type FieldDescriptionProps = PartProps<'div'>

/** A hint, read by screen readers after the label. */
export const FieldDescription: PartComponent<'div'> = /* @__PURE__ */ define(
  'FieldDescription',
  {},
  [],
  (props, { attrs, slots }) => {
    const field = useField('FieldDescription')
    useRegister(field, 'description')
    return () =>
      renderPart('div', props.as, attrs, field.api.value.getDescriptionProps(), slots.default)
  },
)

export type FieldErrorProps = PartProps<'div'>

/** The error message. On the page only while the field is `invalid`. */
export const FieldError: PartComponent<'div'> = /* @__PURE__ */ define(
  'FieldError',
  {},
  [],
  (props, { attrs, slots }) => {
    const field = useField('FieldError')
    useRegister(field, 'error')
    return () =>
      field.api.value.invalid
        ? renderPart('div', props.as, attrs, field.api.value.getErrorProps(), slots.default)
        : null
  },
)

export interface FieldTexts {
  label?: string | undefined
  description?: string | undefined
  /** The message. Any non-empty text makes the field `invalid`. */
  error?: string | undefined
}

export interface FieldSlots extends DefaultSlot {
  label?: (() => VNodeChild) | undefined
  description?: (() => VNodeChild) | undefined
  error?: (() => VNodeChild) | undefined
}

export type FieldProps = PartProps<'div', FieldOptions & FieldTexts>

/** Whether a slot shows anything: `<template #error>{{ error }}</template>` can be empty. */
function hasContent(content: unknown): boolean {
  if (Array.isArray(content)) return content.some(hasContent)
  if (!isVNode(content)) return content != null && content !== '' && typeof content !== 'boolean'
  if (content.type === Comment) return false
  if (content.type === Text) return String(content.children ?? '').trim() !== ''
  return content.type !== Fragment || hasContent(content.children)
}

/**
 * A whole field in one element. Each text can also be a slot.
 *
 * @example
 * ```vue
 * <Field label="Email" description="We never share it." :error="errors.email">
 *   <Input v-model="email" type="email" />
 * </Field>
 * ```
 */
export const Field: PartComponent<'div', FieldOptions & FieldTexts, FieldSlots> =
  /* @__PURE__ */ define(
    'Field',
    { ...fieldProps, label: anyProp, description: anyProp, error: anyProp },
    [],
    (props, { attrs, slots }) =>
      () => {
        const { label, description, error, invalid, ...root } = props as FieldProps
        const text = (slot: (() => VNodeChild) | undefined, value: string | undefined) =>
          slot ?? (value == null ? undefined : () => value)
        const labelText = text(slots.label, label)
        const descriptionText = text(slots.description, description)
        return h(
          FieldBase,
          {
            ...root,
            ...attrs,
            invalid: invalid ?? (Boolean(error) || hasContent(slots.error?.())),
            known: { description: descriptionText !== undefined, error: true },
          } as never,
          {
            default: () => [
              labelText && h(FieldLabel, null, { default: labelText }),
              slots.default?.(),
              descriptionText && h(FieldDescription, null, { default: descriptionText }),
              h(FieldError, null, { default: slots.error ?? (() => error) }),
            ],
          },
        )
      },
  )
