/**
 * A time that runs: a countdown or a stopwatch.
 *
 * @packageDocumentation
 */

import {
  connectTimer,
  missingRoot,
  splitProps,
  type TimerAction,
  type TimerApi,
  type TimerMemory,
  type TimerOptions,
  type TimerTime,
  type TimerUnit,
  timerMachine,
  timerMachineProps,
  timerOptionKeys,
  timerRendered,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  Fragment,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useState,
} from 'react'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { TimerAction, TimerApi, TimerOptions, TimerTime, TimerUnit }

export interface UseTimerOptions extends TimerOptions {
  /** Called each time the time moves on, with the time in milliseconds and in its parts. */
  onTick?: ((value: number, time: TimerTime) => void) | undefined
  /** Called when the timer reaches `targetMs`, as it shows it. */
  onComplete?: (() => void) | undefined
}

/** State and attributes of a timer, for your own markup. */
export type UseTimerReturn = TimerApi<HTMLAttributes<HTMLElement>>

/** The timer without components: spread the attributes on your own elements. */
export function useTimer(options: UseTimerOptions = {}): UseTimerReturn {
  const { onTick, onComplete, ...rest } = options
  const texts = useTexts()
  const [memory] = useState<TimerMemory>(() => ({ value: undefined }))
  const service = useMachine(
    timerMachine,
    timerMachineProps(useId(), rest, { label: texts.timer.label }, () => onComplete?.()),
  )
  const timer = connectTimer<HTMLAttributes<HTMLElement>>(service, rest, normalizeProps)
  // biome-ignore lint/correctness/useExhaustiveDependencies: after each change of the time, of its state or of where it ends.
  useEffect(
    () => timerRendered(service, rest, memory, onTick),
    [timer.value, timer.running, rest.targetMs, rest.countdown],
  )
  return madeIn(timer, undefined, options)
}

const TimerContext = /* @__PURE__ */ createContext<UseTimerReturn | null>(null)

function useTimerContext(part: string): UseTimerReturn {
  const context = useContext(TimerContext)
  if (!context) throw missingRoot(part, 'TimerRoot')
  return context
}

export type TimerRootProps = OptionsOrApi<UseTimerOptions, UseTimerReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseTimerOptions | 'api'>

const rootKeys: Record<keyof UseTimerOptions, true> = {
  ...timerOptionKeys,
  onTick: true,
  onComplete: true,
}

/** Holds the state. Renders a `<div>`; without children it shows the time. */
export const TimerRoot: (props: TimerRootProps) => ReactNode = /* @__PURE__ */ definePart(
  'TimerRoot',
  (props, ref) => {
    const { api: given, ...own } = props as TimerRootProps
    const [options, rest] = splitProps<UseTimerOptions>(own, rootKeys)
    const timer = useGiven('TimerRoot', given, useTimer, options)
    return (
      <TimerContext.Provider value={timer}>
        {renderPart('div', rest, { ...timer.getRootProps() }, ref, <TimerArea />)}
      </TimerContext.Provider>
    )
  },
) as never

export type TimerAreaProps = PartProps<'div'>

/** The time: one `timer` for screen readers. Without children it shows each part, with colons. */
export const TimerArea: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'TimerArea',
  (props, ref) => {
    const timer = useTimerContext('TimerArea')
    return renderPart(
      'div',
      props,
      { ...timer.getAreaProps() },
      ref,
      timer.units.map((unit, index) => (
        <Fragment key={unit}>
          {index > 0 && <TimerSeparator />}
          <TimerItem unit={unit} />
        </Fragment>
      )),
    )
  },
)

export interface TimerItemOptions {
  /** Which part of the time. */
  unit: TimerUnit
}

export type TimerItemProps = PartProps<'span', TimerItemOptions>

/** One part of the time; without children, with its leading zeros: "05". */
export const TimerItem: PartComponent<'span', TimerItemOptions> = /* @__PURE__ */ definePart<
  'span',
  TimerItemOptions
>('TimerItem', ({ unit, ...props }, ref) => {
  const timer = useTimerContext('TimerItem')
  return renderPart(
    'span',
    props,
    { ...timer.getItemProps(unit as TimerUnit) },
    ref,
    timer.formatUnit(unit as TimerUnit),
  )
})

export type TimerSeparatorProps = PartProps<'span'>

/** Between two parts; without children, a colon. */
export const TimerSeparator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'TimerSeparator',
  (props, ref) =>
    renderPart(
      'span',
      props,
      { ...useTimerContext('TimerSeparator').getSeparatorProps() },
      ref,
      ':',
    ),
)

export type TimerControlProps = PartProps<'div'>

/** Around the buttons. */
export const TimerControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'TimerControl',
  (props, ref) =>
    renderPart('div', props, { ...useTimerContext('TimerControl').getControlProps() }, ref),
)

export interface TimerActionTriggerOptions {
  /** What the button does. */
  action: TimerAction
}

export type TimerActionTriggerProps = PartProps<'button', TimerActionTriggerOptions>

/** A button that starts, pauses, resumes, resets or restarts; hidden while it would do nothing. */
export const TimerActionTrigger: PartComponent<'button', TimerActionTriggerOptions> =
  /* @__PURE__ */ definePart<'button', TimerActionTriggerOptions>(
    'TimerActionTrigger',
    ({ action, ...props }, ref) => {
      const timer = useTimerContext('TimerActionTrigger')
      const texts = useTexts()
      const name = action as TimerAction
      return renderPart(
        'button',
        props,
        { ...timer.getActionTriggerProps(name) },
        ref,
        (texts.timer as Record<string, unknown>)[name] as string | undefined,
      )
    },
  )

export type TimerProps = TimerRootProps & {
  /** Buttons to start, pause, resume and reset it. Default false. */
  controls?: boolean | undefined
}

/**
 * A whole timer in one element.
 *
 * @example
 * ```tsx
 * <Timer countdown startMs={60_000} autoStart onComplete={() => setCanResend(true)} />
 * ```
 */
export const Timer: (props: TimerProps) => ReactNode = /* @__PURE__ */ definePart(
  'Timer',
  (props, ref) => {
    const { controls, ...root } = props as TimerProps
    return (
      <TimerRoot ref={ref as never} {...(root as TimerRootProps)}>
        <TimerArea />
        {controls && (
          <TimerControl>
            {(['start', 'pause', 'resume', 'reset'] as const).map((action) => (
              <TimerActionTrigger key={action} action={action} />
            ))}
          </TimerControl>
        )}
      </TimerRoot>
    )
  },
) as never
