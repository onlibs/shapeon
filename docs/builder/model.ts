// The theme builder's model: a few choices, the kit's tokens made from them, and the CSS of what
// differs from the kit. The defaults are the kit's own values (model.test.ts reads them from
// packages/kit/src/tokens.css), so a theme with nothing changed writes nothing.
//
// A theme also travels in the page's address, so it may come from anyone: `read` keeps only what
// passes its checks (a colour is #rrggbb, a name is one of the list, a number is in its range, a
// font has no character that could end a CSS value), and the CSS is written from that alone.

/** A colour for the light mode and one for the dark. */
export interface Pair {
  light: string
  dark: string
}

export const NEUTRALS = ['kit', 'slate', 'gray', 'stone', 'neutral', 'contrast'] as const
export type Neutral = (typeof NEUTRALS)[number]
export const SHADOWS = ['soft', 'hard', 'none'] as const
export type Shadow = (typeof SHADOWS)[number]
export const TONES = ['danger', 'success', 'warning', 'info'] as const
export type Tone = (typeof TONES)[number]
/** The corners of a button: those of the other controls, or round ends. */
export const BUTTON_SHAPES = ['control', 'pill'] as const
export type ButtonShape = (typeof BUTTON_SHAPES)[number]
/** The corners of a tag: the small ones, or round ends. */
export const TAG_SHAPES = ['small', 'pill'] as const
export type TagShape = (typeof TAG_SHAPES)[number]

