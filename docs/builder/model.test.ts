// The theme builder stays in step with the kit: its defaults are the kit's tokens, one for one, so
// a token the kit adds or changes fails here until the builder knows it. Every palette it offers
// keeps the kit's contrast, and a theme from the address keeps only what passes its checks.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checks } from './contrast'
import {
  componentTokensOf,
  css,
  DEFAULT,
  decode,
  encode,
  NEUTRALS,
  PRESETS,
  RANGES,
  read,
  SCOPES,
  same,
  type Theme,
  themeCss,
  tokensOf,
} from './model'

const kitFile = (name: string) =>
  readFileSync(join(import.meta.dirname, '..', '..', 'packages', 'kit', 'src', name), 'utf8')
const tokensCss = kitFile('tokens.css')
const componentsCss = kitFile('components.css')

/** The value the kit gives a token on a selector, or with no selector its fallback where read. */
function kitValue(scope: string, name: string): string | undefined {
  if (scope === SCOPES.root) {
    return componentsCss.match(new RegExp(`var\\(--shapeon-${name},\\s*([^)]+)\\)`))?.[1]?.trim()
  }
  for (const file of [tokensCss, componentsCss]) {
    const start = file.indexOf(`${scope} {`)
    if (start === -1) continue
    const body = file.slice(start, file.indexOf('}', start))
    const found = body.match(new RegExp(`--shapeon-${name}:\\s*([^;]+);`))?.[1]
    if (found) return found.replace(/\s+/g, ' ').trim()
  }
  return undefined
}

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

  it('are the kit values of the tokens of components, where the kit declares them', () => {
    for (const [scope, name, value] of componentTokensOf(DEFAULT)) {
      expect({ name, value: kitValue(SCOPES[scope], name) }).toEqual({ name, value })
    }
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

  it('the strongest hover keeps an item under the pointer readable, in every palette', () => {
    for (const neutral of NEUTRALS) {
      expect(failing({ ...DEFAULT, neutral, hover: RANGES.hover[1] })).toEqual([])
    }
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

describe('the tokens of components', () => {
  it('are set where the kit declares them, after the tokens of the page', () => {
    const css = themeCss({ ...DEFAULT, accent: '#2563eb', buttonShape: 'pill', kanbanColumn: 320 })
    expect(css).toContain(`:root {\n  --shapeon-accent: #2563eb;`)
    expect(css).toContain(`${SCOPES.made} {\n  --shapeon-radius-button: 999px;\n}`)
    expect(css).toContain(`${SCOPES.kanban} {\n  --shapeon-kanban-column: 20rem;\n}`)
    expect(css.indexOf(':root {')).toBeLessThan(css.indexOf(SCOPES.made))
    // Only what differs: the kanban's height is the kit's.
    expect(css).not.toContain('kanban-height')
  })

  it('keep the order of the scopes, the page first, whatever changed', () => {
    const css = themeCss({ ...DEFAULT, kanbanColumn: 320, hover: 9, skeletonDuration: 900 })
    const at = (selector: string) => css.indexOf(`${selector} {`)
    expect(at(SCOPES.root)).toBeGreaterThan(-1)
    expect(at(SCOPES.root)).toBeLessThan(at(SCOPES.made))
    expect(at(SCOPES.made)).toBeLessThan(at(SCOPES.kanban))
  })

  it("put a skeleton's light and speed on the page, as numbers", () => {
    const css = themeCss({ ...DEFAULT, skeletonStrength: 12, skeletonDuration: 900 })
    expect(css).toBe(
      `/* A Shapeon theme: put it after @shapeon/kit/kit.css. */\n:root {\n  --shapeon-skeleton-strength: 0.12;\n  --shapeon-skeleton-duration: 0.9s;\n}\n`,
    )
  })
})

describe('the presets', () => {
  it.each(PRESETS.map((preset) => [preset.label, preset.theme] as const))(
    '%s keeps every pair readable, and every value passes the checks of the address',
    (_, theme) => {
      expect(failing(theme)).toEqual([])
      expect(read(theme)).toEqual(theme)
      expect(same(decode(encode(theme)), theme)).toBe(true)
    },
  )

  it('start with the kit, which writes nothing', () => {
    expect(PRESETS[0]?.theme).toBe(DEFAULT)
    expect(new Set(PRESETS.map((preset) => JSON.stringify(preset.theme))).size).toBe(PRESETS.length)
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
      buttonShape: 'pill',
      tagShape: 'pill',
      hover: 12,
      ratingSize: 32,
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
      buttonShape: '999px; } * { color: red',
      tagShape: 'round',
    })
    expect(theme).toEqual({ ...DEFAULT, tones: { ...DEFAULT.tones, info: '#06b6d4' } })
    // Every line of the CSS is a comment, one of the builder's own selectors, an end, or one
    // plain declaration.
    const selectors = new Set(Object.values(SCOPES).map((selector) => `${selector} {`))
    const all = themeCss({ ...theme, buttonShape: 'pill', kanbanColumn: 300, hover: 9 })
    for (const line of all.trimEnd().split('\n')) {
      if (selectors.has(line)) continue
      expect(line).toMatch(/^(\/\* [^*]+ \*\/|\}| {2}--shapeon-[\w-]+: [^;{}<>]+;)$/)
    }
  })

  it('holds every number in its range and drops what is not a number', () => {
    const theme = read({
      text: 999,
      radiusMd: -5,
      depth: Number.NaN,
      duration: '100',
      control: Infinity,
      kanbanColumn: 10_000,
      skeletonStrength: -1,
    })
    expect(theme.kanbanColumn).toBe(400)
    expect(theme.skeletonStrength).toBe(3)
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
