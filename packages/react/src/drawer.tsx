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
  drawerOptionKeys,
  missingRoot,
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
} from 'react'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import {
  type PopupContentOptions,
  Portal,
  type PortalTarget,
  useMergedRef,
  usePopup,
  usePresence,
} from './internal/popup'

export type { DrawerApi, DrawerOptions, DrawerSide, PortalTarget }

export interface UseDrawerOptions extends DrawerOptions {
  /** Called when it opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a drawer, for your own markup. */
export type UseDrawerReturn = DrawerApi<HTMLAttributes<HTMLElement>>

/** The drawer without components: spread the attributes on your own elements. */
export function useDrawer(options: UseDrawerOptions = {}): UseDrawerReturn {
  const { onOpenChange, ...rest } = options
  rest.open = useControlled(rest.open, false)
  const service = useMachine(
    drawerMachine,
    drawerMachineProps(useId(), rest, (open) => onOpenChange?.(open)),
  )
  return connectDrawer(service, normalizeProps)
}

const DrawerContext = /* @__PURE__ */ createContext<UseDrawerReturn | null>(null)

function useDrawerContext(part: string): UseDrawerReturn {
  const drawer = useContext(DrawerContext)
  if (!drawer) throw missingRoot(part, 'DrawerRoot')
  return drawer
}

export interface DrawerRootProps extends UseDrawerOptions, GivenApi<UseDrawerReturn> {
  /** The parts: the trigger, the content and the rest. */
  children?: ReactNode
}

/** Holds the state. Renders no element. */
export function DrawerRoot({ children, api, ...options }: DrawerRootProps): ReactNode {
  const drawer = useGiven('DrawerRoot', api, useDrawer, options)
  return <DrawerContext.Provider value={drawer}>{children}</DrawerContext.Provider>
}

export type DrawerTriggerProps = PartProps<'button'>

/** Opens the drawer. `as={Button}` draws it as your button. */
export const DrawerTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'DrawerTrigger',
  (props, ref) =>
    renderPart('button', props, { ...useDrawerContext('DrawerTrigger').getTriggerProps() }, ref),
)

export interface DrawerBackdropOptions {
  /** Default true: rendered at the end of `<body>`, above everything. */
  portal?: PortalTarget | undefined
}

export type DrawerBackdropProps = PartProps<'div', DrawerBackdropOptions>

/** The layer between the page and the drawer. Only with a modal drawer. */
export const DrawerBackdrop: PartComponent<'div', DrawerBackdropOptions> =
  /* @__PURE__ */ definePart<'div', DrawerBackdropOptions>(
    'DrawerBackdrop',
    ({ portal, ...props }, ref) => {
      const drawer = useDrawerContext('DrawerBackdrop')
      const presence = usePresence(drawer.open)
      const merged = useMergedRef(ref, presence.ref)
      // A drawer that leaves the page usable has nothing between them.
      if (!presence.present || !drawer.modal) return null
      return (
        <Portal target={(portal as PortalTarget | undefined) ?? true}>
          {renderPart('div', props, { ...drawer.getBackdropProps(), hidden: false }, merged)}
        </Portal>
      )
    },
  )

export type DrawerContentOptions = PopupContentOptions

export type DrawerContentProps = PartProps<'div', DrawerContentOptions>

/** The panel. On the page only while the drawer is open. */
export const DrawerContent: PartComponent<'div', DrawerContentOptions> = /* @__PURE__ */ definePart<
  'div',
  DrawerContentOptions
>('DrawerContent', (props, ref) => {
  const drawer = useDrawerContext('DrawerContent')
  return usePopup(drawer.open, props, ref, drawer.getPositionerProps, drawer.getContentProps)
})

export type DrawerTitleProps = PartProps<'h2'>

/** The name of the panel for screen readers. Without it, give `DrawerContent` an `aria-label`. */
export const DrawerTitle: PartComponent<'h2'> = /* @__PURE__ */ definePart<'h2'>(
  'DrawerTitle',
  (props, ref) =>
    renderPart('h2', props, { ...useDrawerContext('DrawerTitle').getTitleProps() }, ref),
)

export type DrawerDescriptionProps = PartProps<'p'>

export const DrawerDescription: PartComponent<'p'> = /* @__PURE__ */ definePart<'p'>(
  'DrawerDescription',
  (props, ref) =>
    renderPart('p', props, { ...useDrawerContext('DrawerDescription').getDescriptionProps() }, ref),
)

export type DrawerCloseProps = PartProps<'button'>

/** Closes the drawer. `event.preventDefault()` in its click handler keeps it open. */
export const DrawerClose: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'DrawerClose',
  (props, ref) =>
    renderPart('button', props, { ...useDrawerContext('DrawerClose').getCloseProps() }, ref),
)

interface DrawerTexts {
  /** Content of the button that opens the drawer. Leave it out to open with `open`. */
  trigger?: ReactNode
  /** The heading of the panel; it names it for screen readers. */
  title: ReactNode
  /** The text under the title; screen readers read it when the drawer opens. */
  description?: ReactNode
}

export type DrawerProps = DrawerRootProps &
  DrawerTexts &
  Omit<ComponentPropsWithRef<'div'>, keyof DrawerRootProps | keyof DrawerTexts>

const rootKeys: Record<keyof UseDrawerOptions, true> = { ...drawerOptionKeys, onOpenChange: true }

/**
 * A whole drawer in one element. Other attributes, such as `className`, go to the panel.
 *
 * @example
 * ```tsx
 * <Drawer trigger="Order 1024" title="Order 1024" description="Paid, not shipped yet.">
 *   <DrawerClose>Close</DrawerClose>
 * </Drawer>
 * ```
 */
export const Drawer: (props: DrawerProps) => ReactNode = /* @__PURE__ */ definePart(
  'Drawer',
  (props, ref) => {
    const { trigger, title, description, children, api, ...rest } = props as unknown as DrawerProps
    const [root, content] = splitProps<UseDrawerOptions>(rest, rootKeys)
    return (
      <DrawerRoot api={api} {...root}>
        {isShown(trigger) && <DrawerTrigger>{trigger}</DrawerTrigger>}
        <DrawerBackdrop />
        <DrawerContent {...content} ref={ref as never}>
          {isShown(title) && <DrawerTitle>{title}</DrawerTitle>}
          {isShown(description) && <DrawerDescription>{description}</DrawerDescription>}
          {children}
        </DrawerContent>
      </DrawerRoot>
    )
  },
) as never
