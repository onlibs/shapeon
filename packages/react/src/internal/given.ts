import { type FieldControl, warn } from '@shapeon/core'
import { useContext, useRef } from 'react'
import { FieldContext } from './field-context'

/** The `api` option of a root: the state of a hook, to work it from outside. */
export interface GivenApi<Api> {
  /**
   * The return of the component's hook (`useSelect`, `useDatePicker`…). The component then
   * works on that state, and the app reads it and calls its actions anywhere on the page:
   * give the options to the hook, not here. Give it from the first render on, or never.
   */
  api?: Api | undefined
}

/**
 * The options of a root, or instead the `api` of its hook, which has the options. A root with
 * required options (`items`, `mask`) needs none of them with an `api`.
 */
export type OptionsOrApi<Options, Api> =
  | (Options & { api?: undefined })
  | ({ [Key in keyof Options]?: undefined } & {
      /**
       * The return of the component's hook (`useSelect`, `useDatePicker`…). The component then
       * works on that state, and the app reads it and calls its actions anywhere on the page:
       * give the options to the hook, not here. Give it from the first render on, or never.
       */
      api: Api
    })

interface Made {
  field: string | null
  options: object | undefined
}

const made = new WeakMap<object, Made>()

/**
 * Notes the Field a hook ran in, so that a root given its api can tell another Field, and the
 * options it was given, which the root and the simple form draw from: `items`, `count`…
 */
export function madeIn<Api extends object>(
  api: Api,
  field: FieldControl | undefined,
  options: object,
): Api {
  made.set(api, { field: field?.controlId ?? null, options })
  return api
}

/** The options the hook of this api was given. */
export function optionsOf<Options>(api: object | undefined): Partial<Options> | undefined {
  return api && (made.get(api)?.options as Partial<Options> | undefined)
}

/** The items the hook of this api was given. */
export function itemsOf<Item>(api: object | undefined): readonly Item[] | undefined {
  return optionsOf<{ items: readonly Item[] }>(api)?.items
}

/**
 * The state of a root: the app's own (`api`, from the hook) or one made here with the options.
 * Whether there is an `api` must stay the same for the life of the root: the hooks then run in
 * the same order on every render.
 */
export function useGiven<Options extends object, Api extends object>(
  part: string,
  api: unknown,
  useOwn: (options: Options) => Api,
  options: Options,
): Api {
  const given = api as Api | undefined
  const first = useRef(given !== undefined)
  if (first.current !== (given !== undefined))
    throw new Error(`[shapeon] <${part}>: give \`api\` from its first render on, or never.`)
  const field = useContext(FieldContext)?.api.control.controlId ?? null
  // biome-ignore lint/correctness/useHookAtTopLevel: the same branch on every render, checked above.
  if (given === undefined) return useOwn(options)
  if (process.env.NODE_ENV !== 'production') {
    const set = Object.keys(options).filter(
      (key) => (options as Record<string, unknown>)[key] !== undefined,
    )
    if (set.length > 0)
      once(`<${part}> has an \`api\`: ${set.join(', ')} go to its hook, and are ignored here.`)
    if (made.has(given) && made.get(given)?.field !== field)
      once(
        `<${part}> is in another Field than its hook: call the hook inside the Field, so that the field names it.`,
      )
  }
  return given
}

const said = new Set<string>()

/** Each mistake once: a root renders again and again. */
function once(message: string): void {
  if (said.has(message)) return
  said.add(message)
  warn(message)
}

declare const process: { env: { NODE_ENV?: string } }
