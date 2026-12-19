/**
 * A question before something that cannot be undone.
 *
 * @packageDocumentation
 */

import { computed, h, mergeProps, onBeforeUnmount, ref, watch } from 'vue'
import { Button, type ButtonProps } from './button'
import { Dialog, DialogClose, type DialogProps, type DialogSlots } from './dialog'
import { useControlled } from './internal/controlled'
import { anyProp, type Constructor, define, optionalBoolean } from './internal/part'
import { useTexts } from './internal/texts'

export type { ButtonProps }

export interface ConfirmDialogOptions {
  /**
   * Called when the user agrees. A promise keeps the dialog open, with a working button,
   * until it is done. Return `false`, or a promise of it, to keep the dialog open after
   * that too, for example to show an error in the slot. It also stays open if the promise
   * fails. That error is not caught here: it reaches `app.config.errorHandler`.
   */
  onConfirm?: (() => unknown) | undefined
  /** Default: the provider's texts, else `Confirm`. Better is the action itself: `Delete`. */
  confirmLabel?: string | undefined
  /** Default: the provider's texts, else `Cancel`. */
  cancelLabel?: string | undefined
  /** Attributes of the button that confirms, such as `class`. */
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
 * ```vue
 * <ConfirmDialog
 *   trigger="Delete"
 *   title="Delete the file?"
 *   confirm-label="Delete"
 *   @confirm="() => api.remove(id)"
 * />
 * ```
 */
export const ConfirmDialog: Constructor<{ $props: ConfirmDialogProps; $slots: DialogSlots }> =
  /* @__PURE__ */ define(
    'ConfirmDialog',
    {
      open: optionalBoolean,
      defaultOpen: optionalBoolean,
      closeOnEscape: optionalBoolean,
      // A prop and not an event: what it returns is needed.
      onConfirm: anyProp,
      confirmLabel: anyProp,
      cancelLabel: anyProp,
      confirmProps: anyProp,
      cancelProps: anyProp,
    },
    ['update:open'],
    (props, { attrs, slots, emit }) => {
      const texts = useTexts()
      const controlled = useControlled(() => props.open as boolean | undefined, false)
      const own = ref(Boolean(props.defaultOpen))
      const isOpen = computed(() => controlled.value ?? own.value)
      const pending = ref(false)
      /** The answer that is being worked on. It counts only while the same question is open. */
      let answer: object | null = null

      const forget = () => {
        answer = null
        pending.value = false
      }
      watch(isOpen, forget, { flush: 'sync' })
      onBeforeUnmount(forget)

      const setOpen = (next: boolean) => {
        own.value = next
        emit('update:open', next)
      }
      const confirm = async () => {
        if (answer) return
        const current = {}
        answer = current
        try {
          let result = (props as ConfirmDialogOptions).onConfirm?.()
          if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') {
            pending.value = true
            result = await result
          }
          if (answer === current && result !== false) setOpen(false)
        } finally {
          if (answer === current) forget()
        }
      }

      return () => {
        const { confirmLabel, cancelLabel, confirmProps, cancelProps } =
          props as ConfirmDialogOptions
        return h(
          Dialog,
          {
            ...attrs,
            role: 'alertdialog',
            open: isOpen.value,
            'onUpdate:open': setOpen,
            closeOnEscape: pending.value ? false : (props.closeOnEscape as boolean | undefined),
          },
          {
            ...slots,
            default: () => [
              slots.default?.(),
              h('div', { 'data-shapeon': 'confirm-dialog-actions' }, [
                h(
                  DialogClose,
                  {
                    as: Button,
                    disabled: pending.value,
                    ...cancelProps,
                    'data-shapeon': 'confirm-dialog-cancel',
                  },
                  { default: () => cancelLabel ?? texts.value.confirmDialog.cancel },
                ),
                h(
                  Button,
                  mergeProps(
                    { loading: pending.value },
                    (confirmProps ?? {}) as Record<string, unknown>,
                    {
                      'data-shapeon': 'confirm-dialog-confirm',
                      onClick: (event: Event) => {
                        if (!event.defaultPrevented) return confirm()
                      },
                    },
                  ) as never,
                  { default: () => confirmLabel ?? texts.value.confirmDialog.confirm },
                ),
              ]),
            ],
          },
        )
      }
    },
  )
