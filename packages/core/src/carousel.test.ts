import { VanillaMachine } from '@zag-js/vanilla'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import {
  type CarouselOptions,
  carouselBounds,
  carouselClones,
  carouselLoop,
  carouselMachine,
  carouselMachineProps,
  carouselMemory,
  carouselRound,
  connectCarousel,
} from './carousel'
import { en, uz } from './texts'

// The test page has no observers; the engine watches which slides show, which no test here reads.
beforeAll(() => {
  class Unseen {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  if (!('IntersectionObserver' in globalThis)) vi.stubGlobal('IntersectionObserver', Unseen)
  if (!('ResizeObserver' in globalThis)) vi.stubGlobal('ResizeObserver', Unseen)
})

/** A carousel without a page: the engine's own steps, and what it gives the adapters. */
function start(options: CarouselOptions, words = en.carousel) {
  const machine = new VanillaMachine(
    carouselMachine,
    carouselMachineProps('c', options, words, undefined),
  )
  machine.start()
  const memory = carouselMemory(options)
  const api = () => connectCarousel(machine.service, options, memory, plain)
  return { machine, memory, api }
}

/** The engine takes each event a microtask later. */
const settled = () => new Promise((done) => setTimeout(done, 0))

const props = (attrs: unknown) => attrs as Record<string, unknown>

describe('carousel limits', () => {
  it('counts the engine can work with, whatever the app gives', () => {
    const cases: [CarouselOptions, number, number, number | 'auto'][] = [
      [{ count: Number.NaN }, 0, 1, 'auto'],
      [{ count: -3, slidesPerPage: 2 }, 0, 1, 'auto'],
      [{ count: 1e9 }, 500, 1, 'auto'],
      [{ count: 5.9, slidesPerPage: 2.5 }, 5, 2.5, 'auto'],
      [{ count: 5, slidesPerPage: 0 }, 5, 1, 'auto'],
      [{ count: 5, slidesPerPage: -1 }, 5, 1, 'auto'],
      [{ count: 5, slidesPerPage: 99 }, 5, 5, 'auto'],
      [{ count: 5, slidesPerPage: Number.POSITIVE_INFINITY }, 5, 1, 'auto'],
      [{ count: 5, slidesPerMove: 0 }, 5, 1, 1],
      [{ count: 5, slidesPerMove: 99 }, 5, 1, 5],
      [{ count: 5, slidesPerMove: Number.NaN }, 5, 1, 1],
      [{ count: 5, slidesPerMove: 'x' as unknown as number }, 5, 1, 1],
    ]
    for (const [options, count, perPage, perMove] of cases) {
      const bounds = carouselBounds(options)
      expect([bounds.count, bounds.slidesPerPage, bounds.slidesPerMove]).toEqual([
        count,
        perPage,
        perMove,
      ])
    }
  })

  it('an autoplay delay between a second and ten minutes', () => {
    const delay = (value: unknown) =>
      carouselBounds({ count: 3, autoplay: { delay: value as number } }).delay
    expect([delay(1), delay(1e12), delay(Number.NaN), delay('9'), delay(6000)]).toEqual([
      1000, 600_000, 4000, 4000, 6000,
    ])
    expect(carouselBounds({ count: 3, autoplay: true }).delay).toBe(4000)
  })

  it('a length is pixels, a length with a unit or a sum, and nothing that loads or breaks out', () => {
    const spacing = (value: unknown) =>
      carouselBounds({ count: 3, spacing: value as string }).spacing
    for (const [value, expected] of [
      [12, '12px'],
      [0, '0px'],
      ['1rem', '1rem'],
      [' 2em ', '2em'],
      ['calc(50vw - 50cqw)', 'calc(50vw - 50cqw)'],
      ['max(1rem, var(--gutter))', 'max(1rem, var(--gutter))'],
      ['clamp(1rem, 2vw, 3rem)', 'clamp(1rem, 2vw, 3rem)'],
      ['var(--gap, 10px)', 'var(--gap, 10px)'],
      ['calc(2 * (1rem + 4px))', 'calc(2 * (1rem + 4px))'],
      ['-4px', '-4px'],
    ] as const) {
      expect(spacing(value)).toBe(expected)
    }
    for (const value of [
      'url(x)',
      'URL (x)',
      'image-set(url(x) 1x)',
      'red; color: blue',
      '1px}',
      '1px{',
      '"1px"',
      "'1px'",
      'a\\72 l(x)',
      '1px !important',
      'red',
      'auto',
      'inherit',
      '1foo',
      'expression(1)',
      'attr(x)',
      'calc(1px',
      '1px)',
      'var(gap)',
      'x'.repeat(201),
      -5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      {},
      true,
    ]) {
      expect(spacing(value)).toBe('0px')
    }
    expect(carouselBounds({ count: 3 }).padding).toBeUndefined()
    expect(carouselBounds({ count: 3, padding: 'url(x)' }).padding).toBe('0px')
  })
})

describe('carousel loop', () => {
  it('none, rewind or infinite; infinite only with more than a page', () => {
    const cases: [Partial<CarouselOptions>, ReturnType<typeof carouselLoop>][] = [
      [{}, 'none'],
      [{ loop: false }, 'none'],
      [{ loop: true }, 'rewind'],
      [{ loop: 'rewind' }, 'rewind'],
      [{ loop: 'infinite' }, 'infinite'],
      [{ loop: 'nonsense' as 'rewind' }, 'none'],
      [{ autoplay: true }, 'infinite'],
      [{ autoplay: { delay: 5000 } }, 'infinite'],
      [{ autoplay: true, loop: false }, 'none'],
      [{ autoplay: true, loop: 'rewind' }, 'rewind'],
      [{ loop: 'infinite', slidesPerPage: 5 }, 'none'],
      [{ autoplay: true, count: 1 }, 'none'],
    ]
    for (const [options, expected] of cases) {
      expect(carouselLoop({ count: 5, ...options })).toBe(expected)
    }
  })

  it('infinite moves evenly: it stops where both the move and the count divide', () => {
    const cases: [CarouselOptions, { move: number; step: number } | undefined, number[]][] = [
      [{ count: 5, slidesPerPage: 2, loop: 'infinite' }, { move: 2, step: 1 }, [0, 1, 2]],
      [{ count: 6, slidesPerPage: 2, loop: 'infinite' }, { move: 2, step: 2 }, [0, 1]],
      [{ count: 5, loop: 'infinite' }, { move: 1, step: 1 }, [0]],
      [
        { count: 5, slidesPerPage: 2, slidesPerMove: 1, loop: 'infinite' },
        { move: 1, step: 1 },
        [0, 1],
      ],
      [
        { count: 6, slidesPerPage: 3, slidesPerMove: 4, loop: 'infinite' },
        { move: 4, step: 2 },
        [0, 1, 2, 3, 4],
      ],
      // The move is longer than the slides left: a slide is copied twice.
      [{ count: 4, slidesPerPage: 3, loop: 'infinite' }, { move: 3, step: 1 }, [0, 1, 2, 3, 0]],
      [{ count: 5, slidesPerPage: 1.5, loop: 'infinite' }, { move: 1, step: 1 }, [0, 1]],
      [{ count: 5, slidesPerPage: 2, loop: 'rewind' }, undefined, []],
      [{ count: 5, slidesPerPage: 2 }, undefined, []],
    ]
    for (const [options, round, clones] of cases) {
      expect(carouselRound(options)).toEqual(round)
      expect(carouselClones(options)).toEqual(clones)
    }
  })

  it('the engine stops at every step, and a press goes over as many stops as make a move', () => {
    const engine = (options: CarouselOptions) => {
      const values = carouselMachineProps('c', options, en.carousel, undefined) as Record<
        string,
        unknown
      >
      return [values.slidesPerMove, values.pagesPerMove, values.loop]
    }
    expect(engine({ count: 5, slidesPerPage: 2, loop: 'infinite' })).toEqual([1, 2, true])
    expect(engine({ count: 6, slidesPerPage: 2, loop: 'infinite' })).toEqual([2, 1, true])
    expect(engine({ count: 5, slidesPerPage: 2, loop: 'rewind' })).toEqual([
      'auto',
      undefined,
      true,
    ])
    expect(engine({ count: 5, slidesPerPage: 2 })).toEqual(['auto', undefined, false])
  })
})

describe('carousel pages', () => {
  it('before the page is measured, as many pages as once it is', () => {
    const pages = (options: CarouselOptions) => {
      const { machine, api } = start(options)
      const count = api().pageCount
      machine.stop()
      return count
    }
    // A last page that ends short of a whole one counts; the browser stops at the end.
    expect(pages({ count: 5, slidesPerPage: 2 })).toBe(3)
    expect(pages({ count: 5, slidesPerPage: 3 })).toBe(2)
    expect(pages({ count: 6, slidesPerPage: 2 })).toBe(3)
    expect(pages({ count: 4, slidesPerPage: 2 })).toBe(2)
    expect(pages({ count: 5, slidesPerPage: 1.5 })).toBe(5)
    expect(pages({ count: 2, slidesPerPage: 2 })).toBe(1)
    // Infinite: a page for every stop, the copies make them all whole.
    expect(pages({ count: 5, slidesPerPage: 2, loop: 'infinite' })).toBe(5)
    expect(pages({ count: 6, slidesPerPage: 2, loop: 'infinite' })).toBe(3)
    expect(pages({ count: 0 })).toBe(0)
  })

  it('infinite: a press moves by a move all the way round, an indicator key by one', async () => {
    const { machine, api } = start({ count: 5, slidesPerPage: 2, loop: 'infinite' })
    const seen: number[] = []
    for (let press = 0; press < 6; press++) {
      api().scrollNext()
      await settled()
      seen.push(api().page)
    }
    expect(seen).toEqual([2, 4, 1, 3, 0, 2])
    api().scrollPrev()
    await settled()
    api().scrollPrev()
    await settled()
    expect(api().page).toBe(3)
    // The arrow keys on the indicators go to the next indicator.
    machine.service.send({ type: 'PAGE.NEXT', src: 'indicator' })
    await settled()
    expect(api().page).toBe(4)
    machine.service.send({ type: 'PAGE.NEXT', src: 'indicator' })
    await settled()
    expect(api().page).toBe(0)
    machine.stop()
  })

  it('without infinite, a press moves a page and stops at the ends', async () => {
    const { machine, api } = start({ count: 5, slidesPerPage: 2 })
    expect([api().canScrollPrev, api().canScrollNext]).toEqual([false, true])
    for (let press = 0; press < 4; press++) {
      api().scrollNext()
      await settled()
    }
    expect([api().page, api().canScrollNext]).toEqual([2, false])
    machine.stop()
  })
})

describe('carousel parts', () => {
  it('every slide stays readable; the copies are hidden and never take the focus', () => {
    const { machine, api } = start({ count: 5, slidesPerPage: 2, loop: 'infinite' }, uz.carousel)
    for (let index = 0; index < 5; index++) {
      const item = props(api().getItemProps(index))
      expect(item['aria-hidden']).toBeUndefined()
      expect(item.role).toBe('group')
    }
    expect(props(api().getItemProps(2))['aria-label']).toBe('5 tadan 3-slayd')
    expect(api().clones).toEqual([0, 1, 2])
    const clone = props(api().getCloneProps(1))
    expect([clone['aria-hidden'], clone.inert, clone['data-index'], clone['data-shapeon']]).toEqual(
      ['true', true, 1, 'carousel-item-clone'],
    )
    expect(props(clone.style).scrollSnapAlign).toBeUndefined()
    expect(props(api().getIndicatorProps(0))['aria-label']).toBe('1-slaydga o‘tish')
    machine.stop()
  })

  it('the root says where there is more to see; the current indicator says it shows', async () => {
    const { machine, api } = start({ count: 5, slidesPerPage: 2 })
    const root = () => props(api().getRootProps())
    expect([root()['data-can-scroll-prev'], root()['data-can-scroll-next']]).toEqual([
      undefined,
      '',
    ])
    api().scrollNext()
    await settled()
    expect([root()['data-can-scroll-prev'], root()['data-can-scroll-next']]).toEqual(['', ''])
    expect([0, 1, 2].map((page) => props(api().getIndicatorProps(page))['aria-current'])).toEqual([
      undefined,
      'true',
      undefined,
    ])
    machine.stop()
    const looped = start({ count: 5, slidesPerPage: 2, loop: 'infinite' })
    const first = props(looped.api().getRootProps())
    expect([first['data-can-scroll-prev'], first['data-can-scroll-next']]).toEqual(['', ''])
    looped.machine.stop()
  })

  it('the autoplay button shows only with autoplay', () => {
    const without = start({ count: 5 })
    expect(props(without.api().getAutoplayTriggerProps()).hidden).toBe(true)
    without.machine.stop()
    const withIt = start({ count: 5, autoplay: true })
    expect(props(withIt.api().getAutoplayTriggerProps()).hidden).toBeUndefined()
    withIt.machine.stop()
  })
})

describe('carousel autoplay', () => {
  it('the app turning autoplay off forgets it, and turning it on wants it again', async () => {
    const { machine, memory, api } = start({ count: 5, autoplay: true })
    api().play()
    await settled()
    const off = () => connectCarousel(machine.service, { count: 5 }, memory, plain)
    expect(memory.wanted).toBe(true)
    ;(props(off().getRootProps()).onPointerEnter as () => void)()
    await settled()
    expect(off().playing).toBe(false)
    // Leaving does not start what the app turned off.
    ;(props(off().getRootProps()).onPointerLeave as () => void)()
    await settled()
    expect([off().playing, memory.wanted]).toEqual([false, false])
    // On again: it runs once nothing holds it.
    const on = () => connectCarousel(machine.service, { count: 5, autoplay: true }, memory, plain)
    expect(on().autoplay).toBe(true)
    expect(memory.wanted).toBe(true)
    ;(props(on().getRootProps()).onPointerLeave as () => void)()
    await settled()
    expect(on().playing).toBe(true)
    machine.stop()
  })

  const event = (part?: string) =>
    ({ target: { getAttribute: (name: string) => (name === 'data-part' ? part : null) } }) as never

  it('the pointer over it holds autoplay, and leaving lets it go on', async () => {
    const { machine, memory, api } = start({ count: 5, autoplay: true })
    api().play()
    await settled()
    expect(api().playing).toBe(true)
    ;(props(api().getRootProps()).onPointerEnter as () => void)()
    await settled()
    expect([api().playing, memory.wanted]).toEqual([false, true])
    ;(props(api().getRootProps()).onPointerLeave as () => void)()
    await settled()
    expect(api().playing).toBe(true)
    machine.stop()
  })

  it('the focus coming in stops it for good, but not on its own button', async () => {
    const { machine, memory, api } = start({ count: 5, autoplay: true })
    api().play()
    await settled()
    const focus = props(api().getRootProps()).onFocus as (event: never) => void
    focus(event('autoplay-trigger'))
    await settled()
    expect(api().playing).toBe(true)
    focus(event('item'))
    await settled()
    expect([api().playing, memory.wanted]).toEqual([false, false])
    // Leaving with the pointer does not start it again: the user stopped it.
    ;(props(api().getRootProps()).onPointerLeave as () => void)()
    await settled()
    expect(api().playing).toBe(false)
    // Its button does.
    ;(props(api().getAutoplayTriggerProps()).onClick as (event: Event) => void)(new Event('click'))
    await settled()
    expect([api().playing, memory.wanted]).toEqual([true, true])
    machine.stop()
  })
})
