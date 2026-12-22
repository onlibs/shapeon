/**
 * A short label next to something: a status, a category. Only a look: the kit draws it.
 *
 * @packageDocumentation
 */

import { removeTag } from '@shapeon/core'
import { h, useId } from 'vue'
import { anyProp, define, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

/** The colour of a tag. Without one, it is grey. */
export type TagType = 'accent' | 'info' | 'success' | 'warning' | 'error'

export interface TagOptions {
  /** What it says: `accent`, `info`, `success`, `warning` or `error`. Without it, grey. */
  type?: TagType | undefined
  /**
   * Shows a button that takes the tag out: `@remove` is called when it is pressed. Take the tag
   * out of your list there; the focus then moves on to the next tag's button.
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
 * ```vue
 * <Tag type="success">Paid</Tag>
 * <Tag @remove="drop(city)">{{ city.label }}</Tag>
 * ```
 */
export const Tag: PartComponent<'span', TagOptions> = /* @__PURE__ */ define(
  'Tag',
  { type: anyProp, onRemove: anyProp, removeLabel: anyProp },
  [],
  (props, { attrs, slots }) => {
    const id = useId()
    const texts = useTexts()
    return () => {
      const own = { 'data-shapeon': 'tag', 'data-type': props.type }
      const remove = props.onRemove as (() => void) | undefined
      if (!remove) return renderPart('span', props.as, attrs, own, slots.default)
      return renderPart('span', props.as, attrs, own, () => [
        h('span', { id: `${id}-label`, 'data-shapeon': 'tag-label' }, slots.default?.()),
        h('button', {
          type: 'button',
          id: `${id}-remove`,
          'data-shapeon': 'tag-remove',
          'aria-label': (props.removeLabel as string | undefined) ?? texts.value.tag.remove,
          // Its own words, then the tag's: "Remove Paid".
          'aria-labelledby': `${id}-remove ${id}-label`,
          onClick: (event: MouseEvent) =>
            removeTag(event.currentTarget as HTMLElement, () => remove()),
        }),
      ])
    }
  },
)
