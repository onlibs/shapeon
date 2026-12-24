/**
 * A panel next to a button, with things to read or to use: focus goes into it and comes back.
 *
 * @packageDocumentation
 */

import {
  connectPopover,
  missingRoot,
  type Placement,
  type PopoverApi,
  type PopoverOptions,
  popoverMachine,
  popoverMachineProps,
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
  usePopup,
} from './internal/popup'

export type { Placement, PopoverApi, PopoverOptions, PortalTarget }

export interface UsePopoverOptions extends PopoverOptions {
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a popover, for your own markup. */
export type UsePopoverReturn = ComputedRef<PopoverApi<HTMLAttributes>>

/** The popover without components: bind the attributes to your own elements with `v-bind`. */
export function usePopover(options: MaybeRefOrGetter<UsePopoverOptions> = {}): UsePopoverReturn {
  const id = useId()
  const open = useControlled(() => toValue(options).open, false)
  const service = useMachine(
    popoverMachine,
    computed(() => {
      const { onOpenChange: _, ...rest } = toValue(options)
      return popoverMachineProps(id, { ...rest, open: open.value }, (isOpen) =>
        toValue(options).onOpenChange?.(isOpen),
      )
    }),
  )
  return computed(() => connectPopover<HTMLAttributes>(service, normalizeProps))
}

const popoverKey: InjectionKey<UsePopoverReturn> = /* @__PURE__ */ Symbol('shapeon-popover')

function usePopoverContext(part: string): UsePopoverReturn {
  const popover = inject(popoverKey, null)
  if (!popover) throw missingRoot(part, 'PopoverRoot')
  return popover
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const popoverProps = {
  api: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  placement: anyProp,
  offset: anyProp,
  dir: anyProp,
  modal: optionalBoolean,
  closeOnEscape: optionalBoolean,
  closeOnInteractOutside: optionalBoolean,
  initialFocus: anyProp,
  finalFocus: anyProp,
}

export interface PopoverRootProps extends PopoverOptions, GivenApi<UsePopoverReturn> {
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

/** Holds the state. Renders no element. */
export const PopoverRoot: Constructor<{ $props: PopoverRootProps; $slots: DefaultSlot }> =
  /* @__PURE__ */ define('PopoverRoot', popoverProps, ['update:open'], (props, { slots, emit }) => {
    const popover = useGiven('PopoverRoot', props, () =>
      usePopover(() => {
        const { as: _, api: _api, ...options } = props
        return { ...options, onOpenChange: (open) => emit('update:open', open) }
      }),
    )
    provide(popoverKey, popover)
    return () => slots.default?.()
  })

/** Defines a part that only needs its attributes from the popover. */
function definePopoverPart<T>(
  name: string,
  tag: string,
  getProps: (popover: PopoverApi<HTMLAttributes>) => HTMLAttributes,
): T {
  return define<T>(name, {}, [], (props, { attrs, slots }) => {
    const popover = usePopoverContext(name)
    return () => renderPart(tag, props.as, attrs, raw(getProps(popover.value)), slots.default)
  })
}

export type PopoverTriggerProps = PartProps<'button'>

/** Opens and closes the popover. `:as="Button"` draws it as your button. */
export const PopoverTrigger: PartComponent<'button'> = /* @__PURE__ */ definePopoverPart(
  'PopoverTrigger',
  'button',
  (popover) => popover.getTriggerProps(),
)

export type PopoverContentOptions = PopupContentOptions

export type PopoverContentProps = PartProps<'div', PopoverContentOptions>

/** The panel. On the page only while the popover is open. */
export const PopoverContent: PartComponent<'div', PopoverContentOptions> = /* @__PURE__ */ define(
  'PopoverContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const popover = usePopoverContext('PopoverContent')
    return usePopup(
      () => popover.value.open,
      props,
      attrs,
      () => popover.value.getPositionerProps(),
      () => popover.value.getContentProps(),
      () => slots.default?.(),
    )
  },
)

export type PopoverTitleProps = PartProps<'h2'>

/** The name of the panel for screen readers. Without it, give `PopoverContent` an `aria-label`. */
export const PopoverTitle: PartComponent<'h2'> = /* @__PURE__ */ definePopoverPart(
  'PopoverTitle',
  'h2',
  (popover) => popover.getTitleProps(),
)

export type PopoverDescriptionProps = PartProps<'p'>

export const PopoverDescription: PartComponent<'p'> = /* @__PURE__ */ definePopoverPart(
  'PopoverDescription',
  'p',
  (popover) => popover.getDescriptionProps(),
)

export type PopoverCloseProps = PartProps<'button'>

/**
 * Closes the popover. `event.preventDefault()` in its click handler keeps it open. A button
 * with only an icon needs an `aria-label`.
 */
export const PopoverClose: PartComponent<'button'> = /* @__PURE__ */ definePopoverPart(
  'PopoverClose',
  'button',
  (popover) => popover.getCloseProps(),
)

interface PopoverTexts {
  /** Text of the button that opens the popover. Leave it out to open with `v-model:open`. */
  trigger?: string | undefined
  title?: string | undefined
  description?: string | undefined
}

export type PopoverProps = PopoverRootProps &
  PopoverTexts &
  Omit<HTMLAttributes, keyof PopoverRootProps | keyof PopoverTexts>

export interface PopoverSlots extends DefaultSlot {
  trigger?: (() => VNodeChild) | undefined
  title?: (() => VNodeChild) | undefined
  description?: (() => VNodeChild) | undefined
}

/**
 * A whole popover in one element. Each text can also be a slot. Other attributes, such as
 * `class`, go to the panel. Without a `title`, give it an `aria-label`.
 *
 * @example
 * ```vue
 * <Popover trigger="Filters" title="Filters">
 *   <Checkbox>Only paid</Checkbox>
 * </Popover>
 * ```
 */
export const Popover: Constructor<{ $props: PopoverProps; $slots: PopoverSlots }> =
  /* @__PURE__ */ define(
    'Popover',
    { ...popoverProps, trigger: anyProp, title: anyProp, description: anyProp },
    ['update:open'],
    (props, { attrs, slots, emit }) =>
      () => {
        const { as: _, trigger, title, description, ...options } = props
        const part = (component: unknown, slot: (() => VNodeChild) | undefined, value: unknown) => {
          const content = shownSlot(slot, value)
          return content && h(component as never, null, { default: content })
        }
        return h(
          PopoverRoot,
          { ...options, 'onUpdate:open': (open: boolean) => emit('update:open', open) },
          {
            default: () => [
              part(PopoverTrigger, slots.trigger, trigger),
              h(PopoverContent, attrs, {
                default: () => [
                  part(PopoverTitle, slots.title, title),
                  part(PopoverDescription, slots.description, description),
                  slots.default?.(),
                ],
              }),
            ],
          },
        )
      },
  )
