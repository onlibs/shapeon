/**
 * A message in its place on the page: an error over a form, a warning over a table.
 *
 * @packageDocumentation
 */

import { type AlertOptions, alertAttrs, type MessageType } from '@shapeon/core'
import type { ReactNode } from 'react'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { AlertOptions, MessageType }

export type AlertRootProps = PartProps<'div', AlertOptions>

/**
 * The element around the message. Screen readers say it when it appears, an `error` and a
 * `warning` at once. For a text that is always there, set `role="note"`.
 */
export const AlertRoot: PartComponent<'div', AlertOptions> = /* @__PURE__ */ definePart<
  'div',
  AlertOptions
>('AlertRoot', ({ type, ...props }, ref) =>
  renderPart('div', props, alertAttrs({ type } as AlertOptions, props.role), ref),
)

export type AlertTitleProps = PartProps<'div'>

export const AlertTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'AlertTitle',
  (props, ref) => renderPart('div', props, { 'data-shapeon': 'alert-title' }, ref),
)

export type AlertDescriptionProps = PartProps<'div'>

export const AlertDescription: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'AlertDescription',
  (props, ref) => renderPart('div', props, { 'data-shapeon': 'alert-description' }, ref),
)

export interface AlertSimpleOptions extends AlertOptions {
  /** The first line, in bold in most styles. */
  title?: ReactNode
  /** The text under the title. */
  description?: ReactNode
}

export type AlertProps = PartProps<'div', AlertSimpleOptions>

/**
 * A whole message in one element. `children` come after the texts, for example buttons.
 *
 * @example
 * ```tsx
 * {error && <Alert type="error" title="Not saved" description={error.message} />}
 * ```
 */
export const Alert: PartComponent<'div', AlertSimpleOptions> = /* @__PURE__ */ definePart<
  'div',
  AlertSimpleOptions
>('Alert', (props, ref) => {
  const { title, description, children, ...root } = props as AlertProps
  return (
    <AlertRoot {...root} ref={ref as never}>
      {isShown(title) && <AlertTitle>{title}</AlertTitle>}
      {isShown(description) && <AlertDescription>{description}</AlertDescription>}
      {children}
    </AlertRoot>
  )
})
