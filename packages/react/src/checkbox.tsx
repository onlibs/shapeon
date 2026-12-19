/**
 * A box to tick, with the behaviour of a native checkbox.
 *
 * @packageDocumentation
 */

import {
  type CheckboxApi,
  type CheckboxOptions,
  checkboxMachine,
  checkboxMachineProps,
  checkboxOptionKeys,
  connectCheckbox,
  inField,
  inGroup,
  missingRoot,
  splitFocusAttrs,
  splitProps,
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
import { CheckboxGroupContext } from './internal/checkbox-group-context'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { hiddenInput, isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { CheckboxApi, CheckboxOptions }

export interface UseCheckboxOptions extends CheckboxOptions {
  /** Called with `true` or `false` on every change. */
  onCheckedChange?: ((checked: boolean) => void) | undefined
}

/** State and attributes of a checkbox, for your own markup. */
export type UseCheckboxReturn = CheckboxApi<HTMLAttributes<HTMLElement>>

/** The checkbox without components: spread the attributes on your own elements. */
export function useCheckbox(options: UseCheckboxOptions = {}): UseCheckboxReturn {
  const group = useContext(CheckboxGroupContext)?.state
  const { onCheckedChange, ...rest } = inGroup(options, group)
  rest.checked = useControlled(rest.checked, false)
  const fieldContext = useContext(FieldContext)
  // In a group the field labels the group, not each box.
  const field = group ? undefined : fieldContext?.api.control
  const service = useMachine(
    checkboxMachine,
    checkboxMachineProps(
      useId(),
      inField(rest, field),
      (checked) => onCheckedChange?.(checked),
      field,
    ),
  )
  return madeIn(connectCheckbox(service, normalizeProps, field), fieldContext?.api.control, options)
}

const CheckboxContext = /* @__PURE__ */ createContext<UseCheckboxReturn | null>(null)

function useCheckboxContext(part: string): UseCheckboxReturn {
  const context = useContext(CheckboxContext)
  if (!context) throw missingRoot(part, 'CheckboxRoot')
  return context
}

const rootKeys: Record<keyof UseCheckboxOptions, true> = {
  ...checkboxOptionKeys,
  onCheckedChange: true,
}

export interface CheckboxRootOptions extends UseCheckboxOptions, GivenApi<UseCheckboxReturn> {
  /** The hidden input inside takes the focus; this is called when it does. */
  onFocus?: FocusEventHandler<HTMLInputElement> | undefined
  /** Called when the hidden input inside loses the focus. */
  onBlur?: FocusEventHandler<HTMLInputElement> | undefined
}

export type CheckboxRootProps = PartProps<'label', CheckboxRootOptions>

/**
 * Holds the state. Renders a `<label>`, so a click anywhere in it counts.
 * ARIA attributes, `tabIndex`, `autoFocus` and focus handlers go to the native input.
 */
export const CheckboxRoot: PartComponent<'label', CheckboxRootOptions> = /* @__PURE__ */ definePart<
  'label',
  CheckboxRootOptions
>('CheckboxRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, attrs] = splitProps<UseCheckboxOptions>(own, rootKeys)
  const [focus, { children, ...rest }] = splitFocusAttrs(attrs)
  const checkbox = useGiven('CheckboxRoot', given, useCheckbox, options)
  return (
    <CheckboxContext.Provider value={checkbox}>
      {renderPart(
        'label',
        rest,
        { ...checkbox.getRootProps() },
        ref,
        <>
          {children as ReactNode}
          {hiddenInput(focus, checkbox.getInputProps())}
        </>,
      )}
    </CheckboxContext.Provider>
  )
})

export type CheckboxControlProps = PartProps<'span'>

/** The box. Draw it with `data-state`: `checked`, `unchecked` or `indeterminate`. */
export const CheckboxControl: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'CheckboxControl',
  (props, ref) =>
    renderPart('span', props, { ...useCheckboxContext('CheckboxControl').getControlProps() }, ref),
)

export type CheckboxIndicatorProps = PartProps<'span'>

/** The mark in the box. Hidden while the checkbox is off. */
export const CheckboxIndicator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'CheckboxIndicator',
  (props, ref) =>
    renderPart(
      'span',
      props,
      { ...useCheckboxContext('CheckboxIndicator').getIndicatorProps() },
      ref,
    ),
)

export type CheckboxLabelProps = PartProps<'span'>

/** The text next to the control. Without it, give the root an `aria-label`. */
export const CheckboxLabel: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'CheckboxLabel',
  (props, ref) =>
    renderPart('span', props, { ...useCheckboxContext('CheckboxLabel').getLabelProps() }, ref),
)

export interface CheckboxSimpleOptions extends CheckboxRootOptions {
  /** The mark in the box, for example an icon. Without it, draw one with CSS. */
  indicator?: ReactNode
}

export type CheckboxProps = PartProps<'label', CheckboxSimpleOptions>

/**
 * A whole checkbox in one element; `children` is its label.
 *
 * @example
 * ```tsx
 * <Checkbox name="terms" required>I agree</Checkbox>
 * <Checkbox checked={all} indeterminate={some} onCheckedChange={selectAll} aria-label="Select all" />
 * ```
 */
export const Checkbox: PartComponent<'label', CheckboxSimpleOptions> = /* @__PURE__ */ definePart<
  'label',
  CheckboxSimpleOptions
>('Checkbox', ({ indicator, children, ...props }, ref) => (
  <CheckboxRoot {...(props as CheckboxRootProps)} ref={ref as never}>
    <CheckboxControl>
      <CheckboxIndicator>{indicator as ReactNode}</CheckboxIndicator>
    </CheckboxControl>
    {isShown(children) && <CheckboxLabel>{children}</CheckboxLabel>}
  </CheckboxRoot>
))
