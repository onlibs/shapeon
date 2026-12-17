import { type Attrs, inputAttrs, keepUserName } from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import { type ChangeEvent, type ReactNode, type Ref, useContext } from 'react'
import { FieldContext } from './field-context'
import { mergeProps, renderPart } from './part'

/** Whether a node shows anything: `{error && <b>…</b>}` can be `false` or an empty text. */
export const isShown = (node: ReactNode): boolean =>
  node != null && typeof node !== 'boolean' && node !== ''

/** The native input inside a drawn control, with the attributes that the user gave for it. */
export function hiddenInput(user: Attrs, own: object): ReactNode {
  return <input {...mergeProps(user, keepUserName(user, own as Attrs))} />
}

/** What `<Input>` and `<Textarea>` do. */
export function useTextControl(
  tag: 'input' | 'textarea',
  props: Attrs,
  ref: Ref<unknown>,
): ReactNode {
  const { onValueChange, ...rest } = props as Attrs & {
    onValueChange?: (value: string, event: ChangeEvent<HTMLInputElement>) => void
  }
  const field = useContext(FieldContext)
  if (rest.value === null) rest.value = ''
  return renderPart(
    tag,
    rest,
    {
      ...inputAttrs(
        tag,
        {
          id: rest.id,
          disabled: rest.disabled,
          readOnly: rest.readOnly,
          required: rest.required,
        },
        field?.api.control,
        normalizeProps,
      ),
      onChange:
        onValueChange &&
        ((event: ChangeEvent<HTMLInputElement>) => onValueChange(event.currentTarget.value, event)),
    },
    ref,
  )
}