export interface Font {
  value: string
  label: string
}
export const FONTS: Font[] = [
  { value: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', label: 'System' },
  { value: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif', label: 'Rounded' },
  { value: 'Georgia, "Times New Roman", serif', label: 'Serif' },
  { value: 'ui-monospace, "SF Mono", Menlo, monospace', label: 'Monospace' },
]

export interface Theme {
  /** The accent, the same in both modes; null is the kit's own, black in light and white in dark. */
  accent: string | null
  neutral: Neutral
  /** A tone's colour; null is the kit's own. */
  tones: Record<Tone, string | null>
  font: string
  /** Sizes in px, as the controls show them; the CSS gets rem. */
  text: number
  weightMedium: number
  weightStrong: number
  radiusSm: number
  radiusMd: number
  radiusLg: number
  control: number
  padding: number
  space: number
  shadow: Shadow
  /** How strong the shadows are, 1 as the kit. */
  depth: number
  duration: number
  buttonShape: ButtonShape
  tagShape: TagShape
  /** The share of the text colour over an item under the pointer, in %. */
  hover: number
  /** The sizes of a few components, in px as the controls show them. */
  sliderThumb: number
  ratingSize: number
  kanbanColumn: number
  kanbanHeight: number
  /** How strong a skeleton's light is, in % of the text colour, and how long one round takes, in ms. */
  skeletonStrength: number
  skeletonDuration: number
}

export const DEFAULT: Theme = {
  accent: null,
  neutral: 'kit',
  tones: { danger: null, success: null, warning: null, info: null },
  font: FONTS[0]?.value ?? 'system-ui, sans-serif',
  text: 14,
  weightMedium: 500,
  weightStrong: 600,
  radiusSm: 4,
  radiusMd: 8,
  radiusLg: 12,
  control: 36,
  padding: 12,
  space: 4,
  shadow: 'soft',
  depth: 1,
  duration: 140,
  buttonShape: 'control',
  tagShape: 'small',
  hover: 7,
  sliderThumb: 20,
  ratingSize: 24,
  kanbanColumn: 288,
  kanbanHeight: 512,
  skeletonStrength: 7,
  skeletonDuration: 1600,
}

/** The range of each number, as the controls offer it and as `read` holds it. */
export const RANGES = {
  text: [12, 18],
  weightMedium: [400, 700],
  weightStrong: [500, 800],
  radiusSm: [0, 16],
  radiusMd: [0, 24],
  radiusLg: [0, 32],
  control: [28, 48],
  padding: [6, 20],
  space: [2, 8],
  depth: [0, 2],
  duration: [0, 400],
  hover: [3, 16],
  sliderThumb: [12, 32],
  ratingSize: [16, 40],
  kanbanColumn: [200, 400],
  kanbanHeight: [320, 960],
  skeletonStrength: [3, 15],
  skeletonDuration: [600, 3000],
} as const satisfies Partial<Record<keyof Theme, readonly [number, number]>>

/** The neutral colours of each palette: the ground, the text and the lines, in both modes. */
type NeutralTokens = Record<
  | 'color-bg'
  | 'color-surface'
  | 'color-muted'
  | 'color-fg'
  | 'color-fg-muted'
  | 'color-fg-subtle'
  | 'color-border'
  | 'color-border-strong',
  Pair
>

const scale = (s: Record<number, string>): NeutralTokens => ({
  'color-bg': { light: '#fff', dark: s[950] ?? '#000' },
  'color-surface': { light: '#fff', dark: s[900] ?? '#000' },
  'color-muted': { light: s[100] ?? '#fff', dark: s[800] ?? '#000' },
  'color-fg': { light: s[900] ?? '#000', dark: s[100] ?? '#fff' },
  'color-fg-muted': { light: s[600] ?? '#000', dark: s[300] ?? '#fff' },
  'color-fg-subtle': { light: s[500] ?? '#000', dark: s[400] ?? '#fff' },
  'color-border': { light: s[200] ?? '#fff', dark: s[800] ?? '#000' },
  'color-border-strong': { light: s[500] ?? '#000', dark: s[500] ?? '#fff' },
})

export const PALETTES: Record<Neutral, NeutralTokens> = {
  kit: {
    'color-bg': { light: '#fff', dark: '#0b0c0f' },
    'color-surface': { light: '#fff', dark: '#16171b' },
    'color-muted': { light: '#f4f4f5', dark: '#23242a' },
    'color-fg': { light: '#18181b', dark: '#f4f4f5' },
    'color-fg-muted': { light: '#52525b', dark: '#a8a8b3' },
    'color-fg-subtle': { light: '#71717a', dark: '#8b8b96' },
    'color-border': { light: '#e4e4e7', dark: '#2c2d34' },
    'color-border-strong': { light: '#8b8b94', dark: '#6b6c76' },
  },
  slate: scale({
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    800: '#1e293b',
    900: '#0f172a',
    950: '#020617',
  }),
  gray: scale({
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    800: '#1f2937',
    900: '#111827',
    950: '#030712',
  }),
  stone: scale({
    100: '#f5f5f4',
    200: '#e7e5e4',
    300: '#d6d3d1',
    400: '#a8a29e',
    500: '#78716c',
    600: '#57534e',
    800: '#292524',
    900: '#1c1917',
    950: '#0c0a09',
  }),
  neutral: scale({
    100: '#f5f5f5',
    200: '#e5e5e5',
    300: '#d4d4d4',
    400: '#a3a3a3',
    500: '#737373',
    600: '#525252',
    800: '#262626',
    900: '#171717',
    950: '#0a0a0a',
  }),
  // Black and white with greys dark enough for 7:1 (WCAG AAA) on the page, a card and the muted
  // ground; the colours of the states stay the kit's.
  contrast: {
    'color-bg': { light: '#fff', dark: '#000' },
    'color-surface': { light: '#fff', dark: '#0d0d0d' },
    'color-muted': { light: '#f2f2f2', dark: '#1f1f1f' },
    'color-fg': { light: '#000', dark: '#fff' },
    'color-fg-muted': { light: '#333333', dark: '#d9d9d9' },
    'color-fg-subtle': { light: '#474747', dark: '#c2c2c2' },
    'color-border': { light: '#8c8c8c', dark: '#737373' },
    'color-border-strong': { light: '#333333', dark: '#cccccc' },
  },
}

/** The kit's own tone colours: the tone itself and its text, in both modes. */
const KIT_TONES: Record<Tone, { tone: Pair; text: Pair }> = {
  danger: {
    tone: { light: '#dc2626', dark: '#dc2626' },
    text: { light: '#b91c1c', dark: '#fca5a5' },
  },
  success: {
    tone: { light: '#16a34a', dark: '#22c55e' },
    text: { light: '#166534', dark: '#86efac' },
  },
  warning: {
    tone: { light: '#d97706', dark: '#f59e0b' },
    text: { light: '#92400e', dark: '#fcd34d' },
  },
  info: {
    tone: { light: '#0284c7', dark: '#0ea5e9' },
    text: { light: '#0369a1', dark: '#7dd3fc' },
  },
}

// Colours ---------------------------------------------------------------------------------------

export type Rgb = [number, number, number]

export function rgb(hex: string): Rgb {
  const digits = hex.slice(1)
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits
  return [0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16)) as Rgb
}

export function hex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
}

