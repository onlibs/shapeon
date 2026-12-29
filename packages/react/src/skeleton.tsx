/**
 * A grey shape in the place of content that is still loading. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import { type SkeletonAnimation, skeletonAnimation } from '@shapeon/core'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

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
 * ```tsx
 * <div aria-busy={loading}>
 *   {loading ? <Skeleton style={{ inlineSize: '60%' }} /> : <p>{order.note}</p>}
 * </div>
 * ```
 */
export const Skeleton: PartComponent<'span', SkeletonOptions> = /* @__PURE__ */ definePart<
  'span',
  SkeletonOptions
>('Skeleton', ({ animation, ...props }, ref) =>
  renderPart(
    'span',
    props,
    {
      'data-shapeon': 'skeleton',
      'aria-hidden': true,
      'data-animation': skeletonAnimation(animation),
    },
    ref,
  ),
)
