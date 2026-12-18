/**
 * The words and the language of every component, for a whole app or a part of it.
 *
 * @packageDocumentation
 */

import {
  type CalendarDayState,
  type CalendarView,
  en,
  ru,
  type Texts,
  type TextsOverride,
  uz,
  withTexts,
} from '@shapeon/core'
import { computed, defineComponent, type PropType, provide, type VNodeChild } from 'vue'
import type { Constructor } from './internal/part'
import { type TextsRef, textsKey, useTexts } from './internal/texts'

export type { CalendarDayState, CalendarView, Texts, TextsOverride, TextsRef }
export { en, ru, useTexts, uz }

export interface ShapeonProviderProps {
  /** The words: a whole language (`uz`, `ru`), or some words over the ones above. */
  texts?: TextsOverride | undefined
  /** The language of dates, numbers and sizes, over the one of `texts`: `uz`, `ru-RU`. */
  locale?: string | undefined
}

/**
 * Gives words and a language to every component inside. A provider inside another changes only
 * what it gives. A prop of a component, such as `trigger-label`, still wins.
 *
 * @example
 * ```vue
 * <ShapeonProvider :texts="uz">
 *   <RouterView />
 * </ShapeonProvider>
 * ```
 */
export const ShapeonProvider: Constructor<{
  $props: ShapeonProviderProps
  $slots: { default?: () => VNodeChild }
}> = /* @__PURE__ */ defineComponent({
  name: 'ShapeonProvider',
  props: {
    texts: { type: Object as PropType<TextsOverride>, default: undefined },
    locale: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    const parent = useTexts()
    provide(
      textsKey,
      computed(() =>
        withTexts(
          withTexts(parent.value, props.texts),
          props.locale === undefined ? undefined : { locale: props.locale },
        ),
      ),
    )
    return () => slots.default?.()
  },
}) as never