const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((channel) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
}

/** WCAG contrast of two colours, 1 to 21. */
export function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

/** `amount` of `tone` over `background`. */
export const mix = (tone: Rgb, background: Rgb, amount: number) =>
  tone.map((channel, i) => channel * amount + (background[i] ?? 0) * (1 - amount)) as Rgb

/**
 * The colour closest to `color` that reads on `background` at `least`: mixed step by step towards
 * black or white, whichever the background is not.
 */
export function readable(color: string, background: string, least = 4.5): string {
  return readableOn(color, [rgb(background)], least)
}

/**
 * The colour closest to `color` that reads on every one of `backgrounds` at `least`, all light
 * or all dark. It is judged as the hex it will be written as, so rounding cannot take it under.
 */
export function readableOn(color: string, grounds: Rgb[], least = 4.5): string {
  const light = grounds.reduce((sum, ground) => sum + luminance(ground), 0) / grounds.length > 0.5
  const towards: Rgb = light ? [0, 0, 0] : [255, 255, 255]
  for (let step = 0; step <= 40; step++) {
    const tried = hex(mix(towards, rgb(color), step / 40))
    if (grounds.every((ground) => contrast(rgb(tried), ground) >= least)) return tried
  }
  return hex(towards)
}

/** White or near-black text on a colour: whichever reads better. */
export const onColor = (color: string) =>
  contrast([255, 255, 255], rgb(color)) >= contrast(rgb('#18181b'), rgb(color)) ? '#fff' : '#18181b'

// Tokens ----------------------------------------------------------------------------------------

/** A token's value: one for both modes, or one for each. */
export type Value = string | Pair

