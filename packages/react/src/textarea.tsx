/**
 * A text area that knows the field it is in, and can grow with its text.
 *
 * @packageDocumentation
 */

import { growWithText } from '@shapeon/core'
import { type ChangeEvent, type Ref, useCallback, useEffect, useRef } from 'react'
import { useTextControl } from './internal/input'
import { definePart, type PartComponent, type PartProps } from './internal/part'
import { useMergedRef } from './internal/popup'

export interface TextareaOptions {
  /** Set it together with `onValueChange` to control the text. `null` is an empty text. */
  value?: string | number | null | undefined
  /** The text at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: string | number | undefined
  /** Called with the text on every change. `onChange` works as on a plain `<textarea>`. */
  onValueChange?: ((value: string, event: ChangeEvent<HTMLTextAreaElement>) => void) | undefined
  /** As high as its text: from `rows` up to the `max-height` of your CSS. */
  autoResize?: boolean | undefined
}

export type TextareaProps = PartProps<'textarea', TextareaOptions>

/**
 * @example
 * ```tsx
 * <Textarea name="note" rows={3} autoResize />
 * ```
 */
export const Textarea: PartComponent<'textarea', TextareaOptions> = /* @__PURE__ */ definePart<
  'textarea',
  TextareaOptions
>('Textarea', ({ autoResize, ...props }, ref) => {
  const element = useRef<HTMLTextAreaElement | null>(null)
  const own = useCallback((node: unknown) => {
    element.current = node as HTMLTextAreaElement | null
  }, [])
  useEffect(() => (autoResize ? growWithText(element.current) : undefined), [autoResize])
  return useTextControl('textarea', props, useMergedRef(ref as Ref<unknown>, own))
})
