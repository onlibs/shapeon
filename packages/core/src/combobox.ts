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

/** The value of a combobox: a list with `multiple`, else one value, or `null` for none. */
export type ComboboxValue<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = Multiple extends true ? Item['value'][] : Item['value'] | null

/** What a change tells besides the value: the whole items, with your extra fields. */
export type ComboboxChange<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = Multiple extends true ? { items: Item[] } : { item: Item | null }

export interface ComboboxOptions<Item extends ItemData = ItemData, Multiple extends boolean = false>
  extends ControlOptions {
  /** What to choose from: `value`, `label`, and `disabled` for one that cannot be chosen. */
  items: readonly Item[]
  /**
   * Several values: the value is a list, the picked items show as tags before the input, and the
   * list stays open after a pick. Backspace in the empty input takes out the last one.
   */
  multiple?: Multiple | undefined
  /**
   * The selected value: `null` for none, or a list with `multiple`. Set it together with the
   * change handler to control it.
   */
  value?: ComboboxValue<Item, Multiple> | undefined
  /** Selected at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: ComboboxValue<Item, Multiple> | undefined
  /** Whether the list is open. Set it together with `onOpenChange` to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /**
   * Sends the value of the selected item with the form under this name, not the text of the
   * input; with `multiple`, each value under the same name. Nothing is sent while nothing is
   * selected.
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
    multiple: true,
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
  /** With `multiple`: the selected values. Without it, `value` is enough. */
  values?: readonly ItemValue[] | undefined
  /** With `multiple`: their items, for the tags, from `comboboxItems()`. */
  selected?: readonly Item[] | undefined
  /** The text of the input. */
  text: string
}

/** Told about every change. */
export interface ComboboxHandlers<Item extends ItemData = ItemData> {
  /** `item` is the whole selected item, `null` when the value was cleared. */
  onValueChange(value: Item['value'] | null, details: { item: Item | null }): void
  /** With `multiple`: every selected value, and their items. */
  onValuesChange?(values: Item['value'][], details: { items: Item[] }): void
  onOpenChange(open: boolean): void
  /** The user typed into the input. */
  onType(text: string): void
  /** Typing is over: focus left the input, or Escape was pressed. */
  onLeave(): void
}

/**
 * With several values the input is only for searching, and a pick empties it. The engine writes
 * the emptied text into the input only after the next render; a key typed in between went after
 * the old text ("tosh" + "sam"). Here the input is emptied with the pick itself.
 */
function emptyOnPick({ implementations, ...rest }: Machine): Machine {
  type Action = NonNullable<NonNullable<typeof implementations>['actions']>[string]
  type Params = Parameters<Action>[0]
  const actions = implementations?.actions ?? {}
  const empty = ({ scope, prop }: Params) => {
    if (prop('selectionBehavior') !== 'clear') return
    const input = scope.getById<HTMLInputElement>(
      prop('ids')?.input ?? `combobox:${scope.id}:input`,
    )
    if (input) input.value = ''
  }
  // Each picks only when the engine's own check lets it: then the input is emptied too.
  const selectItem: Action = (params) => {
    actions.selectItem?.(params)
    if (params.event.value != null) empty(params)
  }
  const selectHighlightedItem: Action = (params) => {
    actions.selectHighlightedItem?.(params)
    const highlighted = params.context.get('highlightedValue') as string | null
    if (highlighted && params.prop('collection').has(highlighted)) empty(params)
  }
  return {
    ...rest,
    implementations: {
      ...implementations,
      actions: { ...actions, selectItem, selectHighlightedItem },
    },
  } as Machine
}

/**
 * On opening, the engine highlights the selected item a frame later, and nothing called that off:
 * an arrow key in that frame went to its item and then back to the selected one, and an input
 * emptied by then got the selected item highlighted again. What the user does first wins: a key,
 * typing or the pointer calls that frame off. Only that one: the engine also asks the frame for
 * the first match once typed results are on the page, and that request stays.
 */
function userFirst({ implementations, ...rest }: Machine): Machine {
  type Action = NonNullable<NonNullable<typeof implementations>['actions']>[string]
  type Params = Parameters<Action>[0]
  const actions = implementations?.actions ?? {}
  /** Frames whose request is the opening highlight of the selected item. */
  const opening = new WeakSet<object>()
  const frameOf = (params: Params) => params.refs.get('highlightFrame') as { cancel(): void }
  const wrap = (name: string, before: (params: Params) => void): Action => {
    const action = actions[name]
    return (params) => {
      before(params)
      action?.(params)
    }
  }
  const first = (name: string) =>
    wrap(name, (params) => {
      const frame = frameOf(params)
      if (opening.delete(frame)) frame.cancel()
    })
  const open = (name: string): Action => {
    const action = actions[name]
    return (params) => {
      action?.(params)
      opening.add(frameOf(params))
    }
  }
  return {
    ...rest,
    implementations: {
      ...implementations,
      actions: {
        ...actions,
        highlightFirstSelectedItem: open('highlightFirstSelectedItem'),
        highlightFirstOrSelectedItem: open('highlightFirstOrSelectedItem'),
        highlightLastOrSelectedItem: open('highlightLastOrSelectedItem'),
        // Home and End, and the first match of results; they also run at once (the list is always
        // on the page), so they would be undone too.
        highlightFirstItem: first('highlightFirstItem'),
        highlightLastItem: first('highlightLastItem'),
        setInputValue: first('setInputValue'),
        highlightNextItem: first('highlightNextItem'),
        highlightPrevItem: first('highlightPrevItem'),
        setHighlightedValue: first('setHighlightedValue'),
      },
    },
  } as Machine
}

