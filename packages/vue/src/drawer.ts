/**
 * A panel that slides in from an edge of the screen. Focus stays inside and returns when it
 * closes; on a touch screen a swipe back to the edge closes it.
 *
 * @packageDocumentation
 */

import {
  connectDrawer,
  type DrawerApi,
  type DrawerOptions,
  type DrawerSide,
  drawerMachine,
  drawerMachineProps,
  missingRoot,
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
  provide,
  toValue,
  useId,
  type VNodeChild,
} from 'vue'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import { shownSlot } from './internal/input'
import {
  anyProp,
  type Constructor,
  type DefaultSlot,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import {
  type PopupContentOptions,
  type PortalTarget,
  popupContentProps,
  renderPortal,
  useMounted,
  usePopup,
  usePresence,
} from './internal/popup'

export type { DrawerApi, DrawerOptions, DrawerSide, PortalTarget }

export interface UseDrawerOptions extends DrawerOptions {
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a drawer, for your own markup. */
export type UseDrawerReturn = ComputedRef<DrawerApi<HTMLAttributes>>

/** The drawer without components: bind the attributes to your own elements with `v-bind`. */
export function useDrawer(options: MaybeRefOrGetter<UseDrawerOptions> = {}): UseDrawerReturn {
  const id = useId()
  const open = useControlled(() => toValue(options).open, false)
  const service = useMachine(
    drawerMachine,
    computed(() => {
      const { onOpenChange: _, ...rest } = toValue(options)
      return drawerMachineProps(id, { ...rest, open: open.value }, (isOpen) =>
        toValue(options).onOpenChange?.(isOpen),
      )
    }),
  )
  return computed(() => connectDrawer<HTMLAttributes>(service, normalizeProps))
}

const drawerKey: InjectionKey<UseDrawerReturn> = /* @__PURE__ */ Symbol('shapeon-drawer')

function useDrawerContext(part: string): UseDrawerReturn {
  const drawer = inject(drawerKey, null)
  if (!drawer) throw missingRoot(part, 'DrawerRoot')
  return drawer
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const drawerProps = {
  api: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  side: anyProp,
  modal: optionalBoolean,
  role: anyProp,
  closeOnEscape: optionalBoolean,
  closeOnInteractOutside: optionalBoolean,
  initialFocus: anyProp,
  finalFocus: anyProp,
  dir: anyProp,
}

export interface DrawerRootProps extends DrawerOptions, GivenApi<UseDrawerReturn> {
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

/** Holds the state. Renders no element. */
export const DrawerRoot: Constructor<{ $props: DrawerRootProps; $slots: DefaultSlot }> =
  /* @__PURE__ */ define('DrawerRoot', drawerProps, ['update:open'], (props, { slots, emit }) => {
    const drawer = useGiven('DrawerRoot', props, () =>
      useDrawer(() => {
        const { as: _, api: _api, ...options } = props
        return { ...options, onOpenChange: (open) => emit('update:open', open) }
      }),
    )
    provide(drawerKey, drawer)
    return () => slots.default?.()
  })

/** Defines a part that only needs its attributes from the drawer. */
function defineDrawerPart<T>(
  name: string,
  tag: string,
  getProps: (drawer: DrawerApi<HTMLAttributes>) => HTMLAttributes,
): T {
  return define<T>(name, {}, [], (props, { attrs, slots }) => {
    const drawer = useDrawerContext(name)
    return () => renderPart(tag, props.as, attrs, raw(getProps(drawer.value)), slots.default)
  })
}

export type DrawerTriggerProps = PartProps<'button'>

/** Opens the drawer. `:as="Button"` draws it as your button. */
export const DrawerTrigger: PartComponent<'button'> = /* @__PURE__ */ defineDrawerPart(
  'DrawerTrigger',
  'button',
  (drawer) => drawer.getTriggerProps(),
)

export interface DrawerBackdropOptions {
  /** Default true: rendered at the end of `<body>`, above everything. */
  portal?: PortalTarget | undefined
}

export type DrawerBackdropProps = PartProps<'div', DrawerBackdropOptions>

/** The layer between the page and the drawer. Only with a modal drawer. */
export const DrawerBackdrop: PartComponent<'div', DrawerBackdropOptions> = /* @__PURE__ */ define(
  'DrawerBackdrop',
  { portal: anyProp },
  [],
  (props, { attrs, slots }) => {
    const drawer = useDrawerContext('DrawerBackdrop')
    const presence = usePresence(() => drawer.value.open)
    const mounted = useMounted()
    const setElement = (target: unknown) => {
      presence.setElement(target)
      // Vue can put the panel on the page first; the layer would then lie over it.
      const layer = (target as { $el?: Node } | null)?.$el ?? (target as Node | null)
      const window = document.getElementById(String(drawer.value.getPositionerProps().id))
      if (!layer || !window || layer.parentNode !== window.parentNode) return
      if (layer.compareDocumentPosition(window) & Node.DOCUMENT_POSITION_PRECEDING)
        window.before(layer)
    }
    return () =>
      // A drawer that leaves the page usable has nothing between them.
      presence.present.value && drawer.value.modal
        ? renderPortal(props.portal as PortalTarget | undefined, mounted.value, () =>
            renderPart(
              'div',
              props.as,
              attrs,
              { ...raw(drawer.value.getBackdropProps()), hidden: false, ref: setElement },
              slots.default,
            ),
          )
        : null
  },
)

export type DrawerContentOptions = PopupContentOptions

export type DrawerContentProps = PartProps<'div', DrawerContentOptions>

/** The panel. On the page only while the drawer is open. */
export const DrawerContent: PartComponent<'div', DrawerContentOptions> = /* @__PURE__ */ define(
  'DrawerContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const drawer = useDrawerContext('DrawerContent')
    return usePopup(
      () => drawer.value.open,
      props,
      attrs,
      () => drawer.value.getPositionerProps(),
      () => drawer.value.getContentProps(),
      () => slots.default?.(),
    )
  },
)

export type DrawerTitleProps = PartProps<'h2'>

/** The name of the panel for screen readers. Without it, give `DrawerContent` an `aria-label`. */
export const DrawerTitle: PartComponent<'h2'> = /* @__PURE__ */ defineDrawerPart(
  'DrawerTitle',
  'h2',
  (drawer) => drawer.getTitleProps(),
)

export type DrawerDescriptionProps = PartProps<'p'>

export const DrawerDescription: PartComponent<'p'> = /* @__PURE__ */ defineDrawerPart(
  'DrawerDescription',
  'p',
  (drawer) => drawer.getDescriptionProps(),
)

export type DrawerCloseProps = PartProps<'button'>

/** Closes the drawer. `event.preventDefault()` in its click handler keeps it open. */
export const DrawerClose: PartComponent<'button'> = /* @__PURE__ */ defineDrawerPart(
  'DrawerClose',
  'button',
  (drawer) => drawer.getCloseProps(),
)

interface DrawerTexts {
  /** Text of the button that opens the drawer. Leave it out to open with `v-model:open`. */
  trigger?: string | undefined
  title?: string | undefined
  description?: string | undefined
}

export type DrawerProps = DrawerRootProps &
  DrawerTexts &
  Omit<HTMLAttributes, keyof DrawerRootProps | keyof DrawerTexts>

export interface DrawerSlots extends DefaultSlot {
  trigger?: (() => VNodeChild) | undefined
  title?: (() => VNodeChild) | undefined
  description?: (() => VNodeChild) | undefined
}

/**
 * A whole drawer in one element. Each text can also be a slot. Other attributes, such as
 * `class`, go to the panel.
 *
 * @example
 * ```vue
 * <Drawer trigger="Order 1024" title="Order 1024" description="Paid, not shipped yet.">
 *   <DrawerClose>Close</DrawerClose>
 * </Drawer>
 * ```
 */
export const Drawer: Constructor<{ $props: DrawerProps; $slots: DrawerSlots }> =
  /* @__PURE__ */ define(
    'Drawer',
    { ...drawerProps, trigger: anyProp, title: anyProp, description: anyProp },
    ['update:open'],
    (props, { attrs, slots, emit }) =>
      () => {
        const { as: _, trigger, title, description, ...options } = props
        const part = (component: unknown, slot: (() => VNodeChild) | undefined, value: unknown) => {
          const content = shownSlot(slot, value)
          return content && h(component as never, null, { default: content })
        }
        return h(
          DrawerRoot,
          { ...options, 'onUpdate:open': (open: boolean) => emit('update:open', open) },
          {
            default: () => [
              part(DrawerTrigger, slots.trigger, trigger),
              h(DrawerBackdrop),
              h(DrawerContent, attrs, {
                default: () => [
                  part(DrawerTitle, slots.title, title),
                  part(DrawerDescription, slots.description, description),
                  slots.default?.(),
                ],
              }),
            ],
          },
        )
      },
  )
