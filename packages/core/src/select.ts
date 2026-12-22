import {
  collection,
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/select'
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
import { checkItems, type ItemData, type ItemValue, keyOf } from './items'
import { type MoreLoader, moreOf } from './more'
import { keepOpenForToasts } from './outside'
import { positionerStyle } from './popup'
import { en, type Texts } from './texts'
import {
  scrollToItem,
  type VirtualListOption,
  type VirtualListOptions,
  virtualListOf,
} from './virtual'

/** The popup is placed on this side of the trigger, and flips when there is no room. */
export type SelectPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'

export interface SelectOptions<Item extends ItemData = ItemData> extends ControlOptions {
  /** What to choose from: `value`, `label`, and `disabled` for one that cannot be chosen. */
  items: readonly Item[]
  /** The selected value, `null` for none. Set it together with the change handler to control it. */
  value?: Item['value'] | null | undefined
  /** Selected at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: Item['value'] | null | undefined
  /** Whether the list is open. Set it together with `onOpenChange` to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /** Sends the value with the form under this name. Nothing is sent while nothing is selected. */
  name?: string | undefined
  /** A hint for the browser's autofill, as on `<select>`: `country`, `address-level2`… */
  autoComplete?: string | undefined
  /** Default `bottom-start`. */
  placement?: SelectPlacement | undefined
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
  /** The name of the button that empties the choice. Default: the provider's texts, else `Clear`. */
  clearLabel?: string | undefined
  /**
   * Draws only the items in view and a few around them, for lists of thousands. The list needs a
   * height of its own (`max-height`, as the kit gives it); items have one height. `itemHeight` is
   * the guess until an item is measured. Works when the list draws its items itself: the simple
   * component, or `SelectContent` without children.
   */
  virtual?: VirtualListOption
}

export const selectOptionKeys: Record<keyof SelectOptions, true> =
  /* @__PURE__ */ keysOf<SelectOptions>(() => ({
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
    clearLabel: true,
    virtual: true,
  }))

/** Told about every change. */
export interface SelectHandlers<Item extends ItemData = ItemData> {
  /** `item` is the whole selected item, `null` when the selection was cleared (form reset). */
  onValueChange(value: Item['value'] | null, details: { item: Item | null }): void
  onOpenChange(open: boolean): void
}

export const selectMachine: Machine = machine as Machine

export type SelectCollection = EngineProps['collection']

/** Create once per `items` array: it indexes every item. */
export function selectCollection(
  items: readonly ItemData[],
  component = 'Select',
): SelectCollection {
  checkItems(component, items)
  return collection({
    items: items as ItemData[],
    itemToValue: keyOf,
    itemToString: (item) => item.label,
    isItemDisabled: (item) => Boolean(item.disabled),
  }) as SelectCollection
}

const toKeys = (value: ItemValue | null | undefined) =>
  value === undefined ? undefined : value === null ? [] : [String(value)]

/** Options for the engine. The names of the engine stay in this file. */
export function selectMachineProps<Item extends ItemData>(
  id: string,
  options: Omit<SelectOptions<Item>, 'items'>,
  items: SelectCollection,
  handlers: SelectHandlers<Item>,
  field: FieldControl | undefined,
  texts: Texts['select'] = en.select,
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
    clearLabel,
    virtual,
    ...rest
  } = options
  // The engine's own id of the list: other lists keep theirs.
  const content = `select:${id}:content`
  return {
    ...rest,
    id,
    // A label points at the hidden <select>, which passes focus to the trigger.
    ids: {
      item: (key) => idOf(id, 'item', String(key)),
      ...(ownId !== undefined && { hiddenSelect: ownId }),
      ...(field && { label: field.labelId, hiddenSelect: field.controlId }),
    },
    collection: items,
    value: toKeys(value),
    defaultValue: toKeys(defaultValue),
    positioning: { placement: placement ?? 'bottom-start', gutter: offset ?? 8 },
    translations: { clearTriggerLabel: clearLabel ?? texts.clear },
    onValueChange: (details) => {
      const item = (details.items[0] ?? null) as Item | null
      handlers.onValueChange(item ? item.value : null, { item })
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

export interface SelectApi<Item extends ItemData = ItemData, Props = Attrs> {
  /** Whether the list is open. */
  open: boolean
  /** Opens or closes the list. */
  setOpen(open: boolean): void
  /** The selected value; `null` also while its item is not in `items` yet. */
  value: Item['value'] | null
  /** The selected item, with your extra fields. */
  item: Item | null
  /** Selects a value, as a click on its item would: the change handler is called. */
  setValue(value: Item['value'] | null): void
  /** Empties the choice: the change handler is called with `null`. */
  clear(): void
  /** Moves the focus to the trigger. */
  focus(): void
  getRootProps(): Props
  getLabelProps(): Props
  getTriggerProps(): Props
  getValueProps(): Props
  /** Holds the trigger and the clear button, so the button can sit over the trigger's end. */
  getControlProps(): Props
  /**
   * The button that empties the choice, closes the list and gives the focus back to the trigger.
   * Put it next to the trigger, not in it. Hidden while nothing is selected, and in a disabled or
   * read-only select.
   */
  getClearTriggerProps(): Props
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
 *
 * @internal
 */
export function closeBubbleLater(element: HTMLElement): void {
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

export function connectSelect<Item extends ItemData, Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
  list: Pick<SelectOptions, 'hasMore' | 'loading' | 'loadingLabel' | 'virtual'> = {},
  more?: MoreLoader,
  texts: Texts['select'] = en.select,
): SelectApi<Item, Props> {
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
  const part = partsOf<Props>('select', normalize)
  const virtual = virtualListOf(list.virtual)
  const placeOf = (value: string | null | undefined) => {
    if (value == null) return undefined
    const index = api.collection.indexOf(value)
    return index >= 0 ? index : undefined
  }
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
    getControlProps: () => part('control', api.getControlProps()),
    getClearTriggerProps: () => {
      // The engine empties a read-only select too, and only greys the button of a disabled one
      // (also in a disabled fieldset, which `api.disabled` counts).
      const locked = api.disabled || !!service.prop('readOnly')
      const attrs = api.getClearTriggerProps() as Attrs
      const click = attrs.onClick as ((event: unknown) => void) | undefined
      return part('clear-trigger', attrs, {
        // A value whose item is still loading shows the placeholder: nothing to clear in sight.
        hidden: locked || item === null,
        onClick: (event: unknown) => {
          if (locked) return
          click?.(event)
          // The engine leaves an open list open, its highlight on the item just cleared.
          if (api.open) api.setOpen(false)
        },
      })
    },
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
        // Without a name a form skips the element: an empty select sends nothing.
        name: key === undefined ? undefined : attrs.name,
        // The browser's "fill in this field" bubble hangs below this element. At the top of
        // a grid or a flex row it would cover the trigger.
        style: { ...(attrs.style as object), alignSelf: 'end' },
        onInvalid: (event: { currentTarget: Element }) =>
          closeBubbleLater(event.currentTarget as HTMLElement),
        // A click on a <label for> of this element would open its native list (Chrome on
        // macOS shows it over the page). Focus still comes and goes on to the trigger.
        onClick: (event: { preventDefault(): void }) => event.preventDefault(),
      }) as Props
    },
    hiddenOptions: options.map((option) => ({ ...option, selected: option.value === (key ?? '') })),
  }
}
