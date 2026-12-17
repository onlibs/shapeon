import type { FieldApi, FieldPart } from '@shapeon/core'
import { type Context, createContext } from 'react'

export interface FieldContextValue {
  api: FieldApi
  /** A part tells that it is on the page. Returns the opposite. */
  register(part: FieldPart): () => void
}

export const FieldContext: Context<FieldContextValue | null> =
  /* @__PURE__ */ createContext<FieldContextValue | null>(null)
