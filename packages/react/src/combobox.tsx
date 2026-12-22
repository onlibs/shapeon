/**
 * Choose one item from a list by typing a part of its label.
 *
 * @packageDocumentation
 */

import {
  type ComboboxApi,
  type ComboboxHandlers,
  type ComboboxOptions,
  type ComboboxPlacement,
  comboboxCollection,
  comboboxItem,
  comboboxMachine,
  comboboxMachineProps,
  comboboxMatches,
  comboboxOptionKeys,
  connectCombobox,
  createMoreLoader,
  type GroupReset,
  type ItemData,
  type ItemValue,
  inField,
  missingRoot,
  resetComboboxText,
  splitFocusAttrs,
  splitProps,
  toKey,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { type PopupContentOptions, type PortalTarget, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'
import { useVirtualList } from './internal/virtual-list'

export type { ComboboxApi, ComboboxOptions, ComboboxPlacement, ItemData, ItemValue, PortalTarget }

export interface UseComboboxOptions<Item extends ItemData = ItemData>
  extends ComboboxOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the value was cleared: the input emptied, or a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  /** Called when the list opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * Called with the text that the user types, and with `''` once typing is over: an item is
   * picked, the list closes or focus leaves. For results from a server: load the items for the
   * text, and set `filter={false}`. The signal ends when another text comes: stop the old request.
   */
  onSearchChange?: ((search: string, details: { signal: AbortSignal }) => void) | undefined
  /**
   * Called for the next page while `hasMore`, when the list is scrolled near its end or its last
   * item is highlighted; once per page. The signal ends with a new search.
   */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

/** State and attributes of a combobox, for your own markup. */
export type UseComboboxReturn<Item extends ItemData = ItemData> = ComboboxApi<
  Item,
  HTMLAttributes<HTMLElement>
>

/** The combobox without components: spread the attributes on your own elements. */
export function useCombobox<Item extends ItemData>(
  options: UseComboboxOptions<Item>,
): UseComboboxReturn<Item> {
  const { items, onValueChange, onOpenChange, onSearchChange, onLoadMore, ...rest } = options
  rest.open = useControlled(rest.open, false)
  const controlled = useControlled(rest.value, null)
  const [own, setOwn] = useState(() => rest.defaultValue ?? null)
  const value = controlled === undefined ? own : controlled
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  // What is typed; `null` while the input shows the label of the value.
  const [search, setSearch] = useState<string | null>(null)
  // Several handlers can run before the next render.
  const typing = useRef<string | null>(null)
  const [picked, setPicked] = useState<Item | null>(null)
  // The item that the input showed last: its label stays after a refused pick, and when results
  // from a server leave it out.
  const [shown, setShown] = useState<Item | null>(null)
  const field = useContext(FieldContext)?.api.control
  const control = inField(rest, field)
  const matches = useMemo(
    () => comboboxMatches(items, search, rest.filter),
    [items, search, rest.filter],
  )
  const collection = useMemo(() => comboboxCollection(matches), [matches])
  const item = comboboxItem(items, value, [picked, shown])
  if (item && item !== shown) setShown(item)
  const state = { items, matches, collection, value, item, text: search ?? item?.label ?? '' }

  const type = (text: string | null) => {
    typing.current = text
    setSearch(text)
  }
  // The pages of a long list, and the request for the newest search: a new search ends both.
  const [more] = useState(createMoreLoader)
  more.onLoadMore = onLoadMore
  const searching = useRef<AbortController>(undefined)
  const searchChanged = (text: string) => {
    searching.current?.abort()
    searching.current = new AbortController()
    // The items of the old text are no page of the new one: nothing more until new ones come.
    more.abort(items)
    onSearchChange?.(text, { signal: searching.current.signal })
  }
  useEffect(
    () => () => {
      more.dispose()
      searching.current?.abort()
    },
    [more],
  )
  const endSearch = () => {
    const was = typing.current
    if (was === null) return
    type(null)
    if (was !== '') searchChanged('')
  }
  const change: ComboboxHandlers<Item>['onValueChange'] = (next, details) => {
    if (details.item) setPicked(details.item)
    if (toKey(next) === toKey(value)) return
    setOwn(next)
    onValueChange?.(next, details)
  }
  const handlers: ComboboxHandlers<Item> = {
    onValueChange: (next, details) => {
      change(next, details)
      endSearch()
    },
    onOpenChange: (open) => {
      onOpenChange?.(open)
      if (!open) endSearch()
    },
    onType: (text) => {
      type(text)
      searchChanged(text)
      // An empty input is no value: Backspace to the start clears it.
      if (text === '') change(null, { item: null })
    },
    onLeave: endSearch,
  }
  const texts = useTexts()
  const service = useMachine(
    comboboxMachine,
    comboboxMachineProps<Item>(useId(), control, state, handlers, field, texts.combobox),
  )
  const api = connectCombobox<Item, HTMLAttributes<HTMLElement>>(
    service,
    control,
    state,
    handlers,
    normalizeProps,
    field,
    texts.combobox,
    more,
  )
  // After each render: a short list, or one scrolled to its end, asks for the next page.
  useEffect(() => api.checkMore())
  const reset: GroupReset = {
    rootId: String(api.getRootProps().id),
    form: rest.form,
    onReset: () => {
      const back = (rest.defaultValue !== undefined ? rest.defaultValue : first) ?? null
      const backItem = comboboxItem(items, back, [picked, shown])
      endSearch()
      change(back, { item: backItem })
      resetComboboxText(service, backItem?.label ?? '')
    },
  }
  const live = useRef(reset)
  useEffect(() => {
    live.current = reset
  })
  // The engine does not follow resets, so nothing of its own is left out.
  useEffect(() => trackGroupReset(() => live.current, { current: false }), [])
  return madeIn(api, field, options)
}

interface ComboboxContextValue {
  combobox: UseComboboxReturn
}

const ComboboxContext = /* @__PURE__ */ createContext<ComboboxContextValue | null>(null)

function useComboboxContext(part: string): UseComboboxReturn {
  const context = useContext(ComboboxContext)
  if (!context) throw missingRoot(part, 'ComboboxRoot')
  return context.combobox
}

const ItemContext = /* @__PURE__ */ createContext<ItemData | null>(null)

export type ComboboxRootProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<UseComboboxOptions<Item>, UseComboboxReturn<Item>>
>

const rootKeys: Record<keyof UseComboboxOptions, true> = {
  ...comboboxOptionKeys,
  onValueChange: true,
  onOpenChange: true,
  onSearchChange: true,
  onLoadMore: true,
}

/** Holds the state. Renders a `<div>`, with the hidden input that sends the value. */
export const ComboboxRoot: <Item extends ItemData>(props: ComboboxRootProps<Item>) => ReactNode =
  /* @__PURE__ */ definePart('ComboboxRoot', (props, ref) => {
    const { api: given, ...own } = props
    const [options, rest] = splitProps<UseComboboxOptions>(own, rootKeys)
    const { children, ...attrs } = rest as { children?: ReactNode }
    const combobox = useGiven('ComboboxRoot', given, useCombobox, options)
    return (
      <ComboboxContext.Provider value={{ combobox }}>
        {renderPart(
          'div',
          attrs,
          { ...combobox.getRootProps() },
          ref,
          <>
            {children}
            <input {...combobox.getHiddenInputProps()} />
          </>,
        )}
      </ComboboxContext.Provider>
    )
  }) as never

export type ComboboxLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const ComboboxLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'ComboboxLabel',
  (props, ref) =>
    renderPart('label', props, { ...useComboboxContext('ComboboxLabel').getLabelProps() }, ref),
)

export type ComboboxControlProps = PartProps<'div'>

/** Around the input and its buttons. The list lines up with it. */
export const ComboboxControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ComboboxControl',
  (props, ref) =>
    renderPart('div', props, { ...useComboboxContext('ComboboxControl').getControlProps() }, ref),
)

