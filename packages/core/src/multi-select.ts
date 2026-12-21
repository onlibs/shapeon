import { connect, type Props as EngineProps, type Service } from '@zag-js/select'
import {
  type Attrs,
  type Defined,
  joinIds,
  keysOf,
  type Normalize,
  partsOf,
  plain,
  visuallyHidden,
} from './attrs'
import { type ControlOptions, controlOptionKeys, idOf } from './control'
import type { FieldControl } from './field'
import { type ItemData, type ItemValue, keyOf } from './items'
import { type MoreLoader, moreOf } from './more'
import { keepOpenForToasts } from './outside'
import { positionerStyle } from './popup'
import { closeBubbleLater, type SelectCollection, type SelectPlacement } from './select'
import { en, type Texts } from './texts'
import {
  scrollToItem,
  type VirtualListOption,
  type VirtualListOptions,
  virtualListOf,
} from './virtual'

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
  /**
   * More items can be loaded: when the list is scrolled near its end, or its last item is
   * highlighted, the adapter's `onLoadMore` is called for the next page.
   */
  hasMore?: boolean | undefined
  /** More items are on their way: the loading part shows, and the list is busy. */
  loading?: boolean | undefined
  /** Shown and said while more items load. Default: the provider's texts, else `Loading more`. */
  loadingLabel?: string | undefined
  /**
   * Draws only the items in view and a few around them, for lists of thousands. The list needs a
   * height of its own (`max-height`, as the kit gives it); items have one height. `itemHeight` is
   * the guess until an item is measured. Works when the list draws its items itself: the simple
   * component, or `MultiSelectContent` without children.
   */
  virtual?: VirtualListOption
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
    hasMore: true,
    loading: true,
    loadingLabel: true,
    virtual: true,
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
  const {
    id: ownId,
    value,
    defaultValue,
    placement,
    offset,
    // The list asks for more itself: none of these is the engine's.
    hasMore: _hasMore,
    loading: _loading,
    loadingLabel: _loadingLabel,
    virtual,
    ...rest
  } = options
  // The engine's own id of the list: other lists keep theirs.
  const content = `select:${id}:content`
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
    // A virtual list may not have the item drawn: the engine cannot scroll to it, the list can.
    ...(virtual && {
      scrollToIndexFn: ({ index }: { index: number }) =>
        scrollToItem(document.getElementById(content), index, virtualListOf(virtual)?.itemHeight),
    }),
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
  remove(value: Item['value']): void
  /** Empties the selection: the change handler is called with `[]`. */
  clear(): void
  /** Moves the focus to the trigger. */
  focus(): void
  getRootProps(): Props
  getLabelProps(): Props
  getTriggerProps(): Props
  getValueProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  /** Whether more items are on their way (`loading`). */
  loading: boolean
  /** Whether more items can be loaded (`hasMore`). */
  hasMore: boolean
  /** Asks for the next page now: for a button of your own. It asks again after an error too. */
  loadMore(): void
  /** Asks for the next page when the end of the open list is in view. The parts call it after each render. */
  checkMore(): void
  /** The default text of the loading part. */
  loadingLabel: string
  /** Shown in the list while more items load: your spinner goes in it. Not for screen readers. */
  getLoadingProps(): Props
  /** What screen readers hear now: `loadingLabel` while more items load, else nothing. */
  statusText: string
  /**
   * A status out of sight, on the page all the time and out of the list: screen readers say its
   * `statusText` when more items start to load. Render it inside the root.
   */
  getStatusProps(): Props
  getItemProps(item: Item): Props
  getItemIndicatorProps(item: Item): Props
  /** The settings of `virtual`, or `undefined` when the list draws every item. */
  virtual: VirtualListOptions | undefined
  /** The place of the highlighted item among `items`, or `undefined`. */
  highlightedIndex: number | undefined
  /** The id of the list, which scrolls. */
  contentId: string
  /** A hidden native `<select multiple>` that sends the values with a form. Render it inside the root. */
  getHiddenSelectProps(): Props
  /** The `<option>` elements of the hidden select. */
  hiddenOptions: { value: string; label: string; selected: boolean }[]
}

export function connectMultiSelect<Item extends ItemData, Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
  list: Pick<MultiSelectOptions, 'hasMore' | 'loading' | 'loadingLabel' | 'virtual'> = {},
  more?: MoreLoader,
  texts: Texts['select'] = en.select,
): MultiSelectApi<Item, Props> {
  const api = connect(service, plain)
  const loading = !!list.loading
  const hasMore = !!list.hasMore
  const items = api.collection.items as Item[]
  const last = items[items.length - 1]
  const pages = moreOf({
    more,
    open: api.open,
    hasMore,
    loading,
    items,
    atLast: last !== undefined && api.highlightedValue === keyOf(last),
    content: () => service.scope.getById(String((api.getContentProps() as Attrs).id)),
  })
  const part = partsOf<Props>('multi-select', normalize)
  const virtual = virtualListOf(list.virtual)
  const placeOf = (value: string | null | undefined) => {
    if (value == null) return undefined
    const index = api.collection.indexOf(value)
    return index >= 0 ? index : undefined
  }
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
    remove: (value) => api.setValue(keys.filter((key) => key !== String(value))),
    clear: () => api.setValue([]),
    focus: api.focus,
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
    getContentProps: () =>
      part('content', api.getContentProps(), {
        'aria-busy': loading || undefined,
        onScroll: pages.onScroll,
      }),
    loading,
    hasMore,
    loadMore: () => pages.loadMore(true),
    checkMore: pages.checkMore,
    loadingLabel: list.loadingLabel ?? texts.loading,
    // In the list only to be seen: a listbox holds options, and the status says the words.
    getLoadingProps: () => part('loading', { 'aria-hidden': true }),
    statusText: loading ? (list.loadingLabel ?? texts.loading) : '',
    getStatusProps: () => part('status', { role: 'status', style: visuallyHidden }),
    getItemProps: (item) => {
      // Screen readers count the items of a list drawn in part from these.
      const place = virtual ? placeOf(keyOf(item)) : undefined
      return part('item', api.getItemProps({ item }), {
        // More to load: the whole is not known yet, which ARIA says with -1.
        'aria-setsize': place === undefined ? undefined : hasMore ? -1 : items.length,
        'aria-posinset': place === undefined ? undefined : place + 1,
      })
    },
    getItemIndicatorProps: (item) => part('item-indicator', api.getItemIndicatorProps({ item })),
    virtual,
    highlightedIndex: placeOf(api.highlightedValue),
    contentId: String((api.getContentProps() as Attrs).id),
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
