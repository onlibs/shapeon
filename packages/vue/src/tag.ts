/**
 * A short label next to something: a status, a category. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import { anyProp, define, type PartComponent, type PartProps, renderPart } from './internal/part'

/** The colour of a tag. Without one, it is grey. */
export type TagType = 'accent' | 'info' | 'success' | 'warning' | 'error'

export interface TagOptions {
  /** What it says: `accent`, `info`, `success`, `warning` or `error`. Without it, grey. */
  type?: TagType | undefined
}

export type TagProps = PartProps<'span', TagOptions>

/**
 * A label in a line of text. Its colour is a look, not a meaning for screen readers: let the
 * words say it too, such as "Paid" or "Late".
 *
 * @example
 * ```vue
 * <Tag type="success">Paid</Tag>
 * ```
 */
export const Tag: PartComponent<'span', TagOptions> = /* @__PURE__ */ define(
  'Tag',
  { type: anyProp },
  [],
  (props, { attrs, slots }) =>
    () =>
      renderPart(
        'span',
        props.as,
        attrs,
        { 'data-shapeon': 'tag', 'data-type': props.type },
        slots.default,
      ),
)
