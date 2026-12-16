/**
 * A text input that knows the field it is in.
 *
 * @packageDocumentation
 */

import { inputAttrs } from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import { type ChangeEvent, useContext } from 'react'
import { FieldContext } from './internal/field-context'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export interface InputOptions {
  /** Set it together with `onValueChange` to control the input. `null` is an empty text. */
  value?: string | number | null | undefined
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
>('Input', (props, ref) => {
  const { onValueChange, ...rest } = props as InputProps
  const field = useContext(FieldContext)
  if (rest.value === null) rest.value = ''
  const own = inputAttrs(
    {
      id: rest.id,
      disabled: rest.disabled,
      readOnly: rest.readOnly,
      required: rest.required,
    },
    field?.api.control,
    normalizeProps,
  )
  return renderPart(
    'input',
    rest as never,
    {
      ...own,
      onChange:
        onValueChange &&
        ((event: ChangeEvent<HTMLInputElement>) => onValueChange(event.currentTarget.value, event)),
    },
    ref,
  )
})
