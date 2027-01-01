// The theme builder stays in step with the kit: its defaults are the kit's tokens, one for one, so
// a token the kit adds or changes fails here until the builder knows it. Every palette it offers
// keeps the kit's contrast, and a theme from the address keeps only what passes its checks.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checks } from './contrast'
import {
  CSS_LIMIT,
  componentTokensOf,
  css,
  DEFAULT,
  declarations,
  decode,
  encode,
  fromCss,
  KIT_MADE,
  kitCss,
  NEUTRALS,
  PRESETS,
  RANGES,
  read,
  SCOPES,
  safeFont,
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

  it('know the values the kit gives the tokens it makes, and every one of them', () => {
    const builder = new Set(componentTokensOf(DEFAULT).map(([, name]) => name))
    const start = tokensCss.indexOf(`${SCOPES.made} {`)
    const body = tokensCss.slice(start, tokensCss.indexOf('}', start))
    const names = Array.from(body.matchAll(/--shapeon-([\w-]+):/g), (match) => match[1] ?? '')
    expect(names.filter((name) => !builder.has(name))).toEqual([...KIT_MADE.keys()])
    for (const [name, value] of KIT_MADE) expect(kitValue(SCOPES.made, name)).toBe(value)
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

  it('keeps a font only with every quote closed', () => {
    expect(read({ font: '"Inter, sans-serif' }).font).toBe(DEFAULT.font)
    expect(read({ font: `'Inter", serif` }).font).toBe(DEFAULT.font)
    expect(read({ font: `"Bradley's Hand", serif` }).font).toBe(`"Bradley's Hand", serif`)
    expect(safeFont(`'Inter', "Segoe UI"`)).toBe(true)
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

describe('the tokens.css of an own kit', () => {
  it('has the tokens of the theme, in the layer shapeon, every selector in :where()', () => {
    const theme: Theme = {
      ...DEFAULT,
      accent: '#2563eb',
      buttonShape: 'pill',
      sliderThumb: 24,
      skeletonDuration: 1200,
    }
    const out = kitCss(theme)
    expect(declarations(out)).toEqual(declarations(themeCss(theme)))
    expect(out).toContain('  :where(:root) {\n    --shapeon-accent: #2563eb;')
    const selectors = new Set(
      Object.values(SCOPES).map(
        (selector) => `  ${selector === SCOPES.root ? ':where(:root)' : selector} {`,
      ),
    )
    const lines = out.trimEnd().split('\n')
    expect(lines[0]).toMatch(/^\/\* [^*]+ \*\/$/)
    expect(lines[1]).toBe('@layer shapeon {')
    expect(lines.at(-1)).toBe('}')
    for (const line of lines.slice(2, -1)) {
      if (selectors.has(line)) expect(line).toMatch(/^ {2}:where\(.+\) \{$/)
      else expect(line).toMatch(/^( {2}\}| {4}--shapeon-[\w-]+: [^;{}<>]+;)$/)
    }
  })

  it('is empty for the kit', () => {
    expect(kitCss(DEFAULT)).toBe('')
  })
})

describe('a theme from its CSS', () => {
  const themes: Theme[] = [
    ...PRESETS.map((preset) => preset.theme),
    {
      ...DEFAULT,
      accent: '#0f766e',
      neutral: 'stone',
      tones: { danger: '#f87171', success: '#15803d', warning: null, info: '#06b6d4' },
      font: "'Inter', system-ui, sans-serif",
      text: 15,
      radiusSm: 0,
      depth: 0.75,
      ratingSize: 18,
      kanbanHeight: 640,
      skeletonStrength: 11,
      skeletonDuration: 2200,
    },
    { ...DEFAULT, shadow: 'hard', depth: 1.75, hover: 4, tagShape: 'pill', space: 5, padding: 14 },
    { ...DEFAULT, shadow: 'soft', depth: 0 },
  ]

  it('reads back every theme the builder writes, as a theme and as a kit', () => {
    for (const theme of themes) {
      for (const write of [themeCss, kitCss]) {
        const imported = fromCss(write(theme))
        expect(imported.left).toEqual([])
        expect(imported.found).toBe(declarations(themeCss(theme)).length)
        expect(themeCss(imported.theme)).toBe(themeCss(theme))
      }
    }
  })

  it('reads a preset back as the preset', () => {
    for (const preset of PRESETS) {
      expect(same(fromCss(themeCss(preset.theme)).theme, preset.theme)).toBe(true)
    }
  })

  it('reads a theme written by hand, and names what it does not keep', () => {
    const { theme, found, left } = fromCss(`
      :root {
        color: red;
        --shapeon-accent: #0F766E;
        --shapeon-radius-sm: 0;
        --shapeon-radius-md: 6px;
        --shapeon-font: 'Inter',
          system-ui, sans-serif;
        --shapeon-duration: .2s !important;
        --shapeon-text-md: 30px;
        --shapeon-input-bg: var(--shapeon-color-muted);
        --shapeon-kanban-column: 20rem;
        --shapeon-radius-button: 999px;
        --shapeon-skeleton-duration: 0;
      }
    `)
    expect(found).toBe(10)
    expect(theme).toEqual({
      ...DEFAULT,
      accent: '#0f766e',
      radiusSm: 0,
      radiusMd: 6,
      font: "'Inter', system-ui, sans-serif",
      duration: 200,
      text: 18,
      kanbanColumn: 320,
      buttonShape: 'pill',
    })
    expect(left).toEqual([
      ['duration', '.2s !important'],
      ['text-md', '30px'],
      ['input-bg', 'var(--shapeon-color-muted)'],
      ['skeleton-duration', '0'],
    ])
  })

  it("reads the kit's own tokens.css as the kit, keeping every value", () => {
    const imported = fromCss(tokensCss)
    expect(imported.found).toBeGreaterThan(40)
    expect(imported.left).toEqual([])
    expect(imported.theme).toEqual(DEFAULT)
  })

  it("keeps a token the kit makes from others only at the kit's own value", () => {
    const { left } = fromCss(`
      --shapeon-color-focus: var(--shapeon-accent);
      --shapeon-input-bg: var( --shapeon-color-surface );
      --shapeon-input-border: var(--shapeon-color-border);
      --shapeon-constructor: red;
    `)
    expect(left).toEqual([
      ['input-border', 'var(--shapeon-color-border)'],
      ['constructor', 'red'],
    ])
  })

  it('takes a comment only outside a string, as a browser does', () => {
    const { found, theme, left } = fromCss(`
      --shapeon-font: "a/*b";
      --shapeon-radius-sm: 2px;
      --shapeon-font: 'it\\'s /* still a string';
      --shapeon-radius-md: 6px; /* --shapeon-radius-lg: 0; */
    `)
    expect(found).toBe(4)
    expect(theme).toEqual({ ...DEFAULT, radiusSm: 2, radiusMd: 6 })
    expect(left.map(([name]) => name)).toEqual(['font', 'font'])
  })

  it("takes the kit's own value as the kit's, so it writes nothing", () => {
    const imported = fromCss(`:where(:root) {
      --shapeon-accent: light-dark(#18181B, #f4f4f5);
      --shapeon-color-danger: #dc2626;
      --shapeon-color-success: light-dark( #16a34a , #22c55e );
      --shapeon-color-bg: light-dark(#ffffff, #0b0c0f);
      --shapeon-radius-sm: 0.25rem;
      --shapeon-radius-lg: 12px;
      --shapeon-skeleton-duration: 1600ms;
    }`)
    expect(imported.left).toEqual([])
    expect(imported.theme).toEqual(DEFAULT)
    expect(themeCss(imported.theme)).toBe('')
  })

  it('takes the greys as a palette only when every grey of it is there', () => {
    const slate = declarations(themeCss({ ...DEFAULT, neutral: 'slate' }))
    const write = (list: [string, string][]) =>
      list.map(([name, value]) => `--shapeon-${name}: ${value};`).join('\n')
    expect(slate.length).toBeGreaterThan(3)
    expect(fromCss(write(slate)).theme.neutral).toBe('slate')
    const some = slate.slice(0, 3)
    const part = fromCss(write(some))
    expect(part.theme.neutral).toBe('kit')
    expect(part.left).toEqual(some)
  })

  it('reads the first declaration of a token and names a later one that differs', () => {
    const { theme, left } = fromCss(`
      :root { --shapeon-radius-sm: 2px; }
      @media (min-width: 40rem) { :root { --shapeon-radius-sm: 0.125rem; } }
      [data-shapeon-mode="dark"] { --shapeon-radius-sm: 6px; }
    `)
    expect(theme.radiusSm).toBe(2)
    expect(left).toEqual([['radius-sm', '6px']])
  })

  it('keeps nothing that could end a CSS value or leave the style', () => {
    const { theme } = fromCss(`
      /* --shapeon-accent: #ff0000; */
      :root {
        --shapeon-accent: red</style><script>alert(1)</script>;
        --shapeon-font: Arial; } body { display: none;
        --shapeon-color-info: url(javascript:alert(1));
        --shapeon-radius-button: 999px; } * { color: red;
        --shapeon-text-md: 1e9px;
        --shapeon-Accent: #00ff00;
      }
      /* a comment that never ends --shapeon-accent: #0000ff;
    `)
    expect(theme).toEqual({ ...DEFAULT, font: 'Arial', buttonShape: 'pill' })
    expect(themeCss(theme) + kitCss(theme)).not.toMatch(/[<>]|javascript|display|color: red/)
  })

  it('reads text made to be hard, and takes only what is in it', () => {
    // Each is read whole and at once: every character is looked at once, every pattern bounded.
    const unclosed = fromCss(`--shapeon-radius-sm: 2px; ${'/* '.repeat(Math.floor(CSS_LIMIT / 3))}`)
    expect([unclosed.found, unclosed.theme.radiusSm]).toEqual([1, 2])
    // An odd count leaves a string open, and the line's end closes it: the comment is one.
    const quotes = fromCss(
      `${'"'.repeat(CSS_LIMIT - 61)}\n/* --shapeon-radius-lg: 0; */ --shapeon-radius-sm: 2px;`,
    )
    expect([quotes.theme.radiusSm, quotes.theme.radiusLg]).toEqual([2, DEFAULT.radiusLg])
    expect(fromCss('--shapeon-'.repeat(CSS_LIMIT / 10)).found).toBe(0)
    expect(fromCss(`--shapeon-a${' '.repeat(CSS_LIMIT)}:1`).found).toBe(0)
    const long = `--shapeon-radius-sm: ${'1'.repeat(CSS_LIMIT)}px;`
    expect(fromCss(long).theme.radiusSm).toBe(DEFAULT.radiusSm)
    expect(fromCss(long).left.map(([name]) => name)).toEqual(['radius-sm'])
    const hover = `--shapeon-color-hover: color-mix(in oklab, var(--shapeon-color-fg) ${'9'.repeat(200)}%, transparent);`
    expect(fromCss(hover).theme.hover).toBe(RANGES.hover[1])
    expect(fromCss(`--shapeon-duration:${' 0'.repeat(CSS_LIMIT / 2)}`).left).toHaveLength(1)
  })
})
