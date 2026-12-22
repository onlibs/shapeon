/**
 * A number, or a range of numbers, chosen by dragging a thumb along a track or with the keys.
 *
 * @packageDocumentation
 */

import {
  type SliderOptions as CoreSliderOptions,
  connectSlider,
  missingRoot,
  numberWordsFor,
  type SliderApi,
  type SliderMemory,
  type SliderValue,
  type SliderWords,
  sliderMachine,
  sliderMachineProps,
  sliderMarks,
  splitFocusAttrs,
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
} from 'vue'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { controlProps, hiddenInput } from './internal/input'
import {
  anyProp,
  type DefaultSlot,
  define,
  type GenericResult,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { SliderApi, SliderValue }

export interface SliderOptions<Value extends SliderValue = SliderValue>
  extends Omit<CoreSliderOptions<Value>, 'readOnly'> {
  /** The value is shown and sent, but the thumbs do not move. */
  readonly?: boolean | undefined
}

export interface UseSliderOptions<Value extends SliderValue = SliderValue>
  extends SliderOptions<Value> {
  /** Called with the value at each step of a drag or a key: a number, or a list as it was given. */
  onValueChange?: ((value: Value) => void) | undefined
  /** Called once when a drag or a key press ends: the moment for a request to a server. */
  onValueChangeEnd?: ((value: Value) => void) | undefined
}

/** State and attributes of a slider, for your own markup. */
export type UseSliderReturn = ComputedRef<SliderApi<HTMLAttributes>>

/** The slider without components: bind the attributes to your own elements with `v-bind`. */
export function useSlider<Value extends SliderValue>(
  options: MaybeRefOrGetter<UseSliderOptions<Value>> = {},
): UseSliderReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const texts = useTexts()
  const memory: SliderMemory = { value: undefined }
  const settings = (): CoreSliderOptions => {
    const { onValueChange: _, onValueChangeEnd: _end, readonly, ...rest } = toValue(options)
    return { ...rest, readOnly: readonly, locale: rest.locale ?? texts.value.locale }
  }
  const words = (): SliderWords => ({
    ...texts.value.slider,
    number: numberWordsFor(texts.value, settings().locale),
  })
  const service = useMachine(
    sliderMachine,
    computed(() => {
      const end = toValue(options).onValueChangeEnd
      return sliderMachineProps(
        id,
        settings(),
        memory,
        words(),
        (value) => toValue(options).onValueChange?.(value as Value),
        end && ((value) => toValue(options).onValueChangeEnd?.(value as Value)),
        control(),
      )
    }),
  )
  return madeIn(
    computed(() =>
      connectSlider<HTMLAttributes>(service, settings(), words(), normalizeProps, control()),
    ),
    field,
    () => toValue(options),
  )
}

const sliderKey: InjectionKey<UseSliderReturn> = /* @__PURE__ */ Symbol('shapeon-slider')
/** False in a whole `Slider` outside a `Field`: no label is drawn, so the thumbs point at none. */
const labelKey: InjectionKey<boolean> = /* @__PURE__ */ Symbol('shapeon-slider-label')

function useSliderContext(part: string): UseSliderReturn {
  const slider = inject(sliderKey, null)
  if (!slider) throw missingRoot(part, 'SliderRoot')
  return slider
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  min: anyProp,
  max: anyProp,
  step: anyProp,
  largeStep: anyProp,
  minStepsBetweenThumbs: anyProp,
  orientation: anyProp,
  thumbLabels: anyProp,
  locale: anyProp,
  formatOptions: anyProp,
}

export interface SliderRootOptions<Value extends SliderValue = SliderValue>
  extends Omit<SliderOptions<Value>, 'value'>,
    GivenApi<UseSliderReturn> {
  /** The value, for `v-model`: a number, or a list of numbers for several thumbs. */
  modelValue?: Value | undefined
  /** Called with the value at each step of a drag or a key. */
  'onUpdate:modelValue'?: ((value: Value) => void) | undefined
  /** Called once when a drag or a key press ends. */
  onValueChangeEnd?: ((value: Value) => void) | undefined
}

