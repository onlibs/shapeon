import {
  collection,
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/select'
import { type Attrs, type Defined, joinIds, type Normalize, warn, withPart } from './attrs'
import type { FieldControl } from './field'

/** Replaced by bundlers. Declared here: core must not depend on the rest of Node.js. */
declare const process: { env: { NODE_ENV?: string } }

/** The value of an item. Numbers stay numbers: database ids need no conversion. */
export type SelectItemValue = string | number

/** One choice. Extra fields are kept and come back in the change handler. */
export interface SelectItemData<Value extends SelectItemValue = SelectItemValue> {
  value: Value
  /** The text of the item; typing on the keyboard finds an item by it. */
  label: string
  disabled?: boolean | undefined
}

/** The popup is placed on this side of the trigger, and flips when there is no room. */
export type SelectPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'

export interface SelectOptions<Item extends SelectItemData = SelectItemData> {
  items: readonly Item[]
  /** The selected value, `null` for none. Set it together with the change handler to control it. */
  value?: Item['value'] | null | undefined
  /** Selected at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: Item['value'] | null | undefined
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  required?: boolean | undefined
  invalid?: boolean | undefined
  /** Sends the value with the form under this name. Nothing is sent while nothing is selected. */
  name?: string | undefined
  /** Id of the form, when the select is outside of it. */
  form?: string | undefined
  autoComplete?: string | undefined
  /** Default `bottom-start`. */
  placement?: SelectPlacement | undefined
  /** Space between the trigger and the popup, in pixels. Default 8. */
  offset?: number | undefined
  dir?: 'ltr' | 'rtl' | undefined
}

export const selectOptionKeys: Record<keyof SelectOptions, true> = {
  items: true,
  value: true,
  defaultValue: true,
  open: true,
  defaultOpen: true,
  disabled: true,
  readOnly: true,
  required: true,
  invalid: true,
  name: true,
  form: true,
  autoComplete: true,
  placement: true,
  offset: true,
  dir: true,
}

/** Told about every change. */
export interface SelectHandlers<Item extends SelectItemData = SelectItemData> {
  /** `item` is the whole selected item, `null` when the selection was cleared (form reset). */
  onValueChange(value: Item['value'] | null, details: { item: Item | null }): void
  onOpenChange(open: boolean): void
}

export const selectMachine: Machine = machine as Machine

/** The engine compares values as text. */
const keyOf = (item: SelectItemData) => String(item.value)

export type SelectCollection = EngineProps['collection']

/** Create once per `items` array: it indexes every item. */
export function selectCollection(items: readonly SelectItemData[]): SelectCollection {
  if (process.env.NODE_ENV !== 'production') {
    const seen = new Set<string>()
    for (const item of items) {
      const key = keyOf(item)
      if (key === '')
        warn('Select: an item has an empty value. Use `value={null}` for "nothing selected".')
      if (seen.has(key)) warn(`Select: two items have the value "${key}". Values must be unique.`)
      seen.add(key)
    }
  }
  return collection({
    items: items as SelectItemData[],
    itemToValue: keyOf,
    itemToString: (item) => item.label,
    isItemDisabled: (item) => Boolean(item.disabled),
  }) as SelectCollection
}

const toKeys = (value: SelectItemValue | null | undefined) =>
  value === undefined ? undefined : value === null ? [] : [String(value)]

/** Options of the field that the select does not set itself. */
export function selectInField<
  Options extends Pick<SelectOptions, 'disabled' | 'readOnly' | 'required' | 'invalid'>,
>(options: Options, field: FieldControl | undefined): Options {
  if (!field) return options
  return {
    ...options,
    disabled: options.disabled ?? field.disabled,
    readOnly: options.readOnly ?? field.readOnly,
    required: options.required ?? field.required,
    invalid: options.invalid ?? field.invalid,
  }
}

/** Options for the engine. The names of the engine stay in this file. */
export function selectMachineProps<Item extends SelectItemData>(
  id: string,
  options: Omit<SelectOptions<Item>, 'items'>,
  items: SelectCollection,
  handlers: SelectHandlers<Item>,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const { value, defaultValue, placement, offset, ...rest } = options
  return {
    ...rest,
    id,
    // The label of a field points at the hidden <select>, which passes focus to the trigger.
    ids: field ? { label: field.labelId, hiddenSelect: field.controlId } : undefined,
    collection: items,
    value: toKeys(value),
    defaultValue: toKeys(defaultValue),
    positioning: { placement: placement ?? 'bottom-start', gutter: offset ?? 8 },
    onValueChange: (details) => {
      const item = (details.items[0] ?? null) as Item | null
      handlers.onValueChange(item ? item.value : null, { item })
    },
    onOpenChange: (details) => handlers.onOpenChange(details.open),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface SelectApi<Item extends SelectItemData = SelectItemData, Props = Attrs> {
  open: boolean
  setOpen(open: boolean): void
  /** The selected value; `null` also while its item is not in `items` yet. */
  value: Item['value'] | null
  item: Item | null
  setValue(value: Item['value'] | null): void
  getRootProps(): Props
  getLabelProps(): Props
  getTriggerProps(): Props
  getValueProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getItemProps(item: Item): Props
  getItemIndicatorProps(item: Item): Props
  /** A hidden native `<select>` that sends the value with a form. Render it inside the root. */
  getHiddenSelectProps(): Props
  /** The `<option>` elements of the hidden select. */
  hiddenOptions: { value: string; label: string; selected: boolean }[]
}

const waiting = /* @__PURE__ */ new WeakSet<HTMLElement>()

/**
 * Firefox shows its "fill in this field" bubble until the element loses focus. Ours passes
 * focus to the trigger before the bubble exists, so it would stay for good, over the list.
 * The next key or click of the user tells Firefox that focus is gone.
 */
function closeBubbleLater(element: HTMLElement): void {
  // Every attempt to send the form comes here: one pair of listeners is enough.
  if (waiting.has(element)) return
  waiting.add(element)
  const done = new AbortController()
  for (const type of ['pointerdown', 'keydown']) {
    element.ownerDocument.addEventListener(
      type,
      () => {
        done.abort()
        waiting.delete(element)
        element.dispatchEvent(new Event('blur'))
      },
      { capture: true, signal: done.signal },
    )
  }
}

export function connectSelect<Item extends SelectItemData, Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
): SelectApi<Item, Props> {
  const api = connect(service, normalize)
  const part = (name: string, attrs: unknown, extra?: Attrs) =>
    withPart(`select-${name}`, attrs as Attrs, extra) as Props
  const item = (api.selectedItems[0] ?? null) as Item | null
  const key = api.value[0]
  const named = service.prop('name') !== undefined
  // The empty option comes first: a browser preselects the first one, and that must never
  // be a real item. The same goes for a value whose item is still loading.
  const options = [{ value: '', label: '' }]
  if (key !== undefined && !(named && api.collection.has(key)))
    options.push({ value: key, label: item?.label ?? key })
  if (named)
    for (const it of api.collection.items as Item[])
      options.push({ value: keyOf(it), label: it.label })
  return {
    open: api.open,
    setOpen: api.setOpen,
    value: item ? item.value : null,
    item,
    setValue: (value) => api.setValue(toKeys(value) ?? []),
    getRootProps: () => part('root', api.getRootProps()),
    getLabelProps: () => part('label', api.getLabelProps()),
    getTriggerProps: () =>
      part('trigger', api.getTriggerProps(), {
        'aria-describedby': joinIds(field?.describedBy),
        'aria-readonly': service.prop('readOnly') || undefined,
      }),
    getValueProps: () => part('value', api.getValueTextProps()),
    getPositionerProps: () => {
      const attrs = api.getPositionerProps() as Attrs
      return part('positioner', attrs, {
        style: {
          ...(attrs.style as object),
          // Public names for what the engine measures, for `min-width` and `max-height`.
          '--shapeon-anchor-width': 'var(--reference-width)',
          '--shapeon-available-height': 'var(--available-height)',
        },
      })
    },
    getContentProps: () => part('content', api.getContentProps()),
    getItemProps: (item) => part('item', api.getItemProps({ item })),
    getItemIndicatorProps: (item) => part('item-indicator', api.getItemIndicatorProps({ item })),
    getHiddenSelectProps: () => {
      const attrs = api.getHiddenSelectProps() as Attrs
      return {
        ...attrs,
        // Without a name a form skips the element: an empty select sends nothing.
        name: key === undefined ? undefined : attrs.name,
        // The browser's "fill in this field" bubble hangs below this element. At the top of
        // a grid or a flex row it would cover the trigger.
        style: { ...(attrs.style as object), alignSelf: 'end' },
        onInvalid: (event: Event) => closeBubbleLater(event.currentTarget as HTMLElement),
      } as Props
    },
    hiddenOptions: options.map((option) => ({ ...option, selected: option.value === (key ?? '') })),
  }
}
