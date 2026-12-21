/**
 * Numbers written and read in a language, the same in every browser and on the server.
 *
 * Browsers do not know every language: Chromium writes Uzbek numbers as English ones, `1,234.5`,
 * and reads `1234,5` as 12345. A language that brings its own words for numbers is written with
 * them here: the digits come from English, which every browser knows, and the signs between them,
 * the percent, the currencies and the units from the words. Reading is ours too.
 */

import type { Texts } from './texts'

/** How a language writes numbers. */
export interface NumberWords {
  /** The language of these words, as for `Intl`: `uz`. Numbers of another language do not use them. */
  language: string
  /** Before the fraction: `,`. */
  decimal: string
  /** Between thousands: a no-break space in Uzbek and Russian. */
  group: string
  /** A percent around the number: `12,5%`. */
  percent: (number: string) => string
  /** Money around the number. `code` is the ISO 4217 code: `UZS`. */
  currency: (number: string, code: string) => string
  /** The names of units, such as sizes: `{ kilobyte: 'kB' }`. Others keep the browser's name. */
  units?: Readonly<Record<string, string>> | undefined
}

/** Writing and reading numbers in one shape. */
export interface NumberShape {
  /** The text of a number. */
  format(value: number): string
  /** The number in a text, or `NaN`: a whole number only, not the start of one. */
  parse(text: string): number
  /** Whether typing may still make a number of the text: `-`, `1,`, `12 3`. */
  partial(text: string): boolean
}

/** The options that ES2019, which this package is built against, does not know yet. */
type Options = Omit<Intl.NumberFormatOptions, 'style'> & {
  notation?: string
  style?: string
  unit?: string
}

const formats = /* @__PURE__ */ new Map<string, Intl.NumberFormat>()

