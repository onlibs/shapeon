/**
 * Choose one item from a list, with the keyboard behaviour of a native `<select>`.
 *
 * @packageDocumentation
 */

import {
  connectSelect,
  createMoreLoader,
  type ItemData,
  type ItemValue,
  inField,
  missingRoot,
  type SelectApi,
  type SelectOptions,
  type SelectPlacement,
  selectCollection,
  selectMachine,
  selectMachineProps,
  selectOptionKeys,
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
import { type GivenApi, itemsOf, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { type PopupContentOptions, type PortalTarget, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'
import { useVirtualList } from './internal/virtual-list'

export type { ItemData, ItemValue, PortalTarget, SelectApi, SelectOptions, SelectPlacement }

export interface UseSelectOptions<Item extends ItemData = ItemData> extends SelectOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the selection was cleared, for example by a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  /** Called when the list opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * Called for the next page while `hasMore`, when the list is scrolled near its end or its last
   * item is highlighted; once per page. The signal ends when the list goes away.
   */
  onLoadMore?: ((details: { signal: AbortSignal }) => void) | undefined
}

/** State and attributes of a select, for your own markup. */
export type UseSelectReturn<Item extends ItemData = ItemData> = SelectApi<
  Item,
  HTMLAttributes<HTMLElement>
>

/** The select without components: spread the attributes on your own elements. */
export function useSelect<Item extends ItemData>(
  options: UseSelectOptions<Item>,
): UseSelectReturn<Item> {
  const { items, onValueChange, onOpenChange, onLoadMore, ...rest } = options
  rest.open = useControlled(rest.open, false)
  rest.value = useControlled(rest.value, null)
  const field = useContext(FieldContext)?.api.control
  const texts = useTexts().select
  const collection = useMemo(() => selectCollection(items), [items])
  const service = useMachine(
    selectMachine,
    selectMachineProps<Item>(
      useId(),
      inField(rest, field),
      collection,
      {
        onValueChange: (value, details) => onValueChange?.(value, details),
        onOpenChange: (open) => onOpenChange?.(open),
      },
      field,
      texts,
    ),
  )
  // The pages of a long list.
  const [more] = useState(createMoreLoader)
  more.onLoadMore = onLoadMore
  useEffect(() => () => more.dispose(), [more])
  const api = connectSelect<Item, HTMLAttributes<HTMLElement>>(
    service,
    normalizeProps,
    field,
    rest,
    more,
    texts,
  )
  // After each render: a short list, or one scrolled to its end, asks for the next page.
  useEffect(() => api.checkMore())
  return madeIn(api, field, options)
}

interface SelectContextValue {
  select: UseSelectReturn
  items: readonly ItemData[]
}

const SelectContext = /* @__PURE__ */ createContext<SelectContextValue | null>(null)

function useSelectContext(part: string): SelectContextValue {
  const context = useContext(SelectContext)
  if (!context) throw missingRoot(part, 'SelectRoot')
  return context
}

const ItemContext = /* @__PURE__ */ createContext<ItemData | null>(null)

export type SelectRootProps<Item extends ItemData = ItemData> = OptionsOrApi<
  UseSelectOptions<Item>,
  UseSelectReturn<Item>
> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseSelectOptions | 'api'>

const rootKeys: Record<keyof UseSelectOptions, true> = {
  ...selectOptionKeys,
  onValueChange: true,
  onOpenChange: true,
  onLoadMore: true,
}

/** Holds the state. Renders a `<div>` around the label and the trigger. */
export const SelectRoot: <Item extends ItemData>(props: SelectRootProps<Item>) => ReactNode =
  /* @__PURE__ */ definePart('SelectRoot', (props, ref) => {
    const { api: given, ...own } = props
    const [options, rest] = splitProps<UseSelectOptions>(own, rootKeys)
    const { children, ...attrs } = rest as { children?: ReactNode }
    const select = useGiven('SelectRoot', given, useSelect, options)
    return (
      <SelectContext.Provider value={{ select, items: itemsOf<ItemData>(select) ?? [] }}>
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
      </SelectContext.Provider>
    )
  }) as never

export type SelectLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const SelectLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'SelectLabel',
  (props, ref) =>
    renderPart('label', props, { ...useSelectContext('SelectLabel').select.getLabelProps() }, ref),
)

export type SelectTriggerProps = PartProps<'button'>

/** The button that shows the value and opens the list. */
export const SelectTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'SelectTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useSelectContext('SelectTrigger').select.getTriggerProps() },
      ref,
      <SelectValue />,
    ),
)

export type SelectControlProps = PartProps<'div'>

/** Holds `SelectTrigger` and `SelectClearTrigger`, so the button can sit over the trigger's end. */
export const SelectControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'SelectControl',
  (props, ref) =>
    renderPart(
      'div',
      props,
      { ...useSelectContext('SelectControl').select.getControlProps() },
      ref,
    ),
)

export type SelectClearTriggerProps = PartProps<'button'>

/**
 * The button that empties the choice and gives the focus back to the trigger. Hidden while
 * nothing is selected, and in a disabled or read-only select. Put it next to the trigger, in
 * `SelectControl`: a button cannot be inside another.
 */
export const SelectClearTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'SelectClearTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useSelectContext('SelectClearTrigger').select.getClearTriggerProps() },
      ref,
    ),
)

