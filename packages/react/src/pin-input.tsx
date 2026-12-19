/**
 * A short code in separate boxes, like one from an SMS. The form gets the whole code.
 *
 * @packageDocumentation
 */

import {
  connectPinInput,
  type GroupReset,
  inField,
  keepUserName,
  missingRoot,
  type PinInputApi,
  type PinInputOptions,
  pinCells,
  pinCount,
  pinInputMachine,
  pinInputMachineProps,
  pinInputOptionKeys,
  resetPinInput,
  restorePinCells,
  splitFocusAttrs,
  splitProps,
  submitWhenTyped,
  syncPinCount,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, optionsOf, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { PinInputApi, PinInputOptions }

export interface UsePinInputOptions extends PinInputOptions {
  /** Called with the code on every change; `complete` once every box is filled. */
  onValueChange?: ((value: string, details: { complete: boolean }) => void) | undefined
}

/** State and attributes of a pin input, for your own markup. */
export type UsePinInputReturn = PinInputApi<HTMLAttributes<HTMLElement>>

/** The pin input without components: spread the attributes on your own elements. */
export function usePinInput(options: UsePinInputOptions = {}): UsePinInputReturn {
  const { onValueChange, ...rest } = options
  const count = pinCount(rest.count)
  const controlled = useControlled(rest.value, '')
  const [own, setOwn] = useState(() => pinCells(rest.defaultValue, [], count))
  // The boxes of the last change, and those before it, for a change that the app refused.
  const [typed, setTyped] = useState<{ next: string[]; before: string[] }>()
  const cells =
    controlled === undefined
      ? pinCells(own.join(''), [own], count)
      : pinCells(controlled, [typed?.next, typed?.before], count)
  // The first code that the app gave: a form reset returns to it, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  const field = useContext(FieldContext)?.api.control
  // A reset puts back a code that may be whole: that sends no form.
  const quiet = useRef(false)
  const service = useMachine(
    pinInputMachine,
    pinInputMachineProps(
      useId(),
      inField(rest, field),
      cells,
      (next) => {
        setTyped({ next, before: cells })
        setOwn(next)
        const code = next.join('')
        if (code === cells.join('')) return
        const complete = next.every((cell) => cell !== '')
        onValueChange?.(code, { complete })
        if (complete && rest.autoSubmit && !quiet.current) submitWhenTyped(service)
      },
      field,
    ),
  )
  useEffect(() => syncPinCount(service, count), [service, count])
  // The app refused a change, or gave another code: the boxes show its code.
  useEffect(() => {
    if (!typed || controlled === undefined || typed.next.join('') === controlled) return
    setTyped(typed.before.join('') === controlled ? { ...typed, next: typed.before } : undefined)
    restorePinCells(service)
  })
  const api = connectPinInput(service, normalizeProps, field)
  const reset: GroupReset = {
    rootId: String(api.getRootProps().id),
    form: rest.form,
    onReset: () => {
      setTyped(undefined)
      quiet.current = true
      resetPinInput(service, rest.defaultValue !== undefined ? rest.defaultValue : first)
      setTimeout(() => {
        quiet.current = false
      })
    },
  }
  const live = useRef(reset)
  useEffect(() => {
    live.current = reset
  })
  // The engine does not follow resets, so nothing of its own is left out.
  const resetting = useRef(false)
  useEffect(() => trackGroupReset(() => live.current, resetting), [])
  return madeIn(api, field, options)
}

const PinInputContext = /* @__PURE__ */ createContext<UsePinInputReturn | null>(null)

function usePinInputContext(part: string): UsePinInputReturn {
  const context = useContext(PinInputContext)
  if (!context) throw missingRoot(part, 'PinInputRoot')
  return context
}

const rootKeys: Record<keyof UsePinInputOptions, true> = {
  ...pinInputOptionKeys,
  onValueChange: true,
}

export type PinInputRootProps = PartProps<'div', UsePinInputOptions & GivenApi<UsePinInputReturn>>

/** Holds the state. Renders a `<div>`, with the hidden input that sends the code. */
export const PinInputRoot: PartComponent<'div', UsePinInputOptions & GivenApi<UsePinInputReturn>> =
  /* @__PURE__ */ definePart<'div', UsePinInputOptions & GivenApi<UsePinInputReturn>>(
    'PinInputRoot',
    (props, ref) => {
      const { api: given, ...own } = props
      const [options, { children, ...rest }] = splitProps<UsePinInputOptions>(own, rootKeys)
      const api = useGiven('PinInputRoot', given, usePinInput, options)
      return (
        <PinInputContext.Provider value={api}>
          {renderPart(
            'div',
            rest,
            { ...api.getRootProps() },
            ref,
            <>
              {children as ReactNode}
              <input {...api.getHiddenInputProps()} />
            </>,
          )}
        </PinInputContext.Provider>
      )
    },
  )

export type PinInputLabelProps = PartProps<'label'>

/** The name of the code. Inside a `Field`, use the label of the field instead. */
export const PinInputLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'PinInputLabel',
  (props, ref) =>
    renderPart('label', props, { ...usePinInputContext('PinInputLabel').getLabelProps() }, ref),
)

