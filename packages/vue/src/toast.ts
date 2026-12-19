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
  type ToastClickEvent,
  type ToasterOptions,
  type ToasterPlacement,
  type ToastType,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  onMounted,
  provide,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
  watchEffect,
} from 'vue'
import { shownSlot } from './internal/input'
import {
  anyProp,
  type Constructor,
  define,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { type PortalTarget, renderPortal, useMounted } from './internal/popup'
import { useTexts } from './internal/texts'

export type { PortalTarget, ToastClickEvent, ToasterOptions, ToasterPlacement, ToastType }

/** A text, or a function that draws something: `() => h('b', 'Saved')`. */
export type ToastContent = string | (() => VNodeChild)
/** A button of a toast. */
export type ToastButton = CoreToastAction<ToastContent>
export type ToastOptions = CoreToastOptions<ToastContent>
/** A text alone is the title. */
export type ToastInput = CoreToastInput<ToastContent>
/** A toast as it is drawn. */
export type ToastData = CoreToastData<ToastContent>
export type ToastPromiseMessages<Value = unknown> = CoreToastPromiseMessages<ToastContent, Value>
/** Shows messages from anywhere, also outside of components. */
export type ToastStore = CoreToastStore<ToastContent>

/**
 * Makes one more place for messages, apart from `toaster`. Give it to its own `<Toaster>`.
 *
 * @example
 * ```vue
 * export const chat = createToaster()
 * <Toaster :toaster="chat" placement="top" />
 * ```
 */
export const createToaster = (): ToastStore => createToastStore<ToastContent>()

/**
 * Shows messages in the `<Toaster />` of the page.
 *
 * @example
 * ```ts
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

type ToasterApi = CoreToasterApi<ToastContent, HTMLAttributes>

/** The toasts and their attributes, for your own markup. */
export type UseToasterReturn = ComputedRef<ToasterApi>

/** The toasts without components: bind the attributes to your own elements with `v-bind`. */
export function useToaster(options: MaybeRefOrGetter<UseToasterOptions> = {}): UseToasterReturn {
  const id = useId()
  const store = () => toValue(options).toaster ?? toaster
  const state = shallowRef(store().getState())
  // Not on the server, where nothing would stop it.
  onMounted(() => {
    watch(
      store,
      (current, _, onCleanup) => {
        const update = () => {
          state.value = current.getState()
        }
        update()
        const unsubscribe = current.subscribe(update)
        onCleanup(() => {
          unsubscribe()
          current.detach(id)
        })
      },
      { immediate: true },
    )
    watchEffect(() => {
      const { duration, max, hotkey } = toValue(options)
      store().attach(id, { duration, max, hotkey })
    })
  })
  const texts = useTexts()
  return computed(() =>
    connectToaster<ToastContent, HTMLAttributes>(
      store(),
      id,
      state.value,
      toValue(options),
      normalizeProps,
      texts.value.toast,
    ),
  )
}

interface ToastContext {
  api: ToasterApi
  toast: ToastData
  /** What the close buttons show, from the Toaster's slot. */
  close?: (() => VNodeChild) | undefined
}

const toastKey: InjectionKey<ToastContext> = /* @__PURE__ */ Symbol('shapeon-toast')

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

export interface ToasterOwnProps extends UseToasterOptions {
  /** Default true: rendered at the end of `<body>`, above everything. */
  portal?: PortalTarget | undefined
}

export type ToasterProps = PartProps<'div', ToasterOwnProps>

export interface ToasterSlots {
  /** What the close button of each toast shows, such as an icon: `×` when left out. */
  close?: (() => VNodeChild) | undefined
  /** Draws one toast, with a `ToastRoot` around it. Default: `<ToastRoot />`. */
  default?: ((props: { toast: ToastData }) => VNodeChild) | undefined
}

/** Gives one toast to its parts. Renders no element. */
const ToastProvider: Constructor<{ $props: ToastContext }> = /* @__PURE__ */ define(
  'ToastProvider',
  { api: anyProp, toast: anyProp, close: anyProp },
  [],
  (props, { slots }) => {
    provide(toastKey, props as unknown as ToastContext)
    return () => (slots.default ? slots.default({ toast: props.toast }) : h(ToastRoot))
  },
)

/**
 * The place where the toasts appear. Put one on the page, near its root, and keep it there:
 * screen readers say only what is added to an element that they already know.
 *
 * @example
 * ```vue
 * <Toaster placement="top-end" />
 * ```
 */
export const Toaster: PartComponent<'div', ToasterOwnProps, ToasterSlots> = /* @__PURE__ */ define(
  'Toaster',
  {
    toaster: anyProp,
    duration: anyProp,
    max: anyProp,
    hotkey: anyProp,
    placement: anyProp,
    label: anyProp,
    closeLabel: anyProp,
    portal: anyProp,
  },
  [],
  (props, { attrs, slots }) => {
    const api = useToaster(() => props as UseToasterOptions)
    const mounted = useMounted()
    return () =>
      renderPortal(props.portal as PortalTarget | undefined, mounted.value, () =>
        renderPart('div', props.as, attrs, raw(api.value.getRegionProps()), () =>
          api.value.toasts.map((toast) =>
            h(
              ToastProvider,
              { key: toast.id, api: api.value, toast, close: slots.close },
              slots.default && { default: slots.default },
            ),
          ),
        ),
      )
  },
)

/**
 * Defines a part of a toast.
 *
 * @param content What it shows without a slot. A part that has nothing to show is not drawn.
 */
function defineToastPart<Tag extends 'div' | 'button'>(
  name: string,
  tag: Tag,
  getProps: (context: ToastContext) => HTMLAttributes,
  content: (toast: ToastData, context: ToastContext) => ToastContent | undefined,
  isDrawn: (toast: ToastData) => boolean = () => true,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const context = inject(toastKey, null)
    if (!context) throw missingRoot(name, 'Toaster')
    return () => {
      const own = content(context.toast, context)
      // A sign given for the close button is drawn as given, even empty: its name stays.
      const shown =
        name === 'ToastClose' && (slots.default ?? context.close)
          ? (slots.default ?? context.close)
          : shownSlot(slots.default ?? (typeof own === 'function' ? own : undefined), own)
      return shown && isDrawn(context.toast)
        ? renderPart(tag, props.as, attrs, raw(getProps(context)), shown)
        : null
    }
  })
}

