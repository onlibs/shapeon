/**
 * A short label next to something: a status, a category. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import { removeTag } from '@shapeon/core'
import { type MouseEvent, type ReactNode, useId } from 'react'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

/** The colour of a tag. Without one, it is grey. */
export type TagType = 'accent' | 'info' | 'success' | 'warning' | 'error'

export interface TagOptions {
  /** What it says: `accent`, `info`, `success`, `warning` or `error`. Without it, grey. */
  type?: TagType | undefined
  /**
   * Shows a button that takes the tag out: called when it is pressed. Take the tag out of your
   * list here; the focus then moves on to the next tag's button.
   */
  onRemove?: (() => void) | undefined
  /** The name of the remove button, before the tag's words. Default: the provider's texts, else `Remove`. */
  removeLabel?: string | undefined
}

export type TagProps = PartProps<'span', TagOptions>

/**
 * A label in a line of text. Its colour is a look, not a meaning for screen readers: let the
 * words say it too, such as "Paid" or "Late".
 *
 * @example
 * ```tsx
 * <Tag type="success">Paid</Tag>
 * <Tag onRemove={() => drop(city)}>{city.label}</Tag>
 * ```
 */
export const Tag: PartComponent<'span', TagOptions> = /* @__PURE__ */ definePart<
  'span',
  TagOptions
>('Tag', ({ type, onRemove, removeLabel, children, ...props }, ref) => {
  const id = useId()
  const texts = useTexts()
  const own = { 'data-shapeon': 'tag', 'data-type': type }
  const remove = onRemove as (() => void) | undefined
  if (!remove) return renderPart('span', { ...props, children }, own, ref)
  return renderPart('span', props, own, ref, [
    <span key="label" id={`${id}-label`} data-shapeon="tag-label">
      {children as ReactNode}
    </span>,
    <button
      key="remove"
      type="button"
      id={`${id}-remove`}
      data-shapeon="tag-remove"
      aria-label={(removeLabel as string | undefined) ?? texts.tag.remove}
      // Its own words, then the tag's: "Remove Paid".
      aria-labelledby={`${id}-remove ${id}-label`}
      onClick={(event: MouseEvent<HTMLButtonElement>) =>
        removeTag(event.currentTarget, () => remove())
      }
    />,
  ])
})
