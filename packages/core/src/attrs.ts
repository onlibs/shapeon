import { createNormalizer, type NormalizeProps, type PropTypes } from '@zag-js/types'

/** Replaced by bundlers. Declared here: core must not depend on the rest of Node.js. */
declare const process: { env: { NODE_ENV?: string } }

/** Attributes and event handlers of one element, as an adapter passes them to its renderer. */
export type Attrs = Record<string, unknown>

/** Turns attributes written the React way (`htmlFor`, `onFocus`) into the framework's own. */
// biome-ignore lint/suspicious/noExplicitAny: each framework's normalizer has its own attribute types.
export type Normalize = NormalizeProps<PropTypes<any>>

/** Leaves the attributes as they are, so that this package can change them before the adapter. */
export const plain: Normalize = /* @__PURE__ */ createNormalizer((attrs) => attrs)

/** The value of a state attribute: present without a text, or absent. */
export const flag = (on: unknown): '' | undefined => (on ? '' : undefined)

/**
 * The name of a part, as CSS sees it: `data-shapeon="select-trigger"`.
 *
 * One element can be two parts (a dialog trigger drawn as a button), so the value
 * is a list of words and a style sheet matches it with `[data-shapeon~="button"]`.
 */
export function partName(own: string, other?: unknown): string {
  return typeof other === 'string' && other !== '' ? `${own} ${other}` : own
}

/** Joins id lists such as `aria-describedby`; `undefined` when nothing is left. */
export function joinIds(...ids: unknown[]): string | undefined {
  return ids.filter((id) => typeof id === 'string' && id !== '').join(' ') || undefined
}

/**
 * The attributes of a part, ready to go over the user's: ours win, except where both
 * count, and a name (`aria-label`) that the user gives wins over the one we would give.
 * Event handlers, classes and styles are merged by the adapter.
 */
const isStyleObject = (style: unknown): style is Attrs =>
  typeof style === 'object' && style !== null && !Array.isArray(style)

/** A property left `undefined` is not set: it leaves ours in place. */
const definedOnly = (style: Attrs): Attrs =>
  Object.fromEntries(Object.entries(style).filter(([, value]) => value !== undefined))

export function attrsOver(user: Attrs, own: Attrs): Attrs {
  const attrs: Attrs = {}
  for (const [key, value] of Object.entries(own)) {
    if (key === 'data-shapeon') attrs[key] = partName(value as string, user[key])
    else if (key === 'aria-describedby') attrs[key] = joinIds(user[key], value)
    // Ours is a default, such as `Pagination`; the user's names this one.
    else if (key === 'aria-label' && String(user[key] ?? '').trim()) continue
    else if (key === 'id' && value !== undefined) {
      if (user.id !== undefined && user.id !== value) warnIgnoredId(user.id)
      attrs.id = value
    }
    // Your style wins: ours makes the part work, and you may know better for your page.
    else if (key === 'style' && isStyleObject(user.style) && isStyleObject(value))
      attrs.style = { ...value, ...definedOnly(user.style) }
    // "Not set" must not remove what the user set.
    else if (value !== undefined) attrs[key] = value
  }
  return attrs
}

/** Options without `undefined` in their types: the engine takes it as "not set". */
export type Defined<T> = { [Key in keyof T]?: Exclude<T[Key], undefined> }

/**
 * Makes the attributes of the parts of one component: those of the engine, ours over them,
 * and the name of the part. `attrs` are written the React way.
 */
export function partsOf<Props>(
  component: string,
  normalize: Normalize,
): (part: string, attrs: unknown, extra?: Attrs) => Props {
  return (part, attrs, extra) =>
    normalize.element({
      ...(attrs as Attrs),
      ...extra,
      'data-shapeon': `${component}-${part}`,
    }) as Props
}

/** The message of a part used outside its root. */
export function missingRoot(part: string, root: string): Error {
  return new Error(`[shapeon] <${part}> must be inside <${root}>.`)
}

/** Reports a mistake in the app's code. Development only. */
export function warn(message: string): void {
  if (process.env.NODE_ENV !== 'production') console.error(`[shapeon] ${message}`)
}

const renamed = new Set<string>()

/**
 * An option under its old name: it still works, and says once in development what it is now.
 *
 * @internal
 */
export function renamedOption(old: string, now: string): void {
  if (process.env.NODE_ENV !== 'production' && !renamed.has(old)) {
    renamed.add(old)
    warn(`\`${old}\` is now \`${now}\`; the old name will be removed.`)
  }
}

/** A member under its old name: it still works, and says once in development what it is now. */
export function deprecated<Fn extends (...args: never[]) => unknown>(
  old: string,
  now: string,
  fn: Fn,
): Fn {
  return ((...args: Parameters<Fn>) => {
    if (process.env.NODE_ENV !== 'production' && !renamed.has(old)) {
      renamed.add(old)
      warn(`\`${old}\` is now \`${now}\`; the old name will be removed.`)
    }
    return fn(...args)
  }) as Fn
}

const ignoredIds = new Set<unknown>()

/** Parts find each other by id, so some ids cannot be the user's. Said once for each id. */
function warnIgnoredId(id: unknown): void {
  if (process.env.NODE_ENV === 'production' || ignoredIds.has(id)) return
  ignoredIds.add(id)
  warn(
    `id="${id}" is ignored: this part needs its own id. For a control in a Field, set \`controlId\` on the Field.`,
  )
}

/**
 * The names of options that include those of another list. A function, because a bundler
 * cannot drop an object with a spread, and every component would carry all the lists.
 */
export function keysOf<Options>(
  keys: () => Record<keyof Options, true>,
): Record<keyof Options, true> {
  return keys()
}

/** Splits component props into options (the given keys) and everything else. */
export function splitProps<Options extends object>(
  props: object,
  keys: Record<keyof Options, true>,
): [options: Options, rest: Attrs] {
  const options: Attrs = {}
  const rest: Attrs = {}
  for (const [key, value] of Object.entries(props)) {
    if (key in keys) options[key] = value
    else rest[key] = value
  }
  return [options as Options, rest]
}

/** Out of sight but read by screen readers: for words that only they need. */
export const visuallyHidden: Readonly<Record<string, string | number>> = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
}
