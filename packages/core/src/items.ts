import { warn } from './attrs'

/** Replaced by bundlers. Declared here: core must not depend on the rest of Node.js. */
declare const process: { env: { NODE_ENV?: string } }

/** The value of an item. Numbers stay numbers: database ids need no conversion. */
export type ItemValue = string | number

/** One choice. Extra fields are kept and come back in the change handler. */
export interface ItemData<Value extends ItemValue = ItemValue> {
  value: Value
  label: string
  disabled?: boolean | undefined
}

/** The engine compares values as text. */
export const keyOf = (item: { value: ItemValue }): string => String(item.value)

/** `undefined` (not controlled) and `null` (nothing) stay what they are. */
export const toKey = (value: ItemValue | null | undefined): string | null | undefined =>
  value == null ? value : String(value)

/** Each value once, in its first place, as the engine tells values apart: by their text. */
export function uniqueValues<Value extends ItemValue>(values: readonly Value[]): Value[] {
  const seen = new Set<string>()
  return values.filter((value) => !seen.has(String(value)) && !!seen.add(String(value)))
}

/** Whether two lists of values are the same, in the same order, as the engine compares them. */
export function sameKeys(a: readonly ItemValue[], b: readonly ItemValue[]): boolean {
  return a.length === b.length && a.every((value, index) => String(value) === String(b[index]))
}

/** The item that the engine knows by `key`. */
export function findItem<Item extends { value: ItemValue }>(
  items: readonly Item[],
  key: string | null | undefined,
): Item | null {
  return (key != null && items.find((item) => keyOf(item) === key)) || null
}

const checked = /* @__PURE__ */ new WeakSet<object>()

/** Tells about values that cannot work, once for each list. Development only. */
export function checkItems(component: string, items: readonly { value: ItemValue }[]): void {
  if (process.env.NODE_ENV === 'production' || checked.has(items)) return
  checked.add(items)
  const seen = new Set<string>()
  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    const key = keyOf(item)
    if (key === '')
      warn(`${component}: an item has an empty value. For "nothing selected" the value is null.`)
    if (seen.has(key))
      warn(`${component}: two items have the value "${key}". Values must be unique.`)
    seen.add(key)
  }
}
