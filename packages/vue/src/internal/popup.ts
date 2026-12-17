import { afterExit } from '@shapeon/core'
import {
  type ComputedRef,
  computed,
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