export type PinInputControlProps = PartProps<'div'>

/** Around the boxes. */
export const PinInputControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'PinInputControl',
  (props, ref) =>
    renderPart(
      'div',
      props,
      // A name that the user gives counts more than the label's.
      keepUserName(props, { ...usePinInputContext('PinInputControl').getControlProps() }),
      ref,
    ),
)

export interface PinInputInputOptions {
  /** Which box, from 0. */
  index: number
}

export type PinInputInputProps = PartProps<'input', PinInputInputOptions>

/** One box. The arrow keys move between boxes, Backspace goes back, a paste fills them all. */
export const PinInputInput: PartComponent<'input', PinInputInputOptions> =
  /* @__PURE__ */ definePart<'input', PinInputInputOptions>(
    'PinInputInput',
    ({ index, ...props }, ref) =>
      renderPart(
        'input',
        props,
        { ...usePinInputContext('PinInputInput').getInputProps(index as number) },
        ref,
      ),
  )

export interface PinInputProps extends PinInputRootProps {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
}

/**
 * A whole pin input in one element.
 *
 * @example
 * ```tsx
 * <PinInput label="Code" count={6} otp name="code" value={code} onValueChange={setCode} />
 * ```
 */
export const PinInput: PartComponent<
  'div',
  UsePinInputOptions &
    GivenApi<UsePinInputReturn> & {
      /** Leave it out inside a `Field`, which has its own. */
      label?: ReactNode
    }
> = /* @__PURE__ */ definePart<
  'div',
  UsePinInputOptions & GivenApi<UsePinInputReturn> & { label?: ReactNode }
>('PinInput', ({ label, ...props }, ref) => {
  // With an `api`, its hook has the count.
  const given = optionsOf<UsePinInputOptions>(props.api as UsePinInputReturn | undefined)
  const count = pinCount(given?.count ?? (props.count as number | undefined))
  // ARIA names the group of boxes, not the element around it.
  const [focus, rest] = splitFocusAttrs(props)
  const aria = Object.entries(focus).filter(([key]) => key.startsWith('aria-'))
  const others = Object.entries(focus).filter(([key]) => !key.startsWith('aria-'))
  return (
    <PinInputRoot
      {...(rest as PinInputRootProps)}
      {...Object.fromEntries(others)}
      ref={ref as never}
    >
      {isShown(label as ReactNode) && <PinInputLabel>{label as ReactNode}</PinInputLabel>}
      <PinInputControl {...Object.fromEntries(aria)}>
        {Array.from({ length: count }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the boxes are their places.
          <PinInputInput key={index} index={index} />
        ))}
      </PinInputControl>
    </PinInputRoot>
  )
})
