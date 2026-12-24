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

export type { DialogApi, DialogOptions, PortalTarget }

export interface UseDialogOptions extends DialogOptions {
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a dialog, for your own markup. */
export type UseDialogReturn = ComputedRef<DialogApi<HTMLAttributes>>

/** The dialog without components: bind the attributes to your own elements with `v-bind`. */
export function useDialog(options: MaybeRefOrGetter<UseDialogOptions> = {}): UseDialogReturn {
  const id = useId()
  const open = useControlled(() => toValue(options).open, false)
  const service = useMachine(
    dialogMachine,
    computed(() => {
      const { onOpenChange: _, ...rest } = toValue(options)
      return dialogMachineProps(id, { ...rest, open: open.value }, (isOpen) =>
        toValue(options).onOpenChange?.(isOpen),
      )
    }),
  )
  return computed(() => connectDialog<HTMLAttributes>(service, normalizeProps))
}

const dialogKey: InjectionKey<UseDialogReturn> = /* @__PURE__ */ Symbol('shapeon-dialog')

function useDialogContext(part: string): UseDialogReturn {
  const dialog = inject(dialogKey, null)
  if (!dialog) throw missingRoot(part, 'DialogRoot')
  return dialog
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const dialogProps = {
  api: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  modal: optionalBoolean,
  role: anyProp,
  closeOnEscape: optionalBoolean,
  closeOnInteractOutside: optionalBoolean,
  initialFocus: anyProp,
  finalFocus: anyProp,
  dir: anyProp,
}

export interface DialogRootProps extends DialogOptions, GivenApi<UseDialogReturn> {
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

/** Holds the state. Renders no element. */
export const DialogRoot: Constructor<{ $props: DialogRootProps; $slots: DefaultSlot }> =
  /* @__PURE__ */ define('DialogRoot', dialogProps, ['update:open'], (props, { slots, emit }) => {
    const dialog = useGiven('DialogRoot', props, () =>
      useDialog(() => {
        const { as: _, api: _api, ...options } = props
        return { ...options, onOpenChange: (open) => emit('update:open', open) }
      }),
    )
    provide(dialogKey, dialog)
    return () => slots.default?.()
  })

/** Defines a part that only needs its attributes from the dialog. */
function defineDialogPart<T>(
  name: string,
  tag: string,
  getProps: (dialog: DialogApi<HTMLAttributes>) => HTMLAttributes,
): T {
  return define<T>(name, {}, [], (props, { attrs, slots }) => {
    const dialog = useDialogContext(name)
    return () => renderPart(tag, props.as, attrs, raw(getProps(dialog.value)), slots.default)
  })
}

export type DialogTriggerProps = PartProps<'button'>

/** Opens the dialog. `:as="Button"` draws it as your button. */
export const DialogTrigger: PartComponent<'button'> = /* @__PURE__ */ defineDialogPart(
  'DialogTrigger',
  'button',
  (dialog) => dialog.getTriggerProps(),
)

export interface DialogBackdropOptions {
  /** Default true: rendered at the end of `<body>`, above everything. */
  portal?: PortalTarget | undefined
}

export type DialogBackdropProps = PartProps<'div', DialogBackdropOptions>

/** The layer between the page and the dialog. Only with a modal dialog. */
export const DialogBackdrop: PartComponent<'div', DialogBackdropOptions> = /* @__PURE__ */ define(
  'DialogBackdrop',
  { portal: anyProp },
  [],
  (props, { attrs, slots }) => {
    const dialog = useDialogContext('DialogBackdrop')
    const presence = usePresence(() => dialog.value.open)
    const mounted = useMounted()
    const setElement = (target: unknown) => {
      presence.setElement(target)
      // Vue can put the window on the page first; the layer would then lie over it.
      const layer = (target as { $el?: Node } | null)?.$el ?? (target as Node | null)
      const window = document.getElementById(String(dialog.value.getPositionerProps().id))
      if (!layer || !window || layer.parentNode !== window.parentNode) return
      if (layer.compareDocumentPosition(window) & Node.DOCUMENT_POSITION_PRECEDING)
        window.before(layer)
    }
    // A dialog that leaves the page usable has nothing between them.
    return () =>
      presence.present.value && dialog.value.modal
        ? renderPortal(props.portal as PortalTarget | undefined, mounted.value, () =>
            renderPart(
              'div',
              props.as,
              attrs,
              { ...raw(dialog.value.getBackdropProps()), hidden: false, ref: setElement },
              slots.default,
            ),
          )
        : null
  },
)

export type DialogContentOptions = PopupContentOptions

export type DialogContentProps = PartProps<'div', DialogContentOptions>

/** The window. On the page only while the dialog is open. */
export const DialogContent: PartComponent<'div', DialogContentOptions> = /* @__PURE__ */ define(
  'DialogContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const dialog = useDialogContext('DialogContent')
    return usePopup(
      () => dialog.value.open,
      props,
      attrs,
      () => dialog.value.getPositionerProps(),
      () => dialog.value.getContentProps(),
      () => slots.default?.(),
    )
  },
)

export type DialogTitleProps = PartProps<'h2'>

/** The name of the dialog for screen readers. Without it, give `DialogContent` an `aria-label`. */
export const DialogTitle: PartComponent<'h2'> = /* @__PURE__ */ defineDialogPart(
  'DialogTitle',
  'h2',
  (dialog) => dialog.getTitleProps(),
)

export type DialogDescriptionProps = PartProps<'p'>

export const DialogDescription: PartComponent<'p'> = /* @__PURE__ */ defineDialogPart(
  'DialogDescription',
  'p',
  (dialog) => dialog.getDescriptionProps(),
)

export type DialogCloseProps = PartProps<'button'>

/** Closes the dialog. `event.preventDefault()` in its click handler keeps it open. */
export const DialogClose: PartComponent<'button'> = /* @__PURE__ */ defineDialogPart(
  'DialogClose',
  'button',
  (dialog) => dialog.getCloseProps(),
)

interface DialogTexts {
  /** Text of the button that opens the dialog. Leave it out to open with `v-model:open`. */
  trigger?: string | undefined
  title?: string | undefined
  description?: string | undefined
}

export type DialogProps = DialogRootProps &
  DialogTexts &
  Omit<HTMLAttributes, keyof DialogRootProps | keyof DialogTexts>

export interface DialogSlots extends DefaultSlot {
  trigger?: (() => VNodeChild) | undefined
  title?: (() => VNodeChild) | undefined
  description?: (() => VNodeChild) | undefined
}

/**
 * A whole dialog in one element. Each text can also be a slot. Other attributes, such as
 * `class`, go to the window.
 *
 * @example
 * ```vue
 * <Dialog trigger="Delete" title="Delete the file?" description="This cannot be undone.">
 *   <DialogClose>Cancel</DialogClose>
 * </Dialog>
 * ```
 */
export const Dialog: Constructor<{ $props: DialogProps; $slots: DialogSlots }> =
  /* @__PURE__ */ define(
    'Dialog',
    { ...dialogProps, trigger: anyProp, title: anyProp, description: anyProp },
    ['update:open'],
    (props, { attrs, slots, emit }) =>
      () => {
        const { as: _, trigger, title, description, ...options } = props
        const part = (component: unknown, slot: (() => VNodeChild) | undefined, value: unknown) => {
          const content = shownSlot(slot, value)
          return content && h(component as never, null, { default: content })
        }
        return h(
          DialogRoot,
          { ...options, 'onUpdate:open': (open: boolean) => emit('update:open', open) },
          {
            default: () => [
              part(DialogTrigger, slots.trigger, trigger),
              h(DialogBackdrop),
              h(DialogContent, attrs, {
                default: () => [
                  part(DialogTitle, slots.title, title),
                  part(DialogDescription, slots.description, description),
                  slots.default?.(),
                ],
              }),
            ],
          },
        )
      },
  )
