/**
 * Tick any number of items, under one name.
 *
 * @packageDocumentation
 */

import {
  type CheckboxGroupApi,
  type CheckboxGroupOptions,
  checkboxGroupOptionKeys,
  connectCheckboxGroup,
  type GroupReset,
  type ItemData,
  type ItemValue,
  inField,
  keepUserName,
  missingRoot,
  splitProps,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Checkbox } from './checkbox'
import { CheckboxGroupContext } from './internal/checkbox-group-context'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, itemsOf, madeIn, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { CheckboxGroupApi, CheckboxGroupOptions, ItemData, ItemValue }

export interface UseCheckboxGroupOptions<Item extends ItemData = ItemData>
  extends CheckboxGroupOptions<Item> {
  /** Called with the ticked values; `details.items` are the ticked items, with your extra fields. */
  onValueChange?: ((value: Item['value'][], details: { items: Item[] }) => void) | undefined
}

/** State and attributes of a checkbox group, for your own markup. */
export type UseCheckboxGroupReturn<Item extends ItemData = ItemData> = CheckboxGroupApi<
  Item,
  HTMLAttributes<HTMLElement>
>

/**
 * The checkbox group without components. Spread the attributes on your own elements, and give
 * `state` to `inGroup()` of each checkbox, or put `Checkbox` components into `CheckboxGroupRoot`.
 */
export function useCheckboxGroup<Item extends ItemData>(
  options: UseCheckboxGroupOptions<Item>,
): UseCheckboxGroupReturn<Item> {
  const { onValueChange, ...rest } = options
  const controlled = useControlled(rest.value, [])
  const [own, setOwn] = useState(rest.defaultValue)
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  const resetting = useRef(false)
  const field = useContext(FieldContext)?.api.control
  const api = connectCheckboxGroup<Item, HTMLAttributes<HTMLElement>>(
    useId(),
    inField(rest, field),
    controlled ?? own,
    (value) => {
      setOwn(value)
      onValueChange?.(value, {
        items: (rest.items ?? []).filter((item) =>
          value.some((one) => String(one) === String(item.value)),
        ),
      })
    },
    normalizeProps,
    field,
    resetting,
  )
  const group: GroupReset = {
    rootId: String(api.getRootProps().id),
    form: api.state.form,
    onReset: () => api.setValue([...(rest.defaultValue ?? first ?? [])]),
  }
  const live = useRef(group)
  useEffect(() => {
    live.current = group
  })
  useEffect(() => trackGroupReset(() => live.current, resetting), [])
  return madeIn(api, field, options)
}

function useCheckboxGroupContext(part: string): UseCheckboxGroupReturn {
  const context = useContext(CheckboxGroupContext)
  if (!context) throw missingRoot(part, 'CheckboxGroupRoot')
  return context
}

export type CheckboxGroupRootProps<Item extends ItemData = ItemData> =
  UseCheckboxGroupOptions<Item> &
    GivenApi<UseCheckboxGroupReturn<Item>> &
    Omit<ComponentPropsWithRef<'div'>, keyof UseCheckboxGroupOptions | 'api'>

const rootKeys: Record<keyof UseCheckboxGroupOptions, true> = {
  ...checkboxGroupOptionKeys,
  onValueChange: true,
}

/**
 * Holds the state. Renders a `<div>`; without children it shows a `Checkbox` for every item.
 * A `Checkbox` with a `value` inside it belongs to the group.
 */
export const CheckboxGroupRoot: <Item extends ItemData>(
  props: CheckboxGroupRootProps<Item>,
) => ReactNode = /* @__PURE__ */ definePart('CheckboxGroupRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseCheckboxGroupOptions>(own, rootKeys)
  const group = useGiven('CheckboxGroupRoot', given, useCheckboxGroup, options)
  return (
    <CheckboxGroupContext.Provider value={group}>
      {renderPart(
        'div',
        rest,
        keepUserName(rest, { ...group.getRootProps() }),
        ref,
        itemsOf<ItemData>(group)?.map((item) => <CheckboxGroupItem key={item.value} item={item} />),
      )}
    </CheckboxGroupContext.Provider>
  )
}) as never

export type CheckboxGroupLabelProps = PartProps<'div'>

/** The name of the group. Inside a `Field`, use the label of the field instead. */
export const CheckboxGroupLabel: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CheckboxGroupLabel',
  (props, ref) =>
    renderPart(
      'div',
      props,
      { ...useCheckboxGroupContext('CheckboxGroupLabel').getLabelProps() },
      ref,
    ),
)

/** A `Checkbox` for one item, with its label. */
function CheckboxGroupItem({ item, children }: { item: ItemData; children?: ReactNode }) {
  return (
    // Not `disabled={false}`: it would win over a disabled group.
    <Checkbox value={item.value} disabled={item.disabled || undefined}>
      {children ?? item.label}
    </Checkbox>
  )
}

export type CheckboxGroupProps<Item extends ItemData = ItemData> = CheckboxGroupRootProps<Item> &
  // The items, or the api of a hook that has them.
  ({ items: readonly Item[] } | { api: UseCheckboxGroupReturn<Item> }) & {
    /** Leave it out inside a `Field`, which has its own. */
    label?: ReactNode
    /** Content of the label of an item. Default: its text. */
    renderItem?: ((item: Item) => ReactNode) | undefined
  }

/**
 * A whole checkbox group in one element.
 *
 * @example
 * ```tsx
 * <CheckboxGroup label="Days" items={days} value={picked} onValueChange={setPicked} name="days" />
 * ```
 */
export function CheckboxGroup<Item extends ItemData>({
  label,
  renderItem,
  ...root
}: CheckboxGroupProps<Item>): ReactNode {
  return (
    <CheckboxGroupRoot {...(root as CheckboxGroupRootProps<Item>)}>
      {isShown(label) && <CheckboxGroupLabel>{label}</CheckboxGroupLabel>}
      {(itemsOf<Item>(root.api) ?? root.items ?? []).map((item) => (
        <CheckboxGroupItem key={item.value} item={item}>
          {renderItem?.(item)}
        </CheckboxGroupItem>
      ))}
    </CheckboxGroupRoot>
  )
}
