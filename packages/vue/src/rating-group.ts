/**
 * A rating with stars, chosen with the pointer or the arrow keys.
 *
 * @packageDocumentation
 */

import {
  type RatingGroupOptions as CoreRatingGroupOptions,
  connectRatingGroup,
  keepInCount,
  missingRoot,
  numberWordsFor,
  type RatingGroupApi,
  type RatingGroupItemState,
  type RatingGroupWords,
  ratingGroupMachine,
  ratingGroupMachineProps,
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
  onMounted,
  provide,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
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

export type { RatingGroupApi, RatingGroupItemState }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface RatingGroupOptions extends Omit<CoreRatingGroupOptions, 'readOnly'> {
  /** The rating is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseRatingGroupOptions extends RatingGroupOptions {
  /**
   * Called with the new rating. `null` when there is none any more: the arrow keys went below the
   * first star, or a form was reset.
   */
  onValueChange?: ((value: number | null) => void) | undefined
}

/** State and attributes of a rating, for your own markup. */
export type UseRatingGroupReturn = ComputedRef<RatingGroupApi<HTMLAttributes>>

/** The rating without components: bind the attributes to your own elements with `v-bind`. */
export function useRatingGroup(
  options: MaybeRefOrGetter<UseRatingGroupOptions> = {},
): UseRatingGroupReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const texts = useTexts()
  const value = useControlled(() => toValue(options).value, null)
  const settings = (): CoreRatingGroupOptions => {
    const { onValueChange: _, readonly, ...rest } = toValue(options)
    return { ...rest, readOnly: readonly, value: value.value }
  }
  const words = (): RatingGroupWords => ({
    locale: texts.value.locale,
    item: texts.value.ratingGroup.item,
    number: numberWordsFor(texts.value, texts.value.locale),
  })
  const service = useMachine(
    ratingGroupMachine,
    computed(() =>
      ratingGroupMachineProps(
        id,
        settings(),
        words(),
        (next) => toValue(options).onValueChange?.(next),
        control(),
      ),
    ),
  )
  onMounted(() => {
    watch(
      () => toValue(options).count,
      (count) => keepInCount(service, count),
    )
  })
  return madeIn(
    computed(() =>
      connectRatingGroup<HTMLAttributes>(service, settings(), words(), normalizeProps, control()),
    ),
    field,
    () => toValue(options),
  )
}

const ratingGroupKey: InjectionKey<UseRatingGroupReturn> =
  /* @__PURE__ */ Symbol('shapeon-rating-group')
/** False in a whole `RatingGroup` with no label of its own and no `Field`: the stars point at none. */
const labelKey: InjectionKey<() => boolean> = /* @__PURE__ */ Symbol('shapeon-rating-group-label')

function useRatingGroupContext(part: string): UseRatingGroupReturn {
  const rating = inject(ratingGroupKey, null)
  if (!rating) throw missingRoot(part, 'RatingGroupRoot')
  return rating
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  count: anyProp,
  allowHalf: optionalBoolean,
  autofocus: optionalBoolean,
}

export interface RatingGroupRootOptions
  extends Omit<RatingGroupOptions, 'value'>,
    GivenApi<UseRatingGroupReturn> {
  /** The rating, for `v-model`. `null` for none. */
  modelValue?: number | null | undefined
  /** Moves the focus at first to the star of the rating, or to the first one. */
  autofocus?: boolean | undefined
  /** Called with the new rating; `null` when there is none any more. */
  'onUpdate:modelValue'?: ((value: number | null) => void) | undefined
}

export type RatingGroupRootProps = PartProps<
  'div',
  OptionsOrApi<RatingGroupRootOptions, UseRatingGroupReturn>
>

function useRoot(
  name: string,
  props: Record<string, unknown>,
  emit: (event: 'update:modelValue', value: number | null) => void,
): UseRatingGroupReturn {
  const rating = useGiven(name, props, () =>
    useRatingGroup(() => {
      const {
        as: _,
        api: _api,
        modelValue,
        modelModifiers: _m,
        autofocus: _a,
        label: _label,
        ...options
      } = props
      return {
        ...(options as RatingGroupOptions),
        value: modelValue as number | null | undefined,
        onValueChange: (value) => emit('update:modelValue', value),
      }
    }),
  )
  provide(ratingGroupKey, rating)
  onMounted(() => {
    if (props.autofocus) rating.value.focus()
  })
  return rating
}

