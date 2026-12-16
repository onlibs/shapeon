/**
 * A text input that knows the field it is in.
 *
 * @packageDocumentation
 */

import { inputAttrs } from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import { inject } from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import {
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export interface InputOptions {
  /** The text, for `v-model`. `null` is an empty text. */
  modelValue?: string | number | null | undefined
  /** The modifiers `.trim` and `.number` work as on a plain `<input>`. */
  modelModifiers?: Partial<Record<'trim' | 'number', true>> | undefined
  disabled?: boolean | undefined
  readonly?: boolean | undefined
  required?: boolean | undefined
  // With `.number` the text arrives as a number.
  // biome-ignore lint/suspicious/noExplicitAny: the type depends on the modifiers.
  'onUpdate:modelValue'?: ((value: any) => void) | undefined
}

export type InputProps = PartProps<'input', InputOptions>

/**
 * @example
 * ```vue
 * <Input v-model="city" name="city" />
 * ```
 */
export const Input: PartComponent<'input', InputOptions> = /* @__PURE__ */ define(
  'Input',
  {
    modelValue: anyProp,
    modelModifiers: anyProp,
    disabled: optionalBoolean,
    readonly: optionalBoolean,
    required: optionalBoolean,
  },
  ['update:modelValue'],
  (props, { attrs, emit }) => {
    const field = inject(fieldKey, null)
    const value = useControlled(() => props.modelValue as InputOptions['modelValue'], '')
    return () =>
      renderPart('input', props.as, attrs, {
        ...inputAttrs(
          {
            id: attrs.id,
            disabled: props.disabled,
            readOnly: props.readonly,
            required: props.required,
          },
          field?.api.value.control,
          normalizeProps,
        ),
        value: value.value === null ? '' : value.value,
        onInput: (event: Event) =>
          emit('update:modelValue', (event.currentTarget as HTMLInputElement).value),
      })
  },
)
