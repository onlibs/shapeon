/**
 * Choose one item when all of them are in view.
 *
 * @packageDocumentation
 */

import {
  connectRadioGroup,
  type ItemData,
  type ItemValue,
  inField,
  keepOutOfForms,
  missingRoot,
  type RadioGroupApi,
  type RadioGroupOptions,
  radioGroupMachine,
  radioGroupMachineProps,
  radioGroupName,
  radioGroupOptionKeys,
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
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { itemsOf, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { hiddenInput, isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { ItemData, ItemValue, RadioGroupApi, RadioGroupOptions }

export interface UseRadioGroupOptions<Item extends ItemData = ItemData>
  extends RadioGroupOptions<Item> {
  /**
   * Called with the new value; `details.item` is the whole item, with your extra fields.
   * Both are `null` when the selection was cleared, for example by a form reset.
   */
  onValueChange?:
    | ((value: Item['value'] | null, details: { item: Item | null }) => void)
    | undefined
}

/** State and attributes of a radio group, for your own markup. */
export type UseRadioGroupReturn<Item extends ItemData = ItemData> = RadioGroupApi<
  Item,
  HTMLAttributes<HTMLElement>
>

/** The radio group without components: spread the attributes on your own elements. */
export function useRadioGroup<Item extends ItemData>(
  options: UseRadioGroupOptions<Item>,
): UseRadioGroupReturn<Item> {
  const { onValueChange, ...rest } = options
  rest.value = useControlled(rest.value, null)
  const id = useId()
  const field = useContext(FieldContext)?.api.control
  const service = useMachine(
    radioGroupMachine,
    radioGroupMachineProps<Item>(
      id,
      inField(rest, field),
      (value, details) => onValueChange?.(value, details),
      field,
    ),
  )
  const named = Boolean(options.name)
  useEffect(() => (named ? undefined : keepOutOfForms(radioGroupName(id))), [named, id])
  return madeIn(
    connectRadioGroup<Item, HTMLAttributes<HTMLElement>>(
      service,
      options.items,
      normalizeProps,
      field,
    ),
    field,
    options,
  )
}

const RadioGroupContext = /* @__PURE__ */ createContext<UseRadioGroupReturn | null>(null)

function useRadioGroupContext(part: string): UseRadioGroupReturn {
  const context = useContext(RadioGroupContext)
  if (!context) throw missingRoot(part, 'RadioGroupRoot')
  return context
}

const ItemContext = /* @__PURE__ */ createContext<ItemData | null>(null)

function useItem(part: string): ItemData {
  const item = useContext(ItemContext)
  if (!item) throw missingRoot(part, 'RadioGroupItem')
  return item
}

export type RadioGroupRootProps<Item extends ItemData = ItemData> = OptionsOrApi<
  UseRadioGroupOptions<Item>,
  UseRadioGroupReturn<Item>
> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseRadioGroupOptions | 'api'>

const rootKeys: Record<keyof UseRadioGroupOptions, true> = {
  ...radioGroupOptionKeys,
  onValueChange: true,
}

/** Holds the state. Renders a `<div>`; without children it shows every item. */
export const RadioGroupRoot: <Item extends ItemData>(
  props: RadioGroupRootProps<Item>,
) => ReactNode = /* @__PURE__ */ definePart('RadioGroupRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseRadioGroupOptions>(own, rootKeys)
  const group = useGiven('RadioGroupRoot', given, useRadioGroup, options)
  const { autoFocus, ...attrs } = rest
  // Only at first, as in React itself. The group is no element that can have focus.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above.
  useEffect(() => {
    if (autoFocus) group.focus()
  }, [])
  return (
    <RadioGroupContext.Provider value={group}>
      {renderPart(
        'div',
        attrs,
        { ...group.getRootProps() },
        ref,
        (itemsOf<ItemData>(group) ?? []).map((item) => (
          <RadioGroupItem key={item.value} item={item} />
        )),
      )}
    </RadioGroupContext.Provider>
  )
}) as never

export type RadioGroupLabelProps = PartProps<'div'>

/** The name of the group. Inside a `Field`, use the label of the field instead. */
export const RadioGroupLabel: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'RadioGroupLabel',
  (props, ref) =>
    renderPart('div', props, { ...useRadioGroupContext('RadioGroupLabel').getLabelProps() }, ref),
)

export interface RadioGroupItemOptions {
  /** The item from `items` that this element shows. */
  item: ItemData
}

export type RadioGroupItemProps = PartProps<'label', RadioGroupItemOptions>

/** One choice. Without children it shows the circle and the label of its item. */
export const RadioGroupItem: PartComponent<'label', RadioGroupItemOptions> =
  /* @__PURE__ */ definePart<'label', RadioGroupItemOptions>(
    'RadioGroupItem',
    ({ item, children, ...props }, ref) => {
      const group = useRadioGroupContext('RadioGroupItem')
      const data = item as ItemData
      return (
        <ItemContext.Provider value={data}>
          {renderPart(
            'label',
            props,
            { ...group.getItemProps(data) },
            ref,
            <>
              {children ?? (
                <>
                  <RadioGroupItemControl />
                  <RadioGroupItemLabel />
                </>
              )}
              {hiddenInput({}, group.getItemInputProps(data))}
            </>,
          )}
        </ItemContext.Provider>
      )
    },
  )

export type RadioGroupItemControlProps = PartProps<'span'>

/** The circle. Draw it with `data-state`: `checked` or `unchecked`. */
export const RadioGroupItemControl: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'RadioGroupItemControl',
  (props, ref) => {
    const group = useRadioGroupContext('RadioGroupItemControl')
    const item = useItem('RadioGroupItemControl')
    return renderPart('span', props, { ...group.getItemControlProps(item) }, ref)
  },
)

export type RadioGroupItemLabelProps = PartProps<'span'>

/** The text of the item. Without children it is the label of the item. */
export const RadioGroupItemLabel: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'RadioGroupItemLabel',
  (props, ref) => {
    const group = useRadioGroupContext('RadioGroupItemLabel')
    const item = useItem('RadioGroupItemLabel')
    return renderPart('span', props, { ...group.getItemLabelProps(item) }, ref, item.label)
  },
)

export type RadioGroupProps<Item extends ItemData = ItemData> = RadioGroupRootProps<Item> & {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
  /** Content of the label of an item. Default: its text. */
  renderItem?: ((item: Item) => ReactNode) | undefined
}

/**
 * A whole radio group in one element.
 *
 * @example
 * ```tsx
 * <RadioGroup label="Plan" items={plans} value={plan} onValueChange={setPlan} />
 * ```
 */
export function RadioGroup<Item extends ItemData>({
  label,
  renderItem,
  ...root
}: RadioGroupProps<Item>): ReactNode {
  return (
    <RadioGroupRoot {...(root as RadioGroupRootProps<Item>)}>
      {isShown(label) && <RadioGroupLabel>{label}</RadioGroupLabel>}
      {(itemsOf<Item>(root.api) ?? root.items ?? []).map((item) => (
        <RadioGroupItem key={item.value} item={item}>
          <RadioGroupItemControl />
          <RadioGroupItemLabel>{renderItem?.(item)}</RadioGroupItemLabel>
        </RadioGroupItem>
      ))}
    </RadioGroupRoot>
  )
}
