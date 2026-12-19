/**
 * Short messages over the page that go away by themselves.
 *
 * @packageDocumentation
 */

import {
  type ToastAction as CoreToastAction,
  type ToastData as CoreToastData,
  type ToasterApi as CoreToasterApi,
  type ToastInput as CoreToastInput,
  type ToastOptions as CoreToastOptions,
  type ToastPromiseMessages as CoreToastPromiseMessages,
  type ToastStore as CoreToastStore,
  connectToaster,
  createToastStore,
  missingRoot,
  splitProps,
  type ToastClickEvent,
  type ToasterOptions,
  type ToasterPlacement,
  type ToastType,
  toasterOptionKeys,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useSyncExternalStore,
} from 'react'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { Portal, type PortalTarget } from './internal/popup'
import { useTexts } from './internal/texts'

export type { PortalTarget, ToastClickEvent, ToasterOptions, ToasterPlacement, ToastType }

/** A button of a toast. */
export type ToastButton = CoreToastAction<ReactNode>
export type ToastOptions = CoreToastOptions<ReactNode>
/** A text alone is the title. */
export type ToastInput = CoreToastInput<ReactNode>
/** A toast as it is drawn. */
export type ToastData = CoreToastData<ReactNode>
export type ToastPromiseMessages<Value = unknown> = CoreToastPromiseMessages<ReactNode, Value>
/** Shows messages from anywhere, also outside of components. */
export type ToastStore = CoreToastStore<ReactNode>

/**
 * Makes one more place for messages, apart from `toaster`. Give it to its own `<Toaster>`.
 *
 * @example
 * ```tsx
 * export const chat = createToaster()
 * <Toaster toaster={chat} placement="top" />
 * ```
 */
export const createToaster = (): ToastStore => createToastStore<ReactNode>()

/**
 * Shows messages in the `<Toaster />` of the page.
 *
 * @example
 * ```tsx
 * toaster.success('Saved')
 * toaster.error({ title: 'Not sent', action: { label: 'Again', onClick: send } })
 * toaster.promise(save(), { loading: 'Saving…', success: 'Saved', error: 'Not saved' })
 * ```
 */
export const toaster: ToastStore = /* @__PURE__ */ createToaster()

export interface UseToasterOptions extends ToasterOptions {
  /** Whose messages to show. Default: those of `toaster`. */
  toaster?: ToastStore | undefined
}

/** The toasts and their attributes, for your own markup. */
export type UseToasterReturn = CoreToasterApi<ReactNode, HTMLAttributes<HTMLElement>>

/** The toasts without components: spread the attributes on your own elements. */
export function useToaster(options: UseToasterOptions = {}): UseToasterReturn {
  const { toaster: store = toaster, duration, max, hotkey } = options
  const id = useId()
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  useEffect(() => store.attach(id, { duration, max, hotkey }), [store, id, duration, max, hotkey])
  useEffect(() => () => store.detach(id), [store, id])
  return connectToaster(store, id, state, options, normalizeProps, useTexts().toast)
}

const ToastContext = /* @__PURE__ */ createContext<{
  api: UseToasterReturn
  toast: ToastData
  /** What the close buttons show, from the Toaster. */
  close: ReactNode
} | null>(null)

function useToastContext(part: string) {
  const context = useContext(ToastContext)
  if (!context) throw missingRoot(part, 'Toaster')
  return context
}

export interface ToasterOwnProps extends UseToasterOptions {
  /** Default true: rendered at the end of `<body>`, above everything. */
  portal?: PortalTarget | undefined
  /** What the close button of each toast shows, such as an icon: `×` when left out. */
  close?: ReactNode
  /** Draws one toast, with a `ToastRoot` around it. Default: `<ToastRoot />`. */
  children?: ((toast: ToastData) => ReactNode) | undefined
}

export type ToasterProps = PartProps<'div', ToasterOwnProps>

const toasterKeys: Record<keyof UseToasterOptions, true> = { ...toasterOptionKeys, toaster: true }

/**
 * The place where the toasts appear. Put one on the page, near its root, and keep it there:
 * screen readers say only what is added to an element that they already know.
 *
 * @example
 * ```tsx
 * <Toaster placement="top-end" />
 * ```
 */
export const Toaster: PartComponent<'div', ToasterOwnProps> = /* @__PURE__ */ definePart<
  'div',
  ToasterOwnProps
>('Toaster', (props, ref) => {
  const [options, rest] = splitProps<UseToasterOptions>(props, toasterKeys)
  const { portal, children, close, ...region } = rest as ToasterOwnProps
  const api = useToaster(options)
  return (
    <Portal target={portal ?? true}>
      {renderPart(
        'div',
        region,
        { ...api.getRegionProps() },
        ref,
        api.toasts.map((toast) => (
          <ToastContext.Provider key={toast.id} value={{ api, toast, close }}>
            {children ? children(toast) : <ToastRoot />}
          </ToastContext.Provider>
        )),
      )}
    </Portal>
  )
})

export type ToastRootProps = PartProps<'div'>

/** One toast. Without children it draws all its parts. */
export const ToastRoot: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ToastRoot',
  (props, ref) => {
    const { api, toast } = useToastContext('ToastRoot')
    return renderPart(
      'div',
      props,
      { ...api.getToastProps(toast) },
      ref,
      <>
        <ToastTitle />
        <ToastDescription />
        <ToastAction />
        <ToastClose />
      </>,
    )
  },
)

export type ToastTitleProps = PartProps<'div'>

/** The title of the toast, unless it has none. */
export const ToastTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ToastTitle',
  (props, ref) => {
    const { api, toast } = useToastContext('ToastTitle')
    if (!isShown(props.children ?? toast.title)) return null
    return renderPart('div', props, { ...api.getTitleProps() }, ref, toast.title)
  },
)

export type ToastDescriptionProps = PartProps<'div'>

/** The text under the title, unless the toast has none. */
export const ToastDescription: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ToastDescription',
  (props, ref) => {
    const { api, toast } = useToastContext('ToastDescription')
    if (!isShown(props.children ?? toast.description)) return null
    return renderPart('div', props, { ...api.getDescriptionProps() }, ref, toast.description)
  },
)

export type ToastActionProps = PartProps<'button'>

/** The button of the toast, unless it has none. */
export const ToastAction: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'ToastAction',
  (props, ref) => {
    const { api, toast } = useToastContext('ToastAction')
    if (!toast.action) return null
    return renderPart('button', props, { ...api.getActionProps(toast) }, ref, toast.action.label)
  },
)

export type ToastCloseProps = PartProps<'button'>

/** Closes the toast, unless `closable` is false. Draws `×`; its name is `closeLabel`. */
export const ToastClose: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'ToastClose',
  (props, ref) => {
    const { api, toast, close } = useToastContext('ToastClose')
    if (!toast.closable) return null
    const shown = close === undefined ? '×' : close
    return renderPart('button', props, { ...api.getCloseProps(toast) }, ref, shown)
  },
)