/**
 * On opening, the engine focuses the input a frame later and puts the caret at the end, also when
 * the input has the focus already. A frame that comes late, on a slow device or under load, undid
 * what the user did meanwhile: after an arrow key, Ctrl+A and Backspace took one letter, not the
 * whole text. Here the caret goes to the end only while it is where it was when the list opened.
 */
function keepSelection({ implementations, ...rest }: Machine): Machine {
  type Action = NonNullable<NonNullable<typeof implementations>['actions']>[string]
  type Params = Parameters<Action>[0]
  const actions = implementations?.actions ?? {}
  const inputOf = ({ scope, prop }: Params) =>
    scope.getById<HTMLInputElement>(prop('ids')?.input ?? `combobox:${scope.id}:input`)
  const setInitialFocus: Action = (params) => {
    const before = inputOf(params)
    const was = before && [before.value, before.selectionStart, before.selectionEnd].join()
    requestAnimationFrame(() => {
      const input = inputOf(params)
      if (!input) return
      if (!params.scope.isActiveElement(input)) input.focus({ preventScroll: true })
      else if ([input.value, input.selectionStart, input.selectionEnd].join() !== was) return
      input.setSelectionRange(input.value.length, input.value.length)
    })
  }
  return {
    ...rest,
    implementations: { ...implementations, actions: { ...actions, setInitialFocus } },
  } as Machine
}

// Each call is marked: a bundle that does not use the combobox drops all of them.
export const comboboxMachine: Machine = /* @__PURE__ */ keepSelection(
  /* @__PURE__ */ userFirst(/* @__PURE__ */ emptyOnPick(machine as Machine)),
)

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

/**
 * The items of the values of `multiple`, in their order. A value whose item is not known (results
 * from a server left it out before it was ever seen) shows its value, so that it can be taken out.
 */
export function comboboxItems<Item extends ItemData>(
  items: readonly Item[],
  values: readonly ItemValue[],
  known: ReadonlyArray<Item | null | undefined>,
): Item[] {
  return values.map(
    (value) => comboboxItem(items, value, known) ?? ({ value, label: String(value) } as Item),
  )
}

const fill = (template: string, count: number) => template.replace('{count}', String(count))

/** Options for the engine. The names of the engine stay in this file. */
export function comboboxMachineProps<Item extends ItemData>(
  id: string,
  options: Omit<ComboboxOptions<Item, boolean>, 'items'>,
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
    multiple,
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
    multiple: !!multiple,
    value: multiple
      ? (state.values ?? []).map(String)
      : state.value === null
        ? []
        : [String(state.value)],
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
      if (multiple) {
        const known = [...(state.selected ?? []), ...(details.items as Item[])]
        const items = details.value.map(
          (key) =>
            findItem(state.items, key) ??
            findItem(known, key) ??
            ({ value: key, label: key } as unknown as Item),
        )
        handlers.onValuesChange?.(
          items.map((it) => it.value),
          { items },
        )
        return
      }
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
  /** Without `multiple`: selects a value, as a pick in the list would. The change handler is called. */
  setValue(value: Item['value'] | null): void
  /** Empties the choice and the text: the change handler is called with `null`, or `[]`. */
  clear(): void
  /** The selected values: with `multiple` all of them, else the one or none. */
  values: Item['value'][]
  /** Their items, for the tags of `multiple`, with your extra fields. */
  selected: Item[]
  /** With `multiple`: takes one value out, as its tag's remove button does. */
  removeValue(value: Item['value']): void
  /** Whether several values can be chosen (`multiple`). */
  multiple: boolean
  /** Whether the values can be changed now: not disabled, nor read-only. */
  editable: boolean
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
  /**
   * Sends the value with a form. Render it inside the root. With `multiple`, render one for each
   * of `values`, given as the argument.
   */
  getHiddenInputProps(value?: Item['value']): Props
}

interface InputEvent {
  currentTarget: { value: string }
}

