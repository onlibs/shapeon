import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/tooltip'
import { type Attrs, type Defined, keysOf, type Normalize, partsOf, plain } from './attrs'
import { type Placement, type PopupOptions, popupOptionKeys, positionerStyle } from './popup'

export interface TooltipOptions extends PopupOptions {
  /** Default `top`. */
  placement?: Placement | undefined
  /** Milliseconds before it opens under the pointer. At once on keyboard focus. Default 400. */
  openDelay?: number | undefined
  /** Milliseconds before it closes. Default 150. */
  closeDelay?: number | undefined
  /** Never opens. */
  disabled?: boolean | undefined
}

export const tooltipOptionKeys: Record<keyof TooltipOptions, true> =
  /* @__PURE__ */ keysOf<TooltipOptions>(() => ({
    ...popupOptionKeys,
    placement: true,
    openDelay: true,
    closeDelay: true,
    disabled: true,
  }))

/**
 * When a tooltip closes, the engine tells all others to close as well. With focus moving from
 * one trigger to the next, that can reach the next tooltip just after it has opened.
 */
function keepVisible({ states, ...rest }: Machine): Machine {
  const isVisible = rest.implementations?.guards?.isVisible
  const stay: NonNullable<typeof states.open.on>['close'] = {
    guard: (params) => params.event.src === 'id.change' && Boolean(isVisible?.(params)),
  }
  const { close, ...on } = states.open.on ?? {}
  return {
    ...rest,
    states: { ...states, open: { ...states.open, on: { ...on, close: [stay, close].flat() } } },
  } as Machine
}

export const tooltipMachine: Machine = /* @__PURE__ */ keepVisible(machine)

/**
 * Options for the engine. The names of the engine stay in this file.
 *
 * @param triggerId The id that the trigger has on the page. It can be another part too, for
 *   example the trigger of a dialog, which needs an id of its own.
 */
export function tooltipMachineProps(
  id: string,
  options: TooltipOptions,
  onOpenChange: (open: boolean) => void,
  triggerId: () => string | undefined,
): Defined<EngineProps> {
  const { placement, offset, ...rest } = options
  return {
    ...rest,
    id,
    ids: { trigger: () => triggerId() || `${id}-trigger` },
    // Readers who zoom in need to move the pointer over the text (WCAG 1.4.13).
    interactive: true,
    // Keyboard focus scrolls a hidden button into view. The hint goes with its trigger.
    closeOnScroll: false,
    positioning: {
      placement: placement ?? 'top',
      gutter: offset ?? 8,
      hideWhenDetached: true,
    },
    onOpenChange: (details) => onOpenChange(details.open),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface TooltipApi<Props = Attrs> {
  /** Whether the tooltip shows. */
  open: boolean
  /** Shows or hides the tooltip. */
  setOpen(open: boolean): void
  getTriggerProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
}

export function connectTooltip<Props = Attrs>(
  service: Service,
  normalize: Normalize,
): TooltipApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('tooltip', normalize)
  return {
    open: api.open,
    setOpen: api.setOpen,
    getTriggerProps: () => {
      const attrs = api.getTriggerProps() as Attrs
      // The same element is often the trigger of a dialog or a menu. Only what a tooltip
      // needs is set, so that the state and the id of the other part stay.
      const own: Attrs = { 'aria-describedby': attrs['aria-describedby'] }
      for (const key of Object.keys(attrs)) if (key.startsWith('on')) own[key] = attrs[key]
      return part('trigger', own)
    },
    getPositionerProps: () => {
      const attrs = api.getPositionerProps() as Attrs
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () => part('content', api.getContentProps()),
  }
}
