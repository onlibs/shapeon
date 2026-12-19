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
  menuMachine,
  menuMachineProps,
  missingRoot,
  nestMenu,
  type Placement,
  toKey,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  provide,
  toValue,
  useId,
  type VNodeChild,
} from 'vue'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import {
  anyProp,
  type Constructor,
  type DefaultSlot,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import {
  type PopupContentOptions,
  type PortalTarget,
  popupContentProps,
  usePopup,
} from './internal/popup'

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
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a menu, for your own markup. */
export type UseMenuReturn = ComputedRef<MenuApi<HTMLAttributes>>

interface MenuContext {
  menu: UseMenuReturn
  service: MenuService
}

function useMenuService(
  options: MaybeRefOrGetter<UseMenuOptions>,
  parent?: MenuService | undefined,
): MenuContext {
  const id = useId()
  const open = useControlled(() => toValue(options).open, false)
  const service = useMachine(
    menuMachine,
    computed(() => {
      const { onOpenChange: _, ...rest } = toValue(options)
      return menuMachineProps(id, { ...rest, open: open.value }, (isOpen) =>
        toValue(options).onOpenChange?.(isOpen),
      )
    }),
  )
  if (parent) {
    let part: (() => void) | undefined
    onMounted(() => {
      part = nestMenu(service, parent)
    })
    onBeforeUnmount(() => part?.())
  }
  return {
    menu: computed(() => connectMenu<HTMLAttributes>(service, normalizeProps, parent)),
    service,
  }
}

/** The menu without components: bind the attributes to your own elements with `v-bind`. */
export function useMenu(options: MaybeRefOrGetter<UseMenuOptions> = {}): UseMenuReturn {
  const { menu, service } = useMenuService(options)
  return computed(() => {
    const value = menu.value
    services.set(value, service)
    return value
  })
}

/** The engine of each menu from `useMenu`, for a `MenuRoot` given that menu. */
const services = new WeakMap<object, MenuContext['service']>()

const menuKey: InjectionKey<MenuContext> = /* @__PURE__ */ Symbol('shapeon-menu')
/** The menu whose content this is in. A menu next to a trigger is not inside its menu. */
const parentKey: InjectionKey<MenuContext> = /* @__PURE__ */ Symbol('shapeon-menu-parent')

function useMenuContext(part: string): MenuContext {
  const context = inject(menuKey, null)
  if (!context) throw missingRoot(part, 'MenuRoot')
  return context
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  placement: anyProp,
  offset: anyProp,
  dir: anyProp,
}

export interface MenuRootProps extends MenuOptions, GivenApi<UseMenuReturn> {
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

/**
 * Holds the state. Renders no element. A `MenuRoot` inside the content of another menu is
 * a submenu: its trigger is an item, and it opens to the side.
 */
export const MenuRoot: Constructor<{ $props: MenuRootProps; $slots: DefaultSlot }> =
  /* @__PURE__ */ define('MenuRoot', rootProps, ['update:open'], (props, { slots, emit }) => {
    const parent = inject(parentKey, null)?.service
    if (props.api !== undefined && parent)
      throw new Error('[shapeon] <MenuRoot>: a submenu takes no `api`.')
    let made: MenuContext | undefined
    const menu = useGiven('MenuRoot', props, () => {
      made = useMenuService(() => {
        const { as: _, api: _api, ...options } = props
        return { ...options, onOpenChange: (open) => emit('update:open', open) }
      }, parent)
      return made.menu
    })
    provide(menuKey, made ?? { menu, service: services.get(menu.value) as MenuContext['service'] })
    return () => slots.default?.()
  })

export type MenuTriggerProps = PartProps<'button'>

/** Opens the menu. `:as="Button"` draws it as your button. In a submenu it is a `<div>`. */
export const MenuTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'MenuTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const { menu } = useMenuContext('MenuTrigger')
    const nested = inject(parentKey, null) !== null
    return () => {
      if (!nested)
        return renderPart(
          'button',
          props.as,
          attrs,
          raw(menu.value.getTriggerProps()),
          slots.default,
        )
      const { disabled, ...rest } = attrs
      // `disabled` in a template is an empty string.
      const own = menu.value.getTriggerProps({ disabled: disabled != null && disabled !== false })
      return renderPart('div', props.as, rest, raw(own), slots.default)
    }
  },
)

export type MenuContextTriggerProps = PartProps<'div'>

/**
 * An area that opens the menu at the pointer, with a right click or a long press. Use it
 * instead of a `MenuTrigger`, not next to one. Give the content an `aria-label`, and offer
 * the same actions elsewhere: nothing shows that the area has a menu.
 */
export const MenuContextTrigger: PartComponent<'div'> = /* @__PURE__ */ define(
  'MenuContextTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const { menu } = useMenuContext('MenuContextTrigger')
    return () =>
      renderPart('div', props.as, attrs, raw(menu.value.getContextTriggerProps()), slots.default)
  },
)

