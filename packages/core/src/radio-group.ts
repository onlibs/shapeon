import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/radio-group'
import { type Attrs, type Defined, joinIds, keysOf, type Normalize, partsOf, plain } from './attrs'
import { type ControlOptions, controlOptionKeys, idOf } from './control'
import type { FieldControl } from './field'
import { checkItems, findItem, type ItemData, keyOf, toKey } from './items'
import { afterClick, around, overLabel } from './toggle'

export interface RadioGroupOptions<Item extends ItemData = ItemData> extends ControlOptions {
  /** What to choose from: `value`, `label`, and `disabled` for one that cannot be chosen. */
  items: readonly Item[]
  /** The selected value, `null` for none. Set it together with the change handler to control it. */
  value?: Item['value'] | null | undefined
  /** Selected at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: Item['value'] | null | undefined
  /** How the items stand. Told to screen readers and to CSS. Default `vertical`. */
  orientation?: 'vertical' | 'horizontal' | undefined
}

export const radioGroupOptionKeys: Record<keyof RadioGroupOptions, true> =
  /* @__PURE__ */ keysOf<RadioGroupOptions>(() => ({
    ...controlOptionKeys,
    items: true,
    value: true,
    defaultValue: true,
    orientation: true,
  }))

export const radioGroupMachine: Machine = machine

/** The browser makes radios one group by their name, so a group always has one. */
export const radioGroupName = (id: string): string => `shapeon-${id}`

/**
 * Keeps the made-up name of a group out of every form; the user gave none, so nothing
 * should be sent. Returns a function that stops.
 */
export function keepOutOfForms(name: string): () => void {
  const omit = (event: FormDataEvent) => event.formData.delete(name)
  document.addEventListener('formdata', omit, true)
  return () => document.removeEventListener('formdata', omit, true)
}

/** Options for the engine. The names of the engine stay in this file. */
export function radioGroupMachineProps<Item extends ItemData>(
  id: string,
  options: RadioGroupOptions<Item>,
  onValueChange: (value: Item['value'] | null, details: { item: Item | null }) => void,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const { id: ownId, items, name, value, defaultValue, ...rest } = options
  checkItems('RadioGroup', items)
  return {
    ...rest,
    id,
    ids: {
      root: field?.controlId ?? ownId,
      label: field?.labelId,
      item: (key) => idOf(id, 'item', key),
      itemLabel: (key) => idOf(id, 'label', key),
      itemControl: (key) => idOf(id, 'control', key),
      itemHiddenInput: (key) => idOf(id, 'input', key),
    },
    name: name || radioGroupName(id),
    value: toKey(value),
    defaultValue: toKey(defaultValue),
    onValueChange: (details) => {
      const item = findItem(items, details.value)
      onValueChange(item ? item.value : null, { item })
    },
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface RadioGroupApi<Item extends ItemData = ItemData, Props = Attrs> {
  /** The selected value, `null` for none. */
  value: Item['value'] | null
  /** The selected item, with your extra fields. */
  item: Item | null
  /** Selects a value, `null` for none: the change handler is called. */
  setValue(value: Item['value'] | null): void
  /** Moves the focus to the selected item, or to the first one. */
  focus(): void
  getRootProps(): Props
  /** The name of the group. */
  getLabelProps(): Props
  /** The `<label>` around one item. */
  getItemProps(item: Item): Props
  /** The circle that is drawn. */
  getItemControlProps(item: Item): Props
  getItemLabelProps(item: Item): Props
  /** The native radio, hidden from the eye only. Render it inside the item. */
  getItemInputProps(item: Item): Props
}

export function connectRadioGroup<Item extends ItemData, Props = Attrs>(
  service: Service,
  items: readonly Item[],
  normalize: Normalize,
  field: FieldControl | undefined,
): RadioGroupApi<Item, Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('radio-group', normalize)
  const ref = (item: Item) => ({ value: keyOf(item), disabled: Boolean(item.disabled) })
  const item = findItem(items, api.value)
  return {
    value: item ? item.value : null,
    item,
    setValue: (value) => (value === null ? api.clearValue() : api.setValue(String(value))),
    focus: api.focus,
    getRootProps: () =>
      part('root', api.getRootProps(), {
        'aria-describedby': joinIds(field?.describedBy),
        'aria-invalid': service.prop('invalid') || undefined,
      }),
    getLabelProps: () => part('label', api.getLabelProps()),
    getItemProps: (item) => part('item', api.getItemProps(ref(item)), around),
    getItemControlProps: (item) => part('item-control', api.getItemControlProps(ref(item))),
    getItemLabelProps: (item) => part('item-label', api.getItemTextProps(ref(item))),
    getItemInputProps: (item) => {
      const attrs = api.getItemHiddenInputProps(ref(item)) as Attrs
      return part('item-input', attrs, {
        ...overLabel,
        // The group says it once for all of them.
        'aria-invalid': undefined,
        // A read-only group is sent with the form and can have focus; the engine disables it.
        disabled: api.getItemState(ref(item)).disabled,
        onClick: afterClick(attrs.onClick, (input) => {
          const group = input.closest('[role=radiogroup]')
          // Another group can be inside an item.
          for (const radio of group?.querySelectorAll<HTMLInputElement>('input[type=radio]') ?? [])
            if (radio.name === input.name)
              radio.checked = radio.value === service.context.get('value')
        }),
      })
    },
  }
}
