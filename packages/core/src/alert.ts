import type { Attrs } from './attrs'
import { liveRole, type MessageType } from './live'

export interface AlertOptions {
  /** What the message is about: `info`, `success`, `warning` or `error`. Errors and warnings are said at once. */
  type?: MessageType | undefined
}

/**
 * Attributes of a message in the page. Screen readers say it when it appears.
 *
 * @param role The role that the user gave: ours does not fit every place.
 */
export const alertAttrs = ({ type }: AlertOptions, role: unknown): Attrs => ({
  'data-shapeon': 'alert-root',
  'data-type': type,
  role: role ?? liveRole(type),
})