export interface SelectValueOptions {
  /** Shown while nothing is selected. */
  placeholder?: ReactNode
}

export type SelectValueProps = PartProps<'span', SelectValueOptions>

/** The label of the selected item, or the placeholder. */
export const SelectValue: PartComponent<'span', SelectValueOptions> = /* @__PURE__ */ definePart<
  'span',
  SelectValueOptions
>('SelectValue', ({ placeholder, ...props }, ref) => {
  const { select } = useSelectContext('SelectValue')
  return renderPart(
    'span',
    props,
    { ...select.getValueProps() },
    ref,
    select.item?.label ?? (placeholder as ReactNode),
  )
})

export type SelectContentOptions = PopupContentOptions

export type SelectContentProps = PartProps<'div', SelectContentOptions>

/** The list. On the page only while it is open. Without children it shows every item. */
export const SelectContent: PartComponent<'div', SelectContentOptions> = /* @__PURE__ */ definePart<
  'div',
  SelectContentOptions
>('SelectContent', (props, ref) => {
  const { select, items } = useSelectContext('SelectContent')
  return usePopup(
    select.open,
    props,
    ref,
    select.getPositionerProps,
    select.getContentProps,
    () => (
      <>
        <SelectItems />
        <SelectLoading />
      </>
    ),
  )
})

/** The items of the list: all of them, or with `virtual` those in view and space for the rest. */
function SelectItems({ render }: { render?: ((item: ItemData) => ReactNode) | undefined }) {
  const { select, items } = useSelectContext('SelectContent')
  const drawn = useVirtualList(
    select.virtual,
    select.open,
    select.contentId,
    items.length,
    select.highlightedIndex,
  )
  const one = (item: ItemData) => (
    <SelectItem key={item.value} item={item}>
      {render?.(item)}
    </SelectItem>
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
            data-shapeon="select-space"
            style={{ height: entry.space }}
          />
        ),
      )}
    </>
  )
}

export interface SelectItemOptions {
  /** The item from `items` that this element shows. */
  item: ItemData
}

export type SelectItemProps = PartProps<'div', SelectItemOptions>

/** One choice. Without children it shows the label of its item. */
export const SelectItem: PartComponent<'div', SelectItemOptions> = /* @__PURE__ */ definePart<
  'div',
  SelectItemOptions
>('SelectItem', ({ item, ...props }, ref) => {
  const { select } = useSelectContext('SelectItem')
  const data = item as ItemData
  return (
    <ItemContext.Provider value={data}>
      {renderPart('div', props, { ...select.getItemProps(data) }, ref, data.label)}
    </ItemContext.Provider>
  )
})

export type SelectItemIndicatorProps = PartProps<'span'>

/** A mark inside the selected item. Hidden in the others. */
export const SelectItemIndicator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'SelectItemIndicator',
  (props, ref) => {
    const { select } = useSelectContext('SelectItemIndicator')
    const item = useContext(ItemContext)
    if (!item) throw missingRoot('SelectItemIndicator', 'SelectItem')
    return renderPart('span', props, { ...select.getItemIndicatorProps(item) }, ref)
  },
)

export type SelectLoadingProps = PartProps<'div'>

/**
 * Shown in the list while more items load: put your spinner in it. Without children it shows
 * `loadingLabel`. Screen readers hear `loadingLabel` from the select's own status instead.
 */
export const SelectLoading: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'SelectLoading',
  (props, ref) => {
    const { select } = useSelectContext('SelectLoading')
    if (!select.loading) return null
    return renderPart('div', props, { ...select.getLoadingProps() }, ref, select.loadingLabel)
  },
)

export type SelectProps<Item extends ItemData = ItemData> = SelectRootProps<Item> & {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
  /** Shown while nothing is selected. */
  placeholder?: ReactNode
  /** Shows a button that empties the choice, while something is selected. Its name is `clearLabel`. */
  clearable?: boolean | undefined
  /** Content of an item. Default: its label. */
  renderItem?: ((item: Item) => ReactNode) | undefined
  /** Shown in the list while more items load, such as your spinner. Default: `loadingLabel`. */
  renderLoading?: (() => ReactNode) | undefined
}

/**
 * A whole select in one element. ARIA attributes, `tabIndex`, `autoFocus` and focus handlers
 * go to the trigger, the rest to the element around it.
 *
 * @example
 * ```tsx
 * <Select label="City" items={cities} value={city} onValueChange={setCity} />
 * ```
 */
export function Select<Item extends ItemData>({
  label,
  placeholder,
  clearable,
  renderItem,
  renderLoading,
  ...root
}: SelectProps<Item>): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  const trigger = (
    <SelectTrigger {...focus}>
      <SelectValue placeholder={placeholder} />
    </SelectTrigger>
  )
  return (
    <SelectRoot {...(rest as unknown as SelectRootProps<Item>)}>
      {isShown(label) && <SelectLabel>{label}</SelectLabel>}
      {clearable ? (
        <SelectControl>
          {trigger}
          <SelectClearTrigger />
        </SelectControl>
      ) : (
        trigger
      )}
      <SelectContent>
        {(renderItem || renderLoading) && (
          <>
            <SelectItems render={renderItem as ((item: ItemData) => ReactNode) | undefined} />
            <SelectLoading>{renderLoading?.()}</SelectLoading>
          </>
        )}
      </SelectContent>
    </SelectRoot>
  )
}
