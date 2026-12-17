import { getEventTarget } from '@zag-js/dom-query'
import type { trapFocus } from '@zag-js/focus-trap'

/**
 * The focus trap of dialogs. A dialog puts it here, so that a page without dialogs does not
 * carry its code only because it has messages.
 */
export const modal: { trapFocus?: typeof trapFocus } = {}

/** Whether a modal dialog is open now. */
export const isModalOpen = (): boolean => document.body.hasAttribute('data-inert')

interface OutsideEvent {
  detail: { originalEvent: Event }
  preventDefault(): void
}

/** For every popup: a message lies over the page, so using it does not close what is open. */
export function keepOpenForToasts(event: OutsideEvent): void {
  const target = getEventTarget<Element>(event.detail.originalEvent)
  if (target?.closest?.('[data-shapeon~="toaster"]')) event.preventDefault()
}
