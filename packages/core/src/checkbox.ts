import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/checkbox'
import { type Attrs, type Defined, keysOf, type Normalize, partsOf, plain } from './attrs'
import type { FieldControl } from './field'
import { toKey } from './items'
import { around, disabledBy, type ToggleOptions, toggleInput, toggleOptionKeys } from './toggle'

export interface CheckboxOptions extends ToggleOptions {
  /**
   * Neither on nor off, for "some of them are selected". A click turns the checkbox on.
   * With `checked` it stays until you turn it off; without, it is only the first state.
   */
  indeterminate?: boolean | undefined
}

export const checkboxOptionKeys: Record<keyof CheckboxOptions, true> =
  /* @__PURE__ */ keysOf<CheckboxOptions>(() => ({
    ...toggleOptionKeys,
    indeterminate: true,
  }))

export const checkboxMachine: Machine = machine

/** Options for the engine. The names of the engine stay in this file. */
export function checkboxMachineProps(
  id: string,
  options: CheckboxOptions,
  onCheckedChange: (checked: boolean) => void,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const { id: ownId, checked, defaultChecked, indeterminate, value, ...rest } = options
  return {
    ...rest,
    id,
    ids: { hiddenInput: field?.controlId ?? ownId },
    checked: checked !== undefined && indeterminate ? 'indeterminate' : checked,
    defaultChecked: indeterminate ? 'indeterminate' : defaultChecked,
    value: toKey(value),
    onCheckedChange: (details) => onCheckedChange(details.checked === true),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface CheckboxApi<Props = Attrs> {
  /** Whether the box is checked. */
  checked: boolean
  /** Drawn as partly checked (`data-state="indeterminate"`); `checked` keeps its own value. */
  indeterminate: boolean
  /** Checks or unchecks the box, as a click would: the change handler is called. */
  setChecked(checked: boolean): void
  /** Moves the focus to the hidden input, which is what takes it. */
  focus(): void
  /** The `<label>` around everything. */
  getRootProps(): Props
  /** The box that is drawn. */
  getControlProps(): Props
  /** The mark in the box, hidden while the checkbox is off. */
  getIndicatorProps(): Props
  getLabelProps(): Props
  /** The native checkbox, hidden from the eye only. Render it inside the root. */
  getInputProps(): Props
}

export function connectCheckbox<Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
): CheckboxApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('checkbox', normalize)
  const disabled = disabledBy(service.computed('disabled'))
  const options = { invalid: service.prop('invalid'), readOnly: service.prop('readOnly') }
  return {
    checked: api.checked,
    indeterminate: api.indeterminate,
    setChecked: api.setChecked,
    focus: () => {
      const input = api.getHiddenInputProps() as { id?: string }
      if (input.id) service.scope.getById<HTMLInputElement>(input.id)?.focus()
    },
    getRootProps: () => part('root', api.getRootProps(), { ...disabled, ...around }),
    getControlProps: () => part('control', api.getControlProps(), disabled),
    getIndicatorProps: () => part('indicator', api.getIndicatorProps(), disabled),
    getLabelProps: () => part('label', api.getLabelProps(), disabled),
    getInputProps: () =>
      part(
        'input',
        toggleInput(api.getHiddenInputProps() as Attrs, options, field, () =>
          service.context.get('checked'),
        ),
      ),
  }
}