const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`
const pair = (light: string, dark: string): Value => (light === dark ? light : { light, dark })

/** The kit's tokens as this theme makes them, by name without `--shapeon-`. */
export function tokensOf(theme: Theme): Record<string, Value> {
  const neutral = PALETTES[theme.neutral]
  /**
   * The text of a colour reads on the page and on a card, and on the colour's own tints over them,
   * as the kit uses them: 9% for an alert, 13% for the soft accent, 14% for a tag.
   */
  const textOf = (color: string, mode: keyof Pair) => {
    // The tints as they are drawn, not rounded to a hex: the check below sees the same.
    const grounds = [rgb(neutral['color-bg'][mode]), rgb(neutral['color-surface'][mode])]
    const tints = [0.09, 0.13, 0.14].flatMap((tint) =>
      grounds.map((ground) => mix(rgb(color), ground, tint)),
    )
    return readableOn(color, [...grounds, ...tints])
  }
  const tokens: Record<string, Value> = { font: theme.font }

  if (theme.accent === null) {
    tokens.accent = { light: '#18181b', dark: '#f4f4f5' }
    tokens['accent-fg'] = { light: '#fff', dark: '#18181b' }
    tokens['accent-text'] = { light: '#18181b', dark: '#f4f4f5' }
  } else {
    tokens.accent = theme.accent
    tokens['accent-fg'] = onColor(theme.accent)
    tokens['accent-text'] = pair(textOf(theme.accent, 'light'), textOf(theme.accent, 'dark'))
  }
  for (const [name, value] of Object.entries(neutral)) tokens[name] = pair(value.light, value.dark)
  tokens['color-overlay'] = { light: 'rgb(9 9 11 / 45%)', dark: 'rgb(0 0 0 / 65%)' }

  for (const tone of TONES) {
    const chosen = theme.tones[tone]
    const kit = KIT_TONES[tone]
    if (chosen === null) {
      tokens[`color-${tone}`] = pair(kit.tone.light, kit.tone.dark)
      tokens[`color-${tone}-text`] = pair(kit.text.light, kit.text.dark)
    } else {
      // A danger button has white text in the kit: its colour is darkened until that reads.
      // Its text is worked out on the colour as it is written, after that.
      const written = tone === 'danger' ? readable(chosen, '#ffffff') : chosen
      tokens[`color-${tone}`] = written
      tokens[`color-${tone}-text`] = pair(textOf(written, 'light'), textOf(written, 'dark'))
    }
  }

  const size = theme.text / 14
  tokens['text-xs'] = rem(12 * size)
  tokens['text-sm'] = rem(13 * size)
  tokens['text-md'] = rem(14 * size)
  tokens['text-lg'] = rem(16 * size)
  tokens['text-xl'] = rem(20 * size)
  tokens['weight-medium'] = String(theme.weightMedium)
  tokens['weight-strong'] = String(theme.weightStrong)

  tokens.space = rem(theme.space)
  const height = theme.control / 36
  tokens['control-sm'] = rem(32 * height)
  tokens['control-md'] = rem(theme.control)
  tokens['control-lg'] = rem(44 * height)
  tokens['control-padding'] = rem(theme.padding)

  tokens['radius-sm'] = rem(theme.radiusSm)
  tokens['radius-md'] = rem(theme.radiusMd)
  tokens['radius-lg'] = rem(theme.radiusLg)

  const d = theme.depth
  const alpha = (percent: number) => `${Math.round(percent * d * 100) / 100}%`
  const px = (n: number) => `${Math.round(n * d * 100) / 100}px`
  if (theme.shadow === 'none' || d === 0) {
    tokens['shadow-sm'] = 'none'
    tokens['shadow-md'] = 'none'
    tokens['shadow-lg'] = 'none'
  } else if (theme.shadow === 'hard') {
    tokens['shadow-sm'] = `${px(2)} ${px(2)} 0 var(--shapeon-color-fg)`
    tokens['shadow-md'] = `${px(3)} ${px(3)} 0 var(--shapeon-color-fg)`
    tokens['shadow-lg'] = `${px(6)} ${px(6)} 0 var(--shapeon-color-fg)`
  } else {
    tokens['shadow-sm'] = `0 1px 2px rgb(0 0 0 / ${alpha(6)})`
    tokens['shadow-md'] = `0 4px 12px rgb(0 0 0 / ${alpha(8)}), 0 1px 3px rgb(0 0 0 / ${alpha(6)})`
    tokens['shadow-lg'] =
      `0 12px 32px rgb(0 0 0 / ${alpha(14)}), 0 2px 6px rgb(0 0 0 / ${alpha(8)})`
  }

  tokens.duration = `${Math.round(theme.duration)}ms`
  return tokens
}

/**
 * Where the kit declares the tokens of components, as a theme must set them: a token the kit
 * declares again on a theme, a mode or a component's root is set there, or the kit's own value
 * would win inside it. Each in `:where()`, so the app's own CSS still beats the theme.
 */
export const SCOPES = {
  /** Read with a fallback only, so set once for the page. */
  root: ':root',
  /** Made from other tokens, declared again wherever a theme or a mode is set (tokens.css). */
  made: ':where(:root, [data-shapeon-theme], [data-shapeon-mode])',
  slider: ':where([data-shapeon~="slider-root"])',
  rating: ':where([data-shapeon~="rating-group-root"])',
  kanban: ':where([data-shapeon~="kanban-root"])',
} as const
export type Scope = keyof typeof SCOPES

/** The tokens of components as this theme makes them: the scope, the name, the value. */
export function componentTokensOf(theme: Theme): [Scope, string, string][] {
  return [
    [
      'made',
      'color-hover',
      `color-mix(in oklab, var(--shapeon-color-fg) ${theme.hover}%, transparent)`,
    ],
    [
      'made',
      'radius-button',
      theme.buttonShape === 'pill' ? '999px' : 'var(--shapeon-radius-control)',
    ],
    ['made', 'radius-tag', theme.tagShape === 'pill' ? '999px' : 'var(--shapeon-radius-sm)'],
    ['slider', 'slider-thumb', rem(theme.sliderThumb)],
    ['rating', 'rating-size', rem(theme.ratingSize)],
    ['kanban', 'kanban-column', rem(theme.kanbanColumn)],
    ['kanban', 'kanban-height', rem(theme.kanbanHeight)],
    ['root', 'skeleton-strength', String(Math.round(theme.skeletonStrength * 100) / 10000)],
    ['root', 'skeleton-duration', `${Math.round(theme.skeletonDuration) / 1000}s`],
  ]
}

/** A token's value as CSS: two colours become `light-dark()`. */
export const css = (value: Value) =>
  typeof value === 'string' ? value : `light-dark(${value.light}, ${value.dark})`

/** The tokens that differ from the kit's, by the selector they are set on, in the kit's order. */
export function changed(theme: Theme): [string, [string, string][]][] {
  const kit = tokensOf(DEFAULT)
  const blocks = new Map<string, [string, string][]>()
  const add = (selector: string, name: string, value: string) =>
    blocks.set(selector, [...(blocks.get(selector) ?? []), [name, value]])
  for (const [name, value] of Object.entries(tokensOf(theme))) {
    if (css(kit[name] ?? '') !== css(value)) add(SCOPES.root, name, css(value))
  }
  const kitComponents = componentTokensOf(DEFAULT)
  componentTokensOf(theme).forEach(([scope, name, value], i) => {
    if (kitComponents[i]?.[2] !== value) add(SCOPES[scope], name, value)
  })
  // In the order of the scopes, the page first, whichever changed first.
  return Object.values(SCOPES).flatMap((selector) => {
    const tokens = blocks.get(selector)
    return tokens ? [[selector, tokens] as [string, [string, string][]]] : []
  })
}

const block = (selector: string, tokens: [string, string][], indent = '') =>
  `${indent}${selector} {\n${tokens.map(([name, value]) => `${indent}  --shapeon-${name}: ${value};`).join('\n')}\n${indent}}\n`

/** The CSS of a theme: what to put after the kit's CSS. Empty when nothing differs. */
export function themeCss(theme: Theme): string {
  const blocks = changed(theme).map(([selector, tokens]) => block(selector, tokens))
  if (blocks.length === 0) return ''
  return `/* A Shapeon theme: put it after @shapeon/kit/kit.css. */\n${blocks.join('')}`
}

/**
 * The same tokens as the `tokens.css` of an own kit (docs/guide/own-kit.md): in the layer
 * `shapeon`, every selector in `:where()`, so the kit's themes and the app's CSS still win.
 */
export function kitCss(theme: Theme): string {
  const blocks = changed(theme).map(([selector, tokens]) =>
    block(selector === SCOPES.root ? ':where(:root)' : selector, tokens, '  '),
  )
  if (blocks.length === 0) return ''
  return `/* The tokens.css of your own kit: import it after the CSS of the Shapeon kit. */\n@layer shapeon {\n${blocks.join('')}}\n`
}

// Reading a theme's CSS -------------------------------------------------------------------------

/** The most CSS `fromCss` reads: a theme is a few kilobytes, the kit's whole tokens.css under ten. */
export const CSS_LIMIT = 50_000
/** A longer value is no token the builder writes, and is not looked into. */
const VALUE_LIMIT = 300

/**
 * The `--shapeon-` declarations of some CSS, in order, with comments left out: name without the
 * prefix, and the value on one line, `!important` and all. Every character is looked at once and
 * every pattern is bounded, so no text can make it slow.
 */
export function declarations(text: string): [string, string][] {
  const plain: string[] = []
  let from = 0
  let quote = ''
  for (let at = 0; at < text.length; at++) {
    const char = text[at]
    if (quote) {
      // As in a browser: a string ends at its quote or at the end of the line.
      if (char === '\\') at++
      else if (char === quote || char === '\n') quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === '/' && text[at + 1] === '*') {
      plain.push(text.slice(from, at))
      const close = text.indexOf('*/', at + 2)
      // A comment that never ends hides the rest, as in a browser.
      from = close === -1 ? text.length : close + 2
      at = from - 1
    }
  }
  plain.push(text.slice(from))
  return Array.from(
    plain.join(' ').matchAll(/--shapeon-([a-z\d-]{1,40})\s*:([^;{}]*)/g),
    (match) => [match[1] ?? '', (match[2] ?? '').replace(/\s+/g, ' ').trim()],
  )
}

/** A value tidied to compare and to read: lower case, #rgb as #rrggbb, spaces only where needed. */
const tidy = (value: string) =>
  value
    .toLowerCase()
    .replace(/#([\da-f])([\da-f])([\da-f])\b/g, '#$1$1$2$2$3$3')
    .replace(/ ?([(,/]) ?/g, '$1')
    .replace(/ \)/g, ')')

const NUMBER = /(\d+(?:\.\d+)?|\.\d+)/.source
const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places

/** A value as the builder would write it: lengths in rem, times in ms, a zero length bare. */
const normal = (value: string) =>
  tidy(value).replace(
    new RegExp(`(^|[ (,/])${NUMBER}(px|rem|ms|s)(?![\\w%])`, 'g'),
    (_, before: string, digits: string, unit: string) => {
      const n = Number(digits)
      if (unit === 'ms' || unit === 's')
        return `${before}${round(unit === 's' ? n * 1000 : n, 4)}ms`
      if (n === 0) return `${before}0`
      return `${before}${round(unit === 'px' ? n / 16 : n, 4)}rem`
    },
  )

const numberOf = (value: string | undefined) =>
  value && new RegExp(`^${NUMBER}$`).test(value) ? Number(value) : undefined
const pxOf = (value: string | undefined) => {
  const found = value === '0' ? ['', '0', 'px'] : value?.match(new RegExp(`^${NUMBER}(px|rem)$`))
  return found ? round(Number(found[1]) * (found[2] === 'rem' ? 16 : 1), 2) : undefined
}
const msOf = (value: string | undefined) => {
  // A bare 0 is a length, not a time: a transition given it is dropped.
  const found = value?.match(new RegExp(`^${NUMBER}(ms|s)$`))
  return found ? round(Number(found[1]) * (found[2] === 's' ? 1000 : 1), 2) : undefined
}

/** Every token the builder writes, as it writes it for this theme, by name. */
const written = (theme: Theme) =>
  new Map<string, string>([
    ...Object.entries(tokensOf(theme)).map(([name, value]): [string, string] => [name, css(value)]),
    ...componentTokensOf(theme).map(([, name, value]): [string, string] => [name, value]),
  ])

/**
 * The tokens the kit makes from others and the builder leaves to it, with the kit's values
 * (model.test.ts keeps them in step with tokens.css): CSS that gives one of them the kit's own
 * value changes nothing, so an import keeps it. A Map, so no name can reach Object's own keys.
 */
export const KIT_MADE = new Map<string, string>([
  ['color-accent', 'var(--shapeon-accent)'],
  ['color-accent-fg', 'var(--shapeon-accent-fg)'],
  ['color-accent-text', 'var(--shapeon-accent-text)'],
  ['color-accent-soft', 'color-mix(in oklab, var(--shapeon-accent) 13%, transparent)'],
  ['color-focus', 'var(--shapeon-accent)'],
  ['radius-control', 'var(--shapeon-radius-md)'],
  ['input-bg', 'var(--shapeon-color-surface)'],
  ['input-border', 'var(--shapeon-color-border-strong)'],
])

export interface Imported {
  theme: Theme
  /** How many `--shapeon-` declarations the CSS has. */
  found: number
  /**
   * The declarations the theme does not keep: no control of the builder makes them, the builder
   * holds them in its range or drops their `!important`, or another declaration came first.
   */
  left: [string, string][]
}

/**
 * A theme from its CSS: one the builder wrote, a kit's tokens.css, or one written by hand. Each
 * token is read back into the control that makes it, and the theme then passes `read`, as one
 * from the address does, so the CSS it writes is made only of checked values. Where a token is
 * set twice, as in a block for dark mode, the first is read.
 */
export function fromCss(text: string): Imported {
  const found = declarations(text.slice(0, CSS_LIMIT))
  const given = new Map<string, string>()
  for (const [name, value] of found) {
    // The value is read without its `!important`; the builder writes none, so it is named below.
    if (!given.has(name) && value.length <= VALUE_LIMIT) {
      given.set(name, value.replace(/ ?!important$/i, ''))
    }
  }
  const tidied = (name: string) => {
    const value = given.get(name)
    return value === undefined ? undefined : tidy(value)
  }
  const kit = written(DEFAULT)
  /** A colour of the builder: the kit's own is null, one hex is kept, anything else is not. */
  const colorOf = (name: string) => {
    const value = tidied(name)
    if (value === undefined) return undefined
    if (normal(value) === normal(kit.get(name) ?? '')) return null
    return /^#[\da-f]{6}$/.test(value) ? value : undefined
  }
  const raw: Record<string, unknown> = {
    accent: colorOf('accent'),
    tones: Object.fromEntries(TONES.map((tone) => [tone, colorOf(`color-${tone}`)])),
    font: given.get('font'),
    text: pxOf(tidied('text-md')),
    weightMedium: numberOf(tidied('weight-medium')),
    weightStrong: numberOf(tidied('weight-strong')),
    radiusSm: pxOf(tidied('radius-sm')),
    radiusMd: pxOf(tidied('radius-md')),
    radiusLg: pxOf(tidied('radius-lg')),
    control: pxOf(tidied('control-md')),
    padding: pxOf(tidied('control-padding')),
    space: pxOf(tidied('space')),
    duration: msOf(tidied('duration')),
    sliderThumb: pxOf(tidied('slider-thumb')),
    ratingSize: pxOf(tidied('rating-size')),
    kanbanColumn: pxOf(tidied('kanban-column')),
    kanbanHeight: pxOf(tidied('kanban-height')),
    skeletonDuration: msOf(tidied('skeleton-duration')),
  }
  const strength = numberOf(tidied('skeleton-strength'))
  if (strength !== undefined) raw.skeletonStrength = round(strength * 100, 2)
  const hover = tidied('color-hover')?.match(
    new RegExp(`^color-mix\\(in oklab,var\\(--shapeon-color-fg\\) ${NUMBER}%,transparent\\)$`),
  )
  if (hover) raw.hover = Number(hover[1])
  const round999 = normal('999px')
  const button = tidied('radius-button')
  if (button !== undefined) {
    raw.buttonShape = normal(button) === round999 ? 'pill' : 'control'
  }
  const tag = tidied('radius-tag')
  if (tag !== undefined) raw.tagShape = normal(tag) === round999 ? 'pill' : 'small'

  // The shadows are read from the middle one; the others follow from it.
  const shadow = tidied('shadow-md')
  const hard = shadow?.match(new RegExp(`^${NUMBER}px \\1px 0 var\\(--shapeon-color-fg\\)$`))
  const soft = shadow?.match(
    new RegExp(`^0 4px 12px rgb\\(0 0 0/${NUMBER}%\\),0 1px 3px rgb\\(0 0 0/${NUMBER}%\\)$`),
  )
  if (shadow === 'none') raw.shadow = 'none'
  else if (hard) Object.assign(raw, { shadow: 'hard', depth: round(Number(hard[1]) / 3, 2) })
  else if (soft) Object.assign(raw, { shadow: 'soft', depth: round(Number(soft[1]) / 8, 2) })

  // The greys are one palette: the one whose every grey is there, or is the kit's and left out.
  const greys = Object.keys(PALETTES.kit)
  raw.neutral = NEUTRALS.find((neutral) => {
    const made = written({ ...DEFAULT, neutral })
    return greys.every((name) => {
      const value = tidied(name)
      const own = made.get(name) ?? ''
      return value === undefined ? own === kit.get(name) : normal(value) === normal(own)
    })
  })

  const theme = read(raw)
  const made = written(theme)
  const left = found.filter(([name, value]) => {
    const own = made.get(name) ?? KIT_MADE.get(name)
    return own === undefined || value.length > VALUE_LIMIT || normal(value) !== normal(own)
  })
  return { theme, found: found.length, left }
}

// The address -----------------------------------------------------------------------------------

/**
 * A font name of letters, digits, plain spaces, commas, quotes, dots and dashes, with at least one
 * letter or digit: nothing that ends a value, no line break, and never empty.
 */
export const SAFE_FONT = /^(?=.*[A-Za-z0-9])[\w ,"'.-]{1,160}$/

/**
 * A font stack the builder writes: SAFE_FONT, with every quote closed. An open one would run the
 * string to the end of the line and take the next declaration with it.
 */
export function safeFont(font: string): boolean {
  if (!SAFE_FONT.test(font)) return false
  let quote = ''
  for (const char of font) {
    if (quote) {
      if (char === quote) quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
    }
  }
  return quote === ''
}

const number = (value: unknown, [least, most]: readonly [number, number], fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(most, Math.max(least, value))
    : fallback
/** A colour as the controls give it, #rrggbb, and nothing else. */
const color = (value: unknown) =>
  typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : null
const oneOf = <T extends string>(value: unknown, list: readonly T[], fallback: T): T =>
  typeof value === 'string' && (list as readonly string[]).includes(value) ? (value as T) : fallback

/** A theme from anything: what passes its checks is kept, the rest is the kit's. */
export function read(input: unknown): Theme {
  const given = (typeof input === 'object' && input !== null ? input : {}) as Record<
    string,
    unknown
  >
  const tones = (
    typeof given.tones === 'object' && given.tones !== null ? given.tones : {}
  ) as Record<string, unknown>
  const numbers = Object.fromEntries(
    Object.entries(RANGES).map(([key, range]) => [
      key,
      number(given[key], range, DEFAULT[key as keyof typeof RANGES]),
    ]),
  ) as Pick<Theme, keyof typeof RANGES>
  return {
    ...DEFAULT,
    ...numbers,
    accent: color(given.accent),
    neutral: oneOf(given.neutral, NEUTRALS, DEFAULT.neutral),
    tones: {
      danger: color(tones.danger),
      success: color(tones.success),
      warning: color(tones.warning),
      info: color(tones.info),
    },
    font: typeof given.font === 'string' && safeFont(given.font) ? given.font : DEFAULT.font,
    shadow: oneOf(given.shadow, SHADOWS, DEFAULT.shadow),
    buttonShape: oneOf(given.buttonShape, BUTTON_SHAPES, DEFAULT.buttonShape),
    tagShape: oneOf(given.tagShape, TAG_SHAPES, DEFAULT.tagShape),
  }
}

/** Whether two themes are the same, whatever the order of their keys. */
export const same = (a: Theme, b: Theme) =>
  (Object.keys(DEFAULT) as (keyof Theme)[]).every(
    (key) => JSON.stringify(a[key]) === JSON.stringify(b[key]),
  )

// Presets ---------------------------------------------------------------------------------------

export interface Preset {
  value: string
  label: string
  theme: Theme
}

/** Themes to start from; every one keeps every pair readable (model.test.ts). */
export const PRESETS: Preset[] = [
  { value: 'kit', label: 'Kit', theme: DEFAULT },
  {
    value: 'soft',
    label: 'Soft',
    theme: {
      ...DEFAULT,
      accent: '#7c3aed',
      neutral: 'slate',
      font: FONTS[1]?.value ?? DEFAULT.font,
      radiusSm: 8,
      radiusMd: 14,
      radiusLg: 20,
      buttonShape: 'pill',
      tagShape: 'pill',
      depth: 1.5,
      duration: 200,
      hover: 6,
      sliderThumb: 22,
    },
  },
  {
    value: 'brutal',
    label: 'Brutal',
    theme: {
      ...DEFAULT,
      accent: '#facc15',
      neutral: 'neutral',
      weightMedium: 600,
      weightStrong: 800,
      radiusSm: 0,
      radiusMd: 0,
      radiusLg: 0,
      shadow: 'hard',
      duration: 60,
      hover: 12,
    },
  },
  {
    value: 'contrast',
    label: 'High contrast',
    theme: {
      ...DEFAULT,
      neutral: 'contrast',
      text: 16,
      weightMedium: 600,
      weightStrong: 700,
      control: 40,
      shadow: 'none',
      hover: 12,
      sliderThumb: 24,
      ratingSize: 28,
    },
  },
]

/** A theme as a short text for the address: only what differs from the kit. */
export function encode(theme: Theme): string {
  const changes: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(theme)) {
    const kit = DEFAULT[key as keyof Theme]
    if (JSON.stringify(value) !== JSON.stringify(kit)) changes[key] = value
  }
  if (Object.keys(changes).length === 0) return ''
  const bytes = new TextEncoder().encode(JSON.stringify(changes))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

/** A theme from the address's text; the kit's for anything that does not read. */
export function decode(text: string): Theme {
  if (!text || text.length > 2000) return read({})
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    const json = new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
    return read(JSON.parse(json))
  } catch {
    return read({})
  }
}