/** The matches on the page when the user last typed in an input: new results differ from them. */
const typedMatches = new WeakMap<object, string>()
const matchKeys = (items: readonly ItemData[]) => items.map(keyOf).join('\n')

interface BlurEvent {
  relatedTarget: unknown
}

interface KeyEvent {
  key: string
  keyCode?: number
  defaultPrevented: boolean
  currentTarget: object
  preventDefault(): void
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
    ComboboxOptions<Item, boolean>,
    'name' | 'form' | 'disabled' | 'emptyLabel' | 'loadingLabel' | 'hasMore' | 'virtual' | 'filter'
  >,
  state: ComboboxState<Item>,
  handlers: Pick<ComboboxHandlers<Item>, 'onValueChange' | 'onValuesChange' | 'onType' | 'onLeave'>,
  normalize: Normalize,
  field: FieldControl | undefined,
  texts: Texts['combobox'] = en.combobox,
  more?: MoreLoader,
): ComboboxApi<Item, Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('combobox', normalize)
  const { value, item } = state
  const values = state.values ?? (value === null ? [] : [value])
  const selected = state.selected ?? (item ? [item] : [])
  const multiple = !!service.prop('multiple')
  const editable = !(api.disabled || service.prop('readOnly'))
  const removeValue = (gone: ItemValue) => {
    const key = String(gone)
    const left = selected.filter((it) => String(it.value) !== key)
    if (left.length === selected.length) return
    handlers.onValuesChange?.(
      left.map((it) => it.value),
      { items: left },
    )
  }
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
    values: values.slice() as Item['value'][],
    selected: selected.slice(),
    removeValue: (gone) => {
      if (editable) removeValue(gone)
    },
    multiple,
    editable,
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
          const text = event.currentTarget.value
          // After a hover or the arrows the engine forgets the highlighted item on a change, and
          // highlights the first match again only when the matches change. Where they stay, Enter
          // picked nothing and emptied the input. Only then, and for a search done here: results
          // from a server are not known yet, and an emptied input searches for nothing.
          const next =
            options.filter !== false && text.trim() && service.state.matches('open.interacting')
              ? comboboxMatches(state.items, text, options.filter)
              : null
          const same =
            next === state.matches ||
            (next?.length === state.matches.length &&
              next.every((it, i) => it === state.matches[i]))
          typedMatches.set(event.currentTarget, matchKeys(state.matches))
          input.onChange(event)
          handlers.onType(text)
          const first = same ? state.matches.find((it) => !it.disabled) : undefined
          if (first) api.setHighlightValue(keyOf(first))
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
          // Backspace in the empty input takes out the last tag.
          const back = selected[selected.length - 1]
          if (
            multiple &&
            editable &&
            back &&
            event.key === 'Backspace' &&
            state.text === '' &&
            !event.defaultPrevented &&
            !composing
          ) {
            removeValue(back.value)
            return
          }
          // Enter picks the first match, as in a search box. After typing, the engine highlights
          // the first of new matches only once they are on the page and a moment has passed (it
          // hears of them after the render); an Enter in that moment picked nothing, and with
          // several values it emptied the input. So only there, where the engine is about to
          // highlight it: while suggesting after typing, with matches that came after the typing,
          // none of them highlighted (the highlight can still be on an item they left out) and none
          // on their way, Enter is a click on the first match. A highlight set now would reach the
          // engine only after the next render.
          const typed = typedMatches.get(event.currentTarget)
          const highlighted = api.highlightedValue
          if (
            event.key === 'Enter' &&
            !event.defaultPrevented &&
            !composing &&
            editable &&
            !loading &&
            !state.matches.some((it) => keyOf(it) === highlighted) &&
            service.state.matches('open.suggesting') &&
            typed !== undefined &&
            typed !== matchKeys(state.matches)
          ) {
            const first = state.matches.find((it) => !it.disabled)
            if (first) {
              event.preventDefault()
              service.send({ type: 'ITEM.CLICK', src: 'item-select', value: keyOf(first) })
              return
            }
          }
          input.onKeyDown(event)
          // Also with the list closed, where the engine tells nothing: the label comes back.
          if (cancel) handlers.onLeave()
        },
      })
    },
    getTriggerProps: () => part('trigger', api.getTriggerProps()),
    getClearTriggerProps: () =>
      part('clear-trigger', api.getClearTriggerProps(), {
        // The engine shows it in a read-only combobox too, and for a value whose item is still
        // loading: the input shows nothing to clear there.
        hidden: !editable || selected.length === 0,
      }),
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
    getHiddenInputProps: (given?: ItemValue) => {
      const sent = given === undefined ? value : given
      return normalize.input({
        type: 'hidden',
        // Without a name a form skips the element: nothing selected sends nothing.
        name: sent == null ? undefined : options.name,
        form: options.form,
        value: sent == null ? '' : String(sent),
        disabled: options.disabled,
      }) as Props
    },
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
