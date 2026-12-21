import {
  collection,
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/combobox'
import { type Attrs, type Defined, joinIds, keysOf, type Normalize, partsOf, plain } from './attrs'
import { type ControlOptions, controlOptionKeys, idOf } from './control'
import type { FieldControl } from './field'
import { checkItems, findItem, type ItemData, type ItemValue, keyOf } from './items'
import { type MoreLoader, moreOf } from './more'
import { keepOpenForToasts } from './outside'
import { positionerStyle } from './popup'
import type { SelectPlacement } from './select'
import { en, type Texts } from './texts'
import {
  scrollToItem,
  type VirtualListOption,
  type VirtualListOptions,
  virtualListOf,
} from './virtual'

/** The list is placed on this side of the input, and flips when there is no room. */
export type ComboboxPlacement = SelectPlacement

export interface ComboboxOptions<Item extends ItemData = ItemData> extends ControlOptions {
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
  /**
   * Sends the value of the selected item with the form under this name, not the text of the
   * input. Nothing is sent while nothing is selected.
   */
  name?: string | undefined
  /** Shown while the input is empty. */
  placeholder?: string | undefined
  /**
   * Which items the typed text finds. Default: those whose label has it, with no difference
   * between capital and small letters, letters with and without marks, or `'` and `ʻ`.
   * `false` shows every item, for results that the app looks up itself (on a server).
   */
  filter?: ((item: Item, search: string) => boolean) | false | undefined
  /** Results are on their way: the list tells screen readers, and the empty part stays hidden. */
  loading?: boolean | undefined
  /**
   * More results can be loaded: when the list is scrolled near its end, or its last item is
   * highlighted, the adapter's `onLoadMore` is called for the next page.
   */
  hasMore?: boolean | undefined
  /** Opens the list on a click in the input. Default true. */
  openOnClick?: boolean | undefined
  /** Default `bottom-start`. */
  placement?: ComboboxPlacement | undefined
  /** Space between the input and the list, in pixels. Default 8. */
  offset?: number | undefined
  /** The name of the button that opens the list. Default: the provider's texts, else `Show suggestions`. */
  triggerLabel?: string | undefined
  /** The name of the button that clears the value. Default: the provider's texts, else `Clear`. */
  clearLabel?: string | undefined
  /** Shown and said to screen readers when no item matches. Default: the provider's texts, else `No results`. */
  emptyLabel?: string | undefined
  /** Said to screen readers while results load. Default: the provider's texts, else `Loading results`. */
  loadingLabel?: string | undefined
  /** Said to screen readers once typing stops; `{count}` is the number of items. Default: the provider's texts, else `{count} results`. */
  resultsLabel?: string | undefined
  /**
   * Draws only the matches in view and a few around them, for lists of thousands. The list needs
   * a height of its own (`max-height`, as the kit gives it); items have one height. `itemHeight`
   * is the guess until an item is measured. Works when the list draws its items itself: the
   * simple component, or `ComboboxContent` without children.
   */
  virtual?: VirtualListOption
}

export const comboboxOptionKeys: Record<keyof ComboboxOptions, true> =
  /* @__PURE__ */ keysOf<ComboboxOptions>(() => ({
    ...controlOptionKeys,
    items: true,
    value: true,
    defaultValue: true,
    open: true,
    defaultOpen: true,
    placeholder: true,
    filter: true,
    loading: true,
    hasMore: true,
    openOnClick: true,
    placement: true,
    offset: true,
    triggerLabel: true,
    clearLabel: true,
    emptyLabel: true,
    loadingLabel: true,
    resultsLabel: true,
    virtual: true,
  }))

/** What the adapter tells the engine and the parts on every render. */
export interface ComboboxState<Item extends ItemData = ItemData> {
  /** Every item. */
  items: readonly Item[]
  /** The items that match the typed text, from `comboboxMatches()`. */
  matches: readonly Item[]
  /** The matches, from `comboboxCollection()`. */
  collection: ComboboxCollection
  value: ItemValue | null
  /** The selected item, from `comboboxItem()`. */
  item: Item | null
  /** The text of the input. */
  text: string
}

/** Told about every change. */
export interface ComboboxHandlers<Item extends ItemData = ItemData> {
  /** `item` is the whole selected item, `null` when the value was cleared. */
  onValueChange(value: Item['value'] | null, details: { item: Item | null }): void
  onOpenChange(open: boolean): void
  /** The user typed into the input. */
  onType(text: string): void
  /** Typing is over: focus left the input, or Escape was pressed. */
  onLeave(): void
}

export const comboboxMachine: Machine = machine as Machine

export type ComboboxCollection = EngineProps['collection']

/** Create once per list of matches: it indexes every item. */
export function comboboxCollection(items: readonly ItemData[]): ComboboxCollection {
  return collection({
    items: items as ItemData[],
    itemToValue: keyOf,
    itemToString: (item) => item.label,
    isItemDisabled: (item) => Boolean(item.disabled),
  }) as ComboboxCollection
}

/** Text to compare: no case, no marks over letters, and one apostrophe (`oʻ`, `o‘`, `o'`). */
const plainText = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[ʻʼ‘’`´]/g, "'")
    .toLowerCase()

/**
 * The items that `search` finds. While nothing is typed (`null`, or only spaces), every item:
 * after a choice the input shows its label, and the list opens with all the items again.
 */
export function comboboxMatches<Item extends ItemData>(
  items: readonly Item[],
  search: string | null,
  filter: ComboboxOptions<Item>['filter'],
): readonly Item[] {
  checkItems('Combobox', items)
  const text = search?.trim()
  if (!text || filter === false) return items
  if (typeof filter === 'function') return items.filter((item) => filter(item, text))
  const wanted = plainText(text)
  return items.filter((item) => plainText(item.label).includes(wanted))
}

/**
 * The item of a value: from `items`, or one known from before (the one picked last, the one shown
 * last). A search on the server can take it out of the items while the value stays.
 */
export function comboboxItem<Item extends ItemData>(
  items: readonly Item[],
  value: ItemValue | null | undefined,
  known: ReadonlyArray<Item | null | undefined>,
): Item | null {
  if (value == null) return null
  const key = String(value)
  return findItem(items, key) ?? known.find((item) => item != null && keyOf(item) === key) ?? null
}

const fill = (template: string, count: number) => template.replace('{count}', String(count))

/** Options for the engine. The names of the engine stay in this file. */
export function comboboxMachineProps<Item extends ItemData>(
  id: string,
  options: Omit<ComboboxOptions<Item>, 'items'>,
  state: ComboboxState<Item>,
  handlers: ComboboxHandlers<Item>,
  field: FieldControl | undefined,
  texts: Texts['combobox'] = en.combobox,
): Defined<EngineProps> {
  const {
    id: ownId,
    value: _value,
    defaultValue: _defaultValue,
    // The hidden input sends the value; the text of the input stays out of the form.
    name: _name,
    filter: _filter,
    placement,
    offset,
    openOnClick,
    hasMore: _hasMore,
    triggerLabel,
    clearLabel,
    emptyLabel,
    loadingLabel,
    resultsLabel,
    virtual,
    ...rest
  } = options
  return {
    ...rest,
    id,
    // A label points at the input.
    ids: {
      item: (key) => idOf(id, 'item', String(key)),
      ...(ownId !== undefined && { input: ownId }),
      ...(field && { label: field.labelId, input: field.controlId }),
    },
    collection: state.collection,
    value: state.value === null ? [] : [String(state.value)],
    inputValue: state.text,
    openOnClick: openOnClick ?? true,
    // Enter picks the first match, as in a search box.
    inputBehavior: 'autohighlight',
    // The width comes from CSS, with `--shapeon-anchor-width`: an inline one would win over it.
    positioning: { placement: placement ?? 'bottom-start', gutter: offset ?? 8, sameWidth: false },
    translations: {
      triggerLabel: triggerLabel ?? texts.trigger,
      clearTriggerLabel: clearLabel ?? texts.clear,
      noResults: emptyLabel ?? texts.empty,
      loading: loadingLabel ?? texts.loading,
      resultsCount: (count) =>
        resultsLabel !== undefined ? fill(resultsLabel, count) : texts.results(count),
    },
    onValueChange: (details) => {
      const key = details.value[0] ?? null
      // The engine finds the item among the matches; ours knows all of them.
      const item = ((details.items[0] as Item | undefined) ?? findItem(state.items, key)) || null
      handlers.onValueChange(item ? item.value : key, { item })
    },
    onOpenChange: (details) => handlers.onOpenChange(details.open),
    onInteractOutside: keepOpenForToasts,
    // A virtual list may not have the item drawn: the engine cannot scroll to it, the list can.
    ...(virtual && {
      scrollToIndexFn: ({ index }: { index: number }) =>
        scrollToItem(
          document.getElementById(`combobox:${id}:content`),
          index,
          virtualListOf(virtual)?.itemHeight,
        ),
    }),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface ComboboxApi<Item extends ItemData = ItemData, Props = Attrs> {
  /** Whether the list is open. */
  open: boolean
  /** Opens or closes the list. */
  setOpen(open: boolean): void
  /** The selected value, `null` for none. */
  value: Item['value'] | null
  /** The selected item, with your extra fields. */
  item: Item | null
  /** Selects a value, as a pick in the list would: the change handler is called. */
  setValue(value: Item['value'] | null): void
  /** Empties the choice and the text: the change handler is called with `null`. */
  clear(): void
  /** The text in the input: what is typed, or the label of the selected item. */
  text: string
  /** The items that match the typed text, to render in the list. All of them before typing. */
  matches: readonly Item[]
  /** Whether no item matches, and none is loading: the empty part shows. */
  empty: boolean
  /** Whether results are on their way (`loading`). */
  loading: boolean
  /** Whether more results can be loaded (`hasMore`). */
  hasMore: boolean
  /** Asks for the next page now: for a button of your own. It asks again after an error too. */
  loadMore(): void
  /** Asks for the next page when the end of the open list is in view. The parts call it after each render. */
  checkMore(): void
  /** The default text of the empty part. */
  emptyLabel: string
  /** The default text of the loading part. */
  loadingLabel: string
  /** Moves the focus to the input. */
  focus(): void
  getRootProps(): Props
  getLabelProps(): Props
  /** Around the input and its buttons. The list lines up with it. */
  getControlProps(): Props
  getInputProps(): Props
  getTriggerProps(): Props
  getClearTriggerProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getItemProps(item: Item): Props
  /** The settings of `virtual`, or `undefined` when the list draws every match. */
  virtual: VirtualListOptions | undefined
  /** The place of the highlighted item among `matches`, or `undefined`. */
  highlightedIndex: number | undefined
  /** The id of the list, which scrolls. */
  contentId: string
  getItemIndicatorProps(item: Item): Props
  getEmptyProps(): Props
  /** Shown while results load: your spinner goes in it. Screen readers hear `loadingLabel` instead. */
  getLoadingProps(): Props
  /** Sends the value with a form. Render it inside the root. */
  getHiddenInputProps(): Props
}

interface InputEvent {
  currentTarget: { value: string }
}

interface BlurEvent {
  relatedTarget: unknown
}

interface KeyEvent {
  key: string
  keyCode?: number
  defaultPrevented: boolean
  isComposing?: boolean
  nativeEvent?: { isComposing?: boolean }
}

/**
 * Closes the list when focus leaves for good. The engine sees that only a frame after the list
 * opens, so a Tab right after typing would leave it open over the page.
 */
function closeOnLeave(service: Service, event: BlurEvent): void {
  if (!service.state.hasTag('open')) return
  const next = event.relatedTarget
  const own = [`combobox:${service.prop('id')}`, `combobox:${service.prop('id')}:content`]
  if (next instanceof Node && own.some((id) => service.scope.getById(id)?.contains(next))) return
  // What the engine sends for a click outside: the typed text goes, focus stays where it went.
  service.send({ type: 'LAYER.INTERACT_OUTSIDE', src: 'interact-outside', restoreFocus: false })
}

export function connectCombobox<Item extends ItemData, Props = Attrs>(
  service: Service,
  options: Pick<
    ComboboxOptions<Item>,
    'name' | 'form' | 'disabled' | 'emptyLabel' | 'loadingLabel' | 'hasMore' | 'virtual'
  >,
  state: ComboboxState<Item>,
  handlers: Pick<ComboboxHandlers<Item>, 'onValueChange' | 'onType' | 'onLeave'>,
  normalize: Normalize,
  field: FieldControl | undefined,
  texts: Texts['combobox'] = en.combobox,
  more?: MoreLoader,
): ComboboxApi<Item, Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('combobox', normalize)
  const { value, item } = state
  const loading = Boolean(service.prop('loading'))
  const hasMore = !!options.hasMore
  const contentId = `combobox:${service.prop('id')}:content`
  const last = state.matches[state.matches.length - 1]
  // Pages are of all the items, not of those that match the typed text.
  const list = moreOf({
    more,
    open: api.open,
    hasMore,
    loading,
    items: state.items,
    atLast: last !== undefined && api.highlightedValue === String(last.value),
    content: () => service.scope.getById(contentId),
  })
  const empty = state.matches.length === 0 && !loading
  const virtual = virtualListOf(options.virtual)
  const placeOf = (key: string | null | undefined) => {
    if (key == null) return undefined
    const index = state.matches.findIndex((match) => String(match.value) === key)
    return index >= 0 ? index : undefined
  }
  return {
    open: api.open,
    setOpen: api.setOpen,
    value,
    item,
    setValue: (next) => {
      const nextItem = findItem(state.items, next == null ? null : String(next))
      handlers.onValueChange(nextItem ? nextItem.value : (next ?? null), { item: nextItem })
    },
    // As the clear button does: the engine empties the text too.
    clear: () => api.clearValue(),
    text: state.text,
    matches: state.matches,
    empty,
    loading,
    emptyLabel: options.emptyLabel ?? texts.empty,
    loadingLabel: options.loadingLabel ?? texts.loading,
    hasMore,
    loadMore: () => list.loadMore(true),
    checkMore: list.checkMore,
    focus: api.focus,
    getRootProps: () => part('root', api.getRootProps()),
    getLabelProps: () => part('label', api.getLabelProps()),
    getControlProps: () => part('control', api.getControlProps()),
    getInputProps: () => {
      const input = api.getInputProps() as Attrs & {
        onChange: (event: InputEvent) => void
        onBlur: () => void
        onKeyDown: (event: KeyEvent) => void
      }
      return part('input', input, {
        'aria-describedby': joinIds(field?.describedBy),
        // The list is on the page only while it is open.
        'aria-controls': api.open ? input['aria-controls'] : undefined,
        onChange: (event: InputEvent) => {
          input.onChange(event)
          handlers.onType(event.currentTarget.value)
        },
        onBlur: (event: BlurEvent) => {
          input.onBlur()
          closeOnLeave(service, event)
          handlers.onLeave()
        },
        onKeyDown: (event: KeyEvent) => {
          // Not the Escape that ends a composition (IME), nor one that the app took.
          const composing = !!(event.nativeEvent ?? event).isComposing || event.keyCode === 229
          const cancel = event.key === 'Escape' && !event.defaultPrevented && !composing
          input.onKeyDown(event)
          // Also with the list closed, where the engine tells nothing: the label comes back.
          if (cancel) handlers.onLeave()
        },
      })
    },
    getTriggerProps: () => part('trigger', api.getTriggerProps()),
    getClearTriggerProps: () => part('clear-trigger', api.getClearTriggerProps()),
    getPositionerProps: () => {
      const attrs = api.getPositionerProps() as Attrs
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () => part('content', api.getContentProps(), { onScroll: list.onScroll }),
    getItemProps: (it) => {
      // Screen readers count the items of a list drawn in part from these.
      const place = virtual ? placeOf(String(it.value)) : undefined
      return part('item', api.getItemProps({ item: it }), {
        // More to load: the whole is not known yet, which ARIA says with -1.
        'aria-setsize': place === undefined ? undefined : hasMore ? -1 : state.matches.length,
        'aria-posinset': place === undefined ? undefined : place + 1,
      })
    },
    virtual,
    highlightedIndex: virtual ? placeOf(api.highlightedValue) : undefined,
    contentId,
    getItemIndicatorProps: (it) => part('item-indicator', api.getItemIndicatorProps({ item: it })),
    // Screen readers hear the same from the engine, which says it once typing stops.
    getEmptyProps: () => part('empty', { 'aria-hidden': true }),
    getLoadingProps: () => part('loading', { 'aria-hidden': true }),
    getHiddenInputProps: () =>
      normalize.input({
        type: 'hidden',
        // Without a name a form skips the element: nothing selected sends nothing.
        name: value === null ? undefined : options.name,
        form: options.form,
        value: value === null ? '' : String(value),
        disabled: options.disabled,
      }) as Props,
  }
}

/**
 * After a form reset: the text of the first value back in the input. The browser puts back the
 * text that the input had at first, and in Vue it empties an input that was not touched.
 */
export function resetComboboxText(service: Service, text: string): void {
  const input = service.scope.getById<HTMLInputElement>(
    service.prop('ids')?.input ?? `combobox:${service.prop('id')}:input`,
  )
  if (input) input.value = text
}
