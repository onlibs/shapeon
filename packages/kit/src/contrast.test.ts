// Every pair of text and background colours of the kit keeps a contrast of 4.5:1 (WCAG AA), and
// the border of a field 3:1, in light and in dark mode, with the default accent and every theme.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Mode = 'light' | 'dark'
type Rgb = [number, number, number]

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8')

/** The custom properties of the first block that `selector` opens. */
function block(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start === -1) throw new Error(`No block ${selector}`)
  const body = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries(
    Array.from(body.matchAll(/--shapeon-([\w-]+):\s*([^;]+);/g), (match) => [
      match[1],
      match[2].trim(),
    ]),
  )
}

const tokens = read('./tokens.css')
const themesCss = read('./themes.css')
const base = block(tokens, ':where(:root)')
const themes = Array.from(themesCss.matchAll(/data-shapeon-theme="(\w+)"/g), (match) => match[1])

function hex(value: string): Rgb {
  const digits = value.slice(1)
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits
  return [0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16)) as Rgb
}

function color(value: string, mode: Mode, scope: Record<string, string>): Rgb {
  const pair = /^light-dark\((.+),\s*(.+)\)$/.exec(value)
  if (pair) return color((mode === 'light' ? pair[1] : pair[2]).trim(), mode, scope)
  const reference = /^var\(--shapeon-([\w-]+)\)$/.exec(value)
  if (reference) return color(scope[reference[1]], mode, scope)
  if (/^#[\da-f]{3,6}$/i.test(value)) return hex(value)
  throw new Error(`Cannot read the colour ${value}`)
}

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: Rgb, b: Rgb) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}
/** `amount` of `tone` over `background`, as the tinted background of an alert. */
const mix = (tone: Rgb, background: Rgb, amount: number) =>
  tone.map((channel, i) => Math.round(channel * amount + background[i] * (1 - amount))) as Rgb

describe.each<Mode>(['light', 'dark'])('%s mode', (mode) => {
  const c = (name: string, scope = base) => color(scope[name], mode, scope)
  const expectContrast = (text: Rgb, background: Rgb, least: number, label: string) =>
    expect(contrast(text, background), label).toBeGreaterThanOrEqual(least)

  it('text on every background', () => {
    for (const text of ['color-fg', 'color-fg-muted', 'color-fg-subtle']) {
      for (const background of ['color-bg', 'color-surface']) {
        expectContrast(c(text), c(background), 4.5, `${text} on ${background}`)
      }
    }
    expectContrast(c('color-fg'), c('color-muted'), 4.5, 'color-fg on color-muted')
    expectContrast(c('color-fg-muted'), c('color-muted'), 4.5, 'color-fg-muted on color-muted')
    expectContrast(hex('#ffffff'), c('color-danger'), 4.5, 'a danger button')
  })

  it('the text of an alert on its tinted background', () => {
    for (const tone of ['danger', 'success', 'warning', 'info']) {
      const tinted = mix(c(`color-${tone}`), c('color-surface'), 0.09)
      expectContrast(c(`color-${tone}-text`), c('color-surface'), 4.5, `${tone} text`)
      expectContrast(c(`color-${tone}-text`), tinted, 4.5, `${tone} title in an alert`)
      expectContrast(c('color-fg-muted'), tinted, 4.5, `description in a ${tone} alert`)
    }
  })

  it('the text of a tag on its tinted background', () => {
    for (const background of ['color-bg', 'color-surface']) {
      const tag = (tone: string, text: string, label: string) =>
        expectContrast(c(text), mix(c(tone), c(background), 0.14), 4.5, `${label} on ${background}`)
      tag('color-fg-muted', 'color-fg', 'a tag')
      for (const tone of ['danger', 'success', 'warning', 'info']) {
        tag(`color-${tone}`, `color-${tone}-text`, `a ${tone} tag`)
      }
    }
  })

  it('the border of a field', () => {
    for (const background of ['color-bg', 'color-surface']) {
      expectContrast(
        c('color-border-strong'),
        c(background),
        3,
        `color-border-strong on ${background}`,
      )
    }
  })

  it.each(['default', ...themes])('the accent of the %s theme', (theme) => {
    const scope =
      theme === 'default'
        ? base
        : { ...base, ...block(themesCss, `[data-shapeon-theme="${theme}"]`) }
    expectContrast(c('accent-fg', scope), c('accent', scope), 4.5, 'text on a primary button')
    for (const background of ['color-bg', 'color-surface']) {
      expectContrast(
        c('accent-text', scope),
        c(background, scope),
        4.5,
        `accent text on ${background}`,
      )
    }
    // The current page, an avatar: accent text on the soft accent background.
    const soft = mix(c('accent', scope), c('color-surface', scope), 0.13)
    expectContrast(c('accent-text', scope), soft, 4.5, 'accent text on the soft accent')
    // An accent tag: a little more of the accent.
    const tag = mix(c('accent', scope), c('color-surface', scope), 0.14)
    expectContrast(c('accent-text', scope), tag, 4.5, 'an accent tag')
    // An event of the calendar: its text on its tint, also as the pointer is over it, and the
    // number of today on the accent.
    for (const amount of [0.16, 0.26]) {
      const event = mix(c('accent', scope), c('color-surface', scope), amount)
      expectContrast(c('color-fg', scope), event, 4.5, `an event at ${amount * 100}%`)
    }
    expectContrast(c('accent-fg', scope), c('accent', scope), 4.5, 'today in the calendar')
  })
})