/** Holds the state. Renders a `<div>`; without a slot it shows the stars. */
export const RatingGroupRoot: (
  props: RatingGroupRootProps,
) => GenericResult<RatingGroupRootProps, DefaultSlot> = /* @__PURE__ */ define(
  'RatingGroupRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const rating = useRoot('RatingGroupRoot', props, emit as never)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(rating.value.getRootProps()),
        slots.default ?? (() => h(RatingGroupControl)),
      )
  },
)

export type RatingGroupLabelProps = PartProps<'label'>

/** A label of its own, outside a `Field`: a click on it moves the focus to the stars. */
export const RatingGroupLabel: PartComponent<'label'> = /* @__PURE__ */ define(
  'RatingGroupLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const rating = useRatingGroupContext('RatingGroupLabel')
    return () =>
      renderPart('label', props.as, attrs, raw(rating.value.getLabelProps()), slots.default)
  },
)

export type RatingGroupControlProps = PartProps<'div'>

/** Around the stars, with the input that the form sends. Without a slot it shows every star. */
export const RatingGroupControl: PartComponent<'div'> = /* @__PURE__ */ define(
  'RatingGroupControl',
  {},
  [],
  (props, { attrs, slots }) => {
    const rating = useRatingGroupContext('RatingGroupControl')
    const labelled = inject(labelKey, () => true)
    return () => {
      const own = raw(rating.value.getControlProps())
      if (!labelled()) delete own['aria-labelledby']
      return renderPart('div', props.as, attrs, own, () => [
        h('input', raw(rating.value.getInputProps())),
        slots.default
          ? slots.default()
          : rating.value.items.map((index) => h(RatingGroupItem, { key: index, index })),
      ])
    }
  },
)

export interface RatingGroupItemOptions {
  /** Which star, from 1. */
  index: number
}

export type RatingGroupItemProps = PartProps<'span', RatingGroupItemOptions>

/**
 * One star. Empty, the kit draws it; draw your own with `data-highlighted`, and `data-half` for a
 * half.
 */
export const RatingGroupItem: PartComponent<'span', RatingGroupItemOptions> =
  /* @__PURE__ */ define(
    'RatingGroupItem',
    { index: { type: Number, required: true } },
    [],
    (props, { attrs, slots }) => {
      const rating = useRatingGroupContext('RatingGroupItem')
      return () =>
        renderPart(
          'span',
          props.as,
          attrs,
          raw(rating.value.getItemProps(props.index as number)),
          slots.default,
        )
    },
  )

export type RatingGroupProps = PartProps<
  'div',
  OptionsOrApi<RatingGroupRootOptions, UseRatingGroupReturn> & {
    /** Leave it out inside a `Field`, which has its own; without either, give `aria-label`. */
    label?: string | undefined
  }
>

export interface RatingGroupSlots {
  label?: (() => VNodeChild) | undefined
}

/**
 * A whole rating in one element.
 *
 * @example
 * ```vue
 * <RatingGroup v-model="rating" label="Your rating" />
 * ```
 */
export const RatingGroup: (
  props: RatingGroupProps,
) => GenericResult<RatingGroupProps, RatingGroupSlots> = /* @__PURE__ */ define(
  'RatingGroup',
  { ...rootProps, label: anyProp },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const rating = useRoot('RatingGroup', props, emit as never)
    const field = inject(fieldKey, null)
    provide(labelKey, () => shownSlot(slots.label, props.label) !== undefined || field !== null)
    return () => {
      const { 'aria-label': name, 'aria-labelledby': labelledBy, ...rest } = attrs
      const labelSlot = shownSlot(slots.label, props.label)
      return renderPart('div', props.as, rest, raw(rating.value.getRootProps()), () => [
        labelSlot && h(RatingGroupLabel, null, { default: labelSlot }),
        h(RatingGroupControl, { 'aria-label': name, 'aria-labelledby': labelledBy } as never),
      ])
    }
  },
)
