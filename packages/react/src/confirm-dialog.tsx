/**
 * A question before something that cannot be undone.
 *
 * @packageDocumentation
 */

import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Button, type ButtonProps } from './button'
import { Dialog, DialogClose, type DialogProps } from './dialog'
import { useControlled } from './internal/controlled'
import { definePart } from './internal/part'
import { useTexts } from './internal/texts'

export type { ButtonProps }

export interface ConfirmDialogOptions {
  /**
   * Called when the user agrees. A promise keeps the dialog open, with a working button,
   * until it is done. Return `false`, or a promise of it, to keep the dialog open after
   * that too, for example to show an error in `children`. It also stays open if the promise
   * fails. That error is not caught here: it reaches the app as an unhandled rejection.
   */
  onConfirm?: (() => unknown) | undefined
  /** Default: the provider's texts, else `Confirm`. Better is the action itself: `Delete`. */
  confirmLabel?: ReactNode
  /** Default: the provider's texts, else `Cancel`. */
  cancelLabel?: ReactNode
  /** Attributes of the button that confirms, such as `className`. */
  confirmProps?: Omit<ButtonProps, 'as'> | undefined
  /** Attributes of the button that cancels. */
  cancelProps?: Omit<ButtonProps, 'as'> | undefined
}

export type ConfirmDialogProps = ConfirmDialogOptions &
  // No `api`: it holds its own state, `open` works it from outside.
  Omit<DialogProps, keyof ConfirmDialogOptions | 'role' | 'api'>

/**
 * A whole dialog with two buttons. Focus starts on the one that cancels, and a click
 * outside does not close it.
 *
 * @example
 * ```tsx
 * <ConfirmDialog
 *   trigger="Delete"
 *   title="Delete the file?"
 *   confirmLabel="Delete"
 *   onConfirm={() => api.remove(id)}
 * />
 * ```
 */
export const ConfirmDialog: (props: ConfirmDialogProps) => ReactNode = /* @__PURE__ */ definePart(
  'ConfirmDialog',
  (props, ref) => {
    const {
      onConfirm,
      confirmLabel,
      cancelLabel,
      confirmProps,
      cancelProps,
      open,
      defaultOpen,
      onOpenChange,
      closeOnEscape,
      children,
      ...dialog
    } = props as unknown as ConfirmDialogProps
    const texts = useTexts().confirmDialog
    const controlled = useControlled(open, false)
    const [own, setOwn] = useState(defaultOpen ?? false)
    const isOpen = controlled ?? own
    const [pending, setPending] = useState(false)
    /** The answer that is being worked on. It counts only while the same question is open. */
    const answer = useRef<object | null>(null)

    useEffect(() => {
      if (!isOpen) return
      return () => {
        answer.current = null
        setPending(false)
      }
    }, [isOpen])

    const setOpen = (next: boolean) => {
      setOwn(next)
      onOpenChange?.(next)
    }
    const confirm = async () => {
      if (answer.current) return
      const current = {}
      answer.current = current
      try {
        let result = onConfirm?.()
        if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') {
          setPending(true)
          result = await result
        }
        if (answer.current === current && result !== false) setOpen(false)
      } finally {
        if (answer.current === current) {
          answer.current = null
          setPending(false)
        }
      }
    }

    return (
      <Dialog
        {...dialog}
        ref={ref as never}
        role="alertdialog"
        open={isOpen}
        onOpenChange={setOpen}
        closeOnEscape={pending ? false : closeOnEscape}
      >
        {children}
        <div data-shapeon="confirm-dialog-actions">
          <DialogClose
            as={Button}
            disabled={pending}
            {...cancelProps}
            data-shapeon="confirm-dialog-cancel"
          >
            {cancelLabel ?? texts.cancel}
          </DialogClose>
          <Button
            loading={pending}
            {...confirmProps}
            data-shapeon="confirm-dialog-confirm"
            onClick={(event) => {
              confirmProps?.onClick?.(event)
              if (!event.defaultPrevented) return confirm()
            }}
          >
            {confirmLabel ?? texts.confirm}
          </Button>
        </div>
      </Dialog>
    )
  },
) as never
