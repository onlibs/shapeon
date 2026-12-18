import { type Attrs, type Normalize, partsOf } from './attrs'

export interface ProgressOptions {
  /** How much is done, from `min` to `max`. `null` or not set: not known, the bar only moves. */
  value?: number | null | undefined
  /** Default 0. */
  min?: number | undefined
  /** Default 100. */
  max?: number | undefined
  /** The name of the bar, shown by `ProgressLabel`. Without it, give `aria-label`. */
  label?: string | undefined
  /**
   * The value as text, for screen readers and for `ProgressValueText`. `{percent}`, `{value}`
   * and `{max}` are filled in: `{value} of {max} files`. Default `{percent}%`.
   */
  valueText?: string | undefined
}

export const progressOptionKeys: Record<keyof ProgressOptions, true> = {
  value: true,
  min: true,
  max: true,
  label: true,
  valueText: true,
}

/** `indeterminate`: the value is not known. `complete`: the value is `max`. */
export type ProgressState = 'indeterminate' | 'loading' | 'complete'

/** A finite number, or `undefined`. Text too: a Vue prop is often read from the address. */
const finite = (value: unknown): number | undefined => {
  const number =
    typeof value === 'number'
      ? value
      : // `Number(' ')` and `Number(true)` would be numbers.
        typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN
  return Number.isFinite(number) ? number : undefined
}

export interface ProgressApi<Props = Attrs> {
  /** The value within `min` and `max`; `null` when it is not known. */
  value: number | null
  /** From 0 to 100; `null` when the value is not known. */
  percent: number | null
  /** `indeterminate` when the value is not known, `complete` at `max`, `loading` between. */
  state: ProgressState
  /** `valueText` with the numbers in it; empty when the value is not known. */
  valueText: string
  /** The bar for screen readers. Puts the percent in `--shapeon-progress`, a number from 0 to 100. */
  getRootProps(): Props
  getLabelProps(): Props
  /** The whole length of the bar. */
  getTrackProps(): Props
  /** The part of the track that is done: `inline-size: calc(var(--shapeon-progress) * 1%)`. */
  getRangeProps(): Props
  getValueTextProps(): Props
}

export function connectProgress<Props = Attrs>(
  id: string,
  options: ProgressOptions,
  normalize: Normalize,
): ProgressApi<Props> {
  const min = finite(options.min) ?? 0
  // A wrong `max` still leaves a bar: 0 of 0 files is all of them.
  const max = Math.max(finite(options.max) ?? 100, min)
  const given = finite(options.value)
  const value = given === undefined ? null : Math.min(Math.max(given, min), max)
  // Down, so that 100% means done. The division leaves 57 of 100 as 56.99…, so not past that.
  const percent =
    value === null
      ? null
      : value === max
        ? 100
        : Math.min(99, Math.floor(((value - min) / (max - min)) * 100 + 1e-9))
  const state: ProgressState =
    value === null ? 'indeterminate' : value === max ? 'complete' : 'loading'
  const valueText =
    percent === null
      ? ''
      : (options.valueText ?? '{percent}%')
          .split('{percent}')
          .join(String(percent))
          .split('{value}')
          .join(String(value))
          .split('{max}')
          .join(String(max))
  const part = partsOf<Props>('progress', normalize)
  const labelId = `${id}-label`
  const data = { 'data-state': state }
  return {
    value,
    percent,
    state,
    valueText,
    getRootProps: () =>
      part('root', {
        ...data,
        role: 'progressbar',
        // Only a label that is given is drawn. A name given as `aria-label` wins over it.
        'aria-labelledby': options.label ? labelId : undefined,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': value ?? undefined,
        'aria-valuetext': valueText || undefined,
        style: percent === null ? undefined : { '--shapeon-progress': percent },
      }),
    getLabelProps: () => part('label', { ...data, id: labelId }),
    getTrackProps: () => part('track', data),
    getRangeProps: () => part('range', data),
    getValueTextProps: () => part('value-text', data),
  }
}
