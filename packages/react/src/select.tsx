/**
 * Choose one item from a list, with the keyboard behaviour of a native `<select>`.
 *
 * @packageDocumentation
 */

import {
  connectSelect,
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
  useId,
  useMemo,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { Portal, type PortalTarget, useMergedRef, usePresence } from './internal/popup'

export type { ItemData, ItemValue, PortalTarget, SelectApi, SelectOptions, SelectPlacement }

export interface UseSelectOptions<Item extends ItemData = ItemData> extends SelectOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the selection was cleared, for example by a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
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
  const { items, onValueChange, onOpenChange, ...rest } = options
  rest.open = useControlled(rest.open, false)
  rest.value = useControlled(rest.value, null)
  const field = useContext(FieldContext)?.api.control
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
    ),
  )
  return connectSelect<Item, HTMLAttributes<HTMLElement>>(service, normalizeProps, field)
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

export type SelectRootProps<Item extends ItemData = ItemData> = UseSelectOptions<Item> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseSelectOptions>

const rootKeys: Record<keyof UseSelectOptions, true> = {
  ...selectOptionKeys,
  onValueChange: true,
  onOpenChange: true,
}

/** Holds the state. Renders a `<div>` around the label and the trigger. */
export const SelectRoot: <Item extends ItemData>(props: SelectRootProps<Item>) => ReactNode =
  /* @__PURE__ */ definePart('SelectRoot', (props, ref) => {
    const [options, rest] = splitProps<UseSelectOptions>(props, rootKeys)
    const { children, ...attrs } = rest as { children?: ReactNode }
    const select = useSelect(options)
    return (
      <SelectContext.Provider value={{ select, items: options.items }}>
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

export interface SelectContentOptions {
  /** Default true: rendered at the end of `<body>`, so no container cuts it off. */
  portal?: PortalTarget | undefined
  /** Attributes of the element around the list, which is placed next to the trigger. */
  positionerProps?: HTMLAttributes<HTMLDivElement> | undefined
}

export type SelectContentProps = PartProps<'div', SelectContentOptions>

/** The list. On the page only while it is open. Without children it shows every item. */
export const SelectContent: PartComponent<'div', SelectContentOptions> = /* @__PURE__ */ definePart<
  'div',
  SelectContentOptions
>('SelectContent', ({ portal, positionerProps, ...props }, ref) => {
  const { select, items } = useSelectContext('SelectContent')
  const presence = usePresence(select.open)
  const merged = useMergedRef(ref, presence.ref)
  if (!presence.present) return null
  return (
    <Portal target={(portal as PortalTarget | undefined) ?? true}>
      {renderPart(
        'div',
        (positionerProps as Record<string, unknown> | undefined) ?? {},
        { ...select.getPositionerProps() },
        null,
        renderPart(
          'div',
          props,
          { ...select.getContentProps(), hidden: false },
          merged,
          items.map((item) => <SelectItem key={item.value} item={item} />),
        ),
      )}
    </Portal>
  )
})

export interface SelectItemOptions {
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

export type SelectProps<Item extends ItemData = ItemData> = SelectRootProps<Item> & {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
  placeholder?: ReactNode
  /** Content of an item. Default: its label. */
  renderItem?: ((item: Item) => ReactNode) | undefined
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
  renderItem,
  ...root
}: SelectProps<Item>): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  return (
    <SelectRoot {...(rest as unknown as SelectRootProps<Item>)}>
      {isShown(label) && <SelectLabel>{label}</SelectLabel>}
      <SelectTrigger {...focus}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {renderItem &&
          root.items.map((item) => (
            <SelectItem key={item.value} item={item}>
              {renderItem(item)}
            </SelectItem>
          ))}
      </SelectContent>
    </SelectRoot>
  )
}
