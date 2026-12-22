import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/slider'
import { type Attrs, type Defined, flag, joinIds, type Normalize, partsOf, plain } from './attrs'
import { type ControlOptions, controlOptionKeys, idOf, inField } from './control'
import type { FieldControl } from './field'
import { type NumberWords, numberShape } from './numbers'

/** One number for one thumb, or a list for several: `[from, to]` for a range. */
export type SliderValue = number | readonly number[]

/**
 * A slider always has a value, so it has no `required`: the browser does not check hidden inputs,
 * and there is nothing to ask for.
 */
export interface SliderOptions<Value extends SliderValue = SliderValue>
  extends Omit<ControlOptions, 'required'> {
  /** The value: a number, or a list of numbers for several thumbs. Set it with the change handler to control it. */
  value?: Value | undefined
  /** The value at first, when `value` is not set. Default: `min`. */
  defaultValue?: Value | undefined
  /** Default 0. */
  min?: number | undefined
  /** Default 100. */
  max?: number | undefined
  /** How much one arrow key or one step of the pointer moves. Default 1. */
  step?: number | undefined
  /** How much Page Up and Page Down move. Default 10 steps. */
  largeStep?: number | undefined
  /** With several thumbs, how many steps stay between two of them. Default 0. */
  minStepsBetweenThumbs?: number | undefined
  /** Default `horizontal`. */
  orientation?: 'horizontal' | 'vertical' | undefined
  /**
   * Names of the thumbs for screen readers, after the label: with two, default "Minimum" and
   * "Maximum" in the language of the texts.
   */
  thumbLabels?: readonly string[] | undefined
  /** The language the numbers are written in, for screen readers and `formatValue`. Default: that of the texts. */
  locale?: string | undefined
  /** How the numbers are written: `{ style: 'currency', currency: 'UZS' }`, `{ style: 'percent' }`. */
  formatOptions?: Intl.NumberFormatOptions | undefined
}

const { required: _required, ...controlKeys } = controlOptionKeys

export const sliderOptionKeys: Record<keyof SliderOptions, true> = {
  ...controlKeys,
  value: true,
  defaultValue: true,
  min: true,
  max: true,
  step: true,
  largeStep: true,
  minStepsBetweenThumbs: true,
  orientation: true,
  thumbLabels: true,
  locale: true,
  formatOptions: true,
}

export const sliderMachine: Machine = machine

/** More thumbs than this are a mistake, not a slider. */
const maxThumbs = 16

/** A value from the app as a list for the engine; anything that is not one, as not set. */
export function sliderList(value: unknown): number[] | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? [value] : undefined
  if (!Array.isArray(value)) return undefined
  const list = value
    .slice(0, maxThumbs)
    .filter((one) => typeof one === 'number' && Number.isFinite(one))
  return list.length > 0 ? list : undefined
}

/** Whether the app gave a list: then the change handler gets one back. */
export const isRange = (options: Pick<SliderOptions, 'value' | 'defaultValue'>): boolean =>
  Array.isArray(options.value ?? options.defaultValue)

/** The engine's list in the shape the app gave. */
export const sliderValueOf = (list: readonly number[], range: boolean): SliderValue =>
  range ? [...list] : (list[0] ?? 0)

/** The words the slider needs from the texts. */
export interface SliderWords {
  /** The names of the two thumbs of a range. */
  start: string
  end: string
  number: NumberWords | undefined
}

/** Writes a number of the slider: in its language and with its `formatOptions`. */
export function sliderFormat(
  options: Pick<SliderOptions, 'locale' | 'formatOptions'>,
  words: SliderWords,
): (value: number) => string {
  let shape: ReturnType<typeof numberShape>
  try {
    shape = numberShape(options.locale ?? 'en-US', options.formatOptions, words.number)
  } catch {
    // A currency or a language that `Intl` does not know, from a server: plain numbers, not a
    // page that breaks.
    shape = numberShape('en-US', undefined, undefined)
  }
  return (value) => shape.format(value)
}

const positive = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined

/**
 * Limits the engine can work with, whatever the app gives: the engine divides by the span, snaps
 * to the step, and throws when the thumbs cannot keep their distance.
 */
