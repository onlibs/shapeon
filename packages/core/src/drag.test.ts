import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  dragEdgeSpeed,
  dragFollow,
  dragMove,
  dragSlide,
  dragStartsFrom,
  dragStep,
  dragTarget,
  dragTouchDelay,
} from './drag'

/** Items of 40 pixels with no gap: 0–40, 40–80, 80–120, 120–160. */
const even = [0, 1, 2, 3].map((at) => ({ start: at * 40, end: at * 40 + 40 }))

describe('dragTarget', () => {
  it('keeps an item in its place until it begins past the middle of the next', () => {
    expect(dragTarget(even, 0, 0)).toBe(0)
    expect(dragTarget(even, 0, 20)).toBe(0)
    expect(dragTarget(even, 0, 21)).toBe(1)
    expect(dragTarget(even, 0, 61)).toBe(2)
    expect(dragTarget(even, 0, 500)).toBe(3)
  })

  it('moves back the same way, so the target does not shake at a border', () => {
    expect(dragTarget(even, 3, 120)).toBe(3)
    expect(dragTarget(even, 3, 101)).toBe(3)
    expect(dragTarget(even, 3, 99)).toBe(2)
    expect(dragTarget(even, 3, -50)).toBe(0)
  })

  it('takes the place nearest to where a small item stands among tall ones', () => {
    // 40, then 100, then 40: the small one passes the tall one once it begins past its middle.
    const mixed = [
      { start: 0, end: 40 },
      { start: 40, end: 140 },
      { start: 140, end: 180 },
    ]
    expect(dragTarget(mixed, 0, 50)).toBe(0)
    expect(dragTarget(mixed, 0, 51)).toBe(1)
  })

  it('counts the gap after an item as part of the room it leaves', () => {
    // 40 with gaps of 10: 0–40, 50–90, 100–140.
    const gaps = [0, 1, 2].map((at) => ({ start: at * 50, end: at * 50 + 40 }))
    expect(dragTarget(gaps, 0, 20)).toBe(0)
    expect(dragTarget(gaps, 0, 21)).toBe(1)
  })

  it('places an item from another list among all of them', () => {
    expect(dragTarget(even, null, -10)).toBe(0)
    expect(dragTarget(even, null, 30)).toBe(1)
    expect(dragTarget(even, null, 500)).toBe(4)
  })

  it('takes an empty list and a place that is not in the list', () => {
    expect(dragTarget([], null, 10)).toBe(0)
    expect(dragTarget(even, 9, 30)).toBe(1)
  })
})

describe('dragStep', () => {
  it('goes back and on with the arrows of the way the list runs, and to the ends', () => {
    expect(dragStep(1, 4, 'ArrowDown', 'vertical')).toBe(2)
    expect(dragStep(1, 4, 'ArrowUp', 'vertical')).toBe(0)
    expect(dragStep(1, 4, 'ArrowRight', 'vertical')).toBeNull()
    expect(dragStep(1, 4, 'ArrowRight', 'horizontal')).toBe(2)
    expect(dragStep(1, 4, 'Home', 'vertical')).toBe(0)
    expect(dragStep(1, 4, 'End', 'vertical')).toBe(3)
    expect(dragStep(1, 4, 'a', 'vertical')).toBeNull()
  })

  it('stays inside the list', () => {
    expect(dragStep(0, 4, 'ArrowUp', 'vertical')).toBe(0)
    expect(dragStep(3, 4, 'ArrowDown', 'vertical')).toBe(3)
  })

  it('follows the eye in a list that runs right to left', () => {
    expect(dragStep(1, 4, 'ArrowLeft', 'horizontal', true)).toBe(2)
    expect(dragStep(1, 4, 'ArrowRight', 'horizontal', true)).toBe(0)
  })
})

