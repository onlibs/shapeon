import { type Attrs, flag, keysOf, type Normalize, plain, warn } from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import { type FieldControl, inputAttrs } from './field'
import { clip } from './safe'

export interface MaskInputOptions extends ControlOptions {
  /**
   * `#` a digit, `A` a letter, `*` a letter or a digit. Any other sign is written as it is; `\`
   * writes the next one as it is. A phone: `+998 (##) ###-##-##`.
   */
  mask: string
  /** What was typed into the places of the mask, without its signs: `901234567`. `null` is empty. */
  value?: string | null | undefined
  /** Typed at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: string | null | undefined
  /** Shown while the input is empty. */
  placeholder?: string | undefined
}

export const maskInputOptionKeys: Record<keyof MaskInputOptions, true> =
  /* @__PURE__ */ keysOf<MaskInputOptions>(() => ({
    ...controlOptionKeys,
    mask: true,
    value: true,
    defaultValue: true,
    placeholder: true,
  }))

/** One place of a mask: a sign written as it is, or a test for a typed character. */
type Place = string | RegExp

const slots: Record<string, RegExp> = { '#': /\d/, A: /\p{L}/u, '*': /[\p{L}\d]/u }
/** The same tests for the `pattern` attribute, which the browser reads with the `v` flag. */
const sources: Record<string, string> = { '#': '\\d', A: '\\p{L}', '*': '[\\p{L}\\d]' }

const typable = /[\p{L}\d]/u

/** The characters of a text. Not its UTF-16 units: a letter outside the BMP is one character. */
const charsOf = (text: string): string[] => Array.from(text)

/** A mask, read once. */
export interface Mask {
  places: Place[]
  /** Where in the text each typed character stands, counted in characters. */
  at: number[]
  /** For the `pattern` attribute: the browser stops a form with a text that does not fit. */
  pattern: string
  /** Only digits: phones want the number keyboard. */
  digits: boolean
  /** The signs in front, up to their last letter or digit and without spaces: `+998`. */
  lead: string
}

export function readMask(mask: string): Mask {
  const places: Place[] = []
  const at: number[] = []
  let pattern = ''
  let digits = true
  const signs = charsOf(mask)
  for (let i = 0; i < signs.length; i++) {
    let char = signs[i] as string
    const slot = slots[char]
    if (slot) {
      at.push(places.length)
      places.push(slot)
      pattern += sources[char]
      if (char !== '#') digits = false
      continue
    }
    if (char === '\\' && i + 1 < signs.length) char = signs[++i] as string
    places.push(char)
    pattern += char.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&')
  }
  if (!at.length) warn(`The mask "${mask}" has no place to type into: use #, A or *.`)
  const lead = places
    .slice(0, at[0])
    .join('')
    .replace(/\s/gu, '')
    .replace(/[^\p{L}\d]+$/u, '')
  return { places, at, pattern, digits, lead }
}

/** Puts the characters into the places from `from` on; one that does not fit is left out. */
function fit(mask: Mask, chars: string[], from = 0): string[] {
  const out: string[] = []
  let next = from
  for (const char of chars) {
    const place = mask.places[mask.at[next] as number]
    if (!(place instanceof RegExp)) break
    if (place.test(char)) {
      out.push(char)
      next++
    }
  }
  return out
}

/** A text that starts with the signs in front, `+998`, is a whole number with its code. */
function isWhole(mask: Mask, text: string): boolean {
  const lead = charsOf(mask.lead)
  return (
    lead.some((char) => !typable.test(char)) &&
    text.normalize('NFKC').replace(/\s/gu, '').startsWith(mask.lead)
  )
}

/**
 * The typed characters of a text that may carry the signs of the mask, as a server, a paste or
 * autofill gives it: `+998 (90) 1` is `901`. Bare digits count as the code in front only when
 * without it there are too many.
 */