export type MenuContentOptions = PopupContentOptions

export type MenuContentProps = PartProps<'div', MenuContentOptions>

/** The list. On the page only while it is open. */
export const MenuContent: PartComponent<'div', MenuContentOptions> = /* @__PURE__ */ define(
  'MenuContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const context = useMenuContext('MenuContent')
    const { menu } = context
    provide(parentKey, context)
    return usePopup(
      () => menu.value.open,
      props,
      attrs,
      () => menu.value.getPositionerProps(),
      () => keepUserName(attrs, raw(menu.value.getContentProps())),
      () => slots.default?.(),
    )
  },
)

const itemKey: InjectionKey<() => MenuItemState> = /* @__PURE__ */ Symbol('shapeon-menu-item')

/** Defines a kind of item. A mark in it knows its state. */
function defineItem<T>(
  name: string,
  ownProps: Record<string, unknown>,
  emits: string[],
  setup: (
    props: Record<string, unknown>,
    emit: (event: string, ...args: unknown[]) => void,
  ) => () => Omit<MenuItemState, 'key'>,
): T {
  return define<T>(
    name,
    { disabled: optionalBoolean, closeOnSelect: optionalBoolean, ...ownProps },
    emits,
    (props, { attrs, slots, emit }) => {
      const { menu } = useMenuContext(name)
      const key = useId()
      const getState = setup(props, emit)
      const item = computed(() => ({
        disabled: props.disabled as boolean | undefined,
        closeOnSelect: props.closeOnSelect as boolean | undefined,
        ...getState(),
        key,
      }))
      provide(itemKey, () => item.value)
      return () =>
        renderPart(
          'div',
          props.as,
          attrs,
          {
            ...raw(menu.value.getItemProps(item.value)),
            // A `RouterLink` goes to its page before our click handler runs.
            onClickCapture: props.disabled
              ? (event: Event) => {
                  event.preventDefault()
                  event.stopImmediatePropagation()
                }
              : undefined,
          },
          slots.default,
        )
    },
  )
}

export interface MenuItemPartOptions extends MenuItemOptions {
  /** Called when the item is chosen, with the pointer or the keyboard. */
  onSelect?: (() => void) | undefined
}

export type MenuItemProps = PartProps<'div', MenuItemPartOptions>

/** One action. `as="a"` or `:as="RouterLink"` makes it a link. */
export const MenuItem: PartComponent<'div', MenuItemPartOptions> = /* @__PURE__ */ defineItem(
  'MenuItem',
  {},
  ['select'],
  (_, emit) => () => ({ onSelect: () => emit('select') }),
)

export interface MenuCheckboxItemOptions extends MenuItemOptions {
  /** Whether it is on, for `v-model`. */
  modelValue?: boolean | undefined
  'onUpdate:modelValue'?: ((checked: boolean) => void) | undefined
}

export type MenuCheckboxItemProps = PartProps<'div', MenuCheckboxItemOptions>

/** Turns one thing on or off. The menu stays open, unless `closeOnSelect` is set. */
export const MenuCheckboxItem: PartComponent<'div', MenuCheckboxItemOptions> =
  /* @__PURE__ */ defineItem(
    'MenuCheckboxItem',
    { modelValue: optionalBoolean, modelModifiers: anyProp },
    ['update:modelValue'],
    (props, emit) => () => ({
      type: 'checkbox',
      checked: Boolean(props.modelValue),
      onSelect: () => emit('update:modelValue', !props.modelValue),
    }),
  )

const groupKey: InjectionKey<string> = /* @__PURE__ */ Symbol('shapeon-menu-group')

export type MenuGroupProps = PartProps<'div'>

/** Items that belong together. Name it with a `MenuGroupLabel` or an `aria-label`. */
export const MenuGroup: PartComponent<'div'> = /* @__PURE__ */ define(
  'MenuGroup',
  {},
  [],
  (props, { attrs, slots }) => {
    const { menu } = useMenuContext('MenuGroup')
    const id = useId()
    provide(groupKey, id)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        keepUserName(attrs, raw(menu.value.getGroupProps(id))),
        slots.default,
      )
  },
)

export type MenuGroupLabelProps = PartProps<'div'>

export const MenuGroupLabel: PartComponent<'div'> = /* @__PURE__ */ define(
  'MenuGroupLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const { menu } = useMenuContext('MenuGroupLabel')
    const id = inject(groupKey, null)
    if (id === null) throw missingRoot('MenuGroupLabel', 'MenuGroup')
    return () =>
      renderPart('div', props.as, attrs, raw(menu.value.getGroupLabelProps(id)), slots.default)
  },
)

interface RadioGroup {
  key(): string | null | undefined
  select(value: ItemValue): void
}

const radioKey: InjectionKey<RadioGroup> = /* @__PURE__ */ Symbol('shapeon-menu-radio')

