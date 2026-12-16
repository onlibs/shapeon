import { type Attrs, attrsOver, inputAttrs, keepUserName } from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  Comment,
  Fragment,
  h,
  inject,
  isVNode,
  mergeProps,
  nextTick,
  onMounted,
  Text,
  type VNodeChild,
} from 'vue'
import { useControlled } from './controlled'
import { fieldKey } from './field-context'
import { anyProp, define, optionalBoolean, renderPart } from './part'

/** Whether a slot shows anything: `<template #error>{{ error }}</template>` can be empty. */
export function isShown(content: unknown): boolean {
  if (Array.isArray(content)) return content.some(isShown)
  if (!isVNode(content)) return content != null && content !== '' && typeof content !== 'boolean'
  if (content.type === Comment) return false
  if (content.type === Text) return String(content.children ?? '').trim() !== ''
  return content.type !== Fragment || isShown(content.children)
}

/** A slot, or a text in its place. `undefined` when there is nothing to show. */
export function shownSlot(
  slot: (() => VNodeChild) | undefined,
  text?: unknown,
): (() => VNodeChild) | undefined {
  const content = slot ?? (() => text as VNodeChild)
  return isShown(content()) ? content : undefined
}

/** The props that every form control has. */
export const controlProps: Record<string, unknown> = {
  id: anyProp,
  disabled: optionalBoolean,
  readonly: optionalBoolean,
  required: optionalBoolean,
  invalid: optionalBoolean,
  name: anyProp,
  form: anyProp,
  dir: anyProp,
}

/** The native input inside a drawn control, with the attributes that the user gave for it. */
export function hiddenInput(user: Attrs, own: object): VNodeChild {
  return h('input', mergeProps(user, attrsOver(user, keepUserName(user, own as Attrs))))
}

type TextElement = HTMLInputElement | HTMLTextAreaElement

/**
 * What the element shows for a value. While somebody types, its own text stays if it means
 * the same: `1.` is already 1, and with `.trim` a space can be the start of the next word.
 */
function textFor(value: unknown, element: TextElement | null, modifiers: unknown): unknown {
  if (value === null) return ''
  const text = element?.value
  if (!text || (element.getRootNode() as Document).activeElement !== element) return value
  const same =
    typeof value === 'number'
      ? Number(text) === value
      : (modifiers as { trim?: boolean } | undefined)?.trim && text.trim() === value
  return same ? text : value
}

/** Defines `<Input>` and `<Textarea>`. `onMount` gets the element of a mounted one. */
export function defineTextControl<T>(
  name: string,
  tag: 'input' | 'textarea',
  ownProps: Record<string, unknown> = {},
  onMount?: (props: Attrs, element: TextElement) => void,
): T {
  return define<T>(
    name,
    {
      modelValue: anyProp,
      modelModifiers: anyProp,
      defaultValue: anyProp,
      disabled: optionalBoolean,
      readonly: optionalBoolean,
      required: optionalBoolean,
      ...ownProps,
    },
    ['update:modelValue'],
    (props, { attrs, emit }) => {
      const field = inject(fieldKey, null)
      const value = useControlled(() => props.modelValue as string | number | null | undefined, '')
      let element: TextElement | null = null
      const setElement = (target: unknown) => {
        // A component given to `as` hands over its instance.
        element = ((target as { $el?: unknown } | null)?.$el ?? target) as TextElement | null
      }
      onMounted(() => element && onMount?.(props, element))
      const show = () => textFor(value.value, element, props.modelModifiers)
      /** Takes back what the app did not accept. Not while a character is still composed. */
      const restore = () => {
        const text = show()
        if (element && text !== undefined && element.value !== String(text))
          element.value = String(text)
      }
      return () => {
        const text = show()
        return renderPart(
          tag,
          props.as,
          attrs,
          {
            ...inputAttrs(
              tag,
              {
                id: attrs.id,
                disabled: props.disabled,
                readOnly: props.readonly,
                required: props.required,
              },
              field?.api.value.control,
              normalizeProps,
            ),
            // The browser keeps the text itself; as an attribute a render does not reset it.
            ...(text !== undefined
              ? { value: text }
              : tag === 'input' && { '^value': props.defaultValue }),
            onInput: (event: Event) => {
              emit('update:modelValue', (event.currentTarget as TextElement).value)
              if (!(event as InputEvent).isComposing) nextTick(restore)
            },
            onCompositionend: () => nextTick(restore),
            ref: setElement,
          },
          // A form reset takes the text of a <textarea> from its content.
          tag === 'textarea' ? () => String(text ?? props.defaultValue ?? '') : undefined,
        )
      }
    },
  )
}