describe('dragMove', () => {
  it('moves one item and keeps the rest in order', () => {
    expect(dragMove(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(dragMove(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c'])
    expect(dragMove(['a', 'b'], 1, 9)).toEqual(['a', 'b'])
    expect(dragMove(['a', 'b'], 5, 0)).toEqual(['a', 'b'])
  })
})

describe('dragEdgeSpeed', () => {
  it('scrolls faster nearer the edge, and not at all away from it', () => {
    expect(dragEdgeSpeed(100)).toBe(0)
    expect(dragEdgeSpeed(48)).toBe(0)
    expect(dragEdgeSpeed(24)).toBe(4)
    expect(dragEdgeSpeed(0)).toBe(16)
    expect(dragEdgeSpeed(-30)).toBe(16)
    expect(dragEdgeSpeed(Number.NaN)).toBe(0)
  })
})

describe('dragStartsFrom', () => {
  it('starts from the item and its handle, not from a control inside it', () => {
    document.body.innerHTML = `<ul><li id="item"><button id="handle" data-handle>≡</button><span id="text">A</span><input id="field"><a id="link" href="#">B</a></li></ul>`
    const item = document.getElementById('item') as HTMLElement
    const at = (id: string) => document.getElementById(id)
    expect(dragStartsFrom(at('text'), item, '[data-handle]')).toBe(true)
    expect(dragStartsFrom(item, item, '[data-handle]')).toBe(true)
    expect(dragStartsFrom(at('handle'), item, '[data-handle]')).toBe(true)
    expect(dragStartsFrom(at('field'), item, '[data-handle]')).toBe(false)
    expect(dragStartsFrom(at('link'), item, '[data-handle]')).toBe(false)
    expect(dragStartsFrom(null, item)).toBe(false)
  })
})

describe('dragFollow', () => {
  afterEach(() => vi.useRealTimers())

  /** A pointer event as the page sends it; the test page has no constructor for them. */
  const pointer = (type: string, x: number, y: number, pointerType = 'mouse', pointerId = 1) => {
    const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true })
    Object.assign(event, { pointerId, pointerType })
    return event as PointerEvent
  }
  const follow = (pointerType: string, handle = false) => {
    const calls: string[] = []
    const stop = dragFollow(pointer('pointerdown', 10, 10, pointerType), {
      handle,
      onStart: (point) => calls.push(`start ${point.x},${point.y}`),
      onMove: (point) => calls.push(`move ${point.x},${point.y}`),
      onEnd: (drop) => calls.push(drop ? 'drop' : 'cancel'),
    })
    return { calls, stop }
  }

  it('starts a mouse drag after a few pixels, from where it was pressed', () => {
    const { calls } = follow('mouse')
    dispatchEvent(pointer('pointermove', 12, 10))
    expect(calls).toEqual([])
    dispatchEvent(pointer('pointermove', 15, 10))
    dispatchEvent(pointer('pointerup', 15, 10))
    expect(calls).toEqual(['start 10,10', 'move 15,10', 'drop'])
  })

  it('says nothing for a press that never moved', () => {
    const { calls } = follow('mouse')
    dispatchEvent(pointer('pointerup', 10, 10))
    expect(calls).toEqual([])
  })

  it('leaves a finger that moves at once to scroll the page', () => {
    vi.useFakeTimers()
    const { calls } = follow('touch')
    dispatchEvent(pointer('pointermove', 10, 30, 'touch'))
    vi.advanceTimersByTime(dragTouchDelay)
    dispatchEvent(pointer('pointerup', 10, 30, 'touch'))
    expect(calls).toEqual([])
  })

  it('starts a finger drag once it has held still, and keeps the page from scrolling', () => {
    vi.useFakeTimers()
    const { calls } = follow('touch')
    dispatchEvent(pointer('pointermove', 12, 12, 'touch'))
    vi.advanceTimersByTime(dragTouchDelay)
    expect(calls).toEqual(['start 10,10'])
    const scroll = new Event('touchmove', { cancelable: true })
    dispatchEvent(scroll)
    expect(scroll.defaultPrevented).toBe(true)
    dispatchEvent(pointer('pointerup', 12, 40, 'touch'))
    expect(calls[calls.length - 1]).toBe('drop')
  })

  it('starts a finger drag from a handle after a short move, with no hold', () => {
    const { calls, stop } = follow('touch', true)
    dispatchEvent(pointer('pointermove', 10, 20, 'touch'))
    expect(calls).toEqual(['start 10,10', 'move 10,20'])
    stop()
  })

  it('is called off by Escape, by another pointer leaving alone', () => {
    const { calls } = follow('mouse')
    dispatchEvent(pointer('pointermove', 30, 10))
    dispatchEvent(pointer('pointerup', 30, 10, 'mouse', 2))
    expect(calls[calls.length - 1]).toBe('move 30,10')
    const key = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    dispatchEvent(key)
    expect(key.defaultPrevented).toBe(true)
    expect(calls[calls.length - 1]).toBe('cancel')
    dispatchEvent(pointer('pointerup', 30, 10))
    expect(calls.filter((call) => call === 'drop' || call === 'cancel')).toEqual(['cancel'])
  })

  it('is called off when the page takes its pointer, not another one', () => {
    const { calls } = follow('mouse')
    dispatchEvent(pointer('pointermove', 30, 10))
    dispatchEvent(pointer('pointercancel', 30, 10, 'mouse', 2))
    expect(calls[calls.length - 1]).toBe('move 30,10')
    dispatchEvent(pointer('pointercancel', 30, 10))
    expect(calls[calls.length - 1]).toBe('cancel')
  })

  it('holds the page while it drags: no text selected, no drag of its own', () => {
    const { stop } = follow('mouse')
    dispatchEvent(pointer('pointermove', 30, 10))
    expect(document.documentElement.style.userSelect).toBe('none')
    expect(document.documentElement.style.cursor).toBe('grabbing')
    const own = new Event('dragstart', { cancelable: true })
    dispatchEvent(own)
    expect(own.defaultPrevented).toBe(true)
    stop()
    expect(document.documentElement.style.cursor).toBe('')
  })

  it('stops following when asked, with no end called', () => {
    const { calls, stop } = follow('mouse')
    dispatchEvent(pointer('pointermove', 30, 10))
    stop()
    dispatchEvent(pointer('pointerup', 30, 10))
    expect(calls).toEqual(['start 10,10', 'move 30,10'])
    expect(document.documentElement.style.userSelect).toBe('')
  })
})

describe('dragSlide', () => {
  /** An element that stood at `was` and stands at `now`, and records how it slides. */
  const placed = (now: number, parent?: Element) => {
    const element = document.createElement('div')
    parent?.append(element)
    element.getBoundingClientRect = () => new DOMRect(now, 0, 10, 10)
    const slides: string[] = []
    element.animate = ((frames: Keyframe[]) => {
      slides.push(String(frames[0]?.transform))
      return {} as Animation
    }) as Element['animate']
    return { element, slides }
  }

  it('slides an element inside a sliding one only by its own part of the move', () => {
    const column = placed(300)
    const moved = placed(310, column.element)
    const still = placed(305, column.element)
    const before = new Map([
      ['column', new DOMRect(100, 0, 10, 10)],
      ['moved', new DOMRect(100, 0, 10, 10)],
      ['still', new DOMRect(105, 0, 10, 10)],
    ])
    dragSlide(before, [
      ['column', column.element],
      ['moved', moved.element],
      ['still', still.element],
    ])
    expect(column.slides).toEqual(['translate(-200px, 0px)'])
    expect(moved.slides).toEqual(['translate(-10px, 0px)'])
    expect(still.slides).toEqual([])
  })

  it('runs `between` once the elements are measured, before they slide', () => {
    const card = placed(300)
    const order: string[] = []
    const measure = card.element.getBoundingClientRect
    card.element.getBoundingClientRect = () => {
      order.push('measure')
      return measure()
    }
    const animate = card.element.animate
    card.element.animate = ((...args: Parameters<Element['animate']>) => {
      order.push('slide')
      return animate.apply(card.element, args)
    }) as Element['animate']
    dragSlide(new Map([['card', new DOMRect(100, 0, 10, 10)]]), [['card', card.element]], () =>
      order.push('between'),
    )
    expect(order).toEqual(['measure', 'between', 'slide'])
    expect(card.slides).toEqual(['translate(-200px, 0px)'])
  })

  it('still runs `between` when nothing slides, for less motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const between = vi.fn()
    const card = placed(300)
    dragSlide(new Map([['card', new DOMRect(100, 0, 10, 10)]]), [['card', card.element]], between)
    expect(between).toHaveBeenCalledOnce()
    expect(card.slides).toEqual([])
    vi.unstubAllGlobals()
  })
})