export interface MenuRadioGroupOptions<Value extends ItemValue = ItemValue> {
  /** The chosen value, for `v-model`. `null` for none. */
  modelValue?: Value | null | undefined
  /** Called with the value of the item that is chosen. */
  'onUpdate:modelValue'?: ((value: Value) => void) | undefined
}

export type MenuRadioGroupProps<Value extends ItemValue = ItemValue> = PartProps<
  'div',
  MenuRadioGroupOptions<Value>
>

/** A group in which one `MenuRadioItem` is chosen. */
export const MenuRadioGroup: <Value extends ItemValue>(
  props: MenuRadioGroupProps<Value>,
) => GenericResult<MenuRadioGroupProps<Value>, DefaultSlot> = /* @__PURE__ */ define(
  'MenuRadioGroup',
  { modelValue: anyProp, modelModifiers: anyProp },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    provide(radioKey, {
      key: () => toKey(props.modelValue as ItemValue | null | undefined),
      select: (value) => emit('update:modelValue', value),
    })
    return () => h(MenuGroup, { as: props.as, ...attrs } as never, { default: slots.default })
  },
)

export interface MenuRadioItemOptions extends MenuItemOptions {
  value: ItemValue
}

export type MenuRadioItemProps = PartProps<'div', MenuRadioItemOptions>

/** One choice of a `MenuRadioGroup`. The menu stays open, unless `closeOnSelect` is set. */
export const MenuRadioItem: PartComponent<'div', MenuRadioItemOptions> = /* @__PURE__ */ defineItem(
  'MenuRadioItem',
  { value: { type: null, required: true } },
  [],
  (props) => {
    const group = inject(radioKey, null)
    if (!group) throw missingRoot('MenuRadioItem', 'MenuRadioGroup')
    return () => {
      const checked = group.key() === String(props.value)
      return {
        type: 'radio',
        checked,
        onSelect: () => {
          if (!checked) group.select(props.value as ItemValue)
        },
      }
    }
  },
)

export type MenuItemIndicatorProps = PartProps<'span'>

/** A mark inside a checkbox or a radio of the menu. Hidden while it is off. */
export const MenuItemIndicator: PartComponent<'span'> = /* @__PURE__ */ define(
  'MenuItemIndicator',
  {},
  [],
  (props, { attrs, slots }) => {
    const { menu } = useMenuContext('MenuItemIndicator')
    const item = inject(itemKey, null)
    if (!item) throw missingRoot('MenuItemIndicator', 'MenuCheckboxItem')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(menu.value.getItemIndicatorProps(item())),
        slots.default,
      )
  },
)

export type MenuSeparatorProps = PartProps<'div'>

/** A line between items. */
export const MenuSeparator: PartComponent<'div'> = /* @__PURE__ */ define(
  'MenuSeparator',
  {},
  [],
  (props, { attrs, slots }) => {
    const { menu } = useMenuContext('MenuSeparator')
    return () =>
      renderPart('div', props.as, attrs, raw(menu.value.getSeparatorProps()), slots.default)
  },
)

export interface MenuSimpleOptions<Item extends MenuItemData = MenuItemData> extends MenuRootProps {
  /** The actions: `value`, `label`, `disabled`, and an `onSelect` of their own. */
  items: readonly Item[]
  /** Called with the chosen value, after the `onSelect` of the item itself. */
  onSelect?: ((value: Item['value'], details: { item: Item }) => void) | undefined
}

export type MenuProps<Item extends MenuItemData = MenuItemData> = PartProps<
  'button',
  MenuSimpleOptions<Item>
>

export interface MenuSlots<Item extends MenuItemData = MenuItemData> extends DefaultSlot {
  /** Content of an item. Default: its label. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
}

/**
 * A whole menu in one element. Written as its trigger: the slot, `as` and every other
 * attribute are those of the button.
 *
 * @example
 * ```vue
 * <Menu :as="Button" :items="actions" @select="run">Actions</Menu>
 * ```
 */
export const Menu: <Item extends MenuItemData>(
  props: MenuProps<Item>,
) => GenericResult<MenuProps<Item>, MenuSlots<Item>> = /* @__PURE__ */ define(
  'Menu',
  { ...rootProps, items: { type: Array, required: true } },
  ['update:open', 'select'],
  (props, { attrs, slots, emit }) =>
    () => {
      const { as, items, ...root } = props
      return h(
        MenuRoot,
        { ...root, 'onUpdate:open': (open: boolean) => emit('update:open', open) },
        {
          default: () => [
            h(MenuTrigger, { as, ...attrs } as never, { default: slots.default }),
            h(MenuContent, null, {
              default: () =>
                (items as MenuItemData[]).map((item) =>
                  h(
                    MenuItem,
                    {
                      key: item.value,
                      disabled: item.disabled,
                      onSelect: () => {
                        item.onSelect?.()
                        emit('select', item.value, { item })
                      },
                    },
                    { default: () => (slots.item ? slots.item({ item }) : item.label) },
                  ),
                ),
            }),
          ],
        },
      )
    },
)
