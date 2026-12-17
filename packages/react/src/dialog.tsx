/**
 * A window over the page: focus stays inside and returns when it closes.
 *
 * @packageDocumentation
 */

import {
  connectDialog,
  type DialogApi,
  type DialogOptions,
  dialogMachine,
  dialogMachineProps,
  missingRoot,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import { createContext, type HTMLAttributes, type ReactNode, useContext, useId } from 'react'
import { useControlled } from './internal/controlled'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { Portal, type PortalTarget, useMergedRef, usePresence } from './internal/popup'

export type { DialogApi, DialogOptions, PortalTarget }

export interface UseDialogOptions extends DialogOptions {
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a dialog, for your own markup. */
export type UseDialogReturn = DialogApi<HTMLAttributes<HTMLElement>>

/** The dialog without components: spread the attributes on your own elements. */
export function useDialog(options: UseDialogOptions = {}): UseDialogReturn {
  const { onOpenChange, ...rest } = options
  rest.open = useControlled(rest.open, false)
  const service = useMachine(
    dialogMachine,
    dialogMachineProps(useId(), rest, (open) => onOpenChange?.(open)),
  )
  return connectDialog(service, normalizeProps)
}

const DialogContext = /* @__PURE__ */ createContext<UseDialogReturn | null>(null)

function useDialogContext(part: string): UseDialogReturn {
  const dialog = useContext(DialogContext)
  if (!dialog) throw missingRoot(part, 'DialogRoot')
  return dialog
}

export interface DialogRootProps extends UseDialogOptions {
  children?: ReactNode
}

/** Holds the state. Renders no element. */
export function DialogRoot({ children, ...options }: DialogRootProps): ReactNode {
  return <DialogContext.Provider value={useDialog(options)}>{children}</DialogContext.Provider>
}

export type DialogTriggerProps = PartProps<'button'>

/** Opens the dialog. `as={Button}` draws it as your button. */
export const DialogTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'DialogTrigger',
  (props, ref) =>
    renderPart('button', props, { ...useDialogContext('DialogTrigger').getTriggerProps() }, ref),
)

export interface DialogBackdropOptions {
  /** Default true: rendered at the end of `<body>`, above everything. */
  portal?: PortalTarget | undefined
}

export type DialogBackdropProps = PartProps<'div', DialogBackdropOptions>

/** The layer between the page and the dialog. */
export const DialogBackdrop: PartComponent<'div', DialogBackdropOptions> =
  /* @__PURE__ */ definePart<'div', DialogBackdropOptions>(
    'DialogBackdrop',
    ({ portal, ...props }, ref) => {
      const dialog = useDialogContext('DialogBackdrop')
      const presence = usePresence(dialog.open)
      const merged = useMergedRef(ref, presence.ref)
      if (!presence.present) return null
      return (
        <Portal target={(portal as PortalTarget | undefined) ?? true}>
          {renderPart('div', props, { ...dialog.getBackdropProps(), hidden: false }, merged)}
        </Portal>
      )
    },
  )

export interface DialogContentOptions extends DialogBackdropOptions {
  /** Attributes of the element around the window, which places it on the screen. */
  positionerProps?: HTMLAttributes<HTMLDivElement> | undefined
}

export type DialogContentProps = PartProps<'div', DialogContentOptions>

/** The window. On the page only while the dialog is open. */
export const DialogContent: PartComponent<'div', DialogContentOptions> = /* @__PURE__ */ definePart<
  'div',
  DialogContentOptions
>('DialogContent', ({ portal, positionerProps, ...props }, ref) => {
  const dialog = useDialogContext('DialogContent')
  const presence = usePresence(dialog.open)
  const merged = useMergedRef(ref, presence.ref)
  if (!presence.present) return null
  return (
    <Portal target={(portal as PortalTarget | undefined) ?? true}>
      {renderPart(
        'div',
        (positionerProps as Record<string, unknown> | undefined) ?? {},
        { ...dialog.getPositionerProps() },
        null,
        renderPart('div', props, { ...dialog.getContentProps(), hidden: false }, merged),
      )}
    </Portal>
  )
})

export type DialogTitleProps = PartProps<'h2'>

/** The name of the dialog for screen readers. Without it, give `DialogContent` an `aria-label`. */
export const DialogTitle: PartComponent<'h2'> = /* @__PURE__ */ definePart<'h2'>(
  'DialogTitle',
  (props, ref) =>
    renderPart('h2', props, { ...useDialogContext('DialogTitle').getTitleProps() }, ref),
)

export type DialogDescriptionProps = PartProps<'p'>

export const DialogDescription: PartComponent<'p'> = /* @__PURE__ */ definePart<'p'>(
  'DialogDescription',
  (props, ref) =>
    renderPart('p', props, { ...useDialogContext('DialogDescription').getDescriptionProps() }, ref),
)

export type DialogCloseProps = PartProps<'button'>

/** Closes the dialog. `event.preventDefault()` in its click handler keeps it open. */
export const DialogClose: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'DialogClose',
  (props, ref) =>
    renderPart('button', props, { ...useDialogContext('DialogClose').getCloseProps() }, ref),
)

export interface DialogProps extends DialogRootProps {
  /** Content of the button that opens the dialog. Leave it out to open with `open`. */
  trigger?: ReactNode
  title: ReactNode
  description?: ReactNode
}

/**
 * A whole dialog in one element.
 *
 * @example
 * ```tsx
 * <Dialog trigger="Delete" title="Delete the file?" description="This cannot be undone.">
 *   <DialogClose>Cancel</DialogClose>
 * </Dialog>
 * ```
 */
export function Dialog({
  trigger,
  title,
  description,
  children,
  ...options
}: DialogProps): ReactNode {
  return (
    <DialogRoot {...options}>
      {trigger != null && <DialogTrigger>{trigger}</DialogTrigger>}
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        {description != null && <DialogDescription>{description}</DialogDescription>}
        {children}
      </DialogContent>
    </DialogRoot>
  )
}
