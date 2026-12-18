import { isDownloadingEvent, isOpeningInNewTab } from '@zag-js/dom-query'
import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/menu'
import { type Attrs, type Defined, flag, keysOf, type Normalize, partsOf, plain } from './attrs'
import type { ItemData } from './items'
import { keepOpenForToasts } from './outside'
import { type Placement, type PopupOptions, popupOptionKeys, positionerStyle } from './popup'

export interface MenuOptions extends PopupOptions {
  /** Default `bottom-start`. A menu inside a menu opens to the side. */
  placement?: Placement | undefined
}

export const menuOptionKeys: Record<keyof MenuOptions, true> = /* @__PURE__ */ keysOf<MenuOptions>(
  () => ({
    ...popupOptionKeys,
    placement: true,
  }),
)

/** One action of a menu that is made from data. */
export interface MenuItemData extends ItemData {
  onSelect?: (() => void) | undefined
}

/** What an item of a menu can be told. */
export interface MenuItemOptions {
  /** The item cannot be chosen; the keyboard skips it. */
  disabled?: boolean | undefined
  /** Whether the menu closes after a choice. Default true; false for checkboxes and radios. */
  closeOnSelect?: boolean | undefined
}

export const menuItemOptionKeys: Record<keyof MenuItemOptions, true> = {
  disabled: true,
  closeOnSelect: true,
}

/** An item as a part knows it: `key` is its own in the menu. */
export interface MenuItemState extends MenuItemOptions {
  key: string
  onSelect?: (() => void) | undefined
  /** Makes it a checkbox or a radio of the menu. */
  type?: 'checkbox' | 'radio' | undefined
  checked?: boolean | undefined
}

export type MenuService = Service

export const menuMachine: Machine = machine

/** Options for the engine. The names of the engine stay in this file. */
export function menuMachineProps(
  id: string,
  options: MenuOptions,
  onOpenChange: (open: boolean) => void,
): Defined<EngineProps> {
  const { placement, offset, ...rest } = options
  return {
    ...rest,
    id,
    positioning: { placement: placement ?? 'bottom-start', gutter: offset ?? 8 },
    onOpenChange: (details) => onOpenChange(details.open),
    onInteractOutside: keepOpenForToasts,
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface MenuApi<Props = Attrs> {
  /** Whether the menu is open. */
  open: boolean
  /** Opens or closes the menu. */
  setOpen(open: boolean): void
  /** `disabled` is for a menu inside a menu: its trigger is an item, not a `<button>`. */
  getTriggerProps(options?: { disabled?: boolean | undefined }): Props
  /** An area whose right click or long press opens the menu at the pointer. */
  getContextTriggerProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getItemProps(item: MenuItemState): Props
  /** A mark inside a checkbox or a radio of the menu. Hidden while it is off. */
  getItemIndicatorProps(item: MenuItemState): Props
  getGroupProps(key: string): Props
  getGroupLabelProps(key: string): Props
  getSeparatorProps(): Props
}

/** Presses that an area has taken: the areas around it leave them alone. */
const taken = /* @__PURE__ */ new WeakSet<object>()

export function connectMenu<Props = Attrs>(
  service: Service,
  normalize: Normalize,
  parent?: Service | undefined,
): MenuApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('menu', normalize)
  return {
    open: api.open,
    setOpen: api.setOpen,
    getTriggerProps: ({ disabled } = {}) =>
      parent
        ? // Inside another menu the trigger is one of its items.
          part('trigger', connect(parent, plain).getTriggerItemProps(api), {
            type: undefined,
            'aria-disabled': disabled || undefined,
            'data-disabled': flag(disabled),
          })
        : part('trigger', api.getTriggerProps()),
    getContextTriggerProps: () => {
      const attrs = api.getContextTriggerProps() as Attrs
      /** Not for another area inside this one, nor for a dialog that React counts as inside. */
      const own =
        (handler: unknown) =>
        (event: PointerEvent & { nativeEvent?: object }): void => {
          const press = event.nativeEvent ?? event
          if (event.defaultPrevented || taken.has(press)) return
          if (!(event.currentTarget as Node).contains(event.target as Node)) return
          taken.add(press)
          ;(handler as (event: PointerEvent) => void)(event)
        }
      return part('context-trigger', attrs, {
        onContextMenu: own(attrs.onContextMenu),
        onPointerDown: own(attrs.onPointerDown),
      })
    },
    getPositionerProps: () => {
      const attrs = api.getPositionerProps() as Attrs
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () =>
      part(
        'content',
        api.getContentProps(),
        // The text of a whole area is no name for its menu.
        service.context.get('anchorPoint') ? { 'aria-labelledby': undefined } : undefined,
      ),
    getItemProps: ({ key, disabled, closeOnSelect, type, checked, onSelect }) => {
      const item = { value: key, disabled, closeOnSelect: closeOnSelect ?? !type }
      const attrs = (
        type
          ? api.getOptionItemProps({ ...item, type, checked: Boolean(checked) })
          : api.getItemProps(item)
      ) as Attrs
      return part('item', attrs, {
        // The engine would look for typed letters in the key.
        'data-valuetext': undefined,
        onClick: (event: MouseEvent & { currentTarget: HTMLElement }) => {
          // A disabled link goes nowhere.
          if (disabled) return event.preventDefault()
          // A router prevents the default of its links, and that is no reason to stay open.
          if (event.defaultPrevented && event.currentTarget.tagName !== 'A') return
          // A menu stays on the page until its closing animation ends: no second choice then.
          const open = service.state.hasTag('open')
          ;(attrs.onClick as (event: MouseEvent) => void)(event)
          if (open && !isOpeningInNewTab(event) && !isDownloadingEvent(event)) onSelect?.()
        },
      })
    },
    getItemIndicatorProps: ({ key, disabled, checked }) =>
      part(
        'item-indicator',
        api.getItemIndicatorProps({ value: key, disabled, checked: Boolean(checked) }),
      ),
    getGroupProps: (key) => part('group', api.getItemGroupProps({ id: key })),
    getGroupLabelProps: (key) => part('group-label', api.getItemGroupLabelProps({ htmlFor: key })),
    getSeparatorProps: () => part('separator', api.getSeparatorProps()),
  }
}

/** Tells two menus that one is inside the other. Returns a function that parts them. */
export function nestMenu(child: Service, parent: Service): () => void {
  connect(parent, plain).setChild(child)
  connect(child, plain).setParent(parent)
  return () => {
    // The inner one is made anew each time the outer one opens; the engine keeps them all.
    delete parent.refs.get('children')[child.prop('id') as string]
  }
}
