/**
 * Choose any number of items from a list that stays open while you pick.
 *
 * @packageDocumentation
 */

import {
  connectMultiSelect,
  createMoreLoader,
  type ItemData,
  type ItemValue,
  inField,
  type MultiSelectApi,
  type MultiSelectOptions,
  type MultiSelectPlacement,
  missingRoot,
  multiSelectMachineProps,
  multiSelectOptionKeys,
  selectCollection,
  selectMachine,
  splitFocusAttrs,
  splitProps,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { itemsOf, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { type PopupContentOptions, type PortalTarget, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'
import { useVirtualList } from './internal/virtual-list'

export type {
  ItemData,
  ItemValue,
  MultiSelectApi,
  MultiSelectOptions,
  MultiSelectPlacement,
  PortalTarget,
}

export interface UseMultiSelectOptions<Item extends ItemData = ItemData>
  extends MultiSelectOptions<Item> {
  /**
   * Called with the new values, in the order of `items`; `details.items` are the whole items,
   * with your extra fields.
   */
  onValueChange?: ((value: Item['value'][], details: { items: Item[] }) => void) | undefined
  /** Called when the list opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * Called for the next page while `hasMore`, when the list is scrolled near its end or its last
   * item is highlighted; once per page. The signal ends when the list goes away.
   */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

/** State and attributes of a multi-select, for your own markup. */
export type UseMultiSelectReturn<Item extends ItemData = ItemData> = MultiSelectApi<
  Item,
  HTMLAttributes<HTMLElement>
>

const none: readonly ItemValue[] = []

/** The multi-select without components: spread the attributes on your own elements. */
export function useMultiSelect<Item extends ItemData>(
  options: UseMultiSelectOptions<Item>,
): UseMultiSelectReturn<Item> {
  const { items, onValueChange, onOpenChange, onLoadMore, ...rest } = options
  rest.open = useControlled(rest.open, false)
  rest.value = useControlled(rest.value, none)
  const field = useContext(FieldContext)?.api.control
  const collection = useMemo(() => selectCollection(items, 'MultiSelect'), [items])
  const service = useMachine(
    selectMachine,
    multiSelectMachineProps<Item>(
      useId(),
      inField(rest, field),
      collection,
      {
        onValueChange: (value, details) => onValueChange?.(value, details),
        onOpenChange: (open) => onOpenChange?.(open),
      },
      field,
    ),
  )
  // The pages of a long list.
  const [more] = useState(createMoreLoader)
  more.onLoadMore = onLoadMore
  useEffect(() => () => more.dispose(), [more])
  const api = connectMultiSelect<Item, HTMLAttributes<HTMLElement>>(
    service,
    normalizeProps,
    field,
    rest,
    more,
    useTexts().select,
  )
  // After each render: a short list, or one scrolled to its end, asks for the next page.
  useEffect(() => api.checkMore())
  return madeIn(api, field, options)
}

interface MultiSelectContextValue {
  select: UseMultiSelectReturn
  items: readonly ItemData[]
}

const MultiSelectContext = /* @__PURE__ */ createContext<MultiSelectContextValue | null>(null)

function useMultiSelectContext(part: string): MultiSelectContextValue {
  const context = useContext(MultiSelectContext)
  if (!context) throw missingRoot(part, 'MultiSelectRoot')
  return context
}

const ItemContext = /* @__PURE__ */ createContext<ItemData | null>(null)

export type MultiSelectRootProps<Item extends ItemData = ItemData> = OptionsOrApi<
  UseMultiSelectOptions<Item>,
  UseMultiSelectReturn<Item>
> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseMultiSelectOptions | 'api'>

const rootKeys: Record<keyof UseMultiSelectOptions, true> = {
  ...multiSelectOptionKeys,
  onValueChange: true,
  onOpenChange: true,
  onLoadMore: true,
}

/** Holds the state. Renders a `<div>` around the label and the trigger. */
export const MultiSelectRoot: <Item extends ItemData>(
  props: MultiSelectRootProps<Item>,
) => ReactNode = /* @__PURE__ */ definePart('MultiSelectRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseMultiSelectOptions>(own, rootKeys)
  const { children, ...attrs } = rest as { children?: ReactNode }
  const select = useGiven('MultiSelectRoot', given, useMultiSelect, options)
  return (
    <MultiSelectContext.Provider value={{ select, items: itemsOf<ItemData>(select) ?? [] }}>
      {renderPart(
        'div',
        attrs,
        { ...select.getRootProps() },
        ref,
        <>
          {children}
          <select {...select.getHiddenSelectProps()}>
            {select.hiddenOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span {...select.getStatusProps()}>{select.statusText}</span>
        </>,
      )}
    </MultiSelectContext.Provider>
  )
}) as never

export type MultiSelectLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const MultiSelectLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'MultiSelectLabel',
  (props, ref) =>
    renderPart(
      'label',
      props,
      { ...useMultiSelectContext('MultiSelectLabel').select.getLabelProps() },
      ref,
    ),
)

export type MultiSelectTriggerProps = PartProps<'button'>

/** The button that shows the selected labels and opens the list. */
export const MultiSelectTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'MultiSelectTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useMultiSelectContext('MultiSelectTrigger').select.getTriggerProps() },
      ref,
      <MultiSelectValue />,
    ),
)

export interface MultiSelectValueOptions {
  /** Shown while nothing is selected. */
  placeholder?: ReactNode
}

export type MultiSelectValueProps = PartProps<'span', MultiSelectValueOptions>

/** The labels of the selected items, joined with commas, or the placeholder. */
export const MultiSelectValue: PartComponent<'span', MultiSelectValueOptions> =
  /* @__PURE__ */ definePart<'span', MultiSelectValueOptions>(
    'MultiSelectValue',
    ({ placeholder, ...props }, ref) => {
      const { select } = useMultiSelectContext('MultiSelectValue')
      const text = select.items.map((item) => item.label).join(', ')
      return renderPart(
        'span',
        props,
        { ...select.getValueProps() },
        ref,
        text || (placeholder as ReactNode),
      )
    },
  )

export type MultiSelectContentOptions = PopupContentOptions

export type MultiSelectContentProps = PartProps<'div', MultiSelectContentOptions>

/** The list. On the page only while it is open. Without children it shows every item. */
export const MultiSelectContent: PartComponent<'div', MultiSelectContentOptions> =
  /* @__PURE__ */ definePart<'div', MultiSelectContentOptions>(
    'MultiSelectContent',
    (props, ref) => {
      const { select, items } = useMultiSelectContext('MultiSelectContent')
      return usePopup(
        select.open,
        props,
        ref,
        select.getPositionerProps,
        select.getContentProps,
        () => (
          <>
            <MultiSelectItems />
            <MultiSelectLoading />
          </>
        ),
      )
    },
  )

/** The items of the list: all of them, or with `virtual` those in view and space for the rest. */
function MultiSelectItems({ render }: { render?: ((item: ItemData) => ReactNode) | undefined }) {
  const { select, items } = useMultiSelectContext('MultiSelectContent')
  const drawn = useVirtualList(
    select.virtual,
    select.open,
    select.contentId,
    items.length,
    select.highlightedIndex,
  )
  const one = (item: ItemData) => (
    <MultiSelectItem key={item.value} item={item}>
      {render?.(item)}
    </MultiSelectItem>
  )
  if (!drawn) return <>{items.map(one)}</>
  return (
    <>
      {drawn.map((entry) =>
        'index' in entry ? (
          one(items[entry.index] as ItemData)
        ) : (
          <div
            key={`space-${entry.at}`}
            aria-hidden="true"
            data-shapeon="multi-select-space"
            style={{ height: entry.space }}
          />
        ),
      )}
    </>
  )
}

export interface MultiSelectItemOptions {
  /** The item from `items` that this element shows. */
  item: ItemData
}

export type MultiSelectItemProps = PartProps<'div', MultiSelectItemOptions>

/** One choice. Without children it shows the label of its item. */
export const MultiSelectItem: PartComponent<'div', MultiSelectItemOptions> =
  /* @__PURE__ */ definePart<'div', MultiSelectItemOptions>(
    'MultiSelectItem',
    ({ item, ...props }, ref) => {
      const { select } = useMultiSelectContext('MultiSelectItem')
      const data = item as ItemData
      return (
        <ItemContext.Provider value={data}>
          {renderPart('div', props, { ...select.getItemProps(data) }, ref, data.label)}
        </ItemContext.Provider>
      )
    },
  )

export type MultiSelectItemIndicatorProps = PartProps<'span'>

/** A mark inside each selected item. Hidden in the others. */
export const MultiSelectItemIndicator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'MultiSelectItemIndicator',
  (props, ref) => {
    const { select } = useMultiSelectContext('MultiSelectItemIndicator')
    const item = useContext(ItemContext)
    if (!item) throw missingRoot('MultiSelectItemIndicator', 'MultiSelectItem')
    return renderPart('span', props, { ...select.getItemIndicatorProps(item) }, ref)
  },
)

