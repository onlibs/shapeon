import type { FieldApi, FieldPart } from '@shapeon/core'
import type { ComputedRef, InjectionKey } from 'vue'

export interface FieldContextValue {
  api: ComputedRef<FieldApi>
  /** A part tells that it is on the page (1) or leaves it (-1). */
  count(part: FieldPart, change: 1 | -1): void
}

export const fieldKey: InjectionKey<FieldContextValue> = /* @__PURE__ */ Symbol('shapeon-field')