export type ComboboxInputProps = PartProps<'input'>

/** The input to type into. It shows the label of the selected item. */
export const ComboboxInput: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'ComboboxInput',
  (props, ref) =>
    renderPart('input', props, { ...useComboboxContext('ComboboxInput').getInputProps() }, ref),
)

export type ComboboxTriggerProps = PartProps<'button'>

/** The button that opens and closes the list. Tab skips it: the arrow keys open the list. */
export const ComboboxTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'ComboboxTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useComboboxContext('ComboboxTrigger').getTriggerProps() },
      ref,
    ),
)

export type ComboboxClearTriggerProps = PartProps<'button'>

/** The button that clears the value. Hidden while nothing is selected. */
export const ComboboxClearTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'ComboboxClearTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useComboboxContext('ComboboxClearTrigger').getClearTriggerProps() },
      ref,
    ),
)

export type ComboboxContentOptions = PopupContentOptions

export type ComboboxContentProps = PartProps<'div', ComboboxContentOptions>

/**
 * The list. On the page only while it is open. Without children it shows the matching items,
 * and the empty part when there are none.
 */
export const ComboboxContent: PartComponent<'div', ComboboxContentOptions> =
  /* @__PURE__ */ definePart<'div', ComboboxContentOptions>('ComboboxContent', (props, ref) => {
    const combobox = useComboboxContext('ComboboxContent')
    return usePopup(
      combobox.open,
      props,
      ref,
      combobox.getPositionerProps,
      combobox.getContentProps,
      () => (
        <>
          <ComboboxItems />
          <ComboboxLoading />
          <ComboboxEmpty />
        </>
      ),
    )
  })

export interface ComboboxItemOptions {
  /** The item from `matches` that this element shows. */
  item: ItemData
}

export type ComboboxItemProps = PartProps<'div', ComboboxItemOptions>