export type SliderRootProps<Value extends SliderValue = SliderValue> = PartProps<
  'div',
  SliderRootOptions<Value>
>

function useRoot(
  name: string,
  props: Record<string, unknown>,
  emit: (event: 'update:modelValue' | 'valueChangeEnd', value: SliderValue) => void,
): UseSliderReturn {
  const slider = useGiven(name, props, () =>
    useSlider(() => {
      const {
        as: _,
        api: _api,
        modelValue,
        modelModifiers: _m,
        marks: _marks,
        showValue: _show,
        ...options
      } = props
      return {
        ...(options as SliderOptions),
        value: modelValue as SliderValue | undefined,
        onValueChange: (value) => emit('update:modelValue', value),
        onValueChangeEnd: (value) => emit('valueChangeEnd', value),
      }
    }),
  )
  provide(sliderKey, slider)
  return slider
}

/** Holds the state. Renders a `<div>` around the label, the control and the value. */
export const SliderRoot: <Value extends SliderValue>(
  props: SliderRootProps<Value>,
) => GenericResult<SliderRootProps<Value>, DefaultSlot> = /* @__PURE__ */ define(
  'SliderRoot',
  rootProps,
  ['update:modelValue', 'valueChangeEnd'],
  (props, { attrs, slots, emit }) => {
    const slider = useRoot('SliderRoot', props, emit as never)
    return () => renderPart('div', props.as, attrs, raw(slider.value.getRootProps()), slots.default)
  },
)

function defineSliderPart<Tag extends 'div' | 'span' | 'label'>(
  name: string,
  tag: Tag,
  getProps: (api: SliderApi<HTMLAttributes>) => HTMLAttributes,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const slider = useSliderContext(name)
    return () => renderPart(tag, props.as, attrs, raw(getProps(slider.value)), slots.default)
  })
}

export type SliderLabelProps = PartProps<'label'>

/** A label of its own, outside a `Field`: a click on it moves the focus to the first thumb. */
export const SliderLabel: PartComponent<'label'> = /* @__PURE__ */ defineSliderPart(
  'SliderLabel',
  'label',
  (api) => api.getLabelProps(),
)

export type SliderControlProps = PartProps<'div'>

/** The area that takes the pointer, around the track and the thumbs. */
export const SliderControl: PartComponent<'div'> = /* @__PURE__ */ defineSliderPart(
  'SliderControl',
  'div',
  (api) => api.getControlProps(),
)

export type SliderTrackProps = PartProps<'div'>

/** The line the thumbs move along. */
export const SliderTrack: PartComponent<'div'> = /* @__PURE__ */ defineSliderPart(
  'SliderTrack',
  'div',
  (api) => api.getTrackProps(),
)

export type SliderRangeProps = PartProps<'div'>

/** The filled part of the track: from the start to the thumb, or between two thumbs. */
export const SliderRange: PartComponent<'div'> = /* @__PURE__ */ defineSliderPart(
  'SliderRange',
  'div',
  (api) => api.getRangeProps(),
)

export interface SliderThumbOptions {
  /** Which thumb: 0 for the first. */
  index: number
}

export type SliderThumbProps = PartProps<'div', SliderThumbOptions>

/** One thumb, with the input that the form sends inside it. */
export const SliderThumb: PartComponent<'div', SliderThumbOptions> = /* @__PURE__ */ define(
  'SliderThumb',
  { index: { type: Number, required: true } },
  [],
  (props, { attrs, slots }) => {
    const slider = useSliderContext('SliderThumb')
    const labelled = inject(labelKey, true)
    return () => {
      const index = props.index as number
      const own = raw(slider.value.getThumbProps(index))
      if (!labelled) delete own['aria-labelledby']
      return renderPart('div', props.as, attrs, own, () => [
        slots.default?.(),
        hiddenInput({}, slider.value.getInputProps(index)),
      ])
    }
  },
)

