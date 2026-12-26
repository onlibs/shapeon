/**
 * Slides that scroll: pictures of a product, banners, a row of cards.
 *
 * @packageDocumentation
 */

import {
  type CarouselApi,
  type CarouselMemory,
  type CarouselOptions,
  carouselMachine,
  carouselMachineProps,
  carouselMemory,
  carouselMounted,
  carouselOptionKeys,
  connectCarousel,
  missingRoot,
  splitProps,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useState,
  version,
} from 'react'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { CarouselApi, CarouselOptions }

export interface UseCarouselOptions extends CarouselOptions {
  /** Called with the page that shows, from 0. */
  onPageChange?: ((page: number) => void) | undefined
}

/** State and attributes of a carousel, for your own markup. */
export type UseCarouselReturn = CarouselApi<HTMLAttributes<HTMLElement>>

/** The carousel without components: spread the attributes on your own elements. */
export function useCarousel(options: UseCarouselOptions): UseCarouselReturn {
  const { onPageChange, ...rest } = options
  const texts = useTexts()
  const [memory] = useState<CarouselMemory>(() => carouselMemory(rest))
  const service = useMachine(
    carouselMachine,
    carouselMachineProps(useId(), rest, texts.carousel, (page) => onPageChange?.(page)),
  )
  // Once, in the browser: autoplay starts here, after the server's HTML is matched.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once.
  useEffect(() => carouselMounted(service, memory), [])
  const api = connectCarousel<HTMLAttributes<HTMLElement>>(service, rest, memory, normalizeProps)
  return madeIn(
    { ...api, getCloneProps: (index) => ({ ...api.getCloneProps(index), inert }) },
    undefined,
    options,
  )
}

/**
 * React 19 takes `inert` for a yes or a no, React 18 for a word it puts on the page as it is: each
 * gets the one that makes a copy inert.
 */
const inert = (Number.parseInt(version, 10) >= 19 ? true : '') as boolean

const CarouselContext = /* @__PURE__ */ createContext<UseCarouselReturn | null>(null)

function useCarouselContext(part: string): UseCarouselReturn {
  const context = useContext(CarouselContext)
  if (!context) throw missingRoot(part, 'CarouselRoot')
  return context
}

export type CarouselRootProps = OptionsOrApi<UseCarouselOptions, UseCarouselReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseCarouselOptions | 'api'>

const rootKeys: Record<keyof UseCarouselOptions, true> = {
  ...carouselOptionKeys,
  onPageChange: true,
}

/** Holds the state. Renders a `<div>`: put the item group and the control inside. */
export const CarouselRoot: (props: CarouselRootProps) => ReactNode = /* @__PURE__ */ definePart(
  'CarouselRoot',
  (props, ref) => {
    const { api: given, ...own } = props as CarouselRootProps
    const [options, rest] = splitProps<UseCarouselOptions>(own, rootKeys)
    const carousel = useGiven('CarouselRoot', given, useCarousel, options as UseCarouselOptions)
    return (
      <CarouselContext.Provider value={carousel}>
        {renderPart('div', rest, { ...carousel.getRootProps() }, ref)}
      </CarouselContext.Provider>
    )
  },
) as never