/** A cached `Intl.NumberFormat`, always with Latin digits. */
function intl(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`
  let format = formats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      ...options,
      numberingSystem: 'latn',
      // Not in the types of ES2019, which this package is built against.
    } as Intl.NumberFormatOptions)
    formats.set(key, format)
  }
  return format
}

const spaces = /[\s\u00a0\u202f\u2009]/g

/** The words of numbers in `texts`, when they are of the language of `locale`. */
export function numberWordsFor(
  texts: Pick<Texts, 'locale' | 'number'>,
  locale: string | undefined,
): NumberWords | undefined {
  const words = texts.number
  const language = (tag: string) => tag.split('-')[0]?.toLowerCase()
  return words && language(locale ?? texts.locale) === language(words.language) ? words : undefined
}

/** A plain number as JavaScript writes it: `-12.5`, `1e21`. `1,000` and `12abc` are not one. */
/** A number is never this long, also with its signs and a currency: a longer text is not read. */
const maxNumberText = 1024
const readable = (text: unknown): text is string =>
  typeof text === 'string' && text.length <= maxNumberText
const plainNumber = /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?\s*$/i
const plainPartial = /^\s*[-+]?\d*\.?\d*(e[-+]?\d*)?\s*$/i

/**
 * Writing and reading numbers in `locale`, with `options` as for `Intl.NumberFormat`. Without
 * options a number is written as JavaScript writes it (`1234.5`), with the decimal sign of the
 * words when there are some (`1234,5`). With `words`, the signs and names are theirs.
 */
export function numberShape(
  locale: string,
  options: Intl.NumberFormatOptions | undefined,
  words?: NumberWords,
): NumberShape {
  const decimal = words ? words.decimal : symbolOf(locale, 'decimal')
  const group = words ? words.group : symbolOf(locale, 'group')
  if (!options) {
    if (!words)
      return {
        format: (value) => String(value),
        parse: (text) => (readable(text) && plainNumber.test(text) ? Number(text) : Number.NaN),
        partial: (text) => readable(text) && plainPartial.test(text),
      }
    return {
      format: (value) => String(value).replace('.', decimal),
      ...reader(decimal, group, [], { percent: false, exponent: true }),
    }
  }
  // Notations of their own, such as `1.2K`, are left to the browser.
  const { notation } = options as Options
  const standard = notation === undefined || notation === 'standard'
  const own = !!words && standard
  const format = (value: number) =>
    own ? withWords(value, options, words) : intl(locale, options).format(value)
  // The text around the number, such as `$` or `so‘m`, found from a sample.
  const affixes = format(1)
    .replace(/\d/g, '\u0000')
    .split('\u0000')
    .map((piece) => piece.replace(spaces, '').replace(decimal, '').replace(group, ''))
    .filter((piece) => piece && !/^[-+−]$/.test(piece))
  const percent = (options as Options).style === 'percent'
  // `1.2K` or `1E3` is shown, not read: typed text is read as a plain number, `1200` or `1.2e3`.
  if (!standard) return { format, ...reader(decimal, group, [], { percent, exponent: true }) }
  return { format, ...reader(decimal, group, affixes, { percent, exponent: false }) }
}

/** The sign that `locale` writes between thousands, or before the fraction. */
function symbolOf(locale: string, type: 'decimal' | 'group'): string {
  return (
    intl(locale, { useGrouping: true })
      .formatToParts(12345.6)
      .find((part) => part.type === type)?.value ?? (type === 'decimal' ? '.' : ',')
  )
}

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Reading a text: what is around the number goes, then the signs between digits. */
function reader(
  decimal: string,
  group: string,
  affixes: string[],
  { percent, exponent }: { percent: boolean; exponent: boolean },
): Pick<NumberShape, 'parse' | 'partial'> {
  // A space between thousands: a point is read as the decimal sign too, as people type it.
  const spaced = spaces.test(group)
  spaces.lastIndex = 0
  const names = new Set([...affixes.join('')].filter((sign) => !/[\d.,+-]/.test(sign)))
  // Thousands where they belong: `1,234` and `1,23,456`, never `1,5`, which is a fraction elsewhere.
  const grouped = new RegExp(`^\\d{1,3}(${literal(group)}\\d{2,3})*${literal(group)}\\d{3}$`)
  const bare = (text: string, strict: boolean) => {
    let rest = text.replace(spaces, '').replace(/[−–]/g, '-')
    for (const affix of affixes) rest = rest.split(affix).join('')
    // What is left of a name half deleted: `so‘` of `so‘m`.
    rest = [...rest].filter((sign) => !names.has(sign)).join('')
    if (!spaced && rest.includes(group)) {
      const whole = rest.replace(/^[-+]/, '').split(decimal)[0] ?? ''
      if (strict && !grouped.test(whole)) return undefined
      rest = rest.split(group).join('')
    }
    const decimals = spaced ? /[.,]/g : new RegExp(literal(decimal), 'g')
    if ((rest.match(decimals) ?? []).length > 1) return undefined
    return rest.replace(decimals, '.')
  }
  const whole = exponent ? /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i : /^[-+]?(\d+\.?\d*|\.\d+)$/
  const started = exponent ? /^[-+]?\d*\.?\d*(e[-+]?\d*)?$/i : /^[-+]?\d*\.?\d*$/
  return {
    parse: (text) => {
      if (!readable(text)) return Number.NaN
      const rest = bare(text, true)
      if (rest === undefined || !whole.test(rest)) return Number.NaN
      // A percent is a hundredth, without the errors of floating point: `0.07`, not `0.07000000000000001`.
      return percent ? Number(`${rest}e-2`) : Number(rest)
    },
    partial: (text) => {
      if (!readable(text)) return false
      const rest = bare(text, false)
      return rest !== undefined && started.test(rest)
    },
  }
}

/** The digits from English, which every browser knows; the signs and names from the words. */
function withWords(value: number, given: Intl.NumberFormatOptions, words: NumberWords): string {
  const options = given as Options
  const english = intl('en-US', {
    ...given,
    ...(options.style === 'currency' && { currencyDisplay: 'code' }),
  })
  let number = ''
  let unit = options.unit ?? ''
  for (const part of english.formatToParts(value)) {
    if (part.type === 'minusSign') number += '-'
    else if (part.type === 'plusSign') number += '+'
    else if (part.type === 'group') number += words.group
    else if (part.type === 'decimal') number += words.decimal
    else if (part.type === 'integer' || part.type === 'fraction') number += part.value
    else if ((part.type as string) === 'unit') unit = part.value
    // `NaN` and `∞` stay as the browser writes them.
    else if (part.type === 'nan' || part.type === 'infinity') return english.format(value)
  }
  if (options.style === 'percent') return words.percent(number)
  if (options.style === 'currency')
    return words.currency(number, (options.currency ?? '').toUpperCase())
  // A unit without a name in the words keeps its English one: `MB`.
  if (options.style === 'unit' && options.unit)
    return `${number}\u00a0${words.units?.[options.unit] ?? unit}`
  return number
}
