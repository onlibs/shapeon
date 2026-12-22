/** The parts of a tag. */
const TAG = '[data-shapeon~="tag"]'
const REMOVE = '[data-shapeon~="tag-remove"]'
/** How long a removal may take, such as a request to a server, before the focus no longer follows. */
const WAIT = 10_000

/**
 * Takes a tag out with `remove`, called by its remove button. Once the tag is gone from the page,
 * now or after a request, the focus moves on to the remove button of the tag after it, or else
 * before it, among the tags of the same parent: without it, the focus would fall back to the start
 * of the page. Nothing moves if the tag stays, or if the focus has gone somewhere else meanwhile.
 */
export function removeTag(button: HTMLElement, remove: () => void): void {
  const tag = button.closest(TAG)
  const buttons = tag?.parentElement
    ? Array.from(tag.parentElement.querySelectorAll<HTMLElement>(`:scope > ${TAG} > ${REMOVE}`))
    : []
  const at = buttons.indexOf(button)
  const others = at < 0 ? [] : [...buttons.slice(at + 1), ...buttons.slice(0, at).reverse()]
  remove()
  const document = button.ownerDocument
  const view = document.defaultView
  if (!tag || !view?.MutationObserver) return
  const move = () => {
    const active = document.activeElement
    if (active && active !== document.body) return
    others.find((other) => other.isConnected)?.focus()
  }
  // The app takes the tag out on its next render, or once its request is done.
  const watch = new view.MutationObserver(() => {
    if (tag.isConnected) return
    stop()
    move()
  })
  const timer = view.setTimeout(() => stop(), WAIT)
  function stop() {
    watch.disconnect()
    view?.clearTimeout(timer)
  }
  watch.observe(document.body ?? document, { childList: true, subtree: true })
}
