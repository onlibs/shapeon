/**
 * A box that groups one thing on the page: an order, a setting, a person. Only a look: the kit
 * draws it, and without the kit it is a plain element with names for your CSS.
 *
 * @packageDocumentation
 */

import type { ReactNode } from 'react'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

/** Defines a part that only has a name. */
const named = (displayName: string, part: string): PartComponent<'div'> =>
  definePart<'div'>(displayName, (props, ref) =>
    renderPart('div', props, { 'data-shapeon': part }, ref),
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
  title?: ReactNode
  /** The text under the title. */
  description?: ReactNode
  /** The actions at the end, such as buttons. */
  footer?: ReactNode
}

export type CardProps = PartProps<'div', CardSimpleOptions>

/**
 * A whole card in one element: the title and the description, `children`, then the footer.
 *
 * @example
 * ```tsx
 * <Card title="New order" footer={<Button>Save</Button>}>
 *   <Field label="Name"><Input name="name" /></Field>
 * </Card>
 * ```
 */
export const Card: PartComponent<'div', CardSimpleOptions> = /* @__PURE__ */ definePart<
  'div',
  CardSimpleOptions
>('Card', (props, ref) => {
  const { title, description, footer, children, ...root } = props as CardProps
  return (
    <CardRoot {...root} ref={ref as never}>
      {(isShown(title) || isShown(description)) && (
        <CardHeader>
          {isShown(title) && <CardTitle>{title}</CardTitle>}
          {isShown(description) && <CardDescription>{description}</CardDescription>}
        </CardHeader>
      )}
      {children}
      {isShown(footer) && <CardFooter>{footer}</CardFooter>}
    </CardRoot>
  )
})