function typedOf(mask: Mask, text: string, from = 0): string[] {
  let chars = charsOf(clip(text).normalize('NFKC')).filter((char) => typable.test(char))
  const lead = charsOf(mask.lead).filter((char) => typable.test(char))
  const code = lead.join('')
  if (
    code &&
    (isWhole(mask, text) ||
      (chars.length > mask.at.length - from && chars.join('').startsWith(code)))
  )
    chars = chars.slice(lead.length)
  return fit(mask, chars, from)
}

/** The value for a value from the app: its typed characters. A number counts as its digits. */
export function maskValue(mask: Mask, value: unknown): string {
  if (typeof value === 'number')
    return Number.isSafeInteger(value) && value >= 0 ? typedOf(mask, String(value)).join('') : ''
  return typeof value === 'string' ? typedOf(mask, value).join('') : ''
}

/**
 * The text that the input shows: the signs of the mask go in front of each typed character, and
 * those at the end once every place is filled.
 */
export function formatMask(mask: Mask, value: string): string {
  const typed = charsOf(value)
  let out = ''
  let next = 0
  for (const place of mask.places) {
    if (place instanceof RegExp) {
      if (next >= typed.length) break
      out += typed[next++]
    } else if (next < typed.length || next === mask.at.length) out += place
  }
  return out
}

/** Whether every place of the mask is filled. */
export const isComplete = (mask: Mask, value: string): boolean =>
  charsOf(value).length === mask.at.length

/** How many typed characters stand before a place in the text. */
const typedBefore = (mask: Mask, position: number) =>
  mask.at.filter((place) => place < position).length

export interface MaskEdit {
  value: string
  text: string
  /** In UTF-16 units, as `setSelectionRange` counts. */
  caret: number
}

/**
 * The input after an edit, found from what changed between the old and the new text, so that
 * typing, deleting and pasting in the middle keep the caret where it was. Deleting only signs of
 * the mask deletes the typed character next to them; a pasted whole number replaces the value.
 */
export function editMask(
  mask: Mask,
  before: string,
  after: string,
  /** A forward delete (`deleteContentForward`, `deleteWordForward`) takes the character after. */
  inputType?: string,
): MaskEdit {
  const old = charsOf(clip(before))
  const now = charsOf(clip(after))
  let start = 0
  while (start < old.length && start < now.length && old[start] === now[start]) start++
  let end = 0
  while (
    end < old.length - start &&
    end < now.length - start &&
    old[old.length - 1 - end] === now[now.length - 1 - end]
  )
    end++
  const value = mask.at.filter((place) => place < old.length).map((place) => old[place] as string)
  let head = value.slice(0, typedBefore(mask, start))
  let tail = value.slice(typedBefore(mask, old.length - end))
  const inserted = now.slice(start, now.length - end).join('')
  if (!inserted && head.length + tail.length === value.length && start < old.length - end) {
    if (/^delete.*Forward$/.test(inputType ?? '')) tail = tail.slice(1)
    else head = head.slice(0, -1)
  }
  if (isWhole(mask, inserted)) {
    head = []
    tail = []
  }
  const added = typedOf(mask, inserted, head.length)
  const next = fit(mask, [...head, ...added, ...tail])
  const text = formatMask(mask, next.join(''))
  const count = Math.min(head.length + added.length, next.length)
  // Before any typed character, after the signs in front.
  const place = count ? (mask.at[count - 1] as number) + 1 : text ? (mask.at[0] ?? 0) : 0
  return {
    value: next.join(''),
    text,
    caret: charsOf(text).slice(0, place).join('').length,
  }
}

/**
 * What the adapter keeps between renders: the text while a composition goes on, which only the
 * keyboard may write, and where the caret goes after the framework writes the text.
 */
export interface MaskKeeper {
  draft: string | undefined
  setDraft(text: string | undefined): void
  caret: { current: number | null }
}

