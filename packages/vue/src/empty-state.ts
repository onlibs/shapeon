/**
 * What a list, a table or a search shows when it has nothing: a sign, a title, a few words and
 * what to do next. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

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
import { useTexts } from './internal/texts'

/** Defines a part that only has a name. */
const named = (name: string, part: string, own: object = {}): PartComponent<'div'> =>
  define(
    name,
    {},
    [],
    (props, { attrs, slots }) =>
      () =>
        renderPart('div', props.as, attrs, { 'data-shapeon': part, ...own }, slots.default),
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
  { 'aria-hidden': 'true' },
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
  /**
   * The title. Left out, it comes from the texts: "Nothing here yet". `null` or `''` shows none.
   */
  title?: string | null | undefined
  /** A few words under the title: why it is empty, what comes here. */
  description?: string | undefined
}

export type EmptyStateProps = PartProps<'div', EmptyStateSimpleOptions>

export interface EmptyStateSlots extends DefaultSlot {
  /** Your icon or picture over the title. Nothing when left out: Shapeon has no icons. */
  icon?: (() => VNodeChild) | undefined
  title?: (() => VNodeChild) | undefined
  description?: (() => VNodeChild) | undefined
}

/**
 * A whole empty state in one element. The default slot comes last: the actions, such as a
 * button. Each text can also be a slot.
 *
 * @example
 * ```vue
 * <EmptyState v-if="!orders.length" description="Orders show here once a customer buys.">
 *   <Button>Add an order</Button>
 * </EmptyState>
 * ```
 */
export const EmptyState: PartComponent<'div', EmptyStateSimpleOptions, EmptyStateSlots> =
  /* @__PURE__ */ define(
    'EmptyState',
    { title: anyProp, description: anyProp },
    [],
    (props, { attrs, slots }) => {
      const texts = useTexts()
      return () => {
        const icon = shownSlot(slots.icon)
        const title = shownSlot(
          slots.title,
          props.title === undefined ? texts.value.emptyState.title : props.title,
        )
        const description = shownSlot(slots.description, props.description)
        return h(EmptyStateRoot, { as: props.as, ...attrs } as never, {
          default: () => [
            icon && h(EmptyStateIcon, null, { default: icon }),
            title && h(EmptyStateTitle, null, { default: title }),
            description && h(EmptyStateDescription, null, { default: description }),
            slots.default?.(),
          ],
        })
      }
    },
  )
