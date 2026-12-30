/**
 * Whether a `pointermove` is a move: the pointer went somewhere. When a list scrolls under a mouse
 * pointer that rests on it, as after End, WebKit sends a `pointermove` to the item that is now
 * under it, with no movement (`movementX` and `movementY` 0). A list that followed it would take
 * its highlight from the keys to that item, and Enter would choose it.
 *
 * Only a mouse is checked: touch, pen and a browser without `movementX` count every move. A real
 * mouse move with no movement is left out too: the first one in a page, or one of less than a
 * pixel, which Chromium counts as 0. The next move counts.
 */
export function pointerMoved(event: {
  pointerType?: string
  movementX?: number
  movementY?: number
}): boolean {
  return event.pointerType !== 'mouse' || event.movementX !== 0 || event.movementY !== 0
}
