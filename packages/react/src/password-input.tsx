/**
 * A password input with a button that shows it as text. It is hidden again when its form is
 * sent or reset.
 *
 * @packageDocumentation
 */

import {
  connectPasswordInput,
  hideOnFormEnd,
  missingRoot,
  type PasswordInputApi,
  type PasswordInputOptions,
  passwordInputAttrs,
  passwordInputOptionKeys,
  splitProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import type { InputOptions } from './input'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { useTextControl } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useMergedRef } from './internal/popup'
import { useTexts } from './internal/texts'

export type { PasswordInputApi, PasswordInputOptions }

export interface UsePasswordInputOptions extends PasswordInputOptions {
  /** Called when the password is shown or hidden. */
  onVisibleChange?: ((visible: boolean) => void) | undefined
}

/** State and attributes of a password input, for your own markup. */
export type UsePasswordInputReturn = PasswordInputApi<HTMLAttributes<HTMLElement>>

/**
 * The password input without components: spread the attributes on your own elements. To hide the
 * password when its form is sent, call `hideOnFormEnd` from `@shapeon/core` with the input.
 */
export function usePasswordInput(options: UsePasswordInputOptions = {}): UsePasswordInputReturn {
  const { onVisibleChange, ...rest } = options
  const controlled = useControlled(rest.visible, false)
  const [own, setOwn] = useState(Boolean(rest.defaultVisible))
  const field = useContext(FieldContext)?.api.control
  const ownId = useId()
  const api = connectPasswordInput(
    {
      inputId: field?.controlId ?? rest.id ?? `${ownId}-input`,
      visible: controlled ?? own,
      disabled: Boolean(rest.disabled ?? field?.disabled),
      texts: useTexts(),
    },
    (visible) => {
      setOwn(visible)
      onVisibleChange?.(visible)
    },
    normalizeProps,
  )
  return madeIn(api, field, options)
}

const PasswordInputContext = /* @__PURE__ */ createContext<UsePasswordInputReturn | null>(null)

function usePasswordInputContext(part: string): UsePasswordInputReturn {
  const context = useContext(PasswordInputContext)
  if (!context) throw missingRoot(part, 'PasswordInputRoot')
  return context
}

const rootKeys: Record<keyof UsePasswordInputOptions, true> = {
  ...passwordInputOptionKeys,
  onVisibleChange: true,
}

export type PasswordInputRootProps = PartProps<
  'div',
  UsePasswordInputOptions & GivenApi<UsePasswordInputReturn>
>

/** Holds the state. Renders a `<div>` around the input and its button. */
export const PasswordInputRoot: PartComponent<
  'div',
  UsePasswordInputOptions & GivenApi<UsePasswordInputReturn>
> = /* @__PURE__ */ definePart<'div', UsePasswordInputOptions & GivenApi<UsePasswordInputReturn>>(
  'PasswordInputRoot',
  (props, ref) => {
    const { api: given, ...own } = props
    const [options, rest] = splitProps<UsePasswordInputOptions>(own, rootKeys)
    const api = useGiven('PasswordInputRoot', given, usePasswordInput, options)
    return (
      <PasswordInputContext.Provider value={api}>
        {renderPart('div', rest, { ...api.getRootProps() }, ref)}
      </PasswordInputContext.Provider>
    )
  },
)

export type PasswordInputInputProps = PartProps<'input', InputOptions>

/**
 * The input. Works as an `Input`: `value`, `defaultValue`, `onValueChange`. `autoComplete` is
 * `current-password` unless you give `new-password`, for a password that is being made.
 */
export const PasswordInputInput: PartComponent<'input', InputOptions> = /* @__PURE__ */ definePart<
  'input',
  InputOptions
>('PasswordInputInput', (props, ref) => {
  const api = usePasswordInputContext('PasswordInputInput')
  const element = useRef<HTMLInputElement | null>(null)
  const latest = useRef(api)
  useEffect(() => {
    latest.current = api
  })
  useEffect(
    () =>
      hideOnFormEnd(element.current, () => {
        if (latest.current.visible) latest.current.setVisible(false)
      }),
    [],
  )
  const setElement = useCallback((node: HTMLInputElement | null) => {
    element.current = node
  }, [])
  const merged = useMergedRef(ref as never, setElement)
  return useTextControl(
    'input',
    passwordInputAttrs({ autoComplete: 'current-password', ...props }, { ...api.getInputProps() }),
    merged,
  )
})

export type PasswordInputToggleProps = PartProps<'button'>

/** Shows the password as text, or hides it. Its name says which. Empty, the kit draws an eye. */
export const PasswordInputToggle: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'PasswordInputToggle',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...usePasswordInputContext('PasswordInputToggle').getToggleProps() },
      ref,
    ),
)

export type PasswordInputProps = PartProps<
  'input',
  InputOptions & UsePasswordInputOptions & GivenApi<UsePasswordInputReturn>
>

const simpleKeys: Record<keyof UsePasswordInputOptions | 'api', true> = { ...rootKeys, api: true }

/**
 * A whole password input in one element, written as its input: every other attribute goes to
 * the `<input>`. Its name comes from a `Field`; outside one, give it an `aria-label`.
 *
 * @example
 * ```tsx
 * <Field label="New password">
 *   <PasswordInput name="password" autoComplete="new-password" />
 * </Field>
 * ```
 */
export const PasswordInput: PartComponent<
  'input',
  InputOptions & UsePasswordInputOptions & GivenApi<UsePasswordInputReturn>
> = /* @__PURE__ */ definePart<
  'input',
  InputOptions & UsePasswordInputOptions & GivenApi<UsePasswordInputReturn>
>('PasswordInput', (props, ref) => {
  const [options, input] = splitProps<UsePasswordInputOptions & GivenApi<UsePasswordInputReturn>>(
    props,
    simpleKeys,
  )
  return (
    <PasswordInputRoot {...options}>
      <PasswordInputInput {...(input as PasswordInputInputProps)} ref={ref as never} />
      <PasswordInputToggle />
    </PasswordInputRoot>
  )
})
