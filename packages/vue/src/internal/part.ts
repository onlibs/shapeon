import { type Attrs, attrsOver } from '@shapeon/core'
import {
  type Component,
  defineComponent,
  h,
  type IntrinsicElementAttributes,
  mergeProps,
  normalizeStyle,
  type Slots,
  type VNode,
  type VNodeChild,
} from 'vue'

// biome-ignore lint/suspicious/noExplicitAny: Vue's own `h` accepts only constructors typed this way.
export type Constructor<T> = new (...args: any[]) => T

/** What `as` takes: a tag name or a component. */
export type As = string | Component | Constructor<unknown>

type Tag = keyof IntrinsicElementAttributes

/** Props of a part: its own, `as`, and every attribute of the element it renders. */
export type PartProps<DefaultTag extends Tag, Own = unknown> = Own & {
  /**
   * Render another element or component instead, e.g. `:as="RouterLink"` or `:as="Button"`.
   * Its root must be one DOM element.
   */
  as?: As | undefined
} & Omit<IntrinsicElementAttributes[DefaultTag], keyof Own | 'as'>

export interface DefaultSlot {
  default?: (() => VNodeChild) | undefined
}

/** A component that renders one element, `DefaultTag` unless `as` says otherwise. */
export type PartComponent<
  DefaultTag extends Tag,
  Own = unknown,
  PartSlots = DefaultSlot,
> = Constructor<{
  $props: PartProps<DefaultTag, Own>
  $slots: PartSlots
}>

/**
 * A component with a type parameter. Written as a function, the form that Vue's own
 * compiler gives to `<script setup generic>`, because templates infer only from that.
 */
export type GenericResult<Props, GenericSlots> = VNode & {
  __ctx?: { props: Props; slots: GenericSlots; attrs: object; emit: unknown }
}

/** A boolean prop that can tell "not set" from `false`; Vue alone makes both `false`. */
export const optionalBoolean: { type: BooleanConstructor; default: undefined } = {
  type: Boolean,
  default: undefined,
}

/** On, off, or on with settings: `virtual` alone is on, as a boolean attribute is. */
export const booleanOrObject: {
  type: [BooleanConstructor, ObjectConstructor]
  default: undefined
} = { type: [Boolean, Object], default: undefined }

/** `true` alone, as a bare attribute, or a word: `loop`, `loop="infinite"`. */
export const booleanOrString: {
  type: [BooleanConstructor, StringConstructor]
  default: undefined
} = { type: [Boolean, String], default: undefined }

/** A prop of any type. */
export const anyProp: { type: null; default: undefined } = { type: null, default: undefined }

type Setup = (
  props: Attrs & { as?: As },
  context: { attrs: Attrs; slots: Slots; emit: (event: string, ...args: unknown[]) => void },
) => () => VNodeChild

/** Defines a component. `attrs` are put on an element by hand, so that the part decides how. */
export function define<T>(
  name: string,
  props: Record<string, unknown>,
  emits: string[],
  setup: Setup,
): T {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: { as: anyProp, ...props },
    emits,
    setup,
  } as never) as T
}

/**
 * Renders a part as `tag`, or as the user's `as`. Both handlers run, the user's first,
 * so `event.preventDefault()` there cancels what the part would do.
 */
export function renderPart(
  tag: string,
  as: As | undefined,
  user: Attrs,
  own: Attrs,
  children?: () => VNodeChild,
): VNode {
  const type = (as ?? tag) as string
  // A style written as text or a list, as one object: so that yours can win over ours.
  const mine = user.style === undefined ? user : { ...user, style: normalizeStyle([user.style]) }
  const props = mergeProps(mine, attrsOver(mine, own))
  if (typeof type === 'string') return h(type, props, children ? [children()] : undefined)
  return h(type as never, props, children ? { default: children } : undefined)
}
