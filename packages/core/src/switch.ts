import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/switch'
import { type Attrs, type Defined, type Normalize, partsOf, plain } from './attrs'
import type { FieldControl } from './field'
import { toKey } from './items'
import { around, disabledBy, type ToggleOptions, toggleInput, toggleOptionKeys } from './toggle'

export interface SwitchOptions extends ToggleOptions {}

export const switchOptionKeys: Record<keyof SwitchOptions, true> = toggleOptionKeys

export const switchMachine: Machine = machine

/** Options for the engine. The names of the engine stay in this file. */
export function switchMachineProps(
  id: string,
  options: SwitchOptions,
  onCheckedChange: (checked: boolean) => void,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const { id: ownId, value, ...rest } = options
  return {
    ...rest,
    id,
    ids: { hiddenInput: field?.controlId ?? ownId },
    value: toKey(value),
    onCheckedChange: (details) => onCheckedChange(details.checked),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface SwitchApi<Props = Attrs> {
  /** Whether the switch is on. */
  checked: boolean
  /** Turns the switch on or off, as a click would: the change handler is called. */
  setChecked(checked: boolean): void
  /** Moves the focus to the hidden input, which is what takes it. */
  focus(): void
  /** The `<label>` around everything. */
  getRootProps(): Props
  /** The track that is drawn. */
  getControlProps(): Props
  /** The part that moves. */
  getThumbProps(): Props
  getLabelProps(): Props
  /** The native checkbox, hidden from the eye only. Render it inside the root. */
  getInputProps(): Props
}

export function connectSwitch<Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
): SwitchApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('switch', normalize)
  const disabled = disabledBy(service.computed('isDisabled'))
  const options = { invalid: service.prop('invalid'), readOnly: service.prop('readOnly') }
  return {
    checked: api.checked,
    setChecked: api.setChecked,
    focus: () => {
      const input = api.getHiddenInputProps() as { id?: string }
      if (input.id) service.scope.getById<HTMLInputElement>(input.id)?.focus()
    },
    getRootProps: () => part('root', api.getRootProps(), { ...disabled, ...around }),
    getControlProps: () => part('control', api.getControlProps(), disabled),
    getThumbProps: () => part('thumb', api.getThumbProps(), disabled),
    getLabelProps: () => part('label', api.getLabelProps(), disabled),
    getInputProps: () =>
      part(
        'input',
        toggleInput(api.getHiddenInputProps() as Attrs, options, field, () =>
          service.context.get('checked'),
        ),
        // Screen readers then say "on" and "off".
        { role: 'switch' },
      ),
  }
}
