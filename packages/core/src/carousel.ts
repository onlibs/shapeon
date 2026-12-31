import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/carousel'
import { type Attrs, type Defined, keysOf, type Normalize, partsOf, plain } from './attrs'
import { idOf } from './control'

/**
 * Slides that scroll: pictures of a product, banners, a row of cards. The page scrolls them with
 * the browser's own scroll snapping, so a finger swipes them and they show without scripts too.
 */
export interface CarouselOptions {
  /** How many slides there are. Draw an item for each. At most 500. */
  count: number
  /** How many slides show at a time. Default 1. */
  slidesPerPage?: number | undefined
  /** How many slides one step moves: a number, or `auto` for as many as show. Default `auto`. */
  slidesPerMove?: number | 'auto' | undefined
  /** The space between two slides: pixels, or a length such as `1rem`. Default 0. */
  spacing?: number | string | undefined
  /** Room at each end, where the next and the slide before peek in: pixels, or a length. */
  padding?: number | string | undefined
  /**
   * Past the last page to the first, and back. `infinite` goes on as if the slides went round:
   * after the last comes the first, from the same side. `rewind` (or `true`) scrolls back over every
   * slide to the first. Default: `infinite` with `autoplay`, else none.
   */
  loop?: boolean | 'rewind' | 'infinite' | undefined
  /**
   * Moves on by itself, every `delay` milliseconds (default 4000, at least 1000). It does not start
   * where the user asked the system to reduce motion; it stops while the pointer is over it, and for
   * good once the focus comes into it, until the user starts it with the autoplay button.
   */
  autoplay?: boolean | { delay: number } | undefined
  /** Slides can be dragged with a mouse too, not only swiped. Default false. */
  allowMouseDrag?: boolean | undefined
  /** How the slides stand. Default `horizontal`. */
  orientation?: 'horizontal' | 'vertical' | undefined
  /** Each slide as wide as its content, not a share of the width. */
  autoSize?: boolean | undefined
  /** The page that shows, from 0. Set it together with the change handler to control it. */
  page?: number | undefined
  /** The page at first, when `page` is not set. Default 0. */
  defaultPage?: number | undefined
  /** Id of the carousel. */
  id?: string | undefined
  /** Direction of the text and of the arrow keys. Default `ltr`. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const carouselOptionKeys: Record<keyof CarouselOptions, true> =
  /* @__PURE__ */ keysOf<CarouselOptions>(() => ({
    count: true,
    slidesPerPage: true,
    slidesPerMove: true,
    spacing: true,
    padding: true,
    loop: true,
    autoplay: true,
    allowMouseDrag: true,
    orientation: true,
    autoSize: true,
    page: true,
    defaultPage: true,
    id: true,
    dir: true,
  }))

/** The words the carousel needs from the texts. */
export interface CarouselWords {
  next: string
  prev: string
  /** The button that goes to a page, from 1: "Go to slide 3". */
  indicator: (page: number) => string
  /** The name of a slide: "3 of 10". */
  item: (index: number, count: number) => string
  autoplayStart: string
  autoplayStop: string
}

/** More slides than this are a mistake, and a page that would build all their pages. */
const maxCount = 500

const whole = (value: unknown, fallback: number, min: number, max: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.floor(value)))
    : fallback

