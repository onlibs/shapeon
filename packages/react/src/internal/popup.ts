import { type Attrs, afterExit } from '@shapeon/core'
import {
  createElement,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefCallback,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal, flushSync } from 'react-dom'
import { renderPart } from './part'

/** Where a popup is rendered: at the end of `<body>` (true), in place (false) or in an element. */
export type PortalTarget = boolean | HTMLElement | (() => HTMLElement | null)

/** Whether a popup is on the page: while it is open and until its closing animation ends. */
export function usePresence(open: boolean): { present: boolean; ref: RefCallback<HTMLElement> } {
  const [mounted, setMounted] = useState(open)
  const element = useRef<HTMLElement | null>(null)
  if (open && !mounted) setMounted(true)

  useEffect(() => {
    if (open || !mounted) return
    if (!element.current) {
      setMounted(false)
      return
    }
    // In the same frame: the element would otherwise flash after its animation.
    return afterExit(element.current, () => flushSync(() => setMounted(false)))
  }, [open, mounted])

  const ref = useCallback((node: HTMLElement | null) => {
    element.current = node
  }, [])
  return { present: open || mounted, ref }
}

const subscribe = () => () => {}

/** False on the server and in the first render over its HTML, where a portal cannot exist. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

/** Moves `children` to the portal target. */
export function Portal(props: { target: PortalTarget; children: ReactNode }): ReactNode {
  const hydrated = useHydrated()
  if (props.target === false) return props.children
  if (!hydrated) return null
  const target = typeof props.target === 'function' ? props.target() : props.target
  return createPortal(props.children, target && target !== true ? target : document.body)
}

/** One ref callback for the user's ref and ours. */
export function useMergedRef<T>(user: Ref<T> | undefined, own: RefCallback<T>): RefCallback<T> {
  const cleanup = useRef<(() => void) | undefined>(undefined)
  return useCallback(
    (node: T | null) => {
      own(node)
      if (typeof user !== 'function') {
        if (user) user.current = node
      } else if (node === null && cleanup.current) {
        // A React 19 ref that returned a clean-up is not called with null.
        cleanup.current()
        cleanup.current = undefined
      } else {
        const result = user(node)
        cleanup.current = typeof result === 'function' ? result : undefined
      }
      // Returns nothing: React 18 warns about refs that return a function.
    },
    [user, own],
  )
}

export interface PopupContentOptions {
  /** Default true: rendered at the end of `<body>`, so no container cuts it off. */
  portal?: PortalTarget | undefined
  /** Attributes of the element around the popup, which gives it its place. */
  positionerProps?: HTMLAttributes<HTMLDivElement> | undefined
}

const block = (event: SyntheticEvent) => {
  event.preventDefault()
  event.stopPropagation()
}

/**
 * For a popup whose closing animation still runs. The second click of a double click lands
 * on it: it must not press a button again, nor take the focus that has just gone back.
 */
const closingProps = { onMouseDownCapture: block, onClickCapture: block }

/** Renders the content of a popup inside its positioner, while it is on the page. */
export function usePopup(
  open: boolean,
  { portal, positionerProps, ...props }: Attrs,
  ref: Ref<unknown>,
  getPositionerProps: () => object,
  getContentProps: () => object,
  children?: () => ReactNode,
): ReactNode {
  const presence = usePresence(open)
  const merged = useMergedRef(ref, presence.ref as RefCallback<unknown>)
  if (!presence.present) return null
  return createElement(Portal, {
    target: (portal as PortalTarget | undefined) ?? true,
    // biome-ignore lint/correctness/noChildrenProp: `Portal` requires them as a prop.
    children: renderPart(
      'div',
      (positionerProps as Attrs | undefined) ?? {},
      { ...getPositionerProps() },
      null,
      renderPart(
        'div',
        props,
        { ...getContentProps(), hidden: false, ...(!open && closingProps) },
        merged,
        children?.(),
      ),
    ),
  })
}
