/**
 * A short hint next to an element, under the pointer or on keyboard focus.
 *
 * @packageDocumentation
 */

import {
  connectTooltip,
  missingRoot,
  type Placement,
  type TooltipApi,
  type TooltipOptions,
  tooltipMachine,
  tooltipMachineProps,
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

export type { Placement, PortalTarget, TooltipApi, TooltipOptions }

export interface UseTooltipOptions extends TooltipOptions {
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a tooltip, for your own markup. */
export type UseTooltipReturn = ComputedRef<TooltipApi<HTMLAttributes>>

interface TooltipContext {
  tooltip: UseTooltipReturn
  setTrigger: (target: unknown) => void
}

function useTooltipService(
  options: MaybeRefOrGetter<UseTooltipOptions>,
): TooltipContext & { triggerId: string } {
  const id = useId()
  const triggerId = `${id}-trigger`
  const open = useControlled(() => toValue(options).open, false)
  let trigger: HTMLElement | null = null
  const service = useMachine(
    tooltipMachine,
    computed(() => {
      const { onOpenChange: _, ...rest } = toValue(options)
      return tooltipMachineProps(
        id,
        { ...rest, open: open.value },
        (isOpen) => toValue(options).onOpenChange?.(isOpen),
        () => trigger?.id || triggerId,
      )
    }),
  )
  return {
    tooltip: computed(() => connectTooltip<HTMLAttributes>(service, normalizeProps)),
    triggerId,
    setTrigger: (target) => {
      // A component given to `as` hands over its instance.
      trigger = ((target as { $el?: unknown } | null)?.$el ?? target) as HTMLElement | null
      // The trigger can be another part too, with an id of its own. Only without one it needs ours.
      if (trigger && !trigger.id) trigger.id = triggerId
    },
  }
}

/** The tooltip without components: bind the attributes to your own elements with `v-bind`. */
export function useTooltip(options: MaybeRefOrGetter<UseTooltipOptions> = {}): UseTooltipReturn {
  const { tooltip, triggerId } = useTooltipService(options)
  return computed(() => ({
    ...tooltip.value,
    getTriggerProps: () => ({ ...tooltip.value.getTriggerProps(), id: triggerId }),
  }))
}

const tooltipKey: InjectionKey<TooltipContext> = /* @__PURE__ */ Symbol('shapeon-tooltip')

function useTooltipContext(part: string): TooltipContext {
  const context = inject(tooltipKey, null)
  if (!context) throw missingRoot(part, 'TooltipRoot')
  return context
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  placement: anyProp,
  offset: anyProp,
  dir: anyProp,
  openDelay: anyProp,
  closeDelay: anyProp,
  disabled: optionalBoolean,
}

export interface TooltipRootProps extends TooltipOptions, GivenApi<UseTooltipReturn> {
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

/** Holds the state. Renders no element. */
export const TooltipRoot: Constructor<{ $props: TooltipRootProps; $slots: DefaultSlot }> =
  /* @__PURE__ */ define('TooltipRoot', rootProps, ['update:open'], (props, { slots, emit }) => {
    let made: TooltipContext | undefined
    const tooltip = useGiven('TooltipRoot', props, () => {
      made = useTooltipService(() => {
        const { as: _, api: _api, ...options } = props
        return { ...options, onOpenChange: (open) => emit('update:open', open) }
      })
      return made.tooltip
    })
    // The trigger of a given tooltip takes the id from its attributes: nothing to set.
    provide(tooltipKey, made ?? { tooltip, setTrigger: () => {} })
    return () => slots.default?.()
  })

export type TooltipTriggerProps = PartProps<'button'>

/** The element that has the hint. `:as="Button"` draws it as your button. */
export const TooltipTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'TooltipTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const { tooltip, setTrigger } = useTooltipContext('TooltipTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        props.as === undefined ? { type: 'button', ...attrs } : attrs,
        { ...raw(tooltip.value.getTriggerProps()), ref: setTrigger },
        slots.default,
      )
  },
)

export type TooltipContentOptions = PopupContentOptions

export type TooltipContentProps = PartProps<'div', TooltipContentOptions>

/** The hint. On the page only while it is open. Plain text: nothing in it can have focus. */
export const TooltipContent: PartComponent<'div', TooltipContentOptions> = /* @__PURE__ */ define(
  'TooltipContent',
  popupContentProps,
  [],
  (props, { attrs, slots }) => {
    const { tooltip } = useTooltipContext('TooltipContent')
    return usePopup(
      () => tooltip.value.open,
      props,
      attrs,
      () => tooltip.value.getPositionerProps(),
      () => tooltip.value.getContentProps(),
      () => slots.default?.(),
    )
  },
)

export interface TooltipSimpleOptions extends Omit<TooltipRootProps, 'disabled'> {
  /** The hint, also a slot. Without it there is no tooltip. */
  content?: string | undefined
}

export type TooltipProps = PartProps<'button', TooltipSimpleOptions>

export interface TooltipSlots extends DefaultSlot {
  content?: (() => VNodeChild) | undefined
}

/**
 * A whole tooltip in one element. Written as its trigger: the slot, `as` and every other
 * attribute are those of the button. A button with only an icon still needs an `aria-label`.
 *
 * A `disabled` button gets no pointer and no focus, so it shows no hint. To say why it does
 * not work, use `aria-disabled` and ignore its clicks.
 *
 * @example
 * ```vue
 * <Tooltip :as="Button" content="Delete" aria-label="Delete" @click="remove">🗑</Tooltip>
 * ```
 */
export const Tooltip: PartComponent<'button', TooltipSimpleOptions, TooltipSlots> =
  /* @__PURE__ */ define(
    'Tooltip',
    {
      ...rootProps,
      // That of the button. An empty hint turns the tooltip off.
      disabled: optionalBoolean,
      content: anyProp,
    },
    ['update:open'],
    (props, { attrs, slots, emit }) =>
      () => {
        const { as, content, disabled, ...root } = props
        const hint = shownSlot(slots.content, content)
        return h(
          TooltipRoot,
          {
            ...root,
            // With an `api`, the hook has the options, `disabled` too.
            ...(root.api === undefined && { disabled: !hint }),
            'onUpdate:open': (open: boolean) => emit('update:open', open),
          },
          {
            default: () => [
              h(TooltipTrigger, { as, disabled, ...attrs } as never, { default: slots.default }),
              // No hint, nothing to open: also with an `api`, whose hook has `disabled`.
              hint && h(TooltipContent, null, { default: hint }),
            ],
          },
        )
      },
  )
