import { describe, expect, it } from 'vitest'
import { pointerMoved } from './pointer'

describe('pointerMoved', () => {
  it('counts a mouse move with movement, not one without', () => {
    expect(pointerMoved({ pointerType: 'mouse', movementX: 3, movementY: 2 })).toBe(true)
    expect(pointerMoved({ pointerType: 'mouse', movementX: 0, movementY: -1 })).toBe(true)
    expect(pointerMoved({ pointerType: 'mouse', movementX: -1, movementY: 0 })).toBe(true)
    // The list scrolled under the pointer: the browser sends a move with no movement.
    expect(pointerMoved({ pointerType: 'mouse', movementX: 0, movementY: 0 })).toBe(false)
  })

  it('counts every move of touch and pen, and where the browser gives no movement', () => {
    expect(pointerMoved({ pointerType: 'touch', movementX: 0, movementY: 0 })).toBe(true)
    expect(pointerMoved({ pointerType: 'pen', movementX: 0, movementY: 0 })).toBe(true)
    expect(pointerMoved({ pointerType: 'mouse' })).toBe(true)
    expect(pointerMoved({})).toBe(true)
  })
})
