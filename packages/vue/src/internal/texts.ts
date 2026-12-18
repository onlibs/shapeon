import { en, type Texts } from '@shapeon/core'
import { type InjectionKey, inject } from 'vue'

/** The words and the language, kept up to date. */
export interface TextsRef {
  readonly value: Texts
}

/** The words and the language from the nearest `ShapeonProvider`. */
export const textsKey: InjectionKey<TextsRef> = /* @__PURE__ */ Symbol('shapeon-texts')

const english: TextsRef = { value: en }

/** The words and the language of the components here; English without a provider. */
export const useTexts = (): TextsRef => inject(textsKey, english)