export function sliderBounds(options: SliderOptions): {
  min: number
  max: number
  step: number
  largeStep: number | undefined
  minStepsBetweenThumbs: number
} {
  const { min = 0, max = 100 } = options
  const [from, to] = [Number.isFinite(min) ? min : 0, Number.isFinite(max) ? max : 100]
  const step = positive(options.step) ?? 1
  const low = Math.min(from, to)
  // No span at all would divide by zero: one step of room.
  const high = Math.max(from, to) > low ? Math.max(from, to) : low + step
  const list = sliderList(options.value) ?? sliderList(options.defaultValue) ?? [low]
  const gap = options.minStepsBetweenThumbs
  const wanted = typeof gap === 'number' && Number.isFinite(gap) && gap > 0 ? Math.floor(gap) : 0
  // The engine keeps the distance from the thumbs where they stand now, and throws when it does
  // not fit: no more steps than lie between the two closest thumbs, or than the span allows.
  let room = list.length > 1 ? Math.floor((high - low) / step / (list.length - 1)) : 0
  for (let index = 1; index < list.length; index++)
    room = Math.min(
      room,
      Math.max(0, Math.floor(((list[index] ?? 0) - (list[index - 1] ?? 0)) / step)),
    )
  return {
    min: low,
    max: high,
    step,
    largeStep: positive(options.largeStep),
    minStepsBetweenThumbs: Math.min(wanted, room),
  }
}

/** Marks the slider can draw: numbers, each once, at most a hundred. */
export function sliderMarks(marks: readonly number[] | null | undefined): number[] {
  if (!Array.isArray(marks)) return []
  const seen = new Set<number>()
  for (const mark of marks) {
    if (typeof mark === 'number' && Number.isFinite(mark)) seen.add(mark)
    if (seen.size >= 100) break
  }
  return [...seen]
}

/**
 * The last value of a drag or a key. The engine reads its own value for the end of a change one
 * microtask later, which in React can be the value before the change.
 */
export interface SliderMemory {
  value: number[] | undefined
}

