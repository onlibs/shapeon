/**
 * What a list, a table or a search shows when it has nothing: a sign, a title, a few words and
 * what to do next. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import type { ReactNode } from 'react'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

/** Defines a part that only has a name. */
const named = (displayName: string, part: string, own: object = {}): PartComponent<'div'> =>
  definePart<'div'>(displayName, (props, ref) =>
    renderPart('div', props, { 'data-shapeon': part, ...own }, ref),
  )

export type EmptyStateRootProps = PartProps<'div'>

export const EmptyStateRoot: PartComponent<'div'> = /* @__PURE__ */ named(
  'EmptyStateRoot',
  'empty-state',
)

export type EmptyStateIconProps = PartProps<'div'>

/** The place of your icon or picture. Screen readers skip it: the title says it all. */
export const EmptyStateIcon: PartComponent<'div'> = /* @__PURE__ */ named(
  'EmptyStateIcon',
  'empty-state-icon',
  { 'aria-hidden': true },
)

export type EmptyStateTitleProps = PartProps<'div'>

/** The title. A heading of the right level with `as`, such as `as="h2"`. */
export const EmptyStateTitle: PartComponent<'div'> = /* @__PURE__ */ named(
  'EmptyStateTitle',
  'empty-state-title',
)

export type EmptyStateDescriptionProps = PartProps<'div'>

export const EmptyStateDescription: PartComponent<'div'> = /* @__PURE__ */ named(
  'EmptyStateDescription',
  'empty-state-description',
)

export interface EmptyStateSimpleOptions {
  /** Your icon or picture over the title. Nothing when left out: Shapeon has no icons. */
  icon?: ReactNode
  /**
   * The title. Left out, it comes from the texts: "Nothing here yet". `null` or `''` shows none.
   */
  title?: ReactNode
  /** A few words under the title: why it is empty, what comes here. */
  description?: ReactNode
}

export type EmptyStateProps = PartProps<'div', EmptyStateSimpleOptions>

/**
 * A whole empty state in one element. `children` come last: the actions, such as a button.
 *
 * @example
 * ```tsx
 * {orders.length === 0 && (
 *   <EmptyState description="Orders show here once a customer buys.">
 *     <Button>Add an order</Button>
 *   </EmptyState>
 * )}
 * ```
 */
export const EmptyState: PartComponent<'div', EmptyStateSimpleOptions> = /* @__PURE__ */ definePart<
  'div',
  EmptyStateSimpleOptions
>('EmptyState', (props, ref) => {
  const texts = useTexts()
  const {
    icon,
    title = texts.emptyState.title,
    description,
    children,
    ...root
  } = props as EmptyStateProps
  return (
    <EmptyStateRoot {...root} ref={ref as never}>
      {isShown(icon) && <EmptyStateIcon>{icon}</EmptyStateIcon>}
      {isShown(title) && <EmptyStateTitle>{title}</EmptyStateTitle>}
      {isShown(description) && <EmptyStateDescription>{description}</EmptyStateDescription>}
      {children}
    </EmptyStateRoot>
  )
})
