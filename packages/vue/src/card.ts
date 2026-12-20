/**
 * A box that groups one thing on the page: an order, a setting, a person. Only a look: the kit
 * draws it, and without the kit it is a plain element with names for your CSS.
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

/** Defines a part that only has a name. */
const named = (name: string, part: string): PartComponent<'div'> =>
  define(
    name,
    {},
    [],
    (props, { attrs, slots }) =>
      () =>
        renderPart('div', props.as, attrs, { 'data-shapeon': part }, slots.default),
  )

export type CardRootProps = PartProps<'div'>

/** The box. Make it a `section` or an `article` with `as` where that fits the page. */
export const CardRoot: PartComponent<'div'> = /* @__PURE__ */ named('CardRoot', 'card')

export type CardHeaderProps = PartProps<'div'>

/** The title and the description together. */
export const CardHeader: PartComponent<'div'> = /* @__PURE__ */ named('CardHeader', 'card-header')

export type CardTitleProps = PartProps<'div'>

/** The title. A heading of the right level with `as`, such as `as="h2"`. */
export const CardTitle: PartComponent<'div'> = /* @__PURE__ */ named('CardTitle', 'card-title')

export type CardDescriptionProps = PartProps<'div'>

export const CardDescription: PartComponent<'div'> = /* @__PURE__ */ named(
  'CardDescription',
  'card-description',
)

export type CardFooterProps = PartProps<'div'>

/** The actions at the end, such as buttons. */
export const CardFooter: PartComponent<'div'> = /* @__PURE__ */ named('CardFooter', 'card-footer')

export interface CardSimpleOptions {
  /** The title over the content. */
  title?: string | undefined
  /** The text under the title. */
  description?: string | undefined
}

export type CardProps = PartProps<'div', CardSimpleOptions>

export interface CardSlots extends DefaultSlot {
  title?: (() => VNodeChild) | undefined
  description?: (() => VNodeChild) | undefined
  /** The actions at the end, such as buttons. */
  footer?: (() => VNodeChild) | undefined
}

/**
 * A whole card in one element: the title and the description, the default slot, then the
 * footer. Each text can also be a slot.
 *
 * @example
 * ```vue
 * <Card title="New order">
 *   <Field label="Name"><Input name="name" /></Field>
 *   <template #footer><Button>Save</Button></template>
 * </Card>
 * ```
 */
export const Card: PartComponent<'div', CardSimpleOptions, CardSlots> = /* @__PURE__ */ define(
  'Card',
  { title: anyProp, description: anyProp },
  [],
  (props, { attrs, slots }) =>
    () => {
      const title = shownSlot(slots.title, props.title)
      const description = shownSlot(slots.description, props.description)
      const footer = shownSlot(slots.footer)
      return h(CardRoot, { as: props.as, ...attrs } as never, {
        default: () => [
          (title || description) &&
            h(CardHeader, null, {
              default: () => [
                title && h(CardTitle, null, { default: title }),
                description && h(CardDescription, null, { default: description }),
              ],
            }),
          slots.default?.(),
          footer && h(CardFooter, null, { default: footer }),
        ],
      })
    },
)