/** One piece of a length: a number with its unit, a sum's function or sign, or a variable. */
const lengthPiece =
  /^(?:\s+|[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:px|rem|em|ex|ch|%|vw|vh|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|cqw|cqh|cqi|cqb|cqmin|cqmax)?|(?:calc|min|max|clamp)\(|var\(--[\w-]+|[(),*/+-])/i

/**
 * A length the page can use, and nothing else: a number of pixels, a number with a unit, or a
 * sum of them such as `calc(50vw - 50cqw)` or `max(1rem, var(--gutter))`. Read piece by piece:
 * a word that is not a unit, a function that is not a sum, a `url()` or a sign of anything else
 * gives the fallback, and so do brackets that do not close.
 */
function length(value: unknown, fallback: string): string {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return `${value}px`
  if (typeof value !== 'string') return fallback
  const text = value.trim()
  if (!text || text.length > 200) return fallback
  let rest = text
  let depth = 0
  while (rest) {
    const piece = lengthPiece.exec(rest)?.[0]
    if (!piece) return fallback
    for (const char of piece) depth += char === '(' ? 1 : char === ')' ? -1 : 0
    if (depth < 0) return fallback
    rest = rest.slice(piece.length)
  }
  return depth === 0 ? text : fallback
}

/** Limits the engine can work with, whatever the app gives. */
export function carouselBounds(options: CarouselOptions): {
  count: number
  slidesPerPage: number
  slidesPerMove: number | 'auto'
  spacing: string
  padding: string | undefined
  delay: number
} {
  const count = whole(options.count, 0, 0, maxCount)
  const slidesPerPage =
    typeof options.slidesPerPage === 'number' && Number.isFinite(options.slidesPerPage)
      ? Math.min(Math.max(1, options.slidesPerPage), Math.max(1, count))
      : 1
  const slidesPerMove =
    options.slidesPerMove === 'auto' || options.slidesPerMove === undefined
      ? 'auto'
      : whole(options.slidesPerMove, 1, 1, Math.max(1, count))
  const autoplay = options.autoplay
  const delay =
    typeof autoplay === 'object' && autoplay !== null
      ? whole(autoplay.delay, 4000, 1000, 600_000)
      : 4000
  return {
    count,
    slidesPerPage,
    slidesPerMove,
    spacing: length(options.spacing, '0px'),
    padding: options.padding === undefined ? undefined : length(options.padding, '0px'),
    delay,
  }
}

/** How the carousel goes past its ends. Infinite needs more than one page. */
export function carouselLoop(options: CarouselOptions): 'none' | 'rewind' | 'infinite' {
  const { loop } = options
  const autoplay = options.autoplay !== undefined && options.autoplay !== false
  const mode =
    loop === 'infinite'
      ? 'infinite'
      : loop === true || loop === 'rewind'
        ? 'rewind'
        : loop === undefined && autoplay
          ? 'infinite'
          : 'none'
  const { count, slidesPerPage } = carouselBounds(options)
  return mode === 'infinite' && count <= slidesPerPage ? 'none' : mode
}

/**
 * How `infinite` moves: a press moves by `move` slides, past the end as well, and the carousel
 * stops every `step` slides, the most that both the move and the count are made of. So the
 * pages go round evenly: five slides two at a time stop at every slide, 1-2, 3-4, 5-1, 2-3, 4-5,
 * and six of them two at a time stop at every second one. Without `infinite`, nothing.
 */
export function carouselRound(
  options: CarouselOptions,
): { move: number; step: number } | undefined {
  if (carouselLoop(options) !== 'infinite') return undefined
  const { count, slidesPerPage, slidesPerMove } = carouselBounds(options)
  const move = slidesPerMove === 'auto' ? Math.max(1, Math.floor(slidesPerPage)) : slidesPerMove
  let [a, b] = [count, move]
  while (b) [a, b] = [b, a % b]
  return { move, step: a }
}

/**
 * The slides copied after the last one for `infinite`: enough to glide on by a move from the last
 * stop and show a whole page there. A slide is copied twice where the move is long.
 */
export function carouselClones(options: CarouselOptions): number[] {
  const round = carouselRound(options)
  if (!round) return []
  const { count, slidesPerPage } = carouselBounds(options)
  const length = Math.ceil(slidesPerPage + round.move - round.step)
  return Array.from({ length }, (_, index) => index % count)
}

/** A row going round now: its snapping is off until it lands. */
interface Round {
  /** The row's snapping before it went round: the engine sets it in the style. */
  snap: string
  /** Stops waiting for the row. */
  stop: () => void
  /** Ends the round: snapping back as it was, then the change of page asked for meanwhile. */
  land: () => void
  /** The last change of page asked for while it went round. */
  later?: () => void
}

/** The rows that are going round now. */
const rounds = new WeakMap<Element, Round>()

/** Whether the user asked the system to reduce motion. */
const reduceMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Where a slide stands along the row, as the row scrolls. */
function along(row: Element, slide: Element, horizontal: boolean): number {
  const a = row.getBoundingClientRect()
  const b = slide.getBoundingClientRect()
  return horizontal ? b.left - a.left : b.top - a.top
}

/**
 * Calls back once the row stands where it was sent, or, sent elsewhere by the user, once it has
 * stopped there. The end of a scroll alone does not tell: some browsers end one that another took
 * over, and can show the same place for two frames while it moves. Tells whether it got there,
 * and gives back a way to stop waiting.
 */
function whenAt(
  row: HTMLElement,
  horizontal: boolean,
  target: number,
  done: (arrived: boolean) => void,
): () => void {
  const at = () => (horizontal ? row.scrollLeft : row.scrollTop)
  let timer: ReturnType<typeof setTimeout> | undefined
  let before = Number.NaN
  const stop = () => {
    row.removeEventListener('scrollend', check)
    clearTimeout(timer)
  }
  function check() {
    clearTimeout(timer)
    const now = at()
    const arrived = Math.abs(now - target) <= 1.5
    if (arrived || now === before) {
      stop()
      done(arrived)
      return
    }
    before = now
    timer = setTimeout(check, 100)
  }
  row.addEventListener('scrollend', check)
  timer = setTimeout(check, 100)
  return stop
}

/**
 * Infinite: past the last page the row glides on onto the copies of the first page and then, the
 * same picture, jumps back by the length of the slides; back from the first page it jumps forward
 * by that length onto the copies and glides back to the page. Snapping is off while it goes
 * round, or it would stop on the way.
 */
function goRound(
  row: HTMLElement,
  clone: HTMLElement,
  first: HTMLElement,
  points: number[],
  to: number,
  horizontal: boolean,
  forward: boolean,
): void {
  const axis = horizontal ? 'left' : 'top'
  const start = points[0] ?? 0
  const page = points[to] ?? start
  // How far the copies stand from the slides they copy: the length of the slides.
  const round = along(row, clone, horizontal) - along(row, first, horizontal)
  const sign = Math.sign(round)
  const at = () => (horizontal ? row.scrollLeft : row.scrollTop)
  const reach = horizontal ? row.scrollWidth - row.clientWidth : row.scrollHeight - row.clientHeight
  // A place the row can scroll to, the way the copies stand: right to left, it counts down.
  const within = (place: number) => place * sign >= -1 && Math.abs(place) <= reach + 1
  const snap = row.style.scrollSnapType
  row.style.scrollSnapType = 'none'
  const going: Round = {
    snap,
    stop: () => {},
    land: () => {
      going.stop()
      rounds.delete(row)
      row.style.scrollSnapType = snap
      going.later?.()
    },
  }
  rounds.set(row, going)
  const glide = (target: number, then: (arrived: boolean) => void) => {
    row.scrollTo({ [axis]: target, behavior: 'smooth' })
    going.stop = whenAt(row, horizontal, target, then)
  }
  // By the length of the slides: the same picture.
  const jump = (by: number) => row.scrollTo({ [axis]: at() + by, behavior: 'instant' })
  if (forward) {
    // Back from the copies; not where a finger stopped the row short of them.
    const onto = (arrived: boolean) => {
      if (arrived) jump(-round)
    }
    // Onto the copy of the page asked for; past the copies, after presses that ran together, onto
    // the copy of the first page, back to it, and on from there.
    if (within(page + round)) {
      glide(page + round, (arrived) => {
        onto(arrived)
        going.land()
      })
    } else {
      glide(start + round, (arrived) => {
        onto(arrived)
        glide(page, going.land)
      })
    }
  } else {
    const back = () => {
      jump(round)
      // A jump ends a scroll of its own: the glide back starts, and is waited for, after it.
      const frame = requestAnimationFrame(() => glide(page, going.land))
      going.stop = () => cancelAnimationFrame(frame)
    }
    // The jump stops the row where it is, gliding or not. Too far along for the copies, it
    // glides back to the first page first, and goes round from there.
    if (within(at() + round)) back()
    else glide(start, back)
  }
}

/**
 * The engine's machine, with two changes. Autoplay does not start in the server's HTML and the
 * first render: the adapter starts it once it knows whether the user reduces motion, so the two
 * draw the same. Where motion is reduced, a page change jumps instead of gliding. The names of
 * the engine stay in this file.
 */
function ownWay({ implementations, ...rest }: Machine): Machine {
  type Action = NonNullable<NonNullable<typeof implementations>['actions']>[string]
  type Effect = NonNullable<NonNullable<typeof implementations>['effects']>[string]
  const actions = implementations?.actions ?? {}
  // The engine adds each delivery of its observer to the slides in view as it last read them.
  // React gives that value back only after a render, so a second delivery before the render
  // started from the old one and wrote back a slide that had gone out of view, for good: the
  // observer says nothing more of a slide that stays out. This observer keeps its own record of
  // the slides it watches, and each delivery writes the whole of it. Like the engine's, it
  // watches the slides that are there when the carousel starts.
  const trackSlideIntersections: Effect = ({ scope, prop, context }) => {
    const row = scope.getById<HTMLElement>(`carousel:${scope.id}:item-group`)
    if (!row) return
    const seen = new Map<number, boolean>()
    const observer = new (scope.getWin().IntersectionObserver)(
      (entries) => {
        // Every slide has its index: the engine's props for it give it. The engine only asks
        // whether the list has a slide, so its order does not count.
        for (const { target, isIntersecting } of entries)
          seen.set(Number((target as HTMLElement).dataset.index), isIntersecting)
        context.set(
          'slidesInView',
          [...seen.keys()].filter((index) => seen.get(index)),
        )
      },
      { root: row, threshold: prop('inViewThreshold') },
    )
    for (const slide of row.querySelectorAll('[data-part=item]')) observer.observe(slide)
    return () => observer.disconnect()
  }
  // The page each row was last scrolled to: where a change of page comes from.
  const last = new WeakMap<Element, number>()
  const scrollToPage: Action = (params) => {
    const { context, event, scope, computed } = params
    const instant = event.instant || reduceMotion()
    const row = scope.getById<HTMLElement>(`carousel:${scope.id}:item-group`)
    // While the row goes round, a change of page waits for it to land and goes from there, the
    // last one asked for: from where the row stands, a move goes the way it was asked.
    const going = row ? rounds.get(row) : undefined
    if (going) {
      // The engine lining the row up again after a resize does not take the place of a press.
      if (!(going.later && event.type === 'PAGE.SCROLL')) going.later = () => scrollToPage(params)
      return
    }
    const points = context.get('pageSnapPoints') as number[]
    const to = (event.index ?? context.get('page')) as number
    const from = row ? last.get(row) : undefined
    if (row) last.set(row, to)
    const clone = row?.querySelector<HTMLElement>('[data-shapeon~="carousel-item-clone"]')
    const first = row?.querySelector<HTMLElement>('[data-part="item"]')
    // Past an end: on to a page before, or back to one after.
    const ahead = ['PAGE.NEXT', 'AUTOPLAY.TICK'].includes(event.type)
    const forward = from !== undefined && ahead && to < from
    const back = from !== undefined && event.type === 'PAGE.PREV' && to > from
    if (row && clone && first && points.length > 1 && !instant && (forward || back)) {
      goRound(row, clone, first, points, to, computed('isHorizontal') as boolean, forward)
      return
    }
    actions.scrollToPage?.(instant ? { ...params, event: { ...event, instant } } : params)
  }
  // Infinite: a press moves by as many pages as make a move; an indicator's arrow keys go on to
  // the next indicator.
  const stepBy =
    (sign: 1 | -1, own: Action | undefined): Action =>
    (params) => {
      const { context, event, prop } = params
      const by = (prop as (key: string) => unknown)('pagesPerMove')
      const pages = (context.get('pageSnapPoints') as number[]).length
      if (typeof by !== 'number' || by <= 1 || !pages || event.src === 'indicator') {
        own?.(params)
        return
      }
      const page = (context.get('page') as number) + sign * by
      context.set('page', ((page % pages) + pages) % pages)
    }
  // The pages before the page is measured, in the server's HTML and the first render, as many as
  // there will be once it is: the engine leaves out a last page that ends short of a whole one,
  // and with `infinite` those that run on into the copies.
  const context: typeof rest.context = (params) => {
    const own = rest.context?.(params) as ReturnType<NonNullable<typeof rest.context>>
    const { prop, bindable } = params
    const count = prop('slideCount') as number
    const perPage = prop('slidesPerPage') as number
    const perMove = prop('slidesPerMove')
    // Never less than a slide, or the stops would never end.
    const step = Math.max(1, perMove === 'auto' ? Math.floor(perPage) : Number(perMove) || 1)
    const stops: number[] = []
    if (prop('autoSize')) {
      // A stop at every slide, as the engine has it: their widths are known only in a page.
      for (let at = 0; at < count; at++) stops.push(at)
    } else if (typeof (prop as (key: string) => unknown)('pagesPerMove') === 'number') {
      for (let at = 0; at < count; at += step) stops.push(at)
    } else if (count > 0) {
      const last = Math.max(0, count - perPage)
      for (let at = 0; at < last; at += step) stops.push(at)
      stops.push(last)
    }
    // Made at every render, so that a framework's hooks stay the same in number.
    return { ...own, pageSnapPoints: bindable(() => ({ defaultValue: stops })) }
  }
  return {
    ...rest,
    initialState: () => 'idle',
    context,
    // Autoplay that the app turns on later does not start where the user reduces motion either.
    watch: (params) =>
      rest.watch?.({
        ...params,
        send: (event) => {
          if (event.type === 'AUTOPLAY.START' && reduceMotion()) return
          params.send(event)
        },
      }),
    implementations: {
      ...implementations,
      effects: { ...implementations?.effects, trackSlideIntersections },
      actions: {
        ...actions,
        scrollToPage,
        // Not while the row goes round: it stands on the copies, and its snapping, given back as
        // it lands, lines it up.
        scrollToPageIfDrifted: (params) => {
          const row = params.scope.getById<HTMLElement>(`carousel:${params.scope.id}:item-group`)
          if (row && rounds.has(row)) return
          actions.scrollToPageIfDrifted?.(params)
        },
        setNextPage: stepBy(1, actions.setNextPage),
        setPrevPage: stepBy(-1, actions.setPrevPage),
      },
    },
  } as Machine
}

export const carouselMachine: Machine = /* @__PURE__ */ ownWay(machine as Machine)

/** Options for the engine. */
export function carouselMachineProps(
  id: string,
  options: CarouselOptions,
  words: CarouselWords,
  onPageChange: ((page: number) => void) | undefined,
): Defined<EngineProps> {
  const bounds = carouselBounds(options)
  const autoplay = options.autoplay !== undefined && options.autoplay !== false
  const round = carouselRound(options)
  return {
    id,
    ids: {
      ...(options.id && { root: options.id }),
      item: (index) => idOf(id, 'item', String(index)),
      indicator: (index) => idOf(id, 'indicator', String(index)),
    },
    slideCount: bounds.count,
    slidesPerPage: bounds.slidesPerPage,
    // Infinite: a page for each stop, and a press over as many as make a move.
    slidesPerMove: round ? round.step : bounds.slidesPerMove,
    ...(round && { pagesPerMove: round.move / round.step }),
    spacing: bounds.spacing,
    ...(bounds.padding !== undefined && { padding: bounds.padding }),
    loop: carouselLoop(options) !== 'none',
    autoplay: autoplay ? { delay: bounds.delay } : false,
    allowMouseDrag: options.allowMouseDrag === true,
    orientation: options.orientation === 'vertical' ? 'vertical' : 'horizontal',
    autoSize: options.autoSize === true,
    dir: options.dir === 'rtl' ? 'rtl' : 'ltr',
    page: options.page === undefined ? undefined : whole(options.page, 0, 0, maxCount),
    defaultPage: whole(options.defaultPage, 0, 0, maxCount),
    translations: {
      nextTrigger: words.next,
      prevTrigger: words.prev,
      indicator: (index) => words.indicator(index + 1),
      item: (index, count) => words.item(index, count),
      autoplayStart: words.autoplayStart,
      autoplayStop: words.autoplayStop,
    },
    onPageChange: (details) => onPageChange?.(details.page),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

/**
 * What the carousel keeps between renders for autoplay: whether it should run (the app asked for
 * it and the user has not stopped it), and whether the pointer is over it.
 */
export interface CarouselMemory {
  /** Whether autoplay should run when nothing holds it. */
  wanted: boolean
  /** Whether the pointer is over the carousel. */
  hovered: boolean
  /** Whether the app asked for autoplay, as last seen. */
  autoplay: boolean
}

/** The memory at first: autoplay wanted if the app asked for it, until the adapter checks motion. */
export const carouselMemory = (options: CarouselOptions): CarouselMemory => ({
  wanted: options.autoplay !== undefined && options.autoplay !== false,
  hovered: false,
  autoplay: options.autoplay !== undefined && options.autoplay !== false,
})

/**
 * Call once in the browser, after the first render: starts autoplay unless the user reduces
 * motion, and starts it again when the tab is shown, where it stopped only because it was hidden.
 * Returns a function that stops listening.
 */
export function carouselMounted(service: Service, memory: CarouselMemory): () => void {
  if (memory.wanted && reduceMotion()) memory.wanted = false
  const api = () => connect(service, plain)
  if (memory.wanted && !memory.hovered) api().play()
  const doc = service.scope.getDoc()
  const onVisible = () => {
    if (doc.visibilityState === 'visible' && memory.wanted && !memory.hovered) api().play()
  }
  doc.addEventListener('visibilitychange', onVisible)
  return () => doc.removeEventListener('visibilitychange', onVisible)
}

export interface CarouselApi<Props = Attrs> {
  /** The page that shows, from 0. */
  page: number
  /** How many pages there are. */
  pageCount: number
  /** Whether it moves on by itself now. */
  playing: boolean
  /** Whether the app asked for autoplay: then draw the autoplay button. */
  autoplay: boolean
  /** Whether there is a next page: always with a loop. */
  canScrollNext: boolean
  /** Whether there is a page before: always with a loop. */
  canScrollPrev: boolean
  /** "3 / 10", in the words of the texts. */
  progressText: string
  /** Goes to a page, from 0. */
  scrollTo(page: number): void
  /** Goes to the page with this slide on it. */
  scrollToIndex(index: number): void
  /** Goes to the next page, as the next arrow does. */
  scrollNext(): void
  /** Goes to the page before, as the previous arrow does. */
  scrollPrev(): void
  /** Starts autoplay, as the autoplay button does. */
  play(): void
  /** Stops autoplay until `play()`, as the autoplay button does. */
  pause(): void
  getRootProps(): Props
  /** Around the buttons and the indicators. */
  getControlProps(): Props
  /** The slides' scrolling row. */
  getItemGroupProps(): Props
  /** One slide, from 0. */
  getItemProps(index: number): Props
  getPrevTriggerProps(): Props
  getNextTriggerProps(): Props
  getIndicatorGroupProps(): Props
  /** The button that goes to a page, from 0. */
  getIndicatorProps(page: number): Props
  /** Starts and stops autoplay; draw it whenever `autoplay` is on. */
  getAutoplayTriggerProps(): Props
  getProgressTextProps(): Props
  /** With `loop="infinite"`: the slides to copy after the last one, in order. Draw a clone of each. */
  clones: number[]
  /** A copy of a slide, after the last one: not read by screen readers, never focused. */
  getCloneProps(index: number): Props
}

export function connectCarousel<Props = Attrs>(
  service: Service,
  options: CarouselOptions,
  memory: CarouselMemory,
  normalize: Normalize,
): CarouselApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('carousel', normalize)
  const bounds = carouselBounds(options)
  const autoplay = options.autoplay !== undefined && options.autoplay !== false
  // The app turned autoplay on or off: what the user did with the one before no longer counts.
  if (memory.autoplay !== autoplay) {
    memory.autoplay = autoplay
    memory.wanted = autoplay && !reduceMotion()
  }
  const play = () => {
    memory.wanted = true
    api.play()
  }
  const pause = () => {
    memory.wanted = false
    api.pause()
  }
  return {
    page: api.page,
    pageCount: api.pageSnapPoints.length,
    playing: api.isPlaying,
    autoplay,
    canScrollNext: api.canScrollNext,
    canScrollPrev: api.canScrollPrev,
    progressText: api.getProgressText(),
    scrollTo: (page) => api.scrollTo(whole(page, 0, 0, maxCount)),
    scrollToIndex: (index) => api.scrollToIndex(whole(index, 0, 0, bounds.count - 1)),
    scrollNext: () => api.scrollNext(),
    scrollPrev: () => api.scrollPrev(),
    play,
    pause,
    getRootProps: () =>
      part('root', api.getRootProps(), {
        // For CSS: a fade only on a side with more to see.
        'data-can-scroll-prev': api.canScrollPrev ? '' : undefined,
        'data-can-scroll-next': api.canScrollNext ? '' : undefined,
        // The pointer over it holds autoplay; leaving lets it go on, unless the user stopped it.
        onPointerEnter: () => {
          memory.hovered = true
          if (api.isPlaying) api.pause()
        },
        onPointerLeave: () => {
          memory.hovered = false
          if (memory.wanted) api.play()
        },
        // The focus in it stops autoplay until the user starts it again (the engine went on).
        onFocus: (event: FocusEvent) => {
          const button = event.target as Element | null
          if (button?.getAttribute?.('data-part') === 'autoplay-trigger') return
          if (api.isPlaying || memory.wanted) pause()
        },
      }),
    getControlProps: () => part('control', api.getControlProps()),
    getItemGroupProps: () => {
      const attrs = api.getItemGroupProps() as Attrs & {
        id?: string
        style?: Record<string, unknown>
      }
      // Only a page has rows that go round; the server has no document to look in.
      const row =
        attrs.id && typeof document !== 'undefined' ? service.scope.getById(attrs.id) : null
      // While it goes round, a render must not turn snapping back on.
      return part('item-group', attrs, {
        style: row && rounds.has(row) ? { ...attrs.style, scrollSnapType: 'none' } : attrs.style,
      })
    },
    // Every slide stays readable: the engine hid those out of view from screen readers, all of
    // them in the server's HTML and those added later for good, while what they hold could still
    // take the focus. A slide is a group named "3 of 10".
    getItemProps: (index) =>
      part('item', api.getItemProps({ index }), { 'aria-hidden': undefined }),
    getPrevTriggerProps: () => part('prev-trigger', api.getPrevTriggerProps()),
    getNextTriggerProps: () => part('next-trigger', api.getNextTriggerProps()),
    getIndicatorGroupProps: () => part('indicator-group', api.getIndicatorGroupProps()),
    getIndicatorProps: (page) =>
      part('indicator', api.getIndicatorProps({ index: page }), {
        'aria-current': page === api.page ? 'true' : undefined,
      }),
    getAutoplayTriggerProps: () =>
      part('autoplay-trigger', api.getAutoplayTriggerProps(), {
        hidden: autoplay ? undefined : true,
        onClick: (event: Event) => {
          if (event.defaultPrevented) return
          if (api.isPlaying) pause()
          else play()
        },
      }),
    getProgressTextProps: () => part('progress-text', api.getProgressTextProps()),
    clones: carouselClones(options),
    getCloneProps: (index) => {
      const item = api.getItemProps({ index }) as Attrs & { style?: Record<string, unknown> }
      return part('item-clone', {
        'aria-hidden': 'true',
        inert: true,
        'data-index': index,
        'data-orientation': item['data-orientation'],
        style: { ...item.style, scrollSnapAlign: undefined },
      })
    },
  }
}
