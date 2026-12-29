/** How a skeleton moves while its content loads. The kit draws each; `pulse` is the default. */
export type SkeletonAnimation = 'pulse' | 'wave' | 'shimmer' | 'breathe' | 'none'

const animations: readonly string[] = ['wave', 'shimmer', 'breathe', 'none']

/**
 * The `data-animation` of a skeleton: none for `pulse`, the default, and none for a word the kit
 * does not know, which then pulses too.
 */
export function skeletonAnimation(animation: unknown): SkeletonAnimation | undefined {
  return typeof animation === 'string' && animations.includes(animation)
    ? (animation as SkeletonAnimation)
    : undefined
}
