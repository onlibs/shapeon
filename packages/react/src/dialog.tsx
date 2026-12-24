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
  dialogOptionKeys,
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

export type { DialogApi, DialogOptions, PortalTarget }

export interface UseDialogOptions extends DialogOptions {
  /** Called when it opens or closes. */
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

export interface DialogRootProps extends UseDialogOptions, GivenApi<UseDialogReturn> {
  /** The parts: the trigger, the content and the rest. */
  children?: ReactNode
}

/** Holds the state. Renders no element. */
export function DialogRoot({ children, api, ...options }: DialogRootProps): ReactNode {
  const dialog = useGiven('DialogRoot', api, useDialog, options)
  return <DialogContext.Provider value={dialog}>{children}</DialogContext.Provider>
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

/** The layer between the page and the dialog. Only with a modal dialog. */
export const DialogBackdrop: PartComponent<'div', DialogBackdropOptions> =
  /* @__PURE__ */ definePart<'div', DialogBackdropOptions>(
    'DialogBackdrop',
    ({ portal, ...props }, ref) => {
      const dialog = useDialogContext('DialogBackdrop')
      const presence = usePresence(dialog.open)
      const merged = useMergedRef(ref, presence.ref)
      // A dialog that leaves the page usable has nothing between them.
      if (!presence.present || !dialog.modal) return null
      return (
        <Portal target={(portal as PortalTarget | undefined) ?? true}>
          {renderPart('div', props, { ...dialog.getBackdropProps(), hidden: false }, merged)}
        </Portal>
      )
    },
  )

export type DialogContentOptions = PopupContentOptions

export type DialogContentProps = PartProps<'div', DialogContentOptions>

/** The window. On the page only while the dialog is open. */
export const DialogContent: PartComponent<'div', DialogContentOptions> = /* @__PURE__ */ definePart<
  'div',
  DialogContentOptions
>('DialogContent', (props, ref) => {
  const dialog = useDialogContext('DialogContent')
  return usePopup(dialog.open, props, ref, dialog.getPositionerProps, dialog.getContentProps)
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

interface DialogTexts {
  /** Content of the button that opens the dialog. Leave it out to open with `open`. */
  trigger?: ReactNode
  /** The heading of the dialog; it names the dialog for screen readers. */
  title: ReactNode
  /** The text under the title; screen readers read it when the dialog opens. */
  description?: ReactNode
}

export type DialogProps = DialogRootProps &
  DialogTexts &
  Omit<ComponentPropsWithRef<'div'>, keyof DialogRootProps | keyof DialogTexts>

const rootKeys: Record<keyof UseDialogOptions, true> = { ...dialogOptionKeys, onOpenChange: true }

/**
 * A whole dialog in one element. Other attributes, such as `className`, go to the window.
 *
 * @example
 * ```tsx
 * <Dialog trigger="Delete" title="Delete the file?" description="This cannot be undone.">
 *   <DialogClose>Cancel</DialogClose>
 * </Dialog>
 * ```
 */
export const Dialog: (props: DialogProps) => ReactNode = /* @__PURE__ */ definePart(
  'Dialog',
  (props, ref) => {
    const { trigger, title, description, children, api, ...rest } = props as unknown as DialogProps
    const [root, content] = splitProps<UseDialogOptions>(rest, rootKeys)
    return (
      <DialogRoot api={api} {...root}>
        {isShown(trigger) && <DialogTrigger>{trigger}</DialogTrigger>}
        <DialogBackdrop />
        <DialogContent {...content} ref={ref as never}>
          {isShown(title) && <DialogTitle>{title}</DialogTitle>}
          {isShown(description) && <DialogDescription>{description}</DialogDescription>}
          {children}
        </DialogContent>
      </DialogRoot>
    )
  },
) as never
