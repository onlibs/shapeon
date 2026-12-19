import { type FieldControl, warn } from '@shapeon/core'
import { type ComputedRef, computed, inject, isRef, watch } from 'vue'
import { type FieldContextValue, fieldKey } from './field-context'

/** The `api` option of a root: the state of a hook, to work it from outside. */
export interface GivenApi<Api extends ComputedRef<unknown>> {
  /**
   * The return of the component's hook (`useSelect`, `useDatePicker`…). The component then
   * works on that state, and the app reads it and calls its actions anywhere on the page:
   * give the options to the hook, not here. Give it from the start, or never.
   */
  api?: Api | Api['value'] | undefined
}

interface Made {
  field: string | null
  options: object | undefined
}

/**
 * The options of a root, or instead the `api` of its hook, which has the options. A root with
 * required options (`items`, `mask`) needs none of them with an `api`.
 */
export type OptionsOrApi<Options, Api extends ComputedRef<unknown>> =
  | (Options & { api?: undefined })
  // Said once, by `GivenApi` in the options.
  | ({ [Key in Exclude<keyof Options, 'api'>]?: undefined } & { api: Api | Api['value'] })

const made = new WeakMap<object, Made>()

const controlOf = (field: FieldContextValue | null): string | null =>
  (field?.api.value.control as FieldControl | undefined)?.controlId ?? null

/**
 * Notes the Field a hook ran in, so that a root given its api can tell another Field, and the
 * options it was given, which the root and the simple form draw from: `items`, `count`…
 */
export function madeIn<Api extends object>(
  api: ComputedRef<Api>,
  field: FieldContextValue | null,
  options: () => object,
): ComputedRef<Api> {
  return computed(() => {
    const value = api.value
    made.set(value, { field: controlOf(field), options: options() })
    return value
  })
}

/** The options the hook of this api was given: the api as its hook gives it, or its value. */
export function optionsOf<Options>(api: unknown): Partial<Options> | undefined {
  const value = isRef(api) ? api.value : api
  return value ? (made.get(value as object)?.options as Partial<Options> | undefined) : undefined
}

/** The items the hook of this api was given. */
export function itemsOf<Item>(api: unknown): readonly Item[] | undefined {
  return optionsOf<{ items: readonly Item[] }>(api)?.items
}

/** Options of a root that are no options of its hook. */
const own = new Set(['api', 'as', 'modelModifiers'])

/**
 * The state of a root: the app's own (`api`, from the hook) or one made here with the options.
 * Whether there is an `api` is settled when the root is set up.
 */
export function useGiven<Api extends object>(
  part: string,
  root: object,
  make: () => ComputedRef<Api>,
  required: readonly string[] = [],
): ComputedRef<Api> {
  const props = root as Record<string, unknown> & { api?: unknown }
  const given = props.api !== undefined
  if (process.env.NODE_ENV !== 'production')
    watch(
      () => props.api !== undefined,
      (now) => {
        if (now !== given) once(`<${part}>: give \`api\` from the start, or never.`)
      },
    )
  if (!given) {
    if (process.env.NODE_ENV !== 'production') {
      const missing = required.filter((key) => props[key] === undefined)
      if (missing.length > 0)
        once(`<${part}> needs ${missing.join(', ')}, or the \`api\` of its hook.`)
    }
    return make()
  }
  if (process.env.NODE_ENV !== 'production') {
    const set = Object.entries(props)
      .filter(([key, value]) => !own.has(key) && value !== undefined)
      .map(([key]) => key)
    if (set.length > 0)
      once(`<${part}> has an \`api\`: ${set.join(', ')} go to its hook, and are ignored here.`)
    const field = controlOf(inject(fieldKey, null))
    const value = isRef(props.api) ? props.api.value : props.api
    if (made.has(value as object) && made.get(value as object)?.field !== field)
      once(
        `<${part}> is in another Field than its hook: call the hook inside the Field, so that the field names it.`,
      )
  }
  return computed(() => {
    const api = props.api
    return (isRef(api) ? api.value : api) as Api
  })
}

const said = new Set<string>()

/** Each mistake once: a root renders again and again. */
function once(message: string): void {
  if (said.has(message)) return
  said.add(message)
  warn(message)
}

declare const process: { env: { NODE_ENV?: string } }
