/**
 * Slides that scroll: pictures of a product, banners, a row of cards.
 *
 * @packageDocumentation
 */

import {
  type CarouselApi,
  type CarouselOptions,
  carouselMachine,
  carouselMachineProps,
  carouselMemory,
  carouselMounted,
  connectCarousel,
  missingRoot,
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
  onBeforeUnmount,
  onMounted,
  provide,
  toValue,
  useId,
  type VNodeChild,
} from 'vue'
import { type GivenApi, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import {
  anyProp,
  booleanOrObject,
  booleanOrString,
  type DefaultSlot,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { CarouselApi, CarouselOptions }

export interface UseCarouselOptions extends CarouselOptions {
  /** Called with the page that shows, from 0. */
  onPageChange?: ((page: number) => void) | undefined
}

/** State and attributes of a carousel, for your own markup. */
export type UseCarouselReturn = ComputedRef<CarouselApi<HTMLAttributes>>

/** The carousel without components: bind the attributes to your own elements with `v-bind`. */
export function useCarousel(options: MaybeRefOrGetter<UseCarouselOptions>): UseCarouselReturn {
  const id = useId()
  const texts = useTexts()
  const settings = (): CarouselOptions => {
    const { onPageChange: _, ...rest } = toValue(options)
    return rest
  }
  const memory = carouselMemory(settings())
  const service = useMachine(
    carouselMachine,
    computed(() =>
      carouselMachineProps(id, settings(), texts.value.carousel, (page) =>
        toValue(options).onPageChange?.(page),
      ),
    ),
  )
  // Once, in the browser: autoplay starts here, after the server's HTML is matched.
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = carouselMounted(service, memory)
  })
  onBeforeUnmount(() => stop?.())
  return madeIn(
    computed(() => connectCarousel<HTMLAttributes>(service, settings(), memory, normalizeProps)),
    null,
    () => toValue(options),
  )
}

const carouselKey: InjectionKey<UseCarouselReturn> = /* @__PURE__ */ Symbol('shapeon-carousel')

function useCarouselContext(part: string): UseCarouselReturn {
  const carousel = inject(carouselKey, null)
  if (!carousel) throw missingRoot(part, 'CarouselRoot')
  return carousel
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  count: anyProp,
  slidesPerPage: anyProp,
  slidesPerMove: anyProp,
  spacing: anyProp,
  padding: anyProp,
  loop: booleanOrString,
  autoplay: booleanOrObject,
  allowMouseDrag: optionalBoolean,
  orientation: anyProp,
  autoSize: optionalBoolean,
  modelValue: anyProp,
  defaultPage: anyProp,
  id: anyProp,
  dir: anyProp,
}

export interface CarouselRootOptions
  extends Omit<CarouselOptions, 'page'>,
    GivenApi<UseCarouselReturn> {
  /** The page that shows, for `v-model`, from 0. */
  modelValue?: number | undefined
  /** Called with the page that shows, from 0. */
  'onUpdate:modelValue'?: ((page: number) => void) | undefined
}

export type CarouselRootProps = PartProps<
  'div',
  OptionsOrApi<CarouselRootOptions, UseCarouselReturn>
>

function useRoot(
  name: string,
  props: Record<string, unknown>,
  emit: (event: 'update:modelValue', page: number) => void,
  count?: () => number,
): UseCarouselReturn {
  const carousel = useGiven(name, props, () =>
    useCarousel(() => {
      const {
        as: _,
        api: _api,
        modelValue,
        items: _items,
        indicators: _indicators,
        ...options
      } = props
      return {
        ...(options as unknown as CarouselOptions),
        ...(count && { count: count() }),
        page: modelValue as number | undefined,
        onPageChange: (page) => emit('update:modelValue', page),
      }
    }),
  )
  provide(carouselKey, carousel)
  return carousel
}

/** Holds the state. Renders a `<div>`: put the item group and the control inside. */
export const CarouselRoot: (
  props: CarouselRootProps,
) => GenericResult<CarouselRootProps, DefaultSlot> = /* @__PURE__ */ define(
  'CarouselRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const carousel = useRoot('CarouselRoot', props, emit as never)
    return () =>
      renderPart('div', props.as, attrs, raw(carousel.value.getRootProps()), slots.default)
  },
)

/** A part with the attributes of one getter of the api. */
function simplePart<Tag extends 'div' | 'span' | 'button'>(
  name: string,
  tag: Tag,
  attrs: (api: CarouselApi<HTMLAttributes>) => HTMLAttributes,
  content?: (api: CarouselApi<HTMLAttributes>) => VNodeChild,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs: own, slots }) => {
    const carousel = useCarouselContext(name)
    return () =>
      renderPart(
        tag,
        props.as,
        own,
        raw(attrs(carousel.value)),
        slots.default ?? (content && (() => content(carousel.value))),
      )
  })
}

export type CarouselItemGroupProps = PartProps<'div'>

/** The slides' scrolling row: put a `CarouselItem` for each slide inside. */
export const CarouselItemGroup: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CarouselItemGroup',
  'div',
  (api) => api.getItemGroupProps(),
)

export interface CarouselItemOptions {
  /** Which slide, from 0. */
  index: number
}

export type CarouselItemProps = PartProps<'div', CarouselItemOptions>

/** One slide: a group named "3 of 10". */
export const CarouselItem: PartComponent<'div', CarouselItemOptions> = /* @__PURE__ */ define(
  'CarouselItem',
  { index: { type: Number, required: true } },
  [],
  (props, { attrs, slots }) => {
    const carousel = useCarouselContext('CarouselItem')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(carousel.value.getItemProps(props.index as number)),
        slots.default,
      )
  },
)

