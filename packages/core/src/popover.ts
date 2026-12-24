import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/popover'
import { type Attrs, type Defined, keysOf, type Normalize, partsOf, plain } from './attrs'
import { keepOpenForToasts } from './outside'
import { type Placement, type PopupOptions, popupOptionKeys, positionerStyle } from './popup'

export interface PopoverOptions extends PopupOptions {
  /** Default `bottom`. */
  placement?: Placement | undefined
  /**
   * Blocks the page behind: focus stays inside, the page does not scroll and screen readers
   * do not leave it. Default false.
   */
  modal?: boolean | undefined
  /** Default true. */
  closeOnEscape?: boolean | undefined
  /** Close on a click or focus outside. Default true. */
  closeOnInteractOutside?: boolean | undefined
  /** The element that gets focus on opening. Default: the first one that can have it. */
  initialFocus?: (() => HTMLElement | null) | undefined
  /** The element that gets focus on closing. Default: the trigger. */
  finalFocus?: (() => HTMLElement | null) | undefined
}

export const popoverOptionKeys: Record<keyof PopoverOptions, true> =
  /* @__PURE__ */ keysOf<PopoverOptions>(() => ({
    ...popupOptionKeys,
    placement: true,
    modal: true,
    closeOnEscape: true,
    closeOnInteractOutside: true,
    initialFocus: true,
    finalFocus: true,
  }))

export const popoverMachine: Machine = machine

/** Options for the engine. The names of the engine stay in this file. */
export function popoverMachineProps(
  id: string,
  options: PopoverOptions,
  onOpenChange: (open: boolean) => void,
): Defined<EngineProps> {
  const { placement, offset, initialFocus, finalFocus, ...rest } = options
  return {
    ...rest,
    id,
    initialFocusEl: initialFocus,
    finalFocusEl: finalFocus,
    positioning: { placement: placement ?? 'bottom', gutter: offset ?? 8 },
    onOpenChange: (details) => onOpenChange(details.open),
    onInteractOutside: keepOpenForToasts,
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface PopoverApi<Props = Attrs> {
  /** Whether the popover is open. */
  open: boolean
  /** Opens or closes the popover. */
  setOpen(open: boolean): void
  getTriggerProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getTitleProps(): Props
  getDescriptionProps(): Props
  getCloseProps(): Props
}

export function connectPopover<Props = Attrs>(
  service: Service,
  normalize: Normalize,
): PopoverApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('popover', normalize)
  return {
    open: api.open,
    setOpen: api.setOpen,
    getTriggerProps: () => part('trigger', api.getTriggerProps()),
    getPositionerProps: () => {
      const attrs = api.getPositionerProps() as Attrs
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () => part('content', api.getContentProps()),
    getTitleProps: () => part('title', api.getTitleProps()),
    getDescriptionProps: () => part('description', api.getDescriptionProps()),
    // The engine names it "close" in English, over the words on the button: they name it.
    getCloseProps: () => part('close', api.getCloseTriggerProps(), { 'aria-label': undefined }),
  }
}
