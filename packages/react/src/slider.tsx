/**
 * A number, or a range of numbers, chosen by dragging a thumb along a track or with the keys.
 *
 * @packageDocumentation
 */

import {
  connectSlider,
  missingRoot,
  numberWordsFor,
  type SliderApi,
  type SliderMemory,
  type SliderOptions,
  type SliderValue,
  type SliderWords,
  sliderMachine,
  sliderMachineProps,
  sliderMarks,
  sliderOptionKeys,
  splitFocusAttrs,
  splitProps,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  createContext,
  type FocusEventHandler,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
  useState,
} from 'react'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { hiddenInput } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { SliderApi, SliderOptions, SliderValue }

export interface UseSliderOptions<Value extends SliderValue = SliderValue>
  extends SliderOptions<Value> {
  /** Called with the value at each step of a drag or a key: a number, or a list as it was given. */
  onValueChange?: ((value: Value) => void) | undefined
  /** Called once when a drag or a key press ends: the moment for a request to a server. */
  onValueChangeEnd?: ((value: Value) => void) | undefined
}

/** State and attributes of a slider, for your own markup. */
export type UseSliderReturn = SliderApi<HTMLAttributes<HTMLElement>>

/** The slider without components: spread the attributes on your own elements. */
export function useSlider<Value extends SliderValue>(
  options: UseSliderOptions<Value> = {},
): UseSliderReturn {
  const { onValueChange, onValueChangeEnd, ...rest } = options
  const texts = useTexts()
  rest.locale ??= texts.locale
  const words: SliderWords = { ...texts.slider, number: numberWordsFor(texts, rest.locale) }
  const field = useContext(FieldContext)?.api.control
  const [memory] = useState<SliderMemory>(() => ({ value: undefined }))
  const service = useMachine(
    sliderMachine,
    sliderMachineProps(
      useId(),
      rest,
      memory,
      words,
      (value) => onValueChange?.(value as Value),
      onValueChangeEnd && ((value) => onValueChangeEnd(value as Value)),
      field,
    ),
  )
  return madeIn(connectSlider(service, rest, words, normalizeProps, field), field, options)
}

const SliderContext = /* @__PURE__ */ createContext<UseSliderReturn | null>(null)
/** False in a whole `Slider` outside a `Field`: no label is drawn, so the thumbs point at none. */
const LabelContext = /* @__PURE__ */ createContext(true)

function useSliderContext(part: string): UseSliderReturn {
  const context = useContext(SliderContext)
  if (!context) throw missingRoot(part, 'SliderRoot')
  return context
}

const rootKeys: Record<keyof UseSliderOptions, true> = {
  ...sliderOptionKeys,
  onValueChange: true,
  onValueChangeEnd: true,
}

export type SliderRootProps<Value extends SliderValue = SliderValue> = PartProps<
  'div',
  UseSliderOptions<Value> & GivenApi<UseSliderReturn>
>

/** Holds the state. Renders a `<div>` around the label, the control and the value. */
export const SliderRoot: <Value extends SliderValue>(props: SliderRootProps<Value>) => ReactNode =
  /* @__PURE__ */ definePart('SliderRoot', (props, ref) => {
    const { api: given, ...own } = props as SliderRootProps
    const [options, rest] = splitProps<UseSliderOptions>(own, rootKeys)
    const slider = useGiven('SliderRoot', given, useSlider, options)
    return (
      <SliderContext.Provider value={slider}>
        {renderPart('div', rest, { ...slider.getRootProps() }, ref)}
      </SliderContext.Provider>
    )
  }) as never

export type SliderLabelProps = PartProps<'label'>

/** A label of its own, outside a `Field`: a click on it moves the focus to the first thumb. */
export const SliderLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'SliderLabel',
  (props, ref) =>
    renderPart('label', props, { ...useSliderContext('SliderLabel').getLabelProps() }, ref),
)

export type SliderControlProps = PartProps<'div'>

/** The area that takes the pointer, around the track and the thumbs. */
export const SliderControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'SliderControl',
  (props, ref) =>
    renderPart('div', props, { ...useSliderContext('SliderControl').getControlProps() }, ref),
)

export type SliderTrackProps = PartProps<'div'>

/** The line the thumbs move along. */
export const SliderTrack: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'SliderTrack',
  (props, ref) =>
    renderPart('div', props, { ...useSliderContext('SliderTrack').getTrackProps() }, ref),
)

export type SliderRangeProps = PartProps<'div'>

/** The filled part of the track: from the start to the thumb, or between two thumbs. */
export const SliderRange: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'SliderRange',
  (props, ref) =>
    renderPart('div', props, { ...useSliderContext('SliderRange').getRangeProps() }, ref),
)

