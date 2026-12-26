import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/timer'
import { type Attrs, type Defined, keysOf, type Normalize, partsOf, plain } from './attrs'

/** A time split into its parts. */
export interface TimerTime {
  days: number
  hours: number
  minutes: number
  seconds: number
  milliseconds: number
}

/** A part of the time that the timer shows. */
export type TimerUnit = 'days' | 'hours' | 'minutes' | 'seconds'

/** What a button of the timer does. */
export type TimerAction = 'start' | 'pause' | 'resume' | 'reset' | 'restart'

/**
 * A time that runs: a countdown, such as "send the code again in 0:59", or a stopwatch. It shows
 * the time; buttons to start and stop it are parts of their own.
 */
export interface TimerOptions {
  /** Counts down from `startMs` to `targetMs` (default 0). Without it, counts up. */
  countdown?: boolean | undefined
  /** The time at first, in milliseconds. Default 0. */
  startMs?: number | undefined
  /** Where it stops and completes, in milliseconds. Default for a countdown 0; a stopwatch runs on without it. */
  targetMs?: number | undefined
  /** Runs at once, also when `startMs` changes. Without it, `start()` or a start button runs it. */
  autoStart?: boolean | undefined
  /** How often the time moves on, in milliseconds. Default 1000. */
  interval?: number | undefined
  /** Id of the timer. */
  id?: string | undefined
}

export const timerOptionKeys: Record<keyof TimerOptions, true> =
  /* @__PURE__ */ keysOf<TimerOptions>(() => ({
    countdown: true,
    startMs: true,
    targetMs: true,
    autoStart: true,
    interval: true,
    id: true,
  }))

const actionNames: readonly TimerAction[] = ['start', 'pause', 'resume', 'reset', 'restart']

/** Above this a millisecond more would round away, and the engine threw on the equal times. */
const longest = Number.MAX_SAFE_INTEGER - 1

const time = (value: unknown, fallback: number | undefined): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.min(value, longest)
    : fallback

/**
 * Limits the engine can work with, whatever the app gives: the engine throws on a time below
 * zero, an interval that is not above zero, and a start that is already past the end. A countdown
 * or a stopwatch with nothing to count is a millisecond from its end: it shows the end and
 * completes as soon as it runs.
 */
export function timerBounds(options: TimerOptions): {
  countdown: boolean
  startMs: number
  targetMs: number | undefined
  interval: number
  /** The millisecond added because there was nothing to count: never told to the app. */
  shifted: boolean
} {
  const countdown = options.countdown === true
  const interval =
    typeof options.interval === 'number' &&
    Number.isFinite(options.interval) &&
    options.interval > 0
      ? options.interval
      : 1000
  const start = time(options.startMs, 0) as number
  const target = time(options.targetMs, undefined)
  if (countdown) {
    const end = target ?? 0
    const shifted = start <= end
    return { countdown, interval, targetMs: end, startMs: shifted ? end + 1 : start, shifted }
  }
  if (target === undefined)
    return { countdown, interval, startMs: start, targetMs: undefined, shifted: false }
  const shifted = target <= start
  return { countdown, interval, startMs: start, targetMs: shifted ? start + 1 : target, shifted }
}

/** The engine's time as the app sees it: without the millisecond of `shifted`. */
function appTime(value: number, bounds: ReturnType<typeof timerBounds>): number {
  if (!bounds.shifted) return value
  return bounds.countdown
    ? Math.max(bounds.targetMs ?? 0, value - 1)
    : Math.min(bounds.startMs, value)
}

/** A time in its parts. */
function partsOfTime(value: number): TimerTime {
  const ms = Math.max(0, value)
  return {
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor(ms / 3_600_000) % 24,
    minutes: Math.floor(ms / 60_000) % 60,
    seconds: Math.floor(ms / 1000) % 60,
    milliseconds: ms % 1000,
  }
}

/** Whether the timer stands at its end: a countdown at its target, a stopwatch at its own. */
function atEnd(value: number, bounds: ReturnType<typeof timerBounds>): boolean {
  const target = bounds.targetMs ?? (bounds.countdown ? 0 : undefined)
  return target !== undefined && (bounds.countdown ? value <= target : value >= target)
}

/** The words the timer needs from the texts. */
export interface TimerWords {
  /** The time for screen readers: "2 minutes 5 seconds". */
  label: (time: TimerTime) => string
}

/**
 * The engine's machine, with two changes: a new `startMs` runs the timer only if it ran or
 * `autoStart` is on (the engine ran it also when it stood still), and Pause and Reset work in the
 * frame after a restart. The names of the engine stay in this file.
 */
function ownWay({ watch: _watch, states, ...rest }: Machine): Machine {
  const temp = states?.['running:temp']
  return {
    ...rest,
    // For a frame after a restart the engine heard neither Pause nor Reset: the timer ran on.
    states: {
      ...states,
      'running:temp': {
        ...temp,
        on: {
          ...temp?.on,
          PAUSE: { target: 'paused' },
          RESET: { target: 'idle', actions: ['resetTime'] },
        },
      },
    },
    watch({ track, send, prop, state }) {
      track([() => prop('startMs')], () => {
        send({ type: state.matches('running') || prop('autoStart') ? 'RESTART' : 'RESET' })
      })
    },
  } as Machine
}

export const timerMachine: Machine = /* @__PURE__ */ ownWay(machine as Machine)

