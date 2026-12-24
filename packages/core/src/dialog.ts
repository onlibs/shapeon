import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/dialog'
import { trapFocus } from '@zag-js/focus-trap'
import { type Attrs, type Defined, type Normalize, partsOf, plain } from './attrs'
import { keepOpenForToasts, modal } from './outside'

export interface DialogOptions {
  /** Whether the dialog is open. Set it together with the change handler to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /**
   * Blocks the page behind: focus stays inside, the page does not scroll and screen
   * readers do not leave the dialog. Default true.
   */
  modal?: boolean | undefined
  /** `alertdialog` for a question that must be answered: an outside click does not close it. */
  role?: 'dialog' | 'alertdialog' | undefined
  /** Default true. */
  closeOnEscape?: boolean | undefined
  /** Close on a click or focus outside. Default true, false for `alertdialog` and non-modal. */
  closeOnInteractOutside?: boolean | undefined
  /** The element that gets focus on opening. Default: the first one that can have it. */
  initialFocus?: (() => HTMLElement | null) | undefined
  /** The element that gets focus on closing. Default: the one that had it before. */
  finalFocus?: (() => HTMLElement | null) | undefined
  /** Direction of the text and of the arrow keys. Default: that of the page. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const dialogOptionKeys: Record<keyof DialogOptions, true> = {
  open: true,
  defaultOpen: true,
  modal: true,
  role: true,
  closeOnEscape: true,
  closeOnInteractOutside: true,
  initialFocus: true,
  finalFocus: true,
  dir: true,
}

export const dialogMachine: Machine = machine

/** Options for the engine. The names of the engine stay in this file. */
export function dialogMachineProps(
  id: string,
  options: DialogOptions,
  onOpenChange: (open: boolean) => void,
): Defined<EngineProps> {
  const { initialFocus, finalFocus, ...rest } = options
  modal.trapFocus = trapFocus
  return {
    ...rest,
    id,
    initialFocusEl: initialFocus,
    finalFocusEl: finalFocus,
    onOpenChange: (details) => onOpenChange(details.open),
    onInteractOutside: keepOpenForToasts,
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface DialogApi<Props = Attrs> {
  /** Whether the dialog is open. */
  open: boolean
  /** Whether it blocks the page behind; only then is there a backdrop. */
  modal: boolean
  /** Opens or closes the dialog. */
  setOpen(open: boolean): void
  getTriggerProps(): Props
  getBackdropProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getTitleProps(): Props
  getDescriptionProps(): Props
  getCloseProps(): Props
}

export function connectDialog<Props = Attrs>(
  service: Service,
  normalize: Normalize,
): DialogApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('dialog', normalize)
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
    getCloseProps: () => part('close', api.getCloseTriggerProps()),
  }
}
