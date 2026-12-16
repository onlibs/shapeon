import { type Attrs, attrsOver } from '@shapeon/core'
import {
  type ComponentPropsWithRef,
  createElement,
  type ElementType,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react'

/** Props of a part: its own, `as`, and every prop of the element it renders. */
export type PartProps<Tag extends ElementType, Own = unknown> = Own & {
  /**
   * Render another element or component instead, e.g. `as={Link}` or `as={Button}`.
   * It must pass its props and ref on to a DOM element.
   */
  as?: Tag | undefined
} & Omit<ComponentPropsWithRef<Tag>, keyof Own | 'as'>

/** A component that renders one element, `Tag` unless `as` says otherwise. */
export interface PartComponent<DefaultTag extends ElementType, Own = unknown> {
  <Tag extends ElementType>(props: PartProps<Tag, Own> & { as: Tag }): ReactNode
  // Last, because `ComponentProps<typeof Button>` reads the last signature.
  (props: PartProps<DefaultTag, Own>): ReactNode
  displayName?: string | undefined
}

type AnyProps = Attrs & { as?: ElementType; children?: ReactNode }

/** Defines a part. `render` gets the props without the ref. */
export function definePart<DefaultTag extends ElementType, Own = unknown>(
  name: string,
  render: (props: AnyProps, ref: Ref<unknown>) => ReactNode,
): PartComponent<DefaultTag, Own> {
  const component = forwardRef<unknown, AnyProps>(render)
  component.displayName = name
  return component as unknown as PartComponent<DefaultTag, Own>
}

const isHandler = (key: string, value: unknown): value is (...args: unknown[]) => void =>
  /^on[A-Z]/.test(key) && typeof value === 'function'

/**
 * Puts the attributes of a part over the user's props. Both handlers run, the user's
 * first, so `event.preventDefault()` there cancels what the part would do.
 */
export function mergeProps(user: Attrs, own: Attrs): Attrs {
  const merged: Attrs = { ...user }
  for (const [key, value] of Object.entries(attrsOver(user, own))) {
    const previous = user[key]
    if (key === 'style') merged[key] = { ...(previous as object), ...(value as object) }
    else if (isHandler(key, value) && isHandler(key, previous)) {
      merged[key] = (...args: unknown[]) => {
        previous(...args)
        value(...args)
      }
    } else merged[key] = value
  }
  return merged
}

/** Renders a part as `tag`, or as the user's `as`. `children` is used when there are none. */
export function renderPart(
  tag: ElementType,
  { as, ...user }: AnyProps,
  own: Attrs,
  ref: Ref<unknown>,
  children?: ReactNode,
): ReactElement {
  const props = mergeProps(user, own)
  if (props.children === undefined && children !== undefined) props.children = children
  return createElement(as ?? tag, { ...props, ref })
}
