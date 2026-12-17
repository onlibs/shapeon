/**
 * A message in its place on the page: an error over a form, a warning over a table.
 *
 * @packageDocumentation
 */

import { type AlertOptions, alertAttrs, type MessageType } from '@shapeon/core'
import { h, type VNodeChild } from 'vue'
import { shownSlot } from './internal/input'
import {
  anyProp,
  type DefaultSlot,
  define,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export type { AlertOptions, MessageType }

export type AlertRootProps = PartProps<'div', AlertOptions>

/**
 * The element around the message. Screen readers say it when it appears, an `error` and a
 * `warning` at once. For a text that is always there, set `role="note"`.
 */
export const AlertRoot: PartComponent<'div', AlertOptions> = /* @__PURE__ */ define(
  'AlertRoot',
  { type: anyProp },
  [],
  (props, { attrs, slots }) =>
    () =>
      renderPart(
        'div',
        props.as,
        attrs,
        alertAttrs(props as AlertOptions, attrs.role),
        slots.default,
      ),
)

/** Defines a part that only has a name. */
const defineAlertPart = (name: string, part: string): PartComponent<'div'> =>
  define(
    name,
    {},
    [],
    (props, { attrs, slots }) =>
      () =>
        renderPart('div', props.as, attrs, { 'data-shapeon': part }, slots.default),
  )

export type AlertTitleProps = PartProps<'div'>

export const AlertTitle: PartComponent<'div'> = /* @__PURE__ */ defineAlertPart(
  'AlertTitle',
  'alert-title',
)

export type AlertDescriptionProps = PartProps<'div'>

export const AlertDescription: PartComponent<'div'> = /* @__PURE__ */ defineAlertPart(
  'AlertDescription',
  'alert-description',
)

export interface AlertSimpleOptions extends AlertOptions {
  title?: string | undefined
  description?: string | undefined
}

export type AlertProps = PartProps<'div', AlertSimpleOptions>

export interface AlertSlots extends DefaultSlot {
  title?: (() => VNodeChild) | undefined
  description?: (() => VNodeChild) | undefined
}

/**
 * A whole message in one element. Each text can also be a slot. The default slot comes after
 * the texts, for example for buttons.
 *
 * @example
 * ```vue
 * <Alert v-if="error" type="error" title="Not saved" :description="error.message" />
 * ```
 */
export const Alert: PartComponent<'div', AlertSimpleOptions, AlertSlots> = /* @__PURE__ */ define(
  'Alert',
  { type: anyProp, title: anyProp, description: anyProp },
  [],
  (props, { attrs, slots }) =>
    () => {
      const part = (component: unknown, slot: (() => VNodeChild) | undefined, text: unknown) => {
        const content = shownSlot(slot, text)
        return content && h(component as never, null, { default: content })
      }
      return h(AlertRoot, { as: props.as, type: props.type, ...attrs } as never, {
        default: () => [
          part(AlertTitle, slots.title, props.title),
          part(AlertDescription, slots.description, props.description),
          slots.default?.(),
        ],
      })
    },
)
