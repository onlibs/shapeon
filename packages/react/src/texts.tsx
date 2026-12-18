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
import { type ReactNode, useMemo } from 'react'
import { TextsContext, useTexts } from './internal/texts'

export type { CalendarDayState, CalendarView, Texts, TextsOverride }
export { en, ru, useTexts, uz }

export interface ShapeonProviderProps {
  /** The words: a whole language (`uz`, `ru`), or some words over the ones above. */
  texts?: TextsOverride | undefined
  /** The language of dates, numbers and sizes, over the one of `texts`: `uz`, `ru-RU`. */
  locale?: string | undefined
  children?: ReactNode
}

/**
 * Gives words and a language to every component inside. A provider inside another changes only
 * what it gives. A prop of a component, such as `triggerLabel`, still wins.
 *
 * @example
 * ```tsx
 * <ShapeonProvider texts={uz}>
 *   <App />
 * </ShapeonProvider>
 * ```
 */
export function ShapeonProvider({ texts, locale, children }: ShapeonProviderProps): ReactNode {
  const parent = useTexts()
  const value = useMemo(
    () => withTexts(withTexts(parent, texts), locale === undefined ? undefined : { locale }),
    [parent, texts, locale],
  )
  return <TextsContext.Provider value={value}>{children}</TextsContext.Provider>
}
