/**
 * A time that runs: a countdown or a stopwatch.
 *
 * @packageDocumentation
 */

import {
  connectTimer,
  missingRoot,
  type TimerAction,
  type TimerApi,
  type TimerMemory,
  type TimerOptions,
  type TimerTime,
  type TimerUnit,
  timerMachine,
  timerMachineProps,
  timerRendered,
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
  watch,
} from 'vue'
import { type GivenApi, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import {
  anyProp,
  type DefaultSlot,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { TimerAction, TimerApi, TimerOptions, TimerTime, TimerUnit }

export interface UseTimerOptions extends TimerOptions {
  /** Called each time the time moves on, with the time in milliseconds and in its parts. */
  onTick?: ((value: number, time: TimerTime) => void) | undefined
  /** Called when the timer reaches `targetMs`, as it shows it. */
  onComplete?: (() => void) | undefined
}

/** State and attributes of a timer, for your own markup. */
export type UseTimerReturn = ComputedRef<TimerApi<HTMLAttributes>>

/** The timer without components: bind the attributes to your own elements with `v-bind`. */
export function useTimer(options: MaybeRefOrGetter<UseTimerOptions> = {}): UseTimerReturn {
  const id = useId()
  const texts = useTexts()
  const memory: TimerMemory = { value: undefined }
  const settings = (): TimerOptions => {
    const { onTick: _, onComplete: _complete, ...rest } = toValue(options)
    return rest
  }
  const service = useMachine(
    timerMachine,
    computed(() =>
      timerMachineProps(id, settings(), { label: texts.value.timer.label }, () =>
        toValue(options).onComplete?.(),
      ),
    ),
  )
  const timer = computed(() => connectTimer<HTMLAttributes>(service, settings(), normalizeProps))
  // After the render, as in React: the time on the page is the time told.
  watch(
    () => [
      timer.value.value,
      timer.value.running,
      toValue(options).targetMs,
      toValue(options).countdown,
    ],
    () => timerRendered(service, settings(), memory, toValue(options).onTick),
    { flush: 'post', immediate: true },
  )
  return madeIn(timer, null, () => toValue(options))
}

const timerKey: InjectionKey<UseTimerReturn> = /* @__PURE__ */ Symbol('shapeon-timer')

function useTimerContext(part: string): UseTimerReturn {
  const timer = inject(timerKey, null)
  if (!timer) throw missingRoot(part, 'TimerRoot')
  return timer
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  countdown: optionalBoolean,
  startMs: anyProp,
  targetMs: anyProp,
  autoStart: optionalBoolean,
  interval: anyProp,
  id: anyProp,
}

export interface TimerRootOptions extends TimerOptions, GivenApi<UseTimerReturn> {}

export type TimerRootProps = PartProps<'div', OptionsOrApi<TimerRootOptions, UseTimerReturn>>

function useRoot(
  name: string,
  props: Record<string, unknown>,
  emit: (event: 'tick' | 'complete', ...args: unknown[]) => void,
): UseTimerReturn {
  const timer = useGiven(name, props, () =>
    useTimer(() => {
      const { as: _, api: _api, controls: _controls, ...options } = props
      return {
        ...(options as TimerOptions),
        onTick: (value, time) => emit('tick', value, time),
        onComplete: () => emit('complete'),
      }
    }),
  )
  provide(timerKey, timer)
  return timer
}

/** Holds the state. Renders a `<div>`; without a slot it shows the time. */
export const TimerRoot: (props: TimerRootProps) => GenericResult<TimerRootProps, DefaultSlot> =
  /* @__PURE__ */ define(
    'TimerRoot',
    rootProps,
    ['tick', 'complete'],
    (props, { attrs, slots, emit }) => {
      const timer = useRoot('TimerRoot', props, emit as never)
      return () =>
        renderPart(
          'div',
          props.as,
          attrs,
          raw(timer.value.getRootProps()),
          slots.default ?? (() => h(TimerArea)),
        )
    },
  )

export type TimerAreaProps = PartProps<'div'>

/** The time: one `timer` for screen readers. Without a slot it shows each part, with colons. */
export const TimerArea: PartComponent<'div'> = /* @__PURE__ */ define(
  'TimerArea',
  {},
  [],
  (props, { attrs, slots }) => {
    const timer = useTimerContext('TimerArea')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(timer.value.getAreaProps()),
        slots.default ??
          (() =>
            timer.value.units.flatMap((unit, index) => [
              index > 0 ? h(TimerSeparator, { key: `${unit}-separator` }) : null,
              h(TimerItem, { key: unit, unit }),
            ])),
      )
  },
)

export interface TimerItemOptions {
  /** Which part of the time. */
  unit: TimerUnit
}

export type TimerItemProps = PartProps<'span', TimerItemOptions>

/** One part of the time; without a slot, with its leading zeros: "05". */
export const TimerItem: PartComponent<'span', TimerItemOptions> = /* @__PURE__ */ define(
  'TimerItem',
  { unit: { type: String, required: true } },
  [],
  (props, { attrs, slots }) => {
    const timer = useTimerContext('TimerItem')
    return () => {
      const unit = props.unit as TimerUnit
      return renderPart(
        'span',
        props.as,
        attrs,
        raw(timer.value.getItemProps(unit)),
        slots.default ?? (() => timer.value.formatUnit(unit)),
      )
    }
  },
)

export type TimerSeparatorProps = PartProps<'span'>

/** Between two parts; without a slot, a colon. */
export const TimerSeparator: PartComponent<'span'> = /* @__PURE__ */ define(
  'TimerSeparator',
  {},
  [],
  (props, { attrs, slots }) => {
    const timer = useTimerContext('TimerSeparator')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(timer.value.getSeparatorProps()),
        slots.default ?? (() => ':'),
      )
  },
)

