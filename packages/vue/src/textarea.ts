/**
 * A text area that knows the field it is in, and can grow with its text.
 *
 * @packageDocumentation
 */

import { growWithText } from '@shapeon/core'
import { watch } from 'vue'
import { defineTextControl } from './internal/input'
import { optionalBoolean, type PartComponent, type PartProps } from './internal/part'

export interface TextareaOptions {
  /** The text, for `v-model`. `null` is an empty text. */
  modelValue?: string | number | null | undefined
  /** The text at first, when there is no `v-model`. A form reset returns to it. */
  defaultValue?: string | number | null | undefined
  /** The modifier `.trim` works as on a plain `<textarea>`. */
  modelModifiers?: Partial<Record<'trim', true>> | undefined
  disabled?: boolean | undefined
  readonly?: boolean | undefined
  required?: boolean | undefined
  /** As high as its text: from `rows` up to the `max-height` of your CSS. */
  autoResize?: boolean | undefined
  'onUpdate:modelValue'?: ((value: string) => void) | undefined
}

export type TextareaProps = PartProps<'textarea', TextareaOptions>

/**
 * @example
 * ```vue
 * <Textarea v-model="note" rows="3" auto-resize />
 * ```
 */
export const Textarea: PartComponent<'textarea', TextareaOptions> =
  /* @__PURE__ */ defineTextControl(
    'Textarea',
    'textarea',
    { autoResize: optionalBoolean },
    (props, element) =>
      watch(
        () => props.autoResize,
        (on, _, onCleanup) => {
          const stop = on ? growWithText(element as HTMLTextAreaElement) : undefined
          if (stop) onCleanup(stop)
        },
        { immediate: true },
      ),
  )
