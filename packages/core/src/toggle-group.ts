import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/toggle-group'
import { type Attrs, type Defined, keysOf, type Normalize, partsOf, plain } from './attrs'
import { idOf } from './control'
import { checkItems, type ItemData, keyOf } from './items'

/** The value of a toggle group: a list with `multiple`, else one value, or `null` for none. */
export type ToggleGroupValue<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = Multiple extends true ? Item['value'][] : Item['value'] | null

/** What a change tells besides the value: the whole items, with your extra fields. */
export type ToggleGroupChange<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = Multiple extends true ? { items: Item[] } : { item: Item | null }

/**
 * Buttons that stay pressed: one of them, such as the alignment of a text, or several with
 * `multiple`, such as bold and italic. Not a form control: for a choice that a form sends, use a
 * RadioGroup or a CheckboxGroup.
 */
export interface ToggleGroupOptions<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> {
  /** The buttons: `value`, `label`, and `disabled` for one that cannot be pressed. */
  items: readonly Item[]
  /** Several buttons can be pressed: the value is a list. */
  multiple?: Multiple | undefined
  /**
   * The pressed value: `null` for none, or a list with `multiple`. Set it together with the change
   * handler to control it.
   */
  value?: ToggleGroupValue<Item, Multiple> | undefined
  /** Pressed at first, when `value` is not set. */
  defaultValue?: ToggleGroupValue<Item, Multiple> | undefined
  /** Without `multiple`: a click on the pressed button leaves none pressed. Default true. */
  deselectable?: boolean | undefined
  /** No button can be pressed or take the focus. */
  disabled?: boolean | undefined
  /** How the buttons stand, and so which arrow keys move between them. Default `horizontal`. */
  orientation?: 'horizontal' | 'vertical' | undefined
  /** The arrow keys go on from the last button to the first. Default true. */
  loopFocus?: boolean | undefined
  /** Id of the group. */
  id?: string | undefined
  /** Direction of the text and of the arrow keys. Default `ltr`. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const toggleGroupOptionKeys: Record<keyof ToggleGroupOptions, true> =
  /* @__PURE__ */ keysOf<ToggleGroupOptions>(() => ({
    items: true,
    multiple: true,
    value: true,
    defaultValue: true,
    deselectable: true,
    disabled: true,
    orientation: true,
    loopFocus: true,
    id: true,
    dir: true,
  }))

export const toggleGroupMachine: Machine = machine

/**
 * The engine's keys for a value from the app: a list with `multiple`, one or none without it.
 * Anything that is not a value is left out. A value with no item stays: items can come later.
 */
function engineKeys(value: unknown, multiple: boolean): string[] {
  const list = multiple ? (Array.isArray(value) ? value : []) : value == null ? [] : [value]
  const keys = list
    .filter((one) => typeof one === 'string' || (typeof one === 'number' && Number.isFinite(one)))
    .map(String)
  return multiple ? [...new Set(keys)] : keys.slice(0, 1)
}

/** The items of the engine's keys, in the order of `items`. */
const pressedItems = <Item extends ItemData>(items: readonly Item[], keys: readonly string[]) =>
  items.filter((item) => keys.includes(keyOf(item)))

/**
 * The app's value for the engine's keys: those of the items in the order of `items`, then those
 * with no item, as the app gave them. A change keeps them too: a value is not lost because its
 * item has not come yet.
 */
function appValues<Item extends ItemData>(
  keys: readonly string[],
  options: Pick<ToggleGroupOptions<Item, boolean>, 'items' | 'value' | 'defaultValue'>,
): Item['value'][] {
  const given = new Map<string, Item['value']>()
  for (const one of [options.value, options.defaultValue].flat())
    if (typeof one === 'string' || (typeof one === 'number' && Number.isFinite(one)))
      given.set(String(one), one)
  const known = pressedItems(options.items, keys)
  const knownKeys = new Set(known.map(keyOf))
  return [
    ...known.map((item) => item.value),
    ...keys.filter((key) => !knownKeys.has(key)).map((key) => given.get(key) ?? key),
  ]
}

/** Options for the engine. The names of the engine stay in this file. */
export function toggleGroupMachineProps<Item extends ItemData, Multiple extends boolean>(
  id: string,
  options: ToggleGroupOptions<Item, Multiple>,
  onValueChange: (
    value: ToggleGroupValue<Item, Multiple>,
    details: ToggleGroupChange<Item, Multiple>,
  ) => void,
): Defined<EngineProps> {
  const { id: ownId, items, multiple, value, defaultValue, deselectable, ...rest } = options
  checkItems('ToggleGroup', items)
  const many = multiple === true
  return {
    ...rest,
    id,
    ids: {
      // An empty id would be no id: the engine could not find the group.
      ...(ownId && { root: ownId }),
      item: (key) => idOf(id, 'item', key),
    },
    multiple: many,
    deselectable: deselectable !== false,
    rovingFocus: true,
    value: value === undefined ? undefined : engineKeys(value, many),
    defaultValue: engineKeys(defaultValue, many),
    onValueChange: (details) => {
      const pressed = pressedItems(items, details.value)
      const values = appValues(details.value, options)
      onValueChange(
        (many ? values : (values[0] ?? null)) as ToggleGroupValue<Item, Multiple>,
        (many ? { items: pressed } : { item: pressed[0] ?? null }) as ToggleGroupChange<
          Item,
          Multiple
        >,
      )
    },
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface ToggleGroupItemState {
  pressed: boolean
  /** Cannot be pressed: `disabled` on the item or on the group. */
  disabled: boolean
}

export interface ToggleGroupApi<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
  Props = Attrs,
> {
  /** The pressed value: a list with `multiple`, else one value or `null`. */
  value: ToggleGroupValue<Item, Multiple>
  /** The pressed items, with your extra fields, in the order of `items`. */
  items: Item[]
  /** Presses these values and no others: the change handler is called. */
  setValue(value: ToggleGroupValue<Item, Multiple>): void
  /** Moves the focus to the button that Tab reaches: the pressed one, or the first. */
  focus(): void
  /** Whether a button is pressed, and whether it can be pressed. */
  getItemState(item: Item): ToggleGroupItemState
  getRootProps(): Props
  /** One button. */
  getItemProps(item: Item): Props
}

export function connectToggleGroup<
  Item extends ItemData,
  Multiple extends boolean = false,
  Props = Attrs,
>(
  service: Service,
  options: ToggleGroupOptions<Item, Multiple>,
  normalize: Normalize,
): ToggleGroupApi<Item, Multiple, Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('toggle-group', normalize)
  const { items } = options
  const many = options.multiple === true
  const pressed = pressedItems(items, api.value)
  const state = (item: Item) => api.getItemState({ value: keyOf(item), disabled: !!item.disabled })
  const enabled = items.filter((item) => !state(item).disabled)
  // One button takes the focus with Tab, as in a radio group: the one the focus was on, else the
  // pressed one, else the first. The engine makes the group itself a stop for Tab instead: Tab
  // then always lands on the first button, Shift+Tab from the first comes back to it, and a
  // disabled group is a stop that does nothing.
  const focused = enabled.find((item) => state(item).focused)
  const stop = focused ?? enabled.find((item) => state(item).pressed) ?? enabled[0]
  const values = appValues(api.value, options)
  // The arrow keys move the focus at once. The engine moves it a frame later, so a key pressed
  // in between (an arrow, then Space) went to the button before; its own way of keeping Tab out of
  // the group also lost the focus going away after Shift+Tab.
  const target = (event: KeyboardEvent): HTMLElement | undefined => {
    const root = service.scope.getById(String((api.getRootProps() as Attrs).id))
    const buttons = [...(root?.querySelectorAll<HTMLElement>('[data-ownedby]') ?? [])].filter(
      (button) =>
        button.getAttribute('data-ownedby') === root?.id && !button.hasAttribute('data-disabled'),
    )
    const at = buttons.indexOf(event.currentTarget as HTMLElement)
    if (at < 0) return undefined
    if (event.key === 'Home') return buttons[0]
    if (event.key === 'End') return buttons[buttons.length - 1]
    const vertical = options.orientation === 'vertical'
    const back = options.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const forth = options.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const step = vertical
      ? { ArrowUp: -1, ArrowDown: 1 }[event.key]
      : event.key === back
        ? -1
        : event.key === forth
          ? 1
          : undefined
    if (step === undefined) return undefined
    const index = at + step
    if (options.loopFocus === false)
      return buttons[Math.min(buttons.length - 1, Math.max(0, index))]
    return buttons[(index + buttons.length) % buttons.length]
  }
  return {
    value: (many ? values : (values[0] ?? null)) as ToggleGroupValue<Item, Multiple>,
    items: pressed,
    setValue: (value) => api.setValue(engineKeys(value, many)),
    focus: () => {
      if (stop) (service.scope.getById(state(stop).id) as HTMLElement | null)?.focus()
    },
    getItemState: (item) => {
      const { pressed: on, disabled } = state(item)
      return { pressed: on, disabled }
    },
    getRootProps: () =>
      part('root', api.getRootProps(), {
        tabIndex: undefined,
        style: undefined,
        'aria-orientation': many ? undefined : (options.orientation ?? 'horizontal'),
      }),
    getItemProps: (item) =>
      part('item', api.getItemProps({ value: keyOf(item), disabled: !!item.disabled }), {
        tabIndex: stop && keyOf(item) === keyOf(stop) ? 0 : -1,
        onKeyDown: (event: KeyboardEvent) => {
          // A key with a modifier is the browser's or the app's: Alt+Left goes back a page.
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
          if (event.defaultPrevented || state(item).disabled) return
          const next = target(event)
          if (!next) return
          event.preventDefault()
          next.focus({ preventScroll: true })
        },
      }),
  }
}
