/**
 * Turns one thing on or off, at once.
 *
 * @packageDocumentation
 */

import {
  connectSwitch,
  inField,
  missingRoot,
  type SwitchApi,
  type SwitchOptions,
  splitFocusAttrs,
  splitProps,
  switchMachine,
  switchMachineProps,
  switchOptionKeys,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  createContext,
  type FocusEventHandler,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { hiddenInput, isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { SwitchApi, SwitchOptions }

export interface UseSwitchOptions extends SwitchOptions {
  /** Called with `true` or `false` on every change. */
  onCheckedChange?: ((checked: boolean) => void) | undefined
}

/** State and attributes of a switch, for your own markup. */
export type UseSwitchReturn = SwitchApi<HTMLAttributes<HTMLElement>>

/** The switch without components: spread the attributes on your own elements. */
export function useSwitch(options: UseSwitchOptions = {}): UseSwitchReturn {
  const { onCheckedChange, ...rest } = options
  rest.checked = useControlled(rest.checked, false)
  const field = useContext(FieldContext)?.api.control
  const service = useMachine(
    switchMachine,
    switchMachineProps(
      useId(),
      inField(rest, field),
      (checked) => onCheckedChange?.(checked),
      field,
    ),
  )
  return madeIn(connectSwitch(service, normalizeProps, field), field, options)
}

const SwitchContext = /* @__PURE__ */ createContext<UseSwitchReturn | null>(null)

function useSwitchContext(part: string): UseSwitchReturn {
  const context = useContext(SwitchContext)
  if (!context) throw missingRoot(part, 'SwitchRoot')
  return context
}

const rootKeys: Record<keyof UseSwitchOptions, true> = {
  ...switchOptionKeys,
  onCheckedChange: true,
}

export interface SwitchRootOptions extends UseSwitchOptions, GivenApi<UseSwitchReturn> {
  /** The hidden input inside takes the focus; this is called when it does. */
  onFocus?: FocusEventHandler<HTMLInputElement> | undefined
  /** Called when the hidden input inside loses the focus. */
  onBlur?: FocusEventHandler<HTMLInputElement> | undefined
}

export type SwitchRootProps = PartProps<'label', SwitchRootOptions>

/**
 * Holds the state. Renders a `<label>`, so a click anywhere in it counts.
 * ARIA attributes, `tabIndex`, `autoFocus` and focus handlers go to the native input.
 */
export const SwitchRoot: PartComponent<'label', SwitchRootOptions> = /* @__PURE__ */ definePart<
  'label',
  SwitchRootOptions
>('SwitchRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, attrs] = splitProps<UseSwitchOptions>(own, rootKeys)
  const [focus, { children, ...rest }] = splitFocusAttrs(attrs)
  const api = useGiven('SwitchRoot', given, useSwitch, options)
  return (
    <SwitchContext.Provider value={api}>
      {renderPart(
        'label',
        rest,
        { ...api.getRootProps() },
        ref,
        <>
          {children as ReactNode}
          {hiddenInput(focus, api.getInputProps())}
        </>,
      )}
    </SwitchContext.Provider>
  )
})

export type SwitchControlProps = PartProps<'span'>

/** The track. Draw it with `data-state`: `checked` or `unchecked`. */
export const SwitchControl: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'SwitchControl',
  (props, ref) =>
    renderPart('span', props, { ...useSwitchContext('SwitchControl').getControlProps() }, ref),
)

export type SwitchThumbProps = PartProps<'span'>

/** The part that moves. */
export const SwitchThumb: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'SwitchThumb',
  (props, ref) =>
    renderPart('span', props, { ...useSwitchContext('SwitchThumb').getThumbProps() }, ref),
)

export type SwitchLabelProps = PartProps<'span'>

/** The text next to the control. Without it, give the root an `aria-label`. */
export const SwitchLabel: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'SwitchLabel',
  (props, ref) =>
    renderPart('span', props, { ...useSwitchContext('SwitchLabel').getLabelProps() }, ref),
)

export type SwitchProps = PartProps<'label', SwitchRootOptions>

/**
 * A whole switch in one element; `children` is its label.
 *
 * @example
 * ```tsx
 * <Switch checked={on} onCheckedChange={setOn}>Notifications</Switch>
 * ```
 */
export const Switch: PartComponent<'label', SwitchRootOptions> = /* @__PURE__ */ definePart<
  'label',
  SwitchRootOptions
>('Switch', ({ children, ...props }, ref) => (
  <SwitchRoot {...(props as SwitchRootProps)} ref={ref as never}>
    <SwitchControl>
      <SwitchThumb />
    </SwitchControl>
    {isShown(children) && <SwitchLabel>{children}</SwitchLabel>}
  </SwitchRoot>
))
