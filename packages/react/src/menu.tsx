/**
 * A list of actions that opens from a button, or with a right click.
 *
 * @packageDocumentation
 */

import {
  connectMenu,
  type ItemValue,
  keepUserName,
  type MenuApi,
  type MenuItemData,
  type MenuItemOptions,
  type MenuItemState,
  type MenuOptions,
  type MenuService,
  menuItemOptionKeys,
  menuMachine,
  menuMachineProps,
  menuOptionKeys,
  missingRoot,
  nestMenu,
  type Placement,
  splitProps,
  toKey,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  createContext,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useId,
} from 'react'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { type PopupContentOptions, type PortalTarget, usePopup } from './internal/popup'

export type {
  ItemValue,
  MenuApi,
  MenuItemData,
  MenuItemOptions,
  MenuItemState,
  MenuOptions,
  Placement,
  PortalTarget,
}

export interface UseMenuOptions extends MenuOptions {
  /** Called when it opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a menu, for your own markup. */
export type UseMenuReturn = MenuApi<HTMLAttributes<HTMLElement>>

interface MenuContextValue {
  menu: UseMenuReturn
  service: MenuService
}

function useMenuService(
  { onOpenChange, ...options }: UseMenuOptions,
  parent?: MenuService | undefined,
): MenuContextValue {
  options.open = useControlled(options.open, false)
  const service = useMachine(
    menuMachine,
    menuMachineProps(useId(), options, (open) => onOpenChange?.(open)),
  )
  // The services are new objects in each render, with the same menus behind them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above.
  useEffect(() => (parent ? nestMenu(service, parent) : undefined), [])
  return { menu: connectMenu(service, normalizeProps, parent), service }
}

/** The menu without components: spread the attributes on your own elements. */
export function useMenu(options: UseMenuOptions = {}): UseMenuReturn {
  const { menu, service } = useMenuService(options)
  services.set(menu, service)
  return menu
}

function useNestedMenu({
  parent,
  ...options
}: UseMenuOptions & { parent?: MenuService | undefined }) {
  return useMenuService(options, parent)
}

/** The engine of each menu from `useMenu`, for a `MenuRoot` given that menu. */
const services = new WeakMap<UseMenuReturn, MenuService>()

const MenuContext = /* @__PURE__ */ createContext<MenuContextValue | null>(null)
/** The menu whose content this is in. A menu next to a trigger is not inside its menu. */
const ParentContext = /* @__PURE__ */ createContext<MenuContextValue | null>(null)

function useMenuContext(part: string): MenuContextValue {
  const context = useContext(MenuContext)
  if (!context) throw missingRoot(part, 'MenuRoot')
  return context
}

export interface MenuRootProps extends UseMenuOptions, GivenApi<UseMenuReturn> {
  /** The parts: the trigger, the content and the rest. */
  children?: ReactNode
}

/**
 * Holds the state. Renders no element. A `MenuRoot` inside the content of another menu is
 * a submenu: its trigger is an item, and it opens to the side.
 */
export function MenuRoot({ children, api, ...options }: MenuRootProps): ReactNode {
  const parent = useContext(ParentContext)?.service
  if (api && parent) throw new Error('[shapeon] <MenuRoot>: a submenu takes no `api`.')
  const given = api && { menu: api, service: services.get(api) as MenuService }
  const value = useGiven('MenuRoot', given, useNestedMenu, { ...options, parent })
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>
}

export type MenuTriggerProps = PartProps<'button'>

/** Opens the menu. `as={Button}` draws it as your button. In a submenu it is a `<div>`. */
export const MenuTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'MenuTrigger',
  (props, ref) => {
    const { menu } = useMenuContext('MenuTrigger')
    if (!useContext(ParentContext))
      return renderPart('button', props, { ...menu.getTriggerProps() }, ref)
    const { disabled, ...rest } = props
    return renderPart(
      'div',
      rest,
      { ...menu.getTriggerProps({ disabled: Boolean(disabled) }) },
      ref,
    )
  },
)

export type MenuContextTriggerProps = PartProps<'div'>

/**
 * An area that opens the menu at the pointer, with a right click or a long press. Use it
 * instead of a `MenuTrigger`, not next to one. Give the content an `aria-label`, and offer
 * the same actions elsewhere: nothing shows that the area has a menu.
 */
export const MenuContextTrigger: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'MenuContextTrigger',
  (props, ref) =>
    renderPart(
      'div',
      props,
      { ...useMenuContext('MenuContextTrigger').menu.getContextTriggerProps() },
      ref,
    ),
)