export type ToastRootProps = PartProps<'div'>

/** One toast. Without a slot it draws all its parts. */
export const ToastRoot: PartComponent<'div'> = /* @__PURE__ */ defineToastPart(
  'ToastRoot',
  'div',
  ({ api, toast }) => api.getToastProps(toast),
  () => () => [h(ToastTitle), h(ToastDescription), h(ToastAction), h(ToastClose)],
)

export type ToastTitleProps = PartProps<'div'>

/** The title of the toast, unless it has none. */
export const ToastTitle: PartComponent<'div'> = /* @__PURE__ */ defineToastPart(
  'ToastTitle',
  'div',
  ({ api }) => api.getTitleProps(),
  (toast) => toast.title,
)

export type ToastDescriptionProps = PartProps<'div'>

/** The text under the title, unless the toast has none. */
export const ToastDescription: PartComponent<'div'> = /* @__PURE__ */ defineToastPart(
  'ToastDescription',
  'div',
  ({ api }) => api.getDescriptionProps(),
  (toast) => toast.description,
)

export type ToastActionProps = PartProps<'button'>

/** The button of the toast, unless it has none. */
export const ToastAction: PartComponent<'button'> = /* @__PURE__ */ defineToastPart(
  'ToastAction',
  'button',
  ({ api, toast }) => api.getActionProps(toast),
  (toast) => toast.action?.label,
  (toast) => Boolean(toast.action),
)

export type ToastCloseProps = PartProps<'button'>

/** Closes the toast, unless `closable` is false. Draws `×`; its name is `closeLabel`. */
export const ToastClose: PartComponent<'button'> = /* @__PURE__ */ defineToastPart(
  'ToastClose',
  'button',
  ({ api, toast }) => api.getCloseProps(toast),
  (_, context) => context.close ?? '×',
  (toast) => toast.closable,
)
