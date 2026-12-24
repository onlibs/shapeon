import { type Attrs, flag, type Normalize, partsOf, visuallyHidden } from './attrs'
import type { Texts } from './texts'

export interface StepsOptions {
  /**
   * The step that is open, from 0. The number of steps means that every one is done. Set it
   * together with the change handler to control it.
   */
  step?: number | undefined
  /** The step at first, when `step` is not set. Default 0. */
  defaultStep?: number | undefined
  /**
   * Steps are done in order: those ahead are reached only with the next button. Steps already
   * done can always be opened again. Default true.
   */
  linear?: boolean | undefined
  /** Default `horizontal`. */
  orientation?: 'horizontal' | 'vertical' | undefined
  /** Direction of the text. Default: that of the page. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const stepsOptionKeys: Record<keyof StepsOptions, true> = {
  step: true,
  defaultStep: true,
  linear: true,
  orientation: true,
  dir: true,
}

/** Where a step is: done, open, or still ahead. */
export type StepStatus = 'complete' | 'current' | 'upcoming'

export interface StepState {
  index: number
  status: StepStatus
  /** Whether its trigger opens it. */
  reachable: boolean
}

/** A whole number from 0 to `count`: anything else, from the app or a URL, cannot break the steps. */
export function clampStep(step: unknown, count: number): number {
  const most = Number.isSafeInteger(count) && count > 0 ? count : 0
  const value = typeof step === 'number' && Number.isFinite(step) ? Math.trunc(step) : 0
  return Math.min(Math.max(value, 0), most)
}

export interface StepsApi<Props = Attrs> {
  /** The open step, from 0; `count` when every step is done. */
  step: number
  /** How many steps there are. */
  count: number
  /** Whether every step is done. */
  completed: boolean
  /** Opens a step: brought into range, as `step` is. */
  setStep(step: number): void
  /** Opens the next step; after the last one, every step is done. */
  goToNext(): void
  /** Opens the step before. */
  goToPrev(): void
  /** Whether a step is done, open or ahead, and whether its trigger opens it. */
  getStepState(index: number): StepState
  getRootProps(): Props
  getListProps(): Props
  getItemProps(index: number): Props
  getTriggerProps(index: number): Props
  getIndicatorProps(index: number): Props
  getLabelProps(): Props
  getDescriptionProps(): Props
  /** What a trigger says to screen readers after its label: that its step is done, or nothing. */
  statusText(index: number): string
  /** The element of that text: out of sight. */
  getStatusProps(): Props
  getContentProps(index: number): Props
  /** What shows once every step is done. */
  getCompletedProps(): Props
  getNextProps(): Props
  getPrevProps(): Props
}

export function connectSteps<Props = Attrs>(
  id: string,
  options: StepsOptions & { step: number; count: number },
  setStep: (step: number) => void,
  texts: Texts,
  normalize: Normalize,
): StepsApi<Props> {
  const part = partsOf<Props>('steps', normalize)
  const count = clampStep(options.count, Number.MAX_SAFE_INTEGER)
  const step = clampStep(options.step, count)
  const linear = options.linear !== false
  const orientation = options.orientation ?? 'horizontal'
  const go = (next: number) => {
    const target = clampStep(next, count)
    if (target !== step) setStep(target)
  }
  const state = (index: number): StepState => {
    const status: StepStatus = index < step ? 'complete' : index === step ? 'current' : 'upcoming'
    return { index, status, reachable: status !== 'upcoming' || !linear }
  }
  const common = { dir: options.dir, 'data-orientation': orientation }
  const triggerId = (index: number) => `${id}-trigger-${index}`
  // At either end the button stays where it is and says it does nothing: focus does not fall away.
  const end = (off: boolean, move: () => void) => ({
    type: 'button',
    'aria-disabled': off ? 'true' : undefined,
    'data-disabled': flag(off),
    onClick: (event: { defaultPrevented?: boolean }) => {
      if (!off && !event.defaultPrevented) move()
    },
  })
  return {
    step,
    count,
    completed: step === count,
    setStep: go,
    goToNext: () => go(step + 1),
    goToPrev: () => go(step - 1),
    getStepState: state,
    getRootProps: () => part('root', { ...common, 'data-complete': flag(step === count) }),
    // Safari takes the list away from screen readers when its markers are hidden: said again here.
    getListProps: () => part('list', { ...common, role: 'list', 'aria-label': texts.steps.label }),
    getItemProps: (index) => part('item', { ...common, 'data-state': state(index).status }),
    getTriggerProps: (index) => {
      const { status, reachable } = state(index)
      return part('trigger', {
        ...common,
        id: triggerId(index),
        type: 'button',
        'aria-current': status === 'current' ? 'step' : undefined,
        disabled: !reachable || undefined,
        'data-state': status,
        onClick: (event: { defaultPrevented?: boolean }) => {
          if (reachable && !event.defaultPrevented) go(index)
        },
      })
    },
    getIndicatorProps: (index) =>
      part('indicator', { 'aria-hidden': 'true', 'data-state': state(index).status }),
    getLabelProps: () => part('label', {}),
    getDescriptionProps: () => part('description', {}),
    statusText: (index) => (state(index).status === 'complete' ? `, ${texts.steps.complete}` : ''),
    getStatusProps: () => part('status', { style: visuallyHidden }),
    getContentProps: (index) =>
      part('content', {
        ...common,
        id: `${id}-content-${index}`,
        role: 'group',
        'aria-labelledby': triggerId(index),
        hidden: index !== step,
        'data-state': state(index).status,
      }),
    getCompletedProps: () => part('completed', { ...common, hidden: step !== count }),
    getNextProps: () => part('next', { ...common, ...end(step === count, () => go(step + 1)) }),
    getPrevProps: () => part('prev', { ...common, ...end(step === 0, () => go(step - 1)) }),
  }
}
