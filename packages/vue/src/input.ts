/**
 * A text input that knows the field it is in.
 *
 * @packageDocumentation
 */

import { defineTextControl } from './internal/input'
import type { PartComponent, PartProps } from './internal/part'

export interface InputOptions {
  /** The text, for `v-model`. `null` is an empty text. */
  modelValue?: string | number | null | undefined
  /** The text at first, when there is no `v-model`. A form reset returns to it. */
  defaultValue?: string | number | null | undefined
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
export const Input: PartComponent<'input', InputOptions> = /* @__PURE__ */ defineTextControl(
  'Input',
  'input',
)