/** Options for the engine. The names of the engine stay in this file. */
export function sliderMachineProps(
  id: string,
  given: SliderOptions,
  memory: SliderMemory,
  words: SliderWords,
  onValueChange: (value: SliderValue) => void,
  onValueChangeEnd: ((value: SliderValue) => void) | undefined,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const options = inField(given, field)
  const {
    id: ownId,
    value,
    defaultValue,
    min: _min,
    max: _max,
    step: _step,
    largeStep: _largeStep,
    minStepsBetweenThumbs: _gap,
    thumbLabels,
    locale: _locale,
    formatOptions: _format,
    // A form control's `required` can still come from plain JavaScript or a Vue prop: dropped.
    required: _required,
    name: _name,
    ...rest
  } = options as SliderOptions & { required?: unknown }
  const range = isRange(options)
  const bounds = sliderBounds(options)
  const thumbs = (sliderList(value) ?? sliderList(defaultValue) ?? [bounds.min]).length
  const format = sliderFormat(options, words)
  const first = (index: number) => (index === 0 ? (field?.controlId ?? ownId) : undefined)
  return {
    ...rest,
    id,
    ids: {
      label: field?.labelId,
      thumb: (index) => first(index) ?? idOf(id, 'thumb', String(index)),
      hiddenInput: (index) => idOf(id, 'input', String(index)),
    },
    ...bounds,
    value: sliderList(value),
    defaultValue: sliderList(defaultValue) ?? [bounds.min],
    'aria-label': range ? thumbNames(thumbLabels, words, thumbs) : undefined,
    getAriaValueText: ({ value: number }) => format(number),
    // A thumb's centre stands on its value, so the server's HTML draws it where it belongs: the
    // engine's own way hides the thumbs until it has measured them in the browser.
    thumbAlignment: 'center',
    onValueChange: (details) => {
      memory.value = details.value
      onValueChange(sliderValueOf(details.value, range))
    },
    onValueChangeEnd: (details) => {
      const last = memory.value ?? details.value
      memory.value = undefined
      onValueChangeEnd?.(sliderValueOf(last, range))
    },
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

/** The first thumb is the start, the last the end, any between them its place: "2". */
const thumbNames = (labels: readonly string[] | undefined, words: SliderWords, thumbs: number) =>
  Array.from({ length: maxThumbs }, (_, index) =>
    String(
      labels?.[index] ??
        (index === 0 ? words.start : index >= thumbs - 1 ? words.end : String(index + 1)),
    ),
  )

export interface SliderApi<Props = Attrs> {
  /** The value, in the shape the app gave: a number, or a list. */
  value: SliderValue
  /** The value of each thumb, in order: draw one thumb for each. */
  values: number[]
  /** Whether a thumb is being dragged. */
  dragging: boolean
  /** Sets the value: the change handler is called. */
  setValue(value: SliderValue): void
  /** Moves the focus to the first thumb. */
  focus(): void
  /** Writes a number as the slider does: in its language, with its `formatOptions`. */
  formatValue(value: number): string
  /** The name of a thumb of a range, such as "Minimum"; none with one thumb. */
  thumbLabel(index: number): string | undefined
  getRootProps(): Props
  /** A `<label>` of its own, outside a `Field`. */
  getLabelProps(): Props
  /** The area that takes the pointer: around the track and the thumbs. */
  getControlProps(): Props
  getTrackProps(): Props
  /** The filled part of the track. */
  getRangeProps(): Props
  getThumbProps(index: number): Props
  /** The input that the form sends, one for each thumb. Render it inside the thumb. */
  getInputProps(index: number): Props
  /** The value written out, such as "25" or "1 000 – 5 000 so‘m". */
  getValueTextProps(): Props
  getMarkerGroupProps(): Props
  /** A mark on the track at `value`, such as a tick with its number. */
  getMarkerProps(value: number): Props
}

export function connectSlider<Props = Attrs>(
  service: Service,
  given: SliderOptions,
  words: SliderWords,
  normalize: Normalize,
  field: FieldControl | undefined,
): SliderApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('slider', normalize)
  const options = inField(given, field)
  const range = isRange(options)
  const format = sliderFormat(options, words)
  const states = {
    'data-disabled': flag(options.disabled),
    'data-readonly': flag(options.readOnly),
    'data-invalid': flag(options.invalid),
  }
  return {
    value: sliderValueOf(api.value, range),
    values: [...api.value],
    dragging: api.dragging,
    setValue: (value) => {
      // The shape stays as the app gave it: a list of as many for a range, a number otherwise.
      const list = sliderList(value)
      if (!list) return
      if (range && Array.isArray(value) && list.length === api.value.length) api.setValue(list)
      else if (!range && typeof value === 'number') api.setValue(list)
    },
    focus: api.focus,
    formatValue: format,
    thumbLabel: (index) =>
      range ? thumbNames(options.thumbLabels, words, api.value.length)[index] : undefined,
    getRootProps: () => part('root', api.getRootProps(), states),
    getLabelProps: () => part('label', api.getLabelProps(), states),
    getControlProps: () => part('control', api.getControlProps(), states),
    getTrackProps: () => part('track', api.getTrackProps(), states),
    getRangeProps: () => part('range', api.getRangeProps(), states),
    getThumbProps: (index) =>
      part('thumb', api.getThumbProps({ index }), {
        ...states,
        'aria-describedby': joinIds(field?.describedBy),
        'aria-invalid': options.invalid ? 'true' : undefined,
        'aria-readonly': options.readOnly ? 'true' : undefined,
        // A thumb of a range says the label and its own name: "Price, Minimum".
        ...(range && {
          'aria-labelledby': joinIds(api.getLabelProps().id, api.getThumbProps({ index }).id),
        }),
      }),
    getInputProps: (index) =>
      part('input', api.getHiddenInputProps({ index }), {
        name: options.name,
        disabled: options.disabled || undefined,
      }),
    getValueTextProps: () => part('value-text', api.getValueTextProps(), states),
    getMarkerGroupProps: () => part('marker-group', api.getMarkerGroupProps(), states),
    getMarkerProps: (value) => part('marker', api.getMarkerProps({ value }), states),
  }
}
