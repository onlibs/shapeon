import type { CheckboxGroupApi } from '@shapeon/core'
import { type Context, createContext, type HTMLAttributes } from 'react'

/** Here, so that a checkbox finds its group without carrying the code of the group. */
export const CheckboxGroupContext: Context<CheckboxGroupApi<
  // biome-ignore lint/suspicious/noExplicitAny: a checkbox does not know the items of its group.
  any,
  HTMLAttributes<HTMLElement>
> | null> = /* @__PURE__ */ createContext<CheckboxGroupApi<
  // biome-ignore lint/suspicious/noExplicitAny: see above.
  any,
  HTMLAttributes<HTMLElement>
> | null>(null)
