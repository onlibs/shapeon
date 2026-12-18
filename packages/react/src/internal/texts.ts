import { en, type Texts } from '@shapeon/core'
import { type Context, createContext, useContext } from 'react'

/** The words and the language from the nearest `ShapeonProvider`; English without one. */
export const TextsContext: Context<Texts> = /* @__PURE__ */ createContext<Texts>(en)

/** The words and the language of the components here. */
export const useTexts = (): Texts => useContext(TextsContext)