export type MultiSelectLoadingProps = PartProps<'div'>

/**
 * Shown in the list while more items load: put your spinner in it. Without children it shows
 * `loadingLabel`. Screen readers hear `loadingLabel` from the select's own status instead.
 */
export const MultiSelectLoading: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'MultiSelectLoading',
  (props, ref) => {
    const { select } = useMultiSelectContext('MultiSelectLoading')
    if (!select.loading) return null
    return renderPart('div', props, { ...select.getLoadingProps() }, ref, select.loadingLabel)
  },
)

export type MultiSelectProps<Item extends ItemData = ItemData> = MultiSelectRootProps<Item> & {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
  /** Shown while nothing is selected. */
  placeholder?: ReactNode
  /** Content of an item. Default: its label. */
  renderItem?: ((item: Item) => ReactNode) | undefined
  /** Shown in the list while more items load, such as your spinner. Default: `loadingLabel`. */
  renderLoading?: (() => ReactNode) | undefined
}

/**
 * A whole multi-select in one element. ARIA attributes, `tabIndex`, `autoFocus` and focus
 * handlers go to the trigger, the rest to the element around it.
 *
 * @example
 * ```tsx
 * <MultiSelect label="Days" items={days} value={picked} onValueChange={setPicked} />
 * ```
 */
export function MultiSelect<Item extends ItemData>({
  label,
  placeholder,
  renderItem,
  renderLoading,
  ...root
}: MultiSelectProps<Item>): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  return (
    <MultiSelectRoot {...(rest as unknown as MultiSelectRootProps<Item>)}>
      {isShown(label) && <MultiSelectLabel>{label}</MultiSelectLabel>}
      <MultiSelectTrigger {...focus}>
        <MultiSelectValue placeholder={placeholder} />
      </MultiSelectTrigger>
      <MultiSelectContent>
        {(renderItem || renderLoading) && (
          <>
            <MultiSelectItems render={renderItem as ((item: ItemData) => ReactNode) | undefined} />
            <MultiSelectLoading>{renderLoading?.()}</MultiSelectLoading>
          </>
        )}
      </MultiSelectContent>
    </MultiSelectRoot>
  )
}
