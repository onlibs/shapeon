/** What a message is about. A style sheet sees it as `data-type`. */
export type MessageType = 'info' | 'success' | 'warning' | 'error'

/** Screen readers stop for a problem; everything else waits for its turn. */
export const liveRole = (type: string | undefined): 'alert' | 'status' =>
  type === 'error' || type === 'warning' ? 'alert' : 'status'