export interface SliderThumbOptions {
  /** Which thumb: 0 for the first. */
  index: number
  /** Called when the thumb takes the focus. */
  onFocus?: FocusEventHandler<HTMLElement> | undefined
  /** Called when the thumb loses the focus. */
  onBlur?: FocusEventHandler<HTMLElement> | undefined
}

export type SliderThumbProps = PartProps<'div', SliderThumbOptions>

/** One thumb, with the input that the form sends inside it. */
export const SliderThumb: PartComponent<'div', SliderThumbOptions> = /* @__PURE__ */ definePart<
  'div',
  SliderThumbOptions
>('SliderThumb', ({ index: given, children, ...props }, ref) => {
  const slider = useSliderContext('SliderThumb')
  const index = given as number
  const own: Record<string, unknown> = { ...slider.getThumbProps(index) }
  if (!useContext(LabelContext)) delete own['aria-labelledby']
  return renderPart(
    'div',
    props,
    own,
    ref,
    <>
      {children}
      {hiddenInput({}, slider.getInputProps(index))}
    </>,
  )
})

export type SliderValueTextProps = PartProps<'span'>

/** The value written out; by default "25", or "10 – 40" for a range. */
export const SliderValueText: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'SliderValueText',
  (props, ref) => {
    const slider = useSliderContext('SliderValueText')
    return renderPart(
      'span',
      props,
      { ...slider.getValueTextProps() },
      ref,
      slider.values.map(slider.formatValue).join(' – '),
    )
  },
)

export type SliderMarkerGroupProps = PartProps<'div'>

/** Around the marks on the track. */
export const SliderMarkerGroup: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'SliderMarkerGroup',
  (props, ref) =>
    renderPart(
      'div',
      props,
      { ...useSliderContext('SliderMarkerGroup').getMarkerGroupProps() },
      ref,
    ),
)

export interface SliderMarkerOptions {
  /** Where it stands on the track. */
  value: number
}

export type SliderMarkerProps = PartProps<'span', SliderMarkerOptions>

/** A mark at a value of the track; by default its number. */
export const SliderMarker: PartComponent<'span', SliderMarkerOptions> = /* @__PURE__ */ definePart<
  'span',
  SliderMarkerOptions
>('SliderMarker', ({ value: given, ...props }, ref) => {
  const slider = useSliderContext('SliderMarker')
  const value = given as number
  return renderPart(
    'span',
    props,
    { ...slider.getMarkerProps(value) },
    ref,
    slider.formatValue(value),
  )
})

/** The name the app gave the slider, with the name of the thumb of a range after it. */
const named = (label: unknown, thumb: string | undefined) =>
  typeof label === 'string' && thumb ? `${label}, ${thumb}` : (label as string | undefined)

export type SliderProps<Value extends SliderValue = SliderValue> = SliderRootProps<Value> & {
  /** Marks on the track at these values, with their numbers. */
  marks?: readonly number[] | undefined
  /** Writes the value next to the track. Default false. */
  showValue?: boolean | undefined
}

/**
 * A whole slider in one element: one thumb for a number, two for a range `[from, to]`. Its name
 * comes from a `Field`; outside one, give `aria-label`, or `thumbLabels` for a range.
 *
 * @example
 * ```tsx
 * <Field label="Price">
 *   <Slider defaultValue={[100, 400]} min={0} max={500} step={10} />
 * </Field>
 * ```
 */
export const Slider: <Value extends SliderValue>(props: SliderProps<Value>) => ReactNode =
  /* @__PURE__ */ definePart('Slider', (props, ref) => {
    const { marks: givenMarks, showValue, api: given, ...own } = props as SliderProps
    const marks = sliderMarks(givenMarks)
    const [options, attrs] = splitProps<UseSliderOptions>(own, rootKeys)
    const [focus, rest] = splitFocusAttrs(attrs)
    const slider = useGiven('Slider', given, useSlider, options)
    const field = useContext(FieldContext)
    return (
      <SliderContext.Provider value={slider}>
        {renderPart(
          'div',
          rest,
          { ...slider.getRootProps() },
          ref,
          <>
            <LabelContext.Provider value={field !== null}>
              <SliderControl>
                <SliderTrack>
                  <SliderRange />
                </SliderTrack>
                {slider.values.map((_, index) => (
                  <SliderThumb
                    // biome-ignore lint/suspicious/noArrayIndexKey: a thumb is its place in the list.
                    key={index}
                    index={index}
                    {...focus}
                    // With two thumbs one name is not enough: "Price, Minimum".
                    aria-label={named(focus['aria-label'], slider.thumbLabel(index))}
                  />
                ))}
              </SliderControl>
            </LabelContext.Provider>
            {marks.length > 0 && (
              <SliderMarkerGroup>
                {marks.map((value) => (
                  <SliderMarker key={value} value={value} />
                ))}
              </SliderMarkerGroup>
            )}
            {showValue && <SliderValueText />}
          </>,
        )}
      </SliderContext.Provider>
    )
  }) as never
