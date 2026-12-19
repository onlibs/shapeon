/**
 * A short hint next to an element, under the pointer or on keyboard focus.
 *
 * @packageDocumentation
 */

import {
  connectTooltip,
  missingRoot,
  type Placement,
  splitProps,
  type TooltipApi,
  type TooltipOptions,
  tooltipMachine,
  tooltipMachineProps,
  tooltipOptionKeys,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  type RefCallback,
  useCallback,
  useContext,
  useId,
  useRef,
} from 'react'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import {
  type PopupContentOptions,
  type PortalTarget,
  useMergedRef,
  usePopup,
} from './internal/popup'

export type { Placement, PortalTarget, TooltipApi, TooltipOptions }

export interface UseTooltipOptions extends TooltipOptions {
  /** Called when it opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a tooltip, for your own markup. */
export type UseTooltipReturn = TooltipApi<HTMLAttributes<HTMLElement>>

interface TooltipContextValue {
  tooltip: UseTooltipReturn
  setTrigger: RefCallback<HTMLElement>
}

function useTooltipService({
  onOpenChange,
  ...options
}: UseTooltipOptions): TooltipContextValue & { triggerId: string } {
  const id = useId()
  const triggerId = `${id}-trigger`
  const trigger = useRef<HTMLElement | null>(null)
  options.open = useControlled(options.open, false)
  const service = useMachine(
    tooltipMachine,
    tooltipMachineProps(
      id,
      options,
      (open) => onOpenChange?.(open),
      () => trigger.current?.id || triggerId,
    ),
  )
  const setTrigger = useCallback(
    (element: HTMLElement | null) => {
      trigger.current = element
      // The trigger can be another part too, with an id of its own. Only without one it needs ours.
      if (element && !element.id) element.id = triggerId
    },
    [triggerId],
  )
  return { tooltip: connectTooltip(service, normalizeProps), triggerId, setTrigger }
}

/** The tooltip without components: spread the attributes on your own elements. */
export function useTooltip(options: UseTooltipOptions = {}): UseTooltipReturn {
  const { tooltip, triggerId } = useTooltipService(options)
  return {
    ...tooltip,
    getTriggerProps: () => ({ ...tooltip.getTriggerProps(), id: triggerId }),
  }
}

const TooltipContext = /* @__PURE__ */ createContext<TooltipContextValue | null>(null)

function useTooltipContext(part: string): TooltipContextValue {
  const context = useContext(TooltipContext)
  if (!context) throw missingRoot(part, 'TooltipRoot')
  return context
}

export interface TooltipRootProps extends UseTooltipOptions, GivenApi<UseTooltipReturn> {
  /** The parts: the trigger, the content and the rest. */
  children?: ReactNode
}

/** Holds the state. Renders no element. */
export function TooltipRoot({ children, api, ...options }: TooltipRootProps): ReactNode {
  // The trigger of a given tooltip takes the id from its attributes: nothing to set.
  const given = api && { tooltip: api, setTrigger: () => {} }
  const value = useGiven('TooltipRoot', given, useTooltipService, options)
  return <TooltipContext.Provider value={value}>{children}</TooltipContext.Provider>
}

export type TooltipTriggerProps = PartProps<'button'>

/** The element that has the hint. `as={Button}` draws it as your button. */
export const TooltipTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'TooltipTrigger',
  (props, ref) => {
    const { tooltip, setTrigger } = useTooltipContext('TooltipTrigger')
    const merged = useMergedRef(ref as never, setTrigger)
    const attrs = props.as === undefined ? { type: 'button', ...props } : props
    return renderPart('button', attrs, { ...tooltip.getTriggerProps() }, merged as never)
  },
)

export type TooltipContentProps = PartProps<'div', PopupContentOptions>

/** The hint. On the page only while it is open. Plain text: nothing in it can have focus. */
export const TooltipContent: PartComponent<'div', PopupContentOptions> = /* @__PURE__ */ definePart<
  'div',
  PopupContentOptions
>('TooltipContent', (props, ref) => {
  const { tooltip } = useTooltipContext('TooltipContent')
  return usePopup(tooltip.open, props, ref, tooltip.getPositionerProps, tooltip.getContentProps)
})

export interface TooltipSimpleOptions
  extends Omit<UseTooltipOptions, 'disabled'>,
    GivenApi<UseTooltipReturn> {
  /** The hint. Without it there is no tooltip. */
  content: ReactNode
}

export type TooltipProps = PartProps<'button', TooltipSimpleOptions>

const { disabled: _, ...optionKeys } = tooltipOptionKeys
const simpleKeys: Record<keyof TooltipSimpleOptions, true> = {
  ...optionKeys,
  api: true,
  onOpenChange: true,
  content: true,
}

/**
 * A whole tooltip in one element. Written as its trigger: `children`, `as` and every other
 * attribute are those of the button. A button with only an icon still needs an `aria-label`.
 *
 * A `disabled` button gets no pointer and no focus, so it shows no hint. To say why it does
 * not work, use `aria-disabled` and ignore its clicks.
 *
 * @example
 * ```tsx
 * <Tooltip as={Button} content="Delete" aria-label="Delete" onClick={remove}>🗑</Tooltip>
 * ```
 */
export const Tooltip: PartComponent<'button', TooltipSimpleOptions> = /* @__PURE__ */ definePart<
  'button',
  TooltipSimpleOptions
>('Tooltip', (props, ref) => {
  const [{ content, ...options }, trigger] = splitProps<TooltipSimpleOptions>(props, simpleKeys)
  return (
    // With an `api`, the hook has the options, `disabled` too.
    <TooltipRoot {...options} {...(options.api ? {} : { disabled: !isShown(content) })}>
      <TooltipTrigger {...(trigger as TooltipTriggerProps)} ref={ref as never} />
      {/* No hint, nothing to open: also with an `api`, whose hook has `disabled`. */}
      {isShown(content) && <TooltipContent>{content}</TooltipContent>}
    </TooltipRoot>
  )
})
