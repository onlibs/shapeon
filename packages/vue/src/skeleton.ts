/**
 * A grey shape in the place of content that is still loading. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import { type SkeletonAnimation, skeletonAnimation } from '@shapeon/core'
import { anyProp, define, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { SkeletonAnimation }

export interface SkeletonOptions {
  /**
   * How it moves while the content loads: `pulse` (default), `wave`, `shimmer` (one light over
   * every skeleton of the page), `breathe` (its colour, not its opacity) or `none`. Where the
   * reader asks for less motion, every kind stands still.
   */
  animation?: SkeletonAnimation | undefined
}

export type SkeletonProps = PartProps<'span', SkeletonOptions>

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
export const Skeleton: PartComponent<'span', SkeletonOptions> = /* @__PURE__ */ define(
  'Skeleton',
  { animation: anyProp },
  [],
  (props, { attrs, slots }) =>
    () =>
      renderPart(
        'span',
        props.as,
        attrs,
        {
          'data-shapeon': 'skeleton',
          'aria-hidden': 'true',
          'data-animation': skeletonAnimation(props.animation),
        },
        slots.default,
      ),
)