/** A part with the attributes of one getter of the api. */
function simplePart<Tag extends 'div' | 'span' | 'button'>(
  name: string,
  tag: Tag,
  attrs: (api: UseCarouselReturn) => HTMLAttributes<HTMLElement>,
  content?: (api: UseCarouselReturn) => ReactNode,
): PartComponent<Tag> {
  return definePart<Tag>(name, (props, ref) => {
    const carousel = useCarouselContext(name)
    return renderPart(tag, props, { ...attrs(carousel) }, ref, content?.(carousel))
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
export const CarouselItem: PartComponent<'div', CarouselItemOptions> = /* @__PURE__ */ definePart<
  'div',
  CarouselItemOptions
>('CarouselItem', ({ index, ...props }, ref) =>
  renderPart(
    'div',
    props,
    { ...useCarouselContext('CarouselItem').getItemProps(index as number) },
    ref,
  ),
)

export interface CarouselItemCloneOptions {
  /** Which slide it copies, from 0. */
  index: number
}

export type CarouselItemCloneProps = PartProps<'div', CarouselItemCloneOptions>

/** With `loop="infinite"`: a copy of a slide after the last one. Draw one for each of `clones`. */
export const CarouselItemClone: PartComponent<'div', CarouselItemCloneOptions> =
  /* @__PURE__ */ definePart<'div', CarouselItemCloneOptions>(
    'CarouselItemClone',
    ({ index, ...props }, ref) =>
      renderPart(
        'div',
        props,
        { ...useCarouselContext('CarouselItemClone').getCloneProps(index as number) },
        ref,
      ),
  )

/** The copies of the whole carousel: they read which ones from the root around them. */
function Clones<Item>({
  items,
  render,
}: {
  items: readonly Item[]
  render: (item: Item, index: number) => ReactNode
}): ReactNode {
  const carousel = useCarouselContext('Carousel')
  return carousel.clones.map((index, place) => (
    // A slide may be copied twice: the place tells the copies apart.
    // biome-ignore lint/suspicious/noArrayIndexKey: the copies only ever change all together
    <CarouselItemClone key={`clone-${place}`} index={index}>
      {render(items[index] as Item, index)}
    </CarouselItemClone>
  ))
}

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

export type CarouselIndicatorGroupProps = PartProps<'div'>

/** Around the indicators; without children, one for each page. */
export const CarouselIndicatorGroup: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CarouselIndicatorGroup',
  'div',
  (api) => api.getIndicatorGroupProps(),
  (api) =>
    Array.from({ length: api.pageCount }, (_, page) => (
      <CarouselIndicator
        // biome-ignore lint/suspicious/noArrayIndexKey: an indicator is its page.
        key={page}
        page={page}
      />
    )),
)

export interface CarouselIndicatorOptions {
  /** Which page, from 0. */
  page: number
}

export type CarouselIndicatorProps = PartProps<'button', CarouselIndicatorOptions>

/** Goes to a page; `aria-current` on the page that shows. Give it a picture for thumbnails. */
export const CarouselIndicator: PartComponent<'button', CarouselIndicatorOptions> =
  /* @__PURE__ */ definePart<'button', CarouselIndicatorOptions>(
    'CarouselIndicator',
    ({ page, ...props }, ref) =>
      renderPart(
        'button',
        props,
        { ...useCarouselContext('CarouselIndicator').getIndicatorProps(page as number) },
        ref,
      ),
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

export type CarouselProps<Item = unknown> = Omit<CarouselRootProps, 'count'> & {
  /** The slides' data: one slide for each. */
  items: readonly Item[]
  /** A slide's content. */
  renderItem: (item: Item, index: number) => ReactNode
  /** The indicators under the slides. Default true. */
  indicators?: boolean | undefined
}

/**
 * A whole carousel in one element: the slides, the arrows, the indicators, and the autoplay button
 * when `autoplay` is on. Name it with `aria-label`.
 *
 * @example
 * ```tsx
 * <Carousel aria-label="Photos" items={photos} renderItem={(photo) => <img src={photo.src} alt={photo.alt} />} />
 * ```
 */
export function Carousel<Item>({
  items,
  renderItem,
  indicators = true,
  ...root
}: CarouselProps<Item>): ReactNode {
  const list = Array.isArray(items) ? items : []
  return (
    <CarouselRoot {...({ ...root, count: list.length } as CarouselRootProps)}>
      <CarouselItemGroup>
        {list.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a slide is its place.
          <CarouselItem key={index} index={index}>
            {renderItem(item, index)}
          </CarouselItem>
        ))}
        <Clones items={list} render={renderItem} />
      </CarouselItemGroup>
      <CarouselControl>
        <CarouselPrevTrigger />
        {indicators && <CarouselIndicatorGroup />}
        <CarouselNextTrigger />
        <CarouselAutoplayTrigger />
      </CarouselControl>
    </CarouselRoot>
  )
}