export type SliderValueTextProps = PartProps<'span'>

/** The value written out; by default "25", or "10 – 40" for a range. */
export const SliderValueText: PartComponent<'span'> = /* @__PURE__ */ define(
  'SliderValueText',
  {},
  [],
  (props, { attrs, slots }) => {
    const slider = useSliderContext('SliderValueText')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(slider.value.getValueTextProps()),
        () => slots.default?.() ?? slider.value.values.map(slider.value.formatValue).join(' – '),
      )
  },
)

export type SliderMarkerGroupProps = PartProps<'div'>

/** Around the marks on the track. */
export const SliderMarkerGroup: PartComponent<'div'> = /* @__PURE__ */ defineSliderPart(
  'SliderMarkerGroup',
  'div',
  (api) => api.getMarkerGroupProps(),
)

export interface SliderMarkerOptions {
  /** Where it stands on the track. */
  value: number
}

export type SliderMarkerProps = PartProps<'span', SliderMarkerOptions>

/** A mark at a value of the track; by default its number. */
export const SliderMarker: PartComponent<'span', SliderMarkerOptions> = /* @__PURE__ */ define(
  'SliderMarker',
  { value: { type: Number, required: true } },
  [],
  (props, { attrs, slots }) => {
    const slider = useSliderContext('SliderMarker')
    return () => {
      const value = props.value as number
      return renderPart('span', props.as, attrs, raw(slider.value.getMarkerProps(value)), () =>
        slots.default ? slots.default() : slider.value.formatValue(value),
      )
    }
  },
)

/** The name the app gave the slider, with the name of the thumb of a range after it. */
const named = (label: unknown, thumb: string | undefined) =>
  typeof label === 'string' && thumb ? `${label}, ${thumb}` : (label as string | undefined)

export type SliderProps<Value extends SliderValue = SliderValue> = PartProps<
  'div',
  SliderRootOptions<Value> & {
    /** Marks on the track at these values, with their numbers. */
    marks?: readonly number[] | undefined
    /** Writes the value next to the track. Default false. */
    showValue?: boolean | undefined
  }
>

/**
 * A whole slider in one element: one thumb for a number, two for a range `[from, to]`. Its name
 * comes from a `Field`; outside one, give `aria-label`, or `thumb-labels` for a range.
 *
 * @example
 * ```vue
 * <Field label="Price">
 *   <Slider v-model="price" :min="0" :max="500" :step="10" />
 * </Field>
 * ```
 */
export const Slider: <Value extends SliderValue>(
  props: SliderProps<Value>,
) => GenericResult<SliderProps<Value>, Record<string, never>> = /* @__PURE__ */ define(
  'Slider',
  { ...rootProps, marks: anyProp, showValue: Boolean },
  ['update:modelValue', 'valueChangeEnd'],
  (props, { attrs, emit }) => {
    const slider = useRoot('Slider', props, emit as never)
    provide(labelKey, inject(fieldKey, null) !== null)
    return () => {
      const [focus, rest] = splitFocusAttrs(attrs)
      const api = slider.value
      const marks = sliderMarks(props.marks as readonly number[] | undefined)
      return renderPart('div', props.as, rest, raw(api.getRootProps()), () => [
        h(SliderControl, null, () => [
          h(SliderTrack, null, () => h(SliderRange)),
          api.values.map((_, index) =>
            h(SliderThumb, {
              key: index,
              index,
              ...focus,
              'aria-label': named(focus['aria-label'], api.thumbLabel(index)),
            }),
          ),
        ]),
        marks.length > 0
          ? h(SliderMarkerGroup, null, () =>
              marks.map((value) => h(SliderMarker, { key: value, value })),
            )
          : null,
        props.showValue ? h(SliderValueText) : null,
      ])
    }
  },
)
