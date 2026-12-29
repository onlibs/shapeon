import { describe, expect, it } from 'vitest'
import { skeletonAnimation } from './skeleton'

describe('skeleton', () => {
  it('a way to move the kit knows, or none: the default pulse', () => {
    expect(['wave', 'shimmer', 'breathe', 'none'].map(skeletonAnimation)).toEqual([
      'wave',
      'shimmer',
      'breathe',
      'none',
    ])
    for (const given of ['pulse', undefined, null, '', 'zigzag', ' wave', 'WAVE', 1, {}])
      expect(skeletonAnimation(given), String(given)).toBeUndefined()
  })
})
