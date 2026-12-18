import { type Attrs, flag, joinIds, keysOf, type Normalize, partsOf, warn } from './attrs'
import type { CheckboxOptions } from './checkbox'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'
import { checkItems, type ItemData, type ItemValue, keyOf } from './items'

export interface CheckboxGroupOptions<Item extends ItemData = ItemData> extends ControlOptions {
  /** The choices. Without them, put a `Checkbox` with a `value` for each into the root. */
  items?: readonly Item[] | undefined
  /** The ticked values. Set it together with the change handler to control it. */
  value?: readonly Item['value'][] | undefined
  /** Ticked at first, when `value` is not set. A form reset returns to it, or without it to the first `value`. */
  defaultValue?: readonly Item['value'][] | undefined
  /** How the items stand, for CSS. Default `vertical`. */
  orientation?: 'vertical' | 'horizontal' | undefined
}

export const checkboxGroupOptionKeys: Record<keyof CheckboxGroupOptions, true> =
  /* @__PURE__ */ keysOf<CheckboxGroupOptions>(() => ({
    ...controlOptionKeys,
    items: true,
    value: true,
    defaultValue: true,
    orientation: true,
  }))

/** What a checkbox takes over from the group it is in. */
export interface CheckboxGroupState {
  name: string | undefined
  form: string | undefined
  disabled: boolean | undefined
  readOnly: boolean | undefined
  invalid: boolean | undefined
  isChecked(value: ItemValue): boolean
  setChecked(value: ItemValue, checked: boolean): void
  /** True while a form reset goes on: the group resets, not each checkbox. */
  resetting(): boolean
}

/** A list, also when the app gives something else: a Vue prop can come from anywhere. */
const listOf = <Value>(value: unknown): Value[] => (Array.isArray(value) ? value : [])

const has = (list: readonly ItemValue[], value: ItemValue) =>
  list.some((item) => String(item) === String(value))

/** With items, in their order and with their own values: a number stays a number. */
function ordered<Value extends ItemValue>(list: Value[], items?: readonly ItemData[]): Value[] {
  if (!items) return list
  const index = (item: ItemValue) => items.findIndex((one) => keyOf(one) === String(item))
  const place = (item: ItemValue) => {
    const at = index(item)
    return at === -1 ? items.length : at
  }
  return list
    .map((item) => (items[index(item)]?.value ?? item) as Value)
    .sort((a, b) => place(a) - place(b))
}

const same = (a: readonly ItemValue[], b: readonly ItemValue[]) =>
  a.length === b.length && a.every((one, at) => String(one) === String(b[at]))

/** The values after one is ticked or not. With items, in their order; numbers stay numbers. */
export function nextValue<Value extends ItemValue>(
  current: readonly Value[],
  value: Value,
  checked: boolean,
  items?: readonly ItemData[] | undefined,
): Value[] {
  const rest = current.filter((item) => String(item) !== String(value))
  return ordered(checked ? [...rest, value] : rest, items)
}

type GroupedOptions = CheckboxOptions & {
  onCheckedChange?: ((checked: boolean) => void) | undefined
}

/** Takes over from the group what the checkbox does not set itself. */
export function inGroup<Options extends GroupedOptions>(
  options: Options,
  group: CheckboxGroupState | null | undefined,
): Options {
  // A checkbox that the app controls itself, for example "select all", only stands in the group.
  if (!group || options.checked !== undefined) return options
  const { value } = options
  if (value === undefined) {
    warn('A Checkbox in a CheckboxGroup needs a `value`, which the group keeps when it is ticked.')
    return options
  }
  return {
    ...options,
    checked: group.isChecked(value),
    name: options.name ?? group.name,
    form: options.form ?? group.form,
    disabled: options.disabled ?? group.disabled,
    readOnly: options.readOnly ?? group.readOnly,
    invalid: options.invalid ?? group.invalid,
    onCheckedChange: (checked: boolean) => {
      // Each checkbox would go back to what it had when it appeared: the group resets instead.
      if (group.resetting()) return
      group.setChecked(value, checked)
      options.onCheckedChange?.(checked)
    },
  }
}

