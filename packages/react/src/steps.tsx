/**
 * The steps of a longer task, such as a checkout: where you are, what is done, what is ahead.
 *
 * @packageDocumentation
 */

import {
  clampStep,
  connectSteps,
  missingRoot,
  type StepState,
  type StepsApi,
  type StepsOptions,
  splitProps,
  stepsOptionKeys,
  visuallyHidden,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { StepState, StepsApi, StepsOptions }

export interface UseStepsOptions extends StepsOptions {
  /** How many steps there are. */
  count: number
  /** Called with the step that opens. */
  onStepChange?: ((step: number) => void) | undefined
}

/** State and attributes of steps, for your own markup. */
export type UseStepsReturn = StepsApi<HTMLAttributes<HTMLElement>>

/** The steps without components: spread the attributes on your own elements. */
export function useSteps(options: UseStepsOptions): UseStepsReturn {
  const { onStepChange, ...rest } = options
  const controlled = useControlled(rest.step, 0)
  const [own, setOwn] = useState(() => clampStep(rest.defaultStep, rest.count))
  const kept = controlled ?? own
  const change = (step: number) => {
    setOwn(step)
    onStepChange?.(step)
  }
  const api = connectSteps(useId(), { ...rest, step: kept }, change, useTexts(), normalizeProps)
  // Fewer steps than the one kept: every step is done, and the app hears so.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the two differ.
  useEffect(() => {
    if (kept !== api.step) change(api.step)
  }, [kept, api.step])
  return madeIn(api, undefined, options)
}

const StepsContext = /* @__PURE__ */ createContext<UseStepsReturn | null>(null)
const IndexContext = /* @__PURE__ */ createContext<number | null>(null)

function useStepsContext(part: string): UseStepsReturn {
  const steps = useContext(StepsContext)
  if (!steps) throw missingRoot(part, 'StepsRoot')
  return steps
}

function useIndex(part: string): number {
  const index = useContext(IndexContext)
  if (index === null) throw missingRoot(part, 'StepsItem')
  return index
}

const rootKeys: Record<keyof UseStepsOptions, true> = {
  ...stepsOptionKeys,
  count: true,
  onStepChange: true,
}

type RootOptions = Partial<UseStepsOptions> & GivenApi<UseStepsReturn>

export type StepsRootProps = PartProps<'div', RootOptions>

/** Holds the state. Renders a `<div>`. Needs `count`, or the `api` of `useSteps`. */
export const StepsRoot: PartComponent<'div', RootOptions> = /* @__PURE__ */ definePart<
  'div',
  RootOptions
>('StepsRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseStepsOptions>(own, rootKeys)
  const api = useGiven('StepsRoot', given, useSteps, options)
  return (
    <StepsContext.Provider value={api}>
      {renderPart('div', rest, { ...api.getRootProps() }, ref)}
    </StepsContext.Provider>
  )
})

export type StepsListProps = PartProps<'ol'>

/** The list of steps. Named "Steps" in the language of the texts, unless you give `aria-label`. */
export const StepsList: PartComponent<'ol'> = /* @__PURE__ */ definePart<'ol'>(
  'StepsList',
  (props, ref) => renderPart('ol', props, { ...useStepsContext('StepsList').getListProps() }, ref),
)

export interface StepsItemOptions {
  /** Which step it is, from 0. */
  index: number
}

export type StepsItemProps = PartProps<'li', StepsItemOptions>

/** One step in the list. */
export const StepsItem: PartComponent<'li', StepsItemOptions> = /* @__PURE__ */ definePart<
  'li',
  StepsItemOptions
>('StepsItem', ({ index, ...props }, ref) => (
  <IndexContext.Provider value={index as number}>
    {renderPart(
      'li',
      props,
      { ...useStepsContext('StepsItem').getItemProps(index as number) },
      ref,
    )}
  </IndexContext.Provider>
))

export type StepsTriggerProps = PartProps<'button'>

/**
 * Opens its step: one that is done, or any with `linear={false}`. Says to screen readers which
 * step is open and which are done.
 */
export const StepsTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'StepsTrigger',
  ({ children, ...props }, ref) => {
    const steps = useStepsContext('StepsTrigger')
    const index = useIndex('StepsTrigger')
    const status = steps.statusText(index)
    return renderPart(
      'button',
      props,
      { ...steps.getTriggerProps(index) },
      ref,
      <>
        {children as ReactNode}
        {status && <span {...steps.getStatusProps()}>{status}</span>}
      </>,
    )
  },
)

export type StepsIndicatorProps = PartProps<'span'>

/** The mark of a step. Its number, unless you give your own content. */
export const StepsIndicator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'StepsIndicator',
  ({ children, ...props }, ref) => {
    const index = useIndex('StepsIndicator')
    return renderPart(
      'span',
      props,
      { ...useStepsContext('StepsIndicator').getIndicatorProps(index) },
      ref,
      children === undefined ? index + 1 : (children as ReactNode),
    )
  },
)