export interface CarouselItemCloneOptions {
  /** Which slide it copies, from 0. */
  index: number
}

export type CarouselItemCloneProps = PartProps<'div', CarouselItemCloneOptions>

/** With `loop="infinite"`: a copy of a slide after the last one. Draw one for each of `clones`. */
export const CarouselItemClone: PartComponent<'div', CarouselItemCloneOptions> =
  /* @__PURE__ */ define(
    'CarouselItemClone',
    { index: { type: Number, required: true } },
    [],
    (props, { attrs, slots }) => {
      const carousel = useCarouselContext('CarouselItemClone')
      return () =>
        renderPart(
          'div',
          props.as,
          attrs,
          raw(carousel.value.getCloneProps(props.index as number)),
          slots.default,
        )
    },
  )

export type CarouselControlProps = PartProps<'div'>

/** Around the buttons and the indicators. */
export const CarouselControl: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CarouselControl',
  'div',
  (api) => api.getControlProps(),
)

export type CarouselPrevTriggerProps = PartProps<'button'>

/** Goes to the previous page; named from the texts. Empty, the kit draws an arrow. */
export const CarouselPrevTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CarouselPrevTrigger',
  'button',
  (api) => api.getPrevTriggerProps(),
)

export type CarouselNextTriggerProps = PartProps<'button'>

/** Goes to the next page; named from the texts. Empty, the kit draws an arrow. */
export const CarouselNextTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CarouselNextTrigger',
  'button',
  (api) => api.getNextTriggerProps(),
)

export interface CarouselIndicatorOptions {
  /** Which page, from 0. */
  page: number
}

export type CarouselIndicatorProps = PartProps<'button', CarouselIndicatorOptions>

/** Goes to a page; `aria-current` on the page that shows. Give it a picture for thumbnails. */
export const CarouselIndicator: PartComponent<'button', CarouselIndicatorOptions> =
  /* @__PURE__ */ define(
    'CarouselIndicator',
    { page: { type: Number, required: true } },
    [],
    (props, { attrs, slots }) => {
      const carousel = useCarouselContext('CarouselIndicator')
      return () =>
        renderPart(
          'button',
          props.as,
          attrs,
          raw(carousel.value.getIndicatorProps(props.page as number)),
          slots.default,
        )
    },
  )

export type CarouselIndicatorGroupProps = PartProps<'div'>

/** Around the indicators; without a slot, one for each page. */
export const CarouselIndicatorGroup: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CarouselIndicatorGroup',
  'div',
  (api) => api.getIndicatorGroupProps(),
  (api) =>
    Array.from({ length: api.pageCount }, (_, page) => h(CarouselIndicator, { key: page, page })),
)

export type CarouselAutoplayTriggerProps = PartProps<'button'>

/** Starts and stops autoplay; named from the texts. Hidden without `autoplay`. */
export const CarouselAutoplayTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CarouselAutoplayTrigger',
  'button',
  (api) => api.getAutoplayTriggerProps(),
)

export type CarouselProgressTextProps = PartProps<'span'>

/** "3 / 10". */
export const CarouselProgressText: PartComponent<'span'> = /* @__PURE__ */ simplePart(
  'CarouselProgressText',
  'span',
  (api) => api.getProgressTextProps(),
  (api) => api.progressText,
)

export type CarouselProps<Item = unknown> = PartProps<
  'div',
  Omit<CarouselRootOptions, 'count'> & {
    /** The slides' data: one slide for each. */
    items: readonly Item[]
    /** The indicators under the slides. Default true. */
    indicators?: boolean | undefined
  }
>

export interface CarouselSlots<Item = unknown> {
  /** A slide's content. */
  item?: ((props: { item: Item; index: number }) => VNodeChild) | undefined
}

/**
 * A whole carousel in one element: the slides, the arrows, the indicators, and the autoplay button
 * when `autoplay` is on. Name it with `aria-label`.
 *
 * @example
 * ```vue
 * <Carousel aria-label="Photos" :items="photos">
 *   <template #item="{ item }"><img :src="item.src" :alt="item.alt" /></template>
 * </Carousel>
 * ```
 */
export const Carousel: <Item>(
  props: CarouselProps<Item>,
) => GenericResult<CarouselProps<Item>, CarouselSlots<Item>> = /* @__PURE__ */ define(
  'Carousel',
  {
    ...rootProps,
    items: { type: Array, default: () => [] },
    indicators: { type: Boolean, default: true },
  },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const list = () => (Array.isArray(props.items) ? (props.items as unknown[]) : [])
    const carousel = useRoot('Carousel', props, emit as never, () => list().length)
    return () =>
      renderPart('div', props.as, attrs, raw(carousel.value.getRootProps()), () => [
        h(CarouselItemGroup, null, () => [
          ...list().map((item, index) =>
            h(CarouselItem, { key: index, index }, () => slots.item?.({ item, index })),
          ),
          // A slide may be copied twice: the place tells the copies apart.
          ...carousel.value.clones.map((index, place) =>
            h(CarouselItemClone, { key: `clone-${place}`, index }, () =>
              slots.item?.({ item: list()[index], index }),
            ),
          ),
        ]),
        h(CarouselControl, null, () => [
          h(CarouselPrevTrigger),
          props.indicators ? h(CarouselIndicatorGroup) : null,
          h(CarouselNextTrigger),
          h(CarouselAutoplayTrigger),
        ]),
      ])
  },
)
