/**
 * Calls `done` when the closing animation of an element is over, so a popup leaves
 * the page only after its CSS transition or animation. Without one, `done` runs on
 * the next frame. Returns a function that cancels (the popup opened again).
 */
export function afterExit(element: Element, done: () => void): () => void {
  let active = true
  const finish = () => {
    if (!active) return
    active = false
    done()
  }
  // A hidden tab runs no frames and no animations: do not wait for them.
  if (element.ownerDocument.visibilityState === 'hidden') {
    queueMicrotask(finish)
    return () => {
      active = false
    }
  }
  // One frame later the closed styles are applied and their animations exist.
  const frame = requestAnimationFrame(() => {
    const running = (element.getAnimations?.() ?? []).filter(
      // A paused or an endless animation (a spinner) never finishes.
      (animation) =>
        animation.playState === 'running' &&
        animation.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY,
    )
    if (running.length === 0) return finish()
    // `finished` rejects when an animation is cancelled; that ends it too.
    Promise.all(running.map((animation) => animation.finished.catch(() => {}))).then(finish)
  })
  return () => {
    active = false
    cancelAnimationFrame(frame)
  }
}