export type StepsLabelProps = PartProps<'span'>

export const StepsLabel: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'StepsLabel',
  (props, ref) =>
    renderPart('span', props, { ...useStepsContext('StepsLabel').getLabelProps() }, ref),
)

export type StepsDescriptionProps = PartProps<'span'>

/** Inside a trigger, after the label. Screen readers hear a pause between them. */
export const StepsDescription: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'StepsDescription',
  ({ children, ...props }, ref) =>
    renderPart(
      'span',
      props,
      { ...useStepsContext('StepsDescription').getDescriptionProps() },
      ref,
      <>
        <span style={visuallyHidden}>, </span>
        {children as ReactNode}
      </>,
    ),
)

export type StepsContentProps = PartProps<'div', StepsItemOptions>

/**
 * What a step shows. Every one stays on the page, hidden while another step is open: the fields
 * of a form keep what was typed in them.
 */
export const StepsContent: PartComponent<'div', StepsItemOptions> = /* @__PURE__ */ definePart<
  'div',
  StepsItemOptions
>('StepsContent', ({ index, ...props }, ref) =>
  renderPart(
    'div',
    props,
    { ...useStepsContext('StepsContent').getContentProps(index as number) },
    ref,
  ),
)

export type StepsCompletedProps = PartProps<'div'>

/** Shows once every step is done. */
export const StepsCompleted: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'StepsCompleted',
  (props, ref) =>
    renderPart('div', props, { ...useStepsContext('StepsCompleted').getCompletedProps() }, ref),
)

export type StepsNextProps = PartProps<'button'>

/** Opens the next step; after the last one, every step is done. "Next" in the language of the texts. */
export const StepsNext: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'StepsNext',
  ({ children, ...props }, ref) => {
    const texts = useTexts()
    return renderPart(
      'button',
      props,
      { ...useStepsContext('StepsNext').getNextProps() },
      ref,
      children === undefined ? texts.steps.next : (children as ReactNode),
    )
  },
)

export type StepsPrevProps = PartProps<'button'>

/** Opens the step before. "Back" in the language of the texts. */
export const StepsPrev: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'StepsPrev',
  ({ children, ...props }, ref) => {
    const texts = useTexts()
    return renderPart(
      'button',
      props,
      { ...useStepsContext('StepsPrev').getPrevProps() },
      ref,
      children === undefined ? texts.steps.prev : (children as ReactNode),
    )
  },
)

/** One step of the simple form. */
export interface StepItem {
  label: ReactNode
  description?: ReactNode
  /** What the step shows while it is open. */
  content?: ReactNode
}

export type StepsProps = Omit<UseStepsOptions, 'count'> &
  GivenApi<UseStepsReturn> & {
    /** The steps, in order. */
    items: readonly StepItem[]
    /** What shows once every step is done. */
    completed?: ReactNode
    /** The back and next buttons under the steps. Default true. */
    actions?: boolean | undefined
  } & Omit<ComponentPropsWithRef<'div'>, keyof UseStepsOptions | 'children'>

/**
 * Whole steps in one element: the list, the content of the open step, and the back and next
 * buttons. `aria-label` goes to the list; other attributes, such as `className`, to the root.
 *
 * @example
 * ```tsx
 * <Steps
 *   items={[
 *     { label: 'Address', content: <AddressForm /> },
 *     { label: 'Payment', content: <PaymentForm /> },
 *   ]}
 * />
 * ```
 */
export const Steps: (props: StepsProps) => ReactNode = /* @__PURE__ */ definePart(
  'Steps',
  (props, ref) => {
    const { items, completed, actions, ...rest } = props as unknown as StepsProps
    const {
      'aria-label': label,
      'aria-labelledby': labelledBy,
      ...root
    } = rest as Record<string, unknown>
    return (
      <StepsRoot
        {...root}
        {...(root.api === undefined && { count: items.length })}
        ref={ref as never}
      >
        <StepsList aria-label={label as string} aria-labelledby={labelledBy as string}>
          {items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the steps are in order, and stay so.
            <StepsItem key={index} index={index}>
              <StepsTrigger>
                <StepsIndicator />
                <StepsLabel>{item.label}</StepsLabel>
                {isShown(item.description) && (
                  <StepsDescription>{item.description}</StepsDescription>
                )}
              </StepsTrigger>
            </StepsItem>
          ))}
        </StepsList>
        {items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: as above.
          <StepsContent key={index} index={index}>
            {item.content}
          </StepsContent>
        ))}
        {isShown(completed) && <StepsCompleted>{completed}</StepsCompleted>}
        {actions !== false && (
          <div data-shapeon="steps-actions">
            <StepsPrev />
            <StepsNext />
          </div>
        )}
      </StepsRoot>
    )
  },
) as never
