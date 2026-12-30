// The theme builder stays in step with the kit: its defaults are the kit's tokens, one for one, so
// a token the kit adds or changes fails here until the builder knows it. Every palette it offers
// keeps the kit's contrast, and a theme from the address keeps only what passes its checks.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checks } from './contrast'
import {
  css,
  DEFAULT,
  decode,
  encode,
  NEUTRALS,
  read,
  type Theme,
  themeCss,
  tokensOf,
} from './model'

const tokensCss = readFileSync(
  join(import.meta.dirname, '..', '..', 'packages', 'kit', 'src', 'tokens.css'),
  'utf8',
)

/** The custom properties of the kit's first block, the ones a theme sets. */
function kitTokens(): Record<string, string> {
  const start = tokensCss.indexOf(':where(:root) {')
  const body = tokensCss.slice(start, tokensCss.indexOf('}', start))
  return Object.fromEntries(
    Array.from(body.matchAll(/--shapeon-([\w-]+):\s*([^;]+);/g), (match) => [
      match[1] ?? '',
      (match[2] ?? '').replace(/\s+/g, ' ').trim(),
    ]),
  )
}

const failing = (theme: Theme) =>
  checks(theme)
    .filter((check) => check.ratio < check.least)
    .map((check) => `${check.mode}: ${check.label} ${check.ratio.toFixed(2)}`)

describe('the defaults', () => {
  it('are the kit tokens, every one and nothing else', () => {
    const made = Object.fromEntries(
      Object.entries(tokensOf(DEFAULT)).map(([name, value]) => [name, css(value)]),
    )
    expect(made).toEqual(kitTokens())
  })

  it('write no CSS', () => {
    expect(themeCss(DEFAULT)).toBe('')
    expect(encode(DEFAULT)).toBe('')
  })
})

describe('contrast', () => {
  it.each(NEUTRALS)('the %s palette keeps every pair readable', (neutral) => {
    expect(failing({ ...DEFAULT, neutral })).toEqual([])
  })

  it.each([
    '#2563eb',
    '#facc15',
    '#16a34a',
    '#7c3aed',
    '#f97316',
    '#e11d48',
    '#06b6d4',
    '#ffffff',
    '#000000',
  ])('an accent of %s keeps every pair readable, in every palette', (accent) => {
    for (const neutral of NEUTRALS) expect(failing({ ...DEFAULT, neutral, accent })).toEqual([])
  })

  it('states of any colour keep every pair readable, a light danger too', () => {
    for (const neutral of NEUTRALS) {
      const theme = {
        ...DEFAULT,
        neutral,
        tones: { danger: '#ff9999', success: '#a3e635', warning: '#fde047', info: '#67e8f9' },
      }
      expect(failing(theme)).toEqual([])
    }
  })
})

describe('a theme from the address', () => {
  it('comes back as it went', () => {
    const theme: Theme = {
      ...DEFAULT,
      accent: '#7c3aed',
      neutral: 'slate',
      tones: { ...DEFAULT.tones, info: '#06b6d4' },
      radiusMd: 0,
      shadow: 'hard',
      font: 'Georgia, "Times New Roman", serif',
    }
    expect(decode(encode(theme))).toEqual(theme)
  })

  it('keeps nothing that could end a CSS value or leave the style', () => {
    const theme = read({
      accent: 'red; } body { display: none',
      font: 'Arial; } </style><script>alert(1)</script>',
      tones: { danger: 'url(javascript:alert(1))', info: '#06b6d4' },
      neutral: 'evil',
      shadow: '0 0 0 red',
    })
    expect(theme).toEqual({ ...DEFAULT, tones: { ...DEFAULT.tones, info: '#06b6d4' } })
    // Every line of the CSS is a comment, the selector, its end, or one plain declaration.
    for (const line of themeCss(theme).trimEnd().split('\n')) {
      expect(line).toMatch(/^(\/\* [^*]+ \*\/|:root \{|\}| {2}--shapeon-[\w-]+: [^;{}<>]+;)$/)
    }
  })

  it('holds every number in its range and drops what is not a number', () => {
    const theme = read({
      text: 999,
      radiusMd: -5,
      depth: Number.NaN,
      duration: '100',
      control: Infinity,
    })
    expect(theme.text).toBe(18)
    expect(theme.radiusMd).toBe(0)
    expect(theme.depth).toBe(DEFAULT.depth)
    expect(theme.duration).toBe(DEFAULT.duration)
    expect(theme.control).toBe(DEFAULT.control)
  })

  it('keeps a font only with a letter or a digit, on one line', () => {
    expect(read({ font: '   ' }).font).toBe(DEFAULT.font)
    expect(read({ font: 'Inter,\n  serif' }).font).toBe(DEFAULT.font)
    expect(read({ font: 'Inter, sans-serif' }).font).toBe('Inter, sans-serif')
  })

  it('keeps a colour only as #rrggbb', () => {
    expect(read({ accent: '#abc' }).accent).toBeNull()
    expect(read({ accent: '#AABBCC' }).accent).toBe('#aabbcc')
  })

  it('is the kit for text that does not read, or too much of it', () => {
    expect(decode('%%%not base64%%%')).toEqual(DEFAULT)
    expect(decode(btoa('not json'))).toEqual(DEFAULT)
    expect(decode('a'.repeat(5000))).toEqual(DEFAULT)
  })
})