export type MenuContentProps = PartProps<'div', PopupContentOptions>

/** The list. On the page only while it is open. */
export const MenuContent: PartComponent<'div', PopupContentOptions> = /* @__PURE__ */ definePart<
  'div',
  PopupContentOptions
>('MenuContent', (props, ref) => {
  const value = useMenuContext('MenuContent')
  const { menu } = value
  const popup = usePopup(menu.open, props, ref, menu.getPositionerProps, () =>
    keepUserName(props, { ...menu.getContentProps() }),
  )
  return <ParentContext.Provider value={value}>{popup}</ParentContext.Provider>
})

const ItemContext = /* @__PURE__ */ createContext<MenuItemState | null>(null)

/** Renders an item, and lets a mark in it know its state. */
function useMenuItem(
  part: string,
  props: Record<string, unknown>,
  ref: Ref<unknown>,
  state: Omit<MenuItemState, 'key'>,
): ReactNode {
  const { menu } = useMenuContext(part)
  const [options, rest] = splitProps<MenuItemOptions>(props, menuItemOptionKeys)
  const item = { ...state, ...options, key: useId() }
  return (
    <ItemContext.Provider value={item}>
      {renderPart('div', rest, { ...menu.getItemProps(item) }, ref)}
    </ItemContext.Provider>
  )
}

export interface MenuItemPartOptions extends MenuItemOptions {
  /** Called when the item is chosen, with the pointer or the keyboard. */
  onSelect?: (() => void) | undefined
}

export type MenuItemProps = PartProps<'div', MenuItemPartOptions>

/** One action. `as="a"` or `as={Link}` makes it a link. */
export const MenuItem: PartComponent<'div', MenuItemPartOptions> = /* @__PURE__ */ definePart<
  'div',
  MenuItemPartOptions
>('MenuItem', ({ onSelect, ...props }, ref) =>
  useMenuItem('MenuItem', props, ref, { onSelect: onSelect as () => void }),
)

export interface MenuCheckboxItemOptions extends MenuItemOptions {
  /** Whether the item is checked. */
  checked: boolean
  /** Called with the new state when the item is chosen. */
  onCheckedChange?: ((checked: boolean) => void) | undefined
}

export type MenuCheckboxItemProps = PartProps<'div', MenuCheckboxItemOptions>

/** Turns one thing on or off. The menu stays open, unless `closeOnSelect` is set. */
export const MenuCheckboxItem: PartComponent<'div', MenuCheckboxItemOptions> =
  /* @__PURE__ */ definePart<'div', MenuCheckboxItemOptions>(
    'MenuCheckboxItem',
    ({ checked, onCheckedChange, ...props }, ref) =>
      useMenuItem('MenuCheckboxItem', props, ref, {
        type: 'checkbox',
        checked: Boolean(checked),
        onSelect: () => (onCheckedChange as ((checked: boolean) => void) | undefined)?.(!checked),
      }),
  )

const GroupContext = /* @__PURE__ */ createContext<string | null>(null)

export type MenuGroupProps = PartProps<'div'>

/** Items that belong together. Name it with a `MenuGroupLabel` or an `aria-label`. */
export const MenuGroup: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'MenuGroup',
  (props, ref) => {
    const { menu } = useMenuContext('MenuGroup')
    const id = useId()
    return (
      <GroupContext.Provider value={id}>
        {renderPart('div', props, keepUserName(props, { ...menu.getGroupProps(id) }), ref)}
      </GroupContext.Provider>
    )
  },
)

export type MenuGroupLabelProps = PartProps<'div'>

export const MenuGroupLabel: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'MenuGroupLabel',
  (props, ref) => {
    const { menu } = useMenuContext('MenuGroupLabel')
    const id = useContext(GroupContext)
    if (id === null) throw missingRoot('MenuGroupLabel', 'MenuGroup')
    return renderPart('div', props, { ...menu.getGroupLabelProps(id) }, ref)
  },
)

interface RadioGroupValue {
  value: unknown
  select(value: ItemValue): void
}

const RadioContext = /* @__PURE__ */ createContext<RadioGroupValue | null>(null)

export interface MenuRadioGroupOptions<Value extends ItemValue = ItemValue> {
  /** The chosen value; `null` for none. */
  value: Value | null | undefined
  /** Called with the value of the item that is chosen. */
  onValueChange?: ((value: Value) => void) | undefined
}

export type MenuRadioGroupProps<Value extends ItemValue = ItemValue> = PartProps<
  'div',
  MenuRadioGroupOptions<Value>
>

