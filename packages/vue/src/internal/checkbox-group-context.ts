import type { CheckboxGroupApi } from '@shapeon/core'
import type { ComputedRef, HTMLAttributes, InjectionKey } from 'vue'

/** Here, so that a checkbox finds its group without carrying the code of the group. */
export const checkboxGroupKey: InjectionKey<
  // biome-ignore lint/suspicious/noExplicitAny: a checkbox does not know the items of its group.
  ComputedRef<CheckboxGroupApi<any, HTMLAttributes>>
> = /* @__PURE__ */ Symbol('shapeon-checkbox-group')
