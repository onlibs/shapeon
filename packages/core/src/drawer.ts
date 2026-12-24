import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/drawer'
import { type Attrs, type Defined, keysOf, type Normalize, partsOf, plain } from './attrs'
import { afterExit } from './exit'
import { keepOpenForToasts } from './outside'

/** The edge of the screen a drawer comes from. `start` and `end` follow the direction of the text. */
export type DrawerSide = 'start' | 'end' | 'top' | 'bottom'

export interface DrawerOptions {
  /** Whether the drawer is open. Set it together with the change handler to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /** The edge it comes from. Default `end`: at the right of a left-to-right page. */
  side?: DrawerSide | undefined
  /**
   * Blocks the page behind: focus stays inside, the page does not scroll and screen readers
   * do not leave it. Default true.
   */
  modal?: boolean | undefined
  /** `alertdialog` for a question that must be answered. */
  role?: 'dialog' | 'alertdialog' | undefined
  /** Default true. */
  closeOnEscape?: boolean | undefined
  /** Close on a click or focus outside. Default true, false for `alertdialog`. */
  closeOnInteractOutside?: boolean | undefined
  /** The element that gets focus on opening. Default: the first one that can have it. */
  initialFocus?: (() => HTMLElement | null) | undefined
  /** The element that gets focus on closing. Default: the one that had it before. */
  finalFocus?: (() => HTMLElement | null) | undefined
  /** Direction of the text: where `start` and `end` are. Default: that of `<html>`. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const drawerOptionKeys: Record<keyof DrawerOptions, true> =
  /* @__PURE__ */ keysOf<DrawerOptions>(() => ({
    open: true,
    defaultOpen: true,
    side: true,
    modal: true,
    role: true,
    closeOnEscape: true,
    closeOnInteractOutside: true,
    initialFocus: true,
    finalFocus: true,
    dir: true,
  }))

type Transition = { guard?: unknown; target?: string; actions?: string[] }

/**
 * The engine leaves its closing state on an event that nothing here sends, so it would hold on
 * to the closed content until it opens again. It waits for the CSS animation instead, as the
 * parts on the page do. The app hears of the close once, when it is asked for: the engine told
 * it again at the end, and only then after a swipe. And after a swipe the engine counts on the
 * app to close it; one that keeps it open (unsaved changes) gets it back in place.
 */
function closeAfterExit({ states, implementations, ...rest }: Machine): Machine {
  const end = states.closing.on?.ANIMATION_END as Transition
  const up = [states.open.on?.POINTER_UP as Transition | Transition[]].flat()
  const pointerUp = up.map((transition) =>
    transition.target === 'closing' && !transition.actions?.includes('invokeOnClose')
      ? { ...transition, actions: [...(transition.actions ?? []), 'invokeOnClose'] }
      : transition,
  )
  type Effect = NonNullable<NonNullable<typeof implementations>['effects']>[string]
  type Action = NonNullable<NonNullable<typeof implementations>['actions']>[string]
  const scheduleSnapBack: Action = ({ refs, send, prop }) => {
    refs.get('snapBackFrame').request(() => {
      // A frame later the app has answered: still open means it keeps the drawer.
      if (prop('open')) send({ type: 'SNAP_BACK' })
    })
  }
  const trackExitAnimation: Effect = ({ scope, send }) => {
    // Shapeon gives the engine no ids of its own: this is the engine's id of the content.
    const content = scope.getById(`drawer:${scope.id}:content`)
    if (!content) return send({ type: 'ANIMATION_END' })
    return afterExit(content, () => send({ type: 'ANIMATION_END' }))
  }
  return {
    ...rest,
    states: {
      ...states,
      open: { ...states.open, on: { ...states.open.on, POINTER_UP: pointerUp } },
      closing: {
        ...states.closing,
        on: {
          ...states.closing.on,
          ANIMATION_END: {
            ...end,
            actions: end.actions?.filter((action) => action !== 'invokeOnClose'),
          },
        },
      },
    },
    implementations: {
      ...implementations,
      effects: { ...implementations?.effects, trackExitAnimation },
      actions: { ...implementations?.actions, scheduleSnapBack },
    },
  } as Machine
}

export const drawerMachine: Machine = /* @__PURE__ */ closeAfterExit(machine)

/**
 * What Shapeon gives the engine. Its snap points are left out: their types say `null` where the
 * engine wants a point, and Shapeon does not set them.
 */
type MachineProps = Omit<EngineProps, 'snapPoint' | 'defaultSnapPoint'>

/** The engine names the side by the way a swipe closes it. */
const swipes = { start: 'start', end: 'end', top: 'up', bottom: 'down' } as const

/** Without `dir` the engine takes the page as left to right: Shapeon reads it from `<html>`. */
const flipped = { start: 'end', end: 'start', up: 'up', down: 'down' } as const

/** Options for the engine. The names of the engine stay in this file. */
export function drawerMachineProps(
  id: string,
  options: DrawerOptions,
  onOpenChange: (open: boolean) => void,
): Defined<MachineProps> {
  const { side, initialFocus, finalFocus, ...rest } = options
  const swipe = swipes[side ?? 'end'] ?? 'end'
  const rtlPage = !rest.dir && typeof document !== 'undefined' && document.dir === 'rtl'
  return {
    ...rest,
    id,
    swipeDirection: rtlPage ? flipped[swipe] : swipe,
    // As with a dialog: a question that must be answered does not go away on a click outside.
    closeOnInteractOutside:
      rest.closeOnInteractOutside ?? (rest.role === 'alertdialog' ? false : undefined),
    initialFocusEl: initialFocus,
    finalFocusEl: finalFocus,
    onOpenChange: (details) => onOpenChange(details.open),
    onInteractOutside: keepOpenForToasts,
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<MachineProps>
}

export interface DrawerApi<Props = Attrs> {
  /** Whether the drawer is open. */
  open: boolean
  /** Whether it blocks the page behind; only then is there a backdrop. */
  modal: boolean
  /** Opens or closes the drawer. */
  setOpen(open: boolean): void
  getTriggerProps(): Props
  getBackdropProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getTitleProps(): Props
  getDescriptionProps(): Props
  getCloseProps(): Props
}

export function connectDrawer<Props = Attrs>(
  service: Service,
  normalize: Normalize,
): DrawerApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('drawer', normalize)
  return {
    open: api.open,
    modal: api.modal,
    setOpen: api.setOpen,
    getTriggerProps: () => part('trigger', api.getTriggerProps()),
    getBackdropProps: () => part('backdrop', api.getBackdropProps()),
    getPositionerProps: () => part('positioner', api.getPositionerProps()),
    getContentProps: () => part('content', api.getContentProps()),
    getTitleProps: () => part('title', api.getTitleProps()),
    getDescriptionProps: () => part('description', api.getDescriptionProps()),
    getCloseProps: () => {
      const attrs = api.getCloseTriggerProps() as Attrs
      const close = attrs.onClick as (event: unknown) => void
      // As with a dialog, `event.preventDefault()` in the app's handler keeps it open.
      return part('close', attrs, {
        onClick: (event: { defaultPrevented?: boolean }) => {
          if (!event.defaultPrevented) close(event)
        },
      })
    },
  }
}
