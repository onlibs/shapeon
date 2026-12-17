import { autoresizeTextarea } from '@zag-js/auto-resize'

/** Makes a `<textarea>` as high as its text. Returns a function that stops. */
export function growWithText(element: HTMLTextAreaElement | null): (() => void) | undefined {
  if (!element) return
  // The engine sets these and leaves them behind: a height that no longer follows the text.
  const { height, overflowY } = element.style
  const value = Object.getOwnPropertyDescriptor(element, 'value')
  const stop = autoresizeTextarea(element)
  return () => {
    stop?.()
    if (value) Object.defineProperty(element, 'value', value)
    else Reflect.deleteProperty(element, 'value')
    const restore = () => Object.assign(element.style, { height, overflowY })
    restore()
    // After a measurement that was already on its way.
    if (element.isConnected) requestAnimationFrame(restore)
  }
}