/** A group in which one `MenuRadioItem` is chosen. */
export const MenuRadioGroup: <Value extends ItemValue>(
  props: MenuRadioGroupProps<Value>,
) => ReactNode = /* @__PURE__ */ definePart(
  'MenuRadioGroup',
  ({ value, onValueChange, ...props }, ref) => (
    <RadioContext.Provider
      value={{
        value,
        select: (next) => (onValueChange as ((v: ItemValue) => void) | undefined)?.(next),
      }}
    >
      <MenuGroup {...(props as MenuGroupProps)} ref={ref as never} />
    </RadioContext.Provider>
  ),
) as never

export interface MenuRadioItemOptions extends MenuItemOptions {
  /** The value that choosing this item gives the group. */
  value: ItemValue
}

export type MenuRadioItemProps = PartProps<'div', MenuRadioItemOptions>

/** One choice of a `MenuRadioGroup`. The menu stays open, unless `closeOnSelect` is set. */
export const MenuRadioItem: PartComponent<'div', MenuRadioItemOptions> = /* @__PURE__ */ definePart<
  'div',
  MenuRadioItemOptions
>('MenuRadioItem', ({ value, ...props }, ref) => {
  const group = useContext(RadioContext)
  if (!group) throw missingRoot('MenuRadioItem', 'MenuRadioGroup')
  const checked = toKey(group.value as ItemValue | null) === String(value)
  return useMenuItem('MenuRadioItem', props, ref, {
    type: 'radio',
    checked,
    onSelect: () => {
      if (!checked) group.select(value as ItemValue)
    },
  })
})

export type MenuItemIndicatorProps = PartProps<'span'>

/** A mark inside a checkbox or a radio of the menu. Hidden while it is off. */
export const MenuItemIndicator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'MenuItemIndicator',
  (props, ref) => {
    const { menu } = useMenuContext('MenuItemIndicator')
    const item = useContext(ItemContext)
    if (!item) throw missingRoot('MenuItemIndicator', 'MenuCheckboxItem')
    return renderPart('span', props, { ...menu.getItemIndicatorProps(item) }, ref)
  },
)

export type MenuSeparatorProps = PartProps<'div'>

/** A line between items. */
export const MenuSeparator: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'MenuSeparator',
  (props, ref) =>
    renderPart('div', props, { ...useMenuContext('MenuSeparator').menu.getSeparatorProps() }, ref),
)

export interface MenuSimpleOptions<Item extends MenuItemData = MenuItemData>
  extends UseMenuOptions,
    GivenApi<UseMenuReturn> {
  /** The actions: `value`, `label`, `disabled`, and an `onSelect` of their own. */
  items: readonly Item[]
  /** Called with the chosen value, after the `onSelect` of the item itself. */
  onSelect?: ((value: Item['value'], details: { item: Item }) => void) | undefined
  /** Content of an item. Default: its label. */
  renderItem?: ((item: Item) => ReactNode) | undefined
}

export type MenuProps<Item extends MenuItemData = MenuItemData> = PartProps<
  'button',
  MenuSimpleOptions<Item>
>

const simpleKeys: Record<keyof MenuSimpleOptions, true> = {
  ...menuOptionKeys,
  api: true,
  onOpenChange: true,
  items: true,
  onSelect: true,
  renderItem: true,
}

/**
 * A whole menu in one element. Written as its trigger: `children`, `as` and every other
 * attribute are those of the button.
 *
 * @example
 * ```tsx
 * <Menu as={Button} items={actions} onSelect={run}>Actions</Menu>
 * ```
 */
export const Menu: {
  <Item extends MenuItemData, Tag extends ElementType>(
    props: PartProps<Tag, MenuSimpleOptions<Item>> & { as: Tag },
  ): ReactNode
  <Item extends MenuItemData>(props: MenuProps<Item>): ReactNode
} = /* @__PURE__ */ definePart('Menu', (props, ref) => {
  const [options, trigger] = splitProps<MenuSimpleOptions>(props, simpleKeys)
  const { items, onSelect, renderItem, ...root } = options
  return (
    <MenuRoot {...root}>
      <MenuTrigger {...(trigger as MenuTriggerProps)} ref={ref as never} />
      <MenuContent>
        {items.map((item) => (
          <MenuItem
            key={item.value}
            disabled={item.disabled}
            onSelect={() => {
              item.onSelect?.()
              onSelect?.(item.value, { item })
            }}
          >
            {renderItem ? renderItem(item) : item.label}
          </MenuItem>
        ))}
      </MenuContent>
    </MenuRoot>
  )
}) as never