/** One choice. Without children it shows the label of its item. */
export const ComboboxItem: PartComponent<'div', ComboboxItemOptions> = /* @__PURE__ */ definePart<
  'div',
  ComboboxItemOptions
>('ComboboxItem', ({ item, ...props }, ref) => {
  const combobox = useComboboxContext('ComboboxItem')
  const data = item as ItemData
  return (
    <ItemContext.Provider value={data}>
      {renderPart('div', props, { ...combobox.getItemProps(data) }, ref, data.label)}
    </ItemContext.Provider>
  )
})

export type ComboboxItemIndicatorProps = PartProps<'span'>

/** A mark inside the selected item. Hidden in the others. */
export const ComboboxItemIndicator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'ComboboxItemIndicator',
  (props, ref) => {
    const combobox = useComboboxContext('ComboboxItemIndicator')
    const item = useContext(ItemContext)
    if (!item) throw missingRoot('ComboboxItemIndicator', 'ComboboxItem')
    return renderPart('span', props, { ...combobox.getItemIndicatorProps(item) }, ref)
  },
)

export type ComboboxEmptyProps = PartProps<'div'>

/**
 * Shown in the list when no item matches, and none is loading. Without children it shows
 * `emptyLabel`.
 */
export const ComboboxEmpty: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ComboboxEmpty',
  (props, ref) => {
    const combobox = useComboboxContext('ComboboxEmpty')
    if (!combobox.empty) return null
    return renderPart('div', props, { ...combobox.getEmptyProps() }, ref, combobox.emptyLabel)
  },
)

export type ComboboxLoadingProps = PartProps<'div'>

/**
 * Shown in the list while results load: put your spinner in it. Without children it shows
 * `loadingLabel`. Screen readers hear `loadingLabel` from the list itself.
 */
export const ComboboxLoading: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ComboboxLoading',
  (props, ref) => {
    const combobox = useComboboxContext('ComboboxLoading')
    if (!combobox.loading) return null
    return renderPart('div', props, { ...combobox.getLoadingProps() }, ref, combobox.loadingLabel)
  },
)

export type ComboboxProps<Item extends ItemData = ItemData> = ComboboxRootProps<Item> & {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
  /** Content of an item. Default: its label. */
  renderItem?: ((item: Item) => ReactNode) | undefined
  /** Shown in the list while results load, such as your spinner. Default: `loadingLabel`. */
  renderLoading?: (() => ReactNode) | undefined
}

/**
 * A whole combobox in one element. ARIA attributes, `tabIndex`, `autoFocus` and focus handlers
 * go to the input, the rest to the element around it.
 *
 * @example
 * ```tsx
 * <Combobox label="City" items={cities} value={city} onValueChange={setCity} />
 * ```
 */
export function Combobox<Item extends ItemData>({
  label,
  renderItem,
  renderLoading,
  ...root
}: ComboboxProps<Item>): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  return (
    <ComboboxRoot {...(rest as unknown as ComboboxRootProps<Item>)}>
      {isShown(label) && <ComboboxLabel>{label}</ComboboxLabel>}
      <ComboboxControl>
        <ComboboxInput {...focus} />
        <ComboboxTrigger />
      </ComboboxControl>
      <ComboboxContent>
        {(renderItem || renderLoading) && (
          <ComboboxRenderedItems renderItem={renderItem} renderLoading={renderLoading} />
        )}
      </ComboboxContent>
    </ComboboxRoot>
  )
}

/** The matches: all of them, or with `virtual` those in view and space for the rest. */
function ComboboxItems({ render }: { render?: ((item: ItemData) => ReactNode) | undefined }) {
  const combobox = useComboboxContext('ComboboxContent')
  const matches = combobox.matches
  const drawn = useVirtualList(
    combobox.virtual,
    combobox.open,
    combobox.contentId,
    matches.length,
    combobox.highlightedIndex,
  )
  const one = (item: ItemData) => (
    <ComboboxItem key={item.value} item={item}>
      {render?.(item)}
    </ComboboxItem>
  )
  if (!drawn) return <>{matches.map(one)}</>
  return (
    <>
      {drawn.map((entry) =>
        'index' in entry ? (
          one(matches[entry.index] as ItemData)
        ) : (
          <div
            key={`space-${entry.at}`}
            aria-hidden="true"
            data-shapeon="combobox-space"
            style={{ height: entry.space }}
          />
        ),
      )}
    </>
  )
}

/** The matching items, the loading part and the empty part, with the user's content. */
function ComboboxRenderedItems<Item extends ItemData>(props: {
  renderItem: ((item: Item) => ReactNode) | undefined
  renderLoading: (() => ReactNode) | undefined
}): ReactNode {
  return (
    <>
      <ComboboxItems render={props.renderItem as ((item: ItemData) => ReactNode) | undefined} />
      <ComboboxLoading>{props.renderLoading?.()}</ComboboxLoading>
      <ComboboxEmpty />
    </>
  )
}