export interface CheckboxGroupApi<Item extends ItemData = ItemData, Props = Attrs> {
  /** The ticked values, in the order of `items`. */
  value: Item['value'][]
  /** The ticked items, with your extra fields. Empty without `items`. */
  items: Item[]
  /** Ticks these values and no others: the change handler is called. */
  setValue(value: Item['value'][]): void
  /** What a `Checkbox` in the group takes over. */
  state: CheckboxGroupState
  getRootProps(): Props
  /** The name of the group. */
  getLabelProps(): Props
}

export function connectCheckboxGroup<Item extends ItemData, Props = Attrs>(
  id: string,
  options: CheckboxGroupOptions<Item>,
  /** The values now, as they were set. */
  current: readonly Item['value'][] | undefined,
  onValueChange: (value: Item['value'][]) => void,
  normalize: Normalize,
  field: FieldControl | undefined,
  /** Kept by the adapter and set by `trackGroupReset()`. */
  resetting?: { readonly current: boolean } | undefined,
): CheckboxGroupApi<Item, Props> {
  const { items, disabled, readOnly, required, invalid } = options
  if (items) checkItems('CheckboxGroup', items)
  const value = listOf<Item['value']>(current)
  const part = partsOf<Props>('checkbox-group', normalize)
  const labelId = `${id}-label`
  const state = {
    'data-disabled': flag(disabled),
    'data-readonly': flag(readOnly),
    'data-invalid': flag(invalid),
  }
  // Several changes before the next render each go on from the last. After them, from the
  // value again: a change that the app refused is forgotten.
  let pending = value
  const change = (next: Item['value'][]) => {
    if (same(next, pending)) return
    if (pending === value)
      queueMicrotask(() => {
        pending = value
      })
    pending = next
    onValueChange(next)
  }
  return {
    value,
    items: items ? items.filter((item) => has(value, item.value)) : [],
    setValue: (next) => change(ordered(listOf(next), items)),
    state: {
      name: options.name,
      form: options.form,
      disabled,
      readOnly,
      invalid,
      isChecked: (item) => has(value, item),
      setChecked: (item, checked) =>
        change(nextValue(pending, item as Item['value'], checked, items)),
      resetting: () => resetting?.current ?? false,
    },
    getRootProps: () =>
      part('root', {
        ...state,
        role: 'group',
        // The label of the field points at this id; a form reset finds the group by it.
        id: field?.controlId ?? options.id ?? id,
        dir: options.dir,
        'aria-labelledby': field?.labelId ?? labelId,
        'aria-describedby': joinIds(field?.describedBy),
        'data-required': flag(required),
        'data-orientation': options.orientation ?? 'vertical',
      }),
    getLabelProps: () => part('label', { ...state, id: labelId }),
  }
}

/** What `trackGroupReset()` needs to know of the group, as of the last render. */
export interface GroupReset {
  rootId: string
  /** The `form` attribute of the group, when it has one. */
  form: string | undefined
  /** Puts the first value back. */
  onReset(): void
}

/**
 * Follows the resets of the form that the group is in. During one, `resetting.current` is true:
 * each checkbox goes back to what it had when it appeared, which is not always what the group had
 * at first, and the group leaves that out. Then `onReset` puts the first value back.
 */
export function trackGroupReset(
  group: () => GroupReset,
  resetting: { current: boolean },
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const onCapture = (event: Event) => {
    const { rootId, form } = group()
    const root = document.getElementById(rootId)
    // Also with no checkbox on the page yet.
    const own = form ? document.getElementById(form) : root?.closest('form')
    if (!root || own !== event.target) return
    resetting.current = true
    // By then the reset and all its listeners are over.
    timer = setTimeout(() => {
      resetting.current = false
      if (!event.defaultPrevented) group().onReset()
    })
  }
  // Before the checkboxes, which listen on the form.
  document.addEventListener('reset', onCapture, true)
  return () => {
    clearTimeout(timer)
    resetting.current = false
    document.removeEventListener('reset', onCapture, true)
  }
}
