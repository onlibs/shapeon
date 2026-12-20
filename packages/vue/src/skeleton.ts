/**
 * A grey shape in the place of content that is still loading. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import { define, type PartComponent, type PartProps, renderPart } from './internal/part'

export type SkeletonProps = PartProps<'span'>

/**
 * A shape that stands for a line, a picture or a button while they load. Screen readers skip it:
 * set `aria-busy` on the region that loads. Its size comes from your CSS or `style`.
 *
 * @example
 * ```vue
 * <div :aria-busy="loading">
 *   <Skeleton v-if="loading" style="inline-size: 60%" />
 *   <p v-else>{{ order.note }}</p>
 * </div>
 * ```
 */
export const Skeleton: PartComponent<'span'> = /* @__PURE__ */ define(
  'Skeleton',
  {},
  [],
  (props, { attrs, slots }) =>
    () =>
      renderPart(
        'span',
        props.as,
        attrs,
        { 'data-shapeon': 'skeleton', 'aria-hidden': 'true' },
        slots.default,
      ),
)
