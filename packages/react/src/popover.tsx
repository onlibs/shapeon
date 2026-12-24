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
  popoverOptionKeys,
  splitProps,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
} from 'react'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { type PopupContentOptions, type PortalTarget, usePopup } from './internal/popup'

export type { Placement, PopoverApi, PopoverOptions, PortalTarget }

export interface UsePopoverOptions extends PopoverOptions {
  /** Called when it opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a popover, for your own markup. */
export type UsePopoverReturn = PopoverApi<HTMLAttributes<HTMLElement>>

/** The popover without components: spread the attributes on your own elements. */
export function usePopover(options: UsePopoverOptions = {}): UsePopoverReturn {
  const { onOpenChange, ...rest } = options
  rest.open = useControlled(rest.open, false)
  const service = useMachine(
    popoverMachine,
    popoverMachineProps(useId(), rest, (open) => onOpenChange?.(open)),
  )
  return connectPopover(service, normalizeProps)
}

const PopoverContext = /* @__PURE__ */ createContext<UsePopoverReturn | null>(null)

function usePopoverContext(part: string): UsePopoverReturn {
  const popover = useContext(PopoverContext)
  if (!popover) throw missingRoot(part, 'PopoverRoot')
  return popover
}

export interface PopoverRootProps extends UsePopoverOptions, GivenApi<UsePopoverReturn> {
  /** The parts: the trigger, the content and the rest. */
  children?: ReactNode
}

/** Holds the state. Renders no element. */
export function PopoverRoot({ children, api, ...options }: PopoverRootProps): ReactNode {
  const popover = useGiven('PopoverRoot', api, usePopover, options)
  return <PopoverContext.Provider value={popover}>{children}</PopoverContext.Provider>
}

export type PopoverTriggerProps = PartProps<'button'>

/** Opens and closes the popover. `as={Button}` draws it as your button. */
export const PopoverTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'PopoverTrigger',
  (props, ref) =>
    renderPart('button', props, { ...usePopoverContext('PopoverTrigger').getTriggerProps() }, ref),
)

export type PopoverContentOptions = PopupContentOptions

export type PopoverContentProps = PartProps<'div', PopoverContentOptions>

/** The panel. On the page only while the popover is open. */
export const PopoverContent: PartComponent<'div', PopoverContentOptions> =
  /* @__PURE__ */ definePart<'div', PopoverContentOptions>('PopoverContent', (props, ref) => {
    const popover = usePopoverContext('PopoverContent')
    return usePopup(popover.open, props, ref, popover.getPositionerProps, popover.getContentProps)
  })

export type PopoverTitleProps = PartProps<'h2'>

/** The name of the panel for screen readers. Without it, give `PopoverContent` an `aria-label`. */
export const PopoverTitle: PartComponent<'h2'> = /* @__PURE__ */ definePart<'h2'>(
  'PopoverTitle',
  (props, ref) =>
    renderPart('h2', props, { ...usePopoverContext('PopoverTitle').getTitleProps() }, ref),
)

export type PopoverDescriptionProps = PartProps<'p'>

export const PopoverDescription: PartComponent<'p'> = /* @__PURE__ */ definePart<'p'>(
  'PopoverDescription',
  (props, ref) =>
    renderPart(
      'p',
      props,
      { ...usePopoverContext('PopoverDescription').getDescriptionProps() },
      ref,
    ),
)

export type PopoverCloseProps = PartProps<'button'>

/**
 * Closes the popover. `event.preventDefault()` in its click handler keeps it open. A button
 * with only an icon needs an `aria-label`.
 */
export const PopoverClose: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'PopoverClose',
  (props, ref) =>
    renderPart('button', props, { ...usePopoverContext('PopoverClose').getCloseProps() }, ref),
)

interface PopoverTexts {
  /** Content of the button that opens the popover. Leave it out to open with `open`. */
  trigger?: ReactNode
  /** The heading of the panel; it names the panel for screen readers. */
  title?: ReactNode
  /** The text under the title; screen readers read it when the panel opens. */
  description?: ReactNode
}

export type PopoverProps = PopoverRootProps &
  PopoverTexts &
  Omit<ComponentPropsWithRef<'div'>, keyof PopoverRootProps | keyof PopoverTexts>

const rootKeys: Record<keyof UsePopoverOptions, true> = {
  ...popoverOptionKeys,
  onOpenChange: true,
}

/**
 * A whole popover in one element. Other attributes, such as `className`, go to the panel.
 * Without a `title`, give it an `aria-label`.
 *
 * @example
 * ```tsx
 * <Popover trigger="Filters" title="Filters">
 *   <Checkbox>Only paid</Checkbox>
 * </Popover>
 * ```
 */
export const Popover: (props: PopoverProps) => ReactNode = /* @__PURE__ */ definePart(
  'Popover',
  (props, ref) => {
    const { trigger, title, description, children, api, ...rest } = props as unknown as PopoverProps
    const [root, content] = splitProps<UsePopoverOptions>(rest, rootKeys)
    return (
      <PopoverRoot api={api} {...root}>
        {isShown(trigger) && <PopoverTrigger>{trigger}</PopoverTrigger>}
        <PopoverContent {...content} ref={ref as never}>
          {isShown(title) && <PopoverTitle>{title}</PopoverTitle>}
          {isShown(description) && <PopoverDescription>{description}</PopoverDescription>}
          {children}
        </PopoverContent>
      </PopoverRoot>
    )
  },
) as never
