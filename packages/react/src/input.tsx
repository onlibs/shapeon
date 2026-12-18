/**
 * A text input that knows the field it is in.
 *
 * @packageDocumentation
 */

import type { ChangeEvent } from 'react'
import { useTextControl } from './internal/input'
import { definePart, type PartComponent, type PartProps } from './internal/part'

export interface InputOptions {
  /** Set it together with `onValueChange` to control the input. `null` is an empty text. */
  value?: string | number | null | undefined
  /** The text at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: string | number | undefined
  /** Called with the text on every change. `onChange` works as on a plain `<input>`. */
  onValueChange?: ((value: string, event: ChangeEvent<HTMLInputElement>) => void) | undefined
}

export type InputProps = PartProps<'input', InputOptions>

/**
 * @example
 * ```tsx
 * <Input name="city" value={city} onValueChange={setCity} />
 * ```
 */
export const Input: PartComponent<'input', InputOptions> = /* @__PURE__ */ definePart<
  'input',
  InputOptions
>('Input', (props, ref) => useTextControl('input', props, ref))
