/**
 * Shows how much of a long task is done.
 *
 * @packageDocumentation
 */

import {
  connectProgress,
  keepUserName,
  missingRoot,
  type ProgressApi,
  type ProgressOptions,
  type ProgressState,
  progressOptionKeys,
  splitProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import { createContext, type HTMLAttributes, useContext, useId } from 'react'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { ProgressApi, ProgressOptions, ProgressState }

/** State and attributes of a progress bar, for your own markup. */
export type UseProgressReturn = ProgressApi<HTMLAttributes<HTMLElement>>

/** The progress bar without components: spread the attributes on your own elements. */
export function useProgress(options: ProgressOptions): UseProgressReturn {
  return connectProgress(useId(), options, normalizeProps)
}

const ProgressContext = /* @__PURE__ */ createContext<{
  progress: UseProgressReturn
  label: string | undefined
} | null>(null)

function useProgressContext(part: string) {
  const context = useContext(ProgressContext)
  if (!context) throw missingRoot(part, 'ProgressRoot')
  return context
}

export type ProgressRootProps = PartProps<'div', ProgressOptions>

/** The bar for screen readers. Without children it shows the label, the track and the value. */
export const ProgressRoot: PartComponent<'div', ProgressOptions> = /* @__PURE__ */ definePart<
  'div',
  ProgressOptions
>('ProgressRoot', (props, ref) => {
  const [options, rest] = splitProps<ProgressOptions>(props, progressOptionKeys)
  const progress = useProgress(options)
  return (
    <ProgressContext.Provider value={{ progress, label: options.label }}>
      {renderPart(
        'div',
        rest,
        keepUserName(rest, { ...progress.getRootProps() }),
        ref,
        <>
          {options.label ? <ProgressLabel /> : null}
          <ProgressTrack />
          <ProgressValueText />
        </>,
      )}
    </ProgressContext.Provider>
  )
})

export type ProgressLabelProps = PartProps<'div'>

/** The name of the bar. Without children it is `label`. */
export const ProgressLabel: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ProgressLabel',
  (props, ref) => {
    const { progress, label } = useProgressContext('ProgressLabel')
    return renderPart('div', props, { ...progress.getLabelProps() }, ref, label)
  },
)

export type ProgressTrackProps = PartProps<'div'>

/** The whole length of the bar. Without children it holds the range. */
export const ProgressTrack: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ProgressTrack',
  (props, ref) => {
    const { progress } = useProgressContext('ProgressTrack')
    return renderPart('div', props, { ...progress.getTrackProps() }, ref, <ProgressRange />)
  },
)

export type ProgressRangeProps = PartProps<'div'>

/** The part that is done. Its size comes from `--shapeon-progress`, a number from 0 to 100. */
export const ProgressRange: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ProgressRange',
  (props, ref) => {
    const { progress } = useProgressContext('ProgressRange')
    return renderPart('div', props, { ...progress.getRangeProps() }, ref)
  },
)

export type ProgressValueTextProps = PartProps<'div'>

/** The value as text, `valueText`. Not drawn while the value is not known. */
export const ProgressValueText: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'ProgressValueText',
  (props, ref) => {
    const { progress } = useProgressContext('ProgressValueText')
    if (props.children === undefined && !progress.valueText) return null
    return renderPart('div', props, { ...progress.getValueTextProps() }, ref, progress.valueText)
  },
)

export type ProgressProps = ProgressRootProps

/**
 * A whole progress bar in one element.
 *
 * @example
 * ```tsx
 * <Progress label="Uploading" value={sent} max={size} />
 * <Progress aria-label="Loading" />
 * ```
 */
export const Progress: PartComponent<'div', ProgressOptions> = ProgressRoot
