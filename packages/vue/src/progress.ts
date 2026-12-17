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
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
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
} from 'vue'
import { anyProp, define, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { ProgressApi, ProgressOptions, ProgressState }

/** State and attributes of a progress bar, for your own markup. */
export type UseProgressReturn = ComputedRef<ProgressApi<HTMLAttributes>>

/** The progress bar without components: bind the attributes to your own elements with `v-bind`. */
export function useProgress(options: MaybeRefOrGetter<ProgressOptions>): UseProgressReturn {
  const id = useId()
  return computed(() => connectProgress<HTMLAttributes>(id, toValue(options), normalizeProps))
}

const progressKey: InjectionKey<{
  progress: UseProgressReturn
  label: () => string | undefined
}> = /* @__PURE__ */ Symbol('shapeon-progress')

function useProgressContext(part: string) {
  const context = inject(progressKey, null)
  if (!context) throw missingRoot(part, 'ProgressRoot')
  return context
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

export type ProgressRootProps = PartProps<'div', ProgressOptions>

/** The bar for screen readers. Without a slot it shows the label, the track and the value. */
export const ProgressRoot: PartComponent<'div', ProgressOptions> = /* @__PURE__ */ define(
  'ProgressRoot',
  { value: anyProp, min: anyProp, max: anyProp, label: anyProp, valueText: anyProp },
  [],
  (props, { attrs, slots }) => {
    const progress = useProgress(() => props as unknown as ProgressOptions)
    provide(progressKey, { progress, label: () => props.label as string | undefined })
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        keepUserName(attrs, raw(progress.value.getRootProps())),
        slots.default ??
          (() => [
            ...(props.label ? [h(ProgressLabel)] : []),
            h(ProgressTrack),
            h(ProgressValueText),
          ]),
      )
  },
)

/** Defines a part that only takes the attributes of the root. */
const definePart = <T>(
  name: string,
  getProps: (api: ProgressApi<HTMLAttributes>) => HTMLAttributes,
  content?: (context: ReturnType<typeof useProgressContext>) => unknown,
): T =>
  define(name, {}, [], (props, { attrs, slots }) => {
    const context = useProgressContext(name)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(getProps(context.progress.value)),
        slots.default ?? (content && (() => content(context) as never)),
      )
  })

export type ProgressLabelProps = PartProps<'div'>

/** The name of the bar. Without a slot it is `label`. */
export const ProgressLabel: PartComponent<'div'> = /* @__PURE__ */ definePart(
  'ProgressLabel',
  (api) => api.getLabelProps(),
  ({ label }) => label(),
)

export type ProgressTrackProps = PartProps<'div'>

/** The whole length of the bar. Without a slot it holds the range. */
export const ProgressTrack: PartComponent<'div'> = /* @__PURE__ */ definePart(
  'ProgressTrack',
  (api) => api.getTrackProps(),
  () => h(ProgressRange),
)

export type ProgressRangeProps = PartProps<'div'>

/** The part that is done. Its size comes from `--shapeon-progress`, a number from 0 to 100. */
export const ProgressRange: PartComponent<'div'> = /* @__PURE__ */ definePart(
  'ProgressRange',
  (api) => api.getRangeProps(),
)

export type ProgressValueTextProps = PartProps<'div'>

/** The value as text, `valueText`. Not drawn while the value is not known. */
export const ProgressValueText: PartComponent<'div'> = /* @__PURE__ */ define(
  'ProgressValueText',
  {},
  [],
  (props, { attrs, slots }) => {
    const { progress } = useProgressContext('ProgressValueText')
    return () => {
      const { valueText } = progress.value
      if (!slots.default && !valueText) return null
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(progress.value.getValueTextProps()),
        slots.default ?? (() => valueText),
      )
    }
  },
)

export type ProgressProps = ProgressRootProps

/**
 * A whole progress bar in one element.
 *
 * @example
 * ```vue
 * <Progress label="Uploading" :value="sent" :max="size" />
 * <Progress aria-label="Loading" />
 * ```
 */
export const Progress: PartComponent<'div', ProgressOptions> = ProgressRoot
