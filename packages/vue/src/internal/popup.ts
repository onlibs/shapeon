import { type Attrs, afterExit } from '@shapeon/core'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  onMounted,
  onScopeDispose,
  type Ref,
  ref,
  shallowRef,
  Teleport,
  type VNodeChild,
  watch,
} from 'vue'
import { type As, anyProp, renderPart } from './part'

/**
 * Where a popup is rendered: at the end of `<body>` (true), in place (false), or in an
 * element given directly, by a CSS selector or by a function.
 */
export type PortalTarget = boolean | string | HTMLElement | (() => HTMLElement | null)

/** Whether a popup is on the page: while it is open and until its closing animation ends. */
export function usePresence(open: () => boolean): {
  present: ComputedRef<boolean>
  setElement: (element: unknown) => void
} {
  const mounted = ref(open())
  const element = shallowRef<unknown>(null)
  let cancel: (() => void) | undefined
  watch(
    open,
    (isOpen) => {
      cancel?.()
      cancel = undefined
      if (isOpen) {
        mounted.value = true
        return
      }
      const remove = () => {
        // Its closure holds the element: kept, it would keep the closed popup out of the page
        // in memory until the popup opened again.
        cancel = undefined
        mounted.value = false
      }
      if (element.value instanceof Element) cancel = afterExit(element.value, remove)
      else remove()
    },
    { flush: 'post' },
  )
  onScopeDispose(() => cancel?.())
  return {
    present: computed(() => open() || mounted.value),
    setElement: (target) => {
      // A component given to `as` hands over its instance.
      element.value = (target as { $el?: unknown } | null)?.$el ?? target
    },
  }
}

/** False on the server and in the first render over its HTML, where a portal cannot exist. */
export function useMounted(): Ref<boolean> {
  const mounted = ref(false)
  onMounted(() => {
    mounted.value = true
  })
  return mounted
}

/** Moves `children` to the portal target. */
export function renderPortal(
  target: PortalTarget | undefined,
  mounted: boolean,
  children: () => VNodeChild,
): VNodeChild {
  if (target === false) return children()
  if (!mounted) return null
  const to = typeof target === 'function' ? target() : target
  // `<DialogContent portal>` in a template gives an empty string.
  return h(Teleport, { to: to === true || !to ? 'body' : to }, [children()])
}

export interface PopupContentOptions {
  /** Default true: rendered at the end of `<body>`, so no container cuts it off. */
  portal?: PortalTarget | undefined
  /** Attributes of the element around the popup, which gives it its place. */
  positionerProps?: HTMLAttributes | undefined
}

export const popupContentProps: Record<keyof PopupContentOptions, unknown> = {
  portal: anyProp,
  positionerProps: anyProp,
}

const block = (event: Event) => {
  event.preventDefault()
  event.stopPropagation()
}

/**
 * For a popup whose closing animation still runs. The second click of a double click lands
 * on it: it must not press a button again, nor take the focus that has just gone back.
 */
const closingProps = { onMousedownCapture: block, onClickCapture: block }

/** Renders the content of a popup inside its positioner, while it is on the page. */
export function usePopup(
  open: () => boolean,
  props: Attrs & { as?: As },
  attrs: Attrs,
  getPositionerProps: () => object,
  getContentProps: () => object,
  slot: (() => VNodeChild) | undefined,
): () => VNodeChild {
  const presence = usePresence(open)
  const mounted = useMounted()
  const content = () =>
    renderPart(
      'div',
      props.as,
      attrs,
      {
        ...getContentProps(),
        hidden: false,
        ref: presence.setElement,
        ...(!open() && closingProps),
      },
      slot,
    )
  return () =>
    presence.present.value
      ? renderPortal(props.portal as PortalTarget | undefined, mounted.value, () =>
          renderPart(
            'div',
            undefined,
            (props.positionerProps as Attrs | undefined) ?? {},
            getPositionerProps() as Attrs,
            content,
          ),
        )
      : null
}
