import { connect, type Props as EngineProps, type Service } from '@zag-js/select'
import { type Attrs, type Defined, joinIds, keysOf, type Normalize, partsOf, plain } from './attrs'
import { type ControlOptions, controlOptionKeys, idOf } from './control'
import type { FieldControl } from './field'
import { type ItemData, type ItemValue, keyOf } from './items'
import { keepOpenForToasts } from './outside'
import { positionerStyle } from './popup'
import { closeBubbleLater, type SelectCollection, type SelectPlacement } from './select'

export type MultiSelectPlacement = SelectPlacement

export interface MultiSelectOptions<Item extends ItemData = ItemData> extends ControlOptions {
  /** What to choose from: `value`, `label`, and `disabled` for one that cannot be chosen. */
  items: readonly Item[]
  /** The selected values. Set it together with the change handler to control it. */
  value?: readonly Item['value'][] | undefined
  /** Selected at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: readonly Item['value'][] | undefined
  /** Whether the list is open. Set it together with `onOpenChange` to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /** Sends each selected value with the form under this name. Nothing is sent while none is. */
  name?: string | undefined
  /** A hint for the browser's autofill, as on `<select>`. */
  autoComplete?: string | undefined
  /** Default `bottom-start`. */
  placement?: MultiSelectPlacement | undefined
  /** Space between the trigger and the popup, in pixels. Default 8. */
  offset?: number | undefined
}

export const multiSelectOptionKeys: Record<keyof MultiSelectOptions, true> =
  /* @__PURE__ */ keysOf<MultiSelectOptions>(() => ({
    ...controlOptionKeys,
    items: true,
    value: true,
    defaultValue: true,
    open: true,
    defaultOpen: true,
    autoComplete: true,
    placement: true,
    offset: true,
  }))

/** Told about every change. */
export interface MultiSelectHandlers<Item extends ItemData = ItemData> {
  /** `items` are the selected items, with your extra fields, in the order of `items`. */
  onValueChange(value: Item['value'][], details: { items: Item[] }): void
  onOpenChange(open: boolean): void
}

/** A list, also when the app gives something else: a Vue prop can come from anywhere. */
const keysOfList = (value: unknown): string[] | undefined =>
  value === undefined ? undefined : Array.isArray(value) ? value.map(String) : []

/**
 * The selected items, in the order of `items` and with their own values: a number stays a
 * number. A value whose item is not in `items` yet (a list from a server that is still loading)
 * comes after them, as the app gave it in `known`, so a change elsewhere does not lose it; it is
 * not among the items.
 */
export function multiSelectChosen<Item extends ItemData>(
  items: readonly Item[],
  keys: readonly string[],
  known: readonly ItemValue[] = [],
): { value: Item['value'][]; items: Item[] } {
  const chosen = new Set(keys)
  const found = items.filter((item) => chosen.has(keyOf(item)))
  const shown = new Set(found.map(keyOf))
  const waiting = known.filter((value) => chosen.has(String(value)) && !shown.has(String(value)))
  return {
    value: [...found.map((item) => item.value), ...waiting] as Item['value'][],
    items: found,
  }
}

/** Options for the engine. The names of the engine stay in this file. */
export function multiSelectMachineProps<Item extends ItemData>(
  id: string,
  options: Omit<MultiSelectOptions<Item>, 'items'>,
  items: SelectCollection,
  handlers: MultiSelectHandlers<Item>,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const { id: ownId, value, defaultValue, placement, offset, ...rest } = options
  return {
    ...rest,
    id,
    multiple: true,
    // A label points at the hidden <select>, which passes focus to the trigger.
    ids: {
      item: (key) => idOf(id, 'item', String(key)),
      ...(ownId !== undefined && { hiddenSelect: ownId }),
      ...(field && { label: field.labelId, hiddenSelect: field.controlId }),
    },
    collection: items,
    value: keysOfList(value),
    defaultValue: keysOfList(defaultValue),
    positioning: { placement: placement ?? 'bottom-start', gutter: offset ?? 8 },
    onValueChange: (details) => {
      const known = Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : []
      const chosen = multiSelectChosen(items.items as Item[], details.value, known)
      handlers.onValueChange(chosen.value, { items: chosen.items })
    },
    onOpenChange: (details) => handlers.onOpenChange(details.open),
    onInteractOutside: keepOpenForToasts,
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface MultiSelectApi<Item extends ItemData = ItemData, Props = Attrs> {
  /** Whether the list is open. */
  open: boolean
  /** Opens or closes the list. */
  setOpen(open: boolean): void
  /** The selected values whose items are in `items`, in their order. */
  value: Item['value'][]
  /** The selected items, with your extra fields, in the order of `items`. */
  items: Item[]
  /** Selects these values and no others: the change handler is called. */
  setValue(value: readonly Item['value'][]): void
  /** Takes one value out of the selection, as a remove button of a tag would; the others stay. */
  removeValue(value: Item['value']): void
  getRootProps(): Props
  getLabelProps(): Props
  getTriggerProps(): Props
  getValueProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getItemProps(item: Item): Props
  getItemIndicatorProps(item: Item): Props
  /** A hidden native `<select multiple>` that sends the values with a form. Render it inside the root. */
  getHiddenSelectProps(): Props
  /** The `<option>` elements of the hidden select. */
  hiddenOptions: { value: string; label: string; selected: boolean }[]
}

export function connectMultiSelect<Item extends ItemData, Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
): MultiSelectApi<Item, Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('multi-select', normalize)
  const all = api.collection.items as Item[]
  const keys = api.value
  const chosen = multiSelectChosen(all, keys)
  // Every item as an option, so that the list of options does not change with a pick; a value
  // whose item is still loading keeps its own option.
  const options = all.map((item) => ({ value: keyOf(item), label: item.label }))
  for (const key of keys)
    if (!options.some((option) => option.value === key)) options.push({ value: key, label: key })
  const set = (next: readonly ItemValue[]) => api.setValue(next.map(String))
  return {
    open: api.open,
    setOpen: api.setOpen,
    value: chosen.value,
    items: chosen.items,
    setValue: set,
    // From the engine's own list, which also holds the values whose items are still loading.
    removeValue: (value) => api.setValue(keys.filter((key) => key !== String(value))),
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
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () => part('content', api.getContentProps()),
    getItemProps: (item) => part('item', api.getItemProps({ item })),
    getItemIndicatorProps: (item) => part('item-indicator', api.getItemIndicatorProps({ item })),
    getHiddenSelectProps: () => {
      const attrs = api.getHiddenSelectProps() as Attrs
      return normalize.element({
        ...attrs,
        // As in Select: the browser's bubble below the element, not over the trigger.
        style: { ...(attrs.style as object), alignSelf: 'end' },
        onInvalid: (event: { currentTarget: Element }) =>
          closeBubbleLater(event.currentTarget as HTMLElement),
        // A click on a <label for> of this element would open its native list. Focus still
        // comes and goes on to the trigger.
        onClick: (event: { preventDefault(): void }) => event.preventDefault(),
      }) as Props
    },
    hiddenOptions: options.map((option) => ({ ...option, selected: keys.includes(option.value) })),
  }
}