/** Options for the engine. Ticks are told by `timerRendered`, not by the engine. */
export function timerMachineProps(
  id: string,
  options: TimerOptions,
  words: TimerWords,
  onComplete: (() => void) | undefined,
): Defined<EngineProps> {
  const bounds = timerBounds(options)
  return {
    id,
    ...(options.id && { ids: { root: options.id } }),
    ...bounds,
    autoStart: options.autoStart === true,
    translations: { areaLabel: (time) => words.label(time) },
    onComplete: () => onComplete?.(),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

/** What `timerRendered` keeps from one render to the next. */
export interface TimerMemory {
  value: number | undefined
}

/**
 * Call after each render, with the time now on the page. While the timer runs, a new time is a
 * tick, and a time at the target completes it at once. The engine told both from inside its own
 * step, before React had the new time: each tick came with the time before, and the end showed for
 * a whole tick before the timer completed.
 */
export function timerRendered(
  service: Service,
  options: TimerOptions,
  memory: TimerMemory,
  onTick: ((value: number, time: TimerTime) => void) | undefined,
): void {
  const bounds = timerBounds(options)
  const value = service.context.get('currentMs') as number
  const before = memory.value
  memory.value = value
  if (!service.state.matches('running')) return
  if (before !== undefined && before !== value) {
    const now = appTime(value, bounds)
    onTick?.(now, partsOfTime(now))
  }
  if (atEnd(value, bounds)) service.send({ type: 'TICK', deltaMs: 0 })
}

const largest = (bounds: ReturnType<typeof timerBounds>, now: number) =>
  Math.max(bounds.startMs, bounds.targetMs ?? 0, now)

export interface TimerApi<Props = Attrs> {
  /** Whether the time runs. */
  running: boolean
  /** Whether it was stopped with `pause()`, to go on with `resume()`. */
  paused: boolean
  /** The time now, in milliseconds. */
  value: number
  /** The time now, in its parts. */
  time: TimerTime
  /** How far it has come from the start to the target, from 0 to 1; 0 without a target. */
  progress: number
  /**
   * The parts to show: minutes and seconds, and hours and days when the timer can reach them.
   * Draw an item for each, with separators between.
   */
  units: TimerUnit[]
  /** A part with its leading zeros: "05". */
  formatUnit(unit: TimerUnit): string
  /** Runs the timer from where it stands; from its start again once it has reached its end. */
  start(): void
  /** Stops it where it is, to go on with `resume()`. */
  pause(): void
  /** Goes on after `pause()`. */
  resume(): void
  /** Back to the start, standing still. */
  reset(): void
  /** Back to the start, running. */
  restart(): void
  getRootProps(): Props
  /** Around the parts: the `timer` that screen readers hear as one. */
  getAreaProps(): Props
  getItemProps(unit: TimerUnit): Props
  /** The colon between two parts, hidden from screen readers. */
  getSeparatorProps(): Props
  /** Around the buttons. */
  getControlProps(): Props
  /** A button that does `action`; hidden while it would do nothing. */
  getActionTriggerProps(action: TimerAction): Props
}

export function connectTimer<Props = Attrs>(
  service: Service,
  options: TimerOptions,
  normalize: Normalize,
): TimerApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('timer', normalize)
  const bounds = timerBounds(options)
  const engineValue = service.context.get('currentMs') as number
  const value = appTime(engineValue, bounds)
  const time = partsOfTime(value)
  const most = largest(bounds, engineValue)
  const units: TimerUnit[] = [
    ...(most >= 86_400_000 ? (['days'] as const) : []),
    ...(most >= 3_600_000 ? (['hours'] as const) : []),
    'minutes',
    'seconds',
  ]
  // The engine resets a running timer and lets it run on: here it stops, as a button that says
  // Reset does. Pause first in any state: a start asked for in the same moment is not done yet.
  const reset = () => {
    api.pause()
    api.reset()
  }
  // At its end a start completed the timer again at once, with nothing counted: it starts over.
  const start = () => (atEnd(engineValue, bounds) ? api.restart() : api.start())
  const own: Partial<Record<TimerAction, Attrs>> = {
    // The engine hides Reset whenever the timer stands still, also after a countdown ended: here
    // it shows while the time is not at its start.
    reset: {
      hidden: engineValue === bounds.startMs,
      onClick: (event: Event) => {
        if (!event.defaultPrevented) reset()
      },
    },
    start: {
      onClick: (event: Event) => {
        if (!event.defaultPrevented) start()
      },
    },
  }
  return {
    running: api.running,
    paused: api.paused,
    value,
    time,
    progress:
      bounds.targetMs === undefined
        ? 0
        : bounds.shifted
          ? Number(atEnd(engineValue, bounds))
          : api.progressPercent,
    units,
    formatUnit: (unit) => String(time[unit]).padStart(2, '0'),
    start,
    pause: api.pause,
    resume: api.resume,
    reset,
    restart: api.restart,
    getRootProps: () => part('root', api.getRootProps()),
    getAreaProps: () => part('area', api.getAreaProps()),
    getItemProps: (unit) => part('item', api.getItemProps({ type: unit })),
    getSeparatorProps: () => part('separator', api.getSeparatorProps()),
    getControlProps: () => part('control', api.getControlProps()),
    getActionTriggerProps: (action) => {
      // An action the engine does not know threw and broke the page: such a button stays hidden.
      if (!actionNames.includes(action))
        return part('action-trigger', { type: 'button', hidden: true })
      return part('action-trigger', api.getActionTriggerProps({ action }), {
        'data-action': action,
        ...own[action],
      })
    },
  }
}
