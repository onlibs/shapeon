/**
 * A grey shape in the place of content that is still loading. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type SkeletonProps = PartProps<'span'>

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
export const Skeleton: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'Skeleton',
  (props, ref) =>
    renderPart('span', props, { 'data-shapeon': 'skeleton', 'aria-hidden': true }, ref),
)