export type TimerControlProps = PartProps<'div'>

/** Around the buttons. */
export const TimerControl: PartComponent<'div'> = /* @__PURE__ */ define(
  'TimerControl',
  {},
  [],
  (props, { attrs, slots }) => {
    const timer = useTimerContext('TimerControl')
    return () =>
      renderPart('div', props.as, attrs, raw(timer.value.getControlProps()), slots.default)
  },
)

export interface TimerActionTriggerOptions {
  /** What the button does. */
  action: TimerAction
}

export type TimerActionTriggerProps = PartProps<'button', TimerActionTriggerOptions>

/** A button that starts, pauses, resumes, resets or restarts; hidden while it would do nothing. */
export const TimerActionTrigger: PartComponent<'button', TimerActionTriggerOptions> =
  /* @__PURE__ */ define(
    'TimerActionTrigger',
    { action: { type: String, required: true } },
    [],
    (props, { attrs, slots }) => {
      const timer = useTimerContext('TimerActionTrigger')
      const texts = useTexts()
      return () => {
        const action = props.action as TimerAction
        return renderPart(
          'button',
          props.as,
          attrs,
          raw(timer.value.getActionTriggerProps(action)),
          slots.default ??
            (() => (texts.value.timer as Record<string, unknown>)[action] as string | undefined),
        )
      }
    },
  )

export type TimerProps = PartProps<
  'div',
  OptionsOrApi<TimerRootOptions, UseTimerReturn> & {
    /** Buttons to start, pause, resume and reset it. Default false. */
    controls?: boolean | undefined
  }
>

/**
 * A whole timer in one element.
 *
 * @example
 * ```vue
 * <Timer countdown :start-ms="60000" auto-start @complete="canResend = true" />
 * ```
 */
export const Timer: (props: TimerProps) => GenericResult<TimerProps, Record<string, never>> =
  /* @__PURE__ */ define(
    'Timer',
    { ...rootProps, controls: Boolean },
    ['tick', 'complete'],
    (props, { attrs, emit }) => {
      const timer = useRoot('Timer', props, emit as never)
      return () =>
        renderPart('div', props.as, attrs, raw(timer.value.getRootProps()), () => [
          h(TimerArea),
          props.controls
            ? h(TimerControl, null, () =>
                (['start', 'pause', 'resume', 'reset'] as const).map((action) =>
                  h(TimerActionTrigger, { key: action, action }),
                ),
              )
            : null,
        ])
    },
  )
