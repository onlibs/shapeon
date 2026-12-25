/**
 * Buttons that stay pressed: one of them, or several with `multiple`.
 *
 * @packageDocumentation
 */

import {
  connectToggleGroup,
  type ItemData,
  type ItemValue,
  missingRoot,
  splitProps,
  type ToggleGroupApi,
  type ToggleGroupChange,
  type ToggleGroupItemState,
  type ToggleGroupOptions,
  type ToggleGroupValue,
  toggleGroupMachine,
  toggleGroupMachineProps,
  toggleGroupOptionKeys,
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
import { itemsOf, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type {
  ItemData,
  ItemValue,
  ToggleGroupApi,
  ToggleGroupChange,
  ToggleGroupItemState,
  ToggleGroupOptions,
  ToggleGroupValue,
}

export interface UseToggleGroupOptions<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> extends ToggleGroupOptions<Item, Multiple> {
  /**
   * Called with the new value: a list with `multiple`, else one value or `null` when none is
   * pressed. `details` has the whole items, with your extra fields.
   */
  onValueChange?:
    | ((
        value: ToggleGroupValue<Item, Multiple>,
        details: ToggleGroupChange<Item, Multiple>,
      ) => void)
    | undefined
}

/** State and attributes of a toggle group, for your own markup. */
export type UseToggleGroupReturn<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = ToggleGroupApi<Item, Multiple, HTMLAttributes<HTMLElement>>

/** The toggle group without components: spread the attributes on your own elements. */
export function useToggleGroup<Item extends ItemData, Multiple extends boolean = false>(
  options: UseToggleGroupOptions<Item, Multiple>,
): UseToggleGroupReturn<Item, Multiple> {
  const { onValueChange, ...rest } = options
  rest.value = useControlled(
    rest.value,
    (rest.multiple ? [] : null) as ToggleGroupValue<Item, Multiple>,
  )
  const service = useMachine(
    toggleGroupMachine,
    toggleGroupMachineProps<Item, Multiple>(useId(), rest, (value, details) =>
      onValueChange?.(value, details),
    ),
  )
  return madeIn(
    connectToggleGroup<Item, Multiple, HTMLAttributes<HTMLElement>>(service, rest, normalizeProps),
    undefined,
    options,
  )
}

const ToggleGroupContext = /* @__PURE__ */ createContext<UseToggleGroupReturn<
  ItemData,
  boolean
> | null>(null)

function useToggleGroupContext(part: string): UseToggleGroupReturn<ItemData, boolean> {
  const context = useContext(ToggleGroupContext)
  if (!context) throw missingRoot(part, 'ToggleGroupRoot')
  return context
}

export type ToggleGroupRootProps<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = OptionsOrApi<UseToggleGroupOptions<Item, Multiple>, UseToggleGroupReturn<Item, Multiple>> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseToggleGroupOptions | 'api'>

const rootKeys: Record<keyof UseToggleGroupOptions, true> = {
  ...toggleGroupOptionKeys,
  onValueChange: true,
}

/** Holds the state. Renders a `<div>`; without children it shows a button for each item. */
export const ToggleGroupRoot: <Item extends ItemData, Multiple extends boolean = false>(
  props: ToggleGroupRootProps<Item, Multiple>,
) => ReactNode = /* @__PURE__ */ definePart('ToggleGroupRoot', (props, ref) => {
  const { api: given, ...own } = props as ToggleGroupRootProps
  const [options, rest] = splitProps<UseToggleGroupOptions>(own, rootKeys)
  const group = useGiven('ToggleGroupRoot', given, useToggleGroup, options)
  const { autoFocus, ...attrs } = rest as { autoFocus?: boolean }
  // Only at first, as in React itself. The group is no element that can have focus.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above.
  useEffect(() => {
    if (autoFocus) group.focus()
  }, [])
  return (
    <ToggleGroupContext.Provider value={group as UseToggleGroupReturn<ItemData, boolean>}>
      {renderPart(
        'div',
        attrs,
        { ...group.getRootProps() },
        ref,
        (itemsOf<ItemData>(group) ?? []).map((item) => (
          <ToggleGroupItem key={item.value} item={item} />
        )),
      )}
    </ToggleGroupContext.Provider>
  )
}) as never

export interface ToggleGroupItemOptions {
  /** The item from `items` that this button shows. */
  item: ItemData
}

export type ToggleGroupItemProps = PartProps<'button', ToggleGroupItemOptions>

/** One button. Without children it shows the label of its item. */
export const ToggleGroupItem: PartComponent<'button', ToggleGroupItemOptions> =
  /* @__PURE__ */ definePart<'button', ToggleGroupItemOptions>(
    'ToggleGroupItem',
    ({ item, ...props }, ref) => {
      const data = item as ItemData
      return renderPart(
        'button',
        props,
        { ...useToggleGroupContext('ToggleGroupItem').getItemProps(data) },
        ref,
        data.label,
      )
    },
  )

export type ToggleGroupProps<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = ToggleGroupRootProps<Item, Multiple> & {
  /** Content of a button. Default: the label of its item. Give icons a name with `aria-label`. */
  renderItem?: ((item: Item, state: ToggleGroupItemState) => ReactNode) | undefined
}

/**
 * A whole toggle group in one element. Name it with `aria-label`.
 *
 * @example
 * ```tsx
 * <ToggleGroup aria-label="Alignment" items={alignments} value={align} onValueChange={setAlign} />
 * ```
 */
export function ToggleGroup<Item extends ItemData, Multiple extends boolean = false>({
  renderItem,
  ...root
}: ToggleGroupProps<Item, Multiple>): ReactNode {
  return (
    <ToggleGroupRoot {...(root as ToggleGroupRootProps<Item, Multiple>)}>
      {renderItem && (
        <Rendered items={itemsOf<Item>(root.api) ?? root.items ?? []} render={renderItem} />
      )}
    </ToggleGroupRoot>
  )
}

/** The buttons with their own content: they read the state of the group around them. */
function Rendered<Item extends ItemData>({
  items,
  render,
}: {
  items: readonly Item[]
  render: (item: Item, state: ToggleGroupItemState) => ReactNode
}): ReactNode {
  const group = useToggleGroupContext('ToggleGroup')
  return items.map((item) => (
    <ToggleGroupItem key={item.value} item={item}>
      {render(item, group.getItemState(item))}
    </ToggleGroupItem>
  ))
}