export interface MaskInputApi<Props = Attrs> {
  /** The typed characters, without the signs of the mask. */
  value: string
  /** The text in the input. */
  text: string
  /** Whether every place of the mask is filled. */
  complete: boolean
  /** Sets the typed characters; the signs of the mask are left out: the change handler is called. */
  setValue(value: string): void
  /** Empties the input: the change handler is called with `''`. */
  clear(): void
  /** Moves the focus to the input. */
  focus(): void
  getInputProps(): Props
  /** Sends the typed characters with a form. Render it next to the input. */
  getHiddenInputProps(): Props
}

/** A change from React or from the DOM; only what is read here. */
interface ChangeEvent {
  currentTarget: unknown
  nativeEvent?: unknown
}

export function connectMaskInput<Props = Attrs>(
  mask: Mask,
  options: MaskInputOptions,
  value: string,
  onValueChange: (value: string) => void,
  normalize: Normalize,
  field: FieldControl | undefined,
  keeper: MaskKeeper,
): MaskInputApi<Props> {
  const text = formatMask(mask, value)
  const complete = isComplete(mask, value)
  const commit = (input: HTMLInputElement, inputType?: string) => {
    const next = editMask(mask, text, input.value, inputType)
    if (keeper.draft !== undefined) keeper.setDraft(undefined)
    // At once, so the caret stays where it was typed.
    input.value = next.text
    keeper.caret.current = next.caret
    if (input.ownerDocument.activeElement === input) input.setSelectionRange(next.caret, next.caret)
    if (next.value !== value) onValueChange(next.value)
  }
  const change = (next: string) => {
    // Typing that is still being composed gives way to the new value.
    if (keeper.draft !== undefined) keeper.setDraft(undefined)
    if (next !== value) onValueChange(next)
  }
  return {
    value,
    text,
    complete,
    setValue: (next) => change(maskValue(mask, next)),
    clear: () => change(''),
    focus: () => {
      const id = field?.controlId ?? options.id
      if (id) document.getElementById(id)?.focus()
    },
    getInputProps: () =>
      normalize.input({
        ...inputAttrs(
          'input',
          {
            id: options.id,
            disabled: options.disabled,
            readOnly: options.readOnly,
            required: options.required,
          },
          field,
          plain,
        ),
        'data-shapeon': 'mask-input',
        'data-complete': flag(complete),
        type: 'text',
        inputMode: mask.digits ? 'numeric' : undefined,
        form: options.form,
        dir: options.dir,
        placeholder: options.placeholder,
        pattern: mask.pattern,
        'aria-invalid': options.invalid || field?.invalid || undefined,
        value: keeper.draft ?? text,
        onChange: (event: ChangeEvent) => {
          const input = event.currentTarget as HTMLInputElement
          const native = (event.nativeEvent ?? event) as {
            inputType?: string
            isComposing?: boolean
          }
          // The text of a composition is the keyboard's: writing it would end the composition.
          if (native.isComposing) keeper.setDraft(input.value)
          else commit(input, native.inputType)
        },
        onCompositionEnd: (event: ChangeEvent) => commit(event.currentTarget as HTMLInputElement),
      }) as Props,
    getHiddenInputProps: () =>
      normalize.input({
        type: 'hidden',
        name: options.name,
        form: options.form,
        value,
        disabled: options.disabled || field?.disabled || undefined,
      }) as Props,
  }
}

/**
 * Writes the text of a value into the input: after a form reset, where the browser left another
 * text, and in Vue after a change that the app refused, which renders nothing.
 */
export function writeMaskText(id: string, mask: Mask, value: string): void {
  const input = document.getElementById(id) as HTMLInputElement | null
  const text = formatMask(mask, value)
  if (input && input.value !== text) input.value = text
}

/** Puts the caret back after the framework wrote the text, as an app that changed it does. */
export function restoreMaskCaret(id: string, caret: { current: number | null }): void {
  const input = document.getElementById(id) as HTMLInputElement | null
  const at = caret.current
  caret.current = null
  if (at === null || !input || input.ownerDocument.activeElement !== input) return
  const place = Math.min(at, input.value.length)
  if (input.selectionStart !== place) input.setSelectionRange(place, place)
}
