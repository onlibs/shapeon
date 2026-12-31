// The pairs of text and ground a theme must keep readable, as the kit checks its own
// (packages/kit/src/contrast.test.ts): 4.5:1 for text (WCAG AA), 3:1 for the border of a field,
// in the light and the dark mode.
import {
  contrast,
  mix,
  type Pair,
  type Rgb,
  rgb,
  type Theme,
  TONES,
  tokensOf,
  type Value,
} from './model'

export interface Check {
  label: string
  mode: keyof Pair
  ratio: number
  least: number
}

/** A colour token in one mode; null for a value that is no plain colour (none is, of those checked). */
function colorOf(value: Value | undefined, mode: keyof Pair): Rgb | null {
  if (value === undefined) return null
  const one = typeof value === 'string' ? value : value[mode]
  return /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(one) ? rgb(one) : null
}

export function checks(theme: Theme): Check[] {
  const tokens = tokensOf(theme)
  const found: Check[] = []
  for (const mode of ['light', 'dark'] as const) {
    const c = (name: string) => colorOf(tokens[name], mode)
    const pair = (label: string, text: Rgb | null, ground: Rgb | null, least = 4.5) => {
      if (text && ground) found.push({ label, mode, ratio: contrast(text, ground), least })
    }
    for (const text of ['color-fg', 'color-fg-muted', 'color-fg-subtle']) {
      for (const ground of ['color-bg', 'color-surface'])
        pair(`${words(text)} on ${words(ground)}`, c(text), c(ground))
    }
    pair('text on the muted ground', c('color-fg'), c('color-muted'))
    // An item under the pointer: a share of the text colour over a card. Its text, or the muted
    // text of a handle or a trigger; the kit draws no faint text there (a day outside the month
    // is disabled, and takes no hover).
    const fg = c('color-fg')
    const card = c('color-surface')
    if (fg && card) {
      const hovered = mix(fg, card, theme.hover / 100)
      pair('text on an item under the pointer', fg, hovered)
      pair('muted text on an item under the pointer', c('color-fg-muted'), hovered)
    }
    pair('muted text on the muted ground', c('color-fg-muted'), c('color-muted'))
    const bg = c('color-bg')
    const surface = c('color-surface')
    const grounds = [
      ['the page', bg],
      ['a card', surface],
    ] as const
    for (const [where, ground] of grounds) {
      pair(`the border of a field on ${where}`, c('color-border-strong'), ground, 3)
      const muted = c('color-fg-muted')
      if (muted && ground) pair(`a tag on ${where}`, c('color-fg'), mix(muted, ground, 0.14))
    }
    pair('text on a primary button', c('accent-fg'), c('accent'))
    pair('accent text on the page', c('accent-text'), bg)
    pair('accent text on a card', c('accent-text'), surface)
    const accent = c('accent')
    if (surface && accent) {
      // The soft accent of the current page of a pagination, and an accent tag.
      pair('accent text on the soft accent', c('accent-text'), mix(accent, surface, 0.13))
      pair('an accent tag', c('accent-text'), mix(accent, surface, 0.14))
    }
    pair('a danger button', [255, 255, 255], c('color-danger'))
    for (const tone of TONES) {
      const color = c(`color-${tone}`)
      const text = c(`color-${tone}-text`)
      pair(`${tone} text on a card`, text, surface)
      if (color && surface) {
        const alert = mix(color, surface, 0.09)
        pair(`the title of a ${tone} alert`, text, alert)
        pair(`the words of a ${tone} alert`, c('color-fg-muted'), alert)
      }
      for (const [where, ground] of grounds) {
        if (color && ground) pair(`a ${tone} tag on ${where}`, text, mix(color, ground, 0.14))
      }
    }
  }
  return found
}

const words = (token: string) =>
  ({
    'color-fg': 'text',
    'color-fg-muted': 'muted text',
    'color-fg-subtle': 'faint text',
    'color-bg': 'the page',
    'color-surface': 'a card',
  })[token] ?? token
