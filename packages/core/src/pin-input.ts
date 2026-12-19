import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/pin-input'
import {
  type Attrs,
  type Defined,
  deprecated,
  joinIds,
  keysOf,
  type Normalize,
  partsOf,
  plain,
} from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'

export interface PinInputOptions extends ControlOptions {
  /** The code; `null` is empty. Set it together with the change handler to control it. */
  value?: string | null | undefined
  /** The code at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: string | null | undefined
  /** How many boxes. Default 4. */
  count?: number | undefined
  /** What a box takes. Default `numeric`. */
  type?: 'numeric' | 'alphabetic' | 'alphanumeric' | undefined
  /** A code from an SMS: the browser and the phone offer it (`autocomplete="one-time-code"`). */
  otp?: boolean | undefined
  /** Hides the characters, as a password input does. */
  mask?: boolean | undefined
  /** Shown in an empty box. Default none. */
  placeholder?: string | undefined
  /** Sends the form once the boxes are filled by typing or a paste; not after a reset. */
  autoSubmit?: boolean | undefined
  /** The name of a box for screen readers. Default `1 of 4`. */
  inputLabel?: ((index: number, count: number) => string) | undefined
}

export const pinInputOptionKeys: Record<keyof PinInputOptions, true> =
  /* @__PURE__ */ keysOf<PinInputOptions>(() => ({
    ...controlOptionKeys,
    value: true,
    defaultValue: true,
    count: true,
    type: true,
    otp: true,
    mask: true,
    placeholder: true,
    autoSubmit: true,
    inputLabel: true,
  }))

export const pinInputMachine: Machine = machine

/** How many boxes: a whole number from 1. A Vue attribute gives it as a text. */
export function pinCount(count: unknown): number {
  const number = typeof count === 'string' && count.trim() ? Number(count) : count
  return typeof number === 'number' && Number.isInteger(number) && number > 0 ? number : 4
}

/**
 * The boxes for a code. Boxes that the input already had stay while they make the same code, so a
 * box emptied in the middle (`1_3`) does not pull the next one in when the app gives the code
 * back, also after a change that the app refused.
 */
export function pinCells(
  value: unknown,
  kept: ReadonlyArray<string[] | undefined>,
  count: number,
): string[] {
  const code = typeof value === 'string' || typeof value === 'number' ? String(value) : ''
  const same = kept.find((cells) => cells?.length === count && cells.join('') === code)
  if (same) return same
  const chars = Array.from(code).slice(0, count)
  return [...chars, ...Array<string>(count - chars.length).fill('')]
}

const kinds = { numeric: /^[0-9]$/, alphabetic: /^[A-Za-z]$/, alphanumeric: /^[A-Za-z0-9]$/ }

/** What a box may hold. Autofill and a long text skip the engine's own check. */
function clean(cells: string[], type: PinInputOptions['type']): string[] {
  const kind = kinds[type ?? 'numeric'] ?? kinds.numeric
  return cells.map((cell) => (kind.test(cell) ? cell : ''))
}

/** Options for the engine. The names of the engine stay in this file. */
export function pinInputMachineProps(
  id: string,
  options: PinInputOptions,
  cells: string[],
  onCellsChange: (cells: string[]) => void,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const {
    id: ownId,
    value: _value,
    defaultValue: _defaultValue,
    count,
    inputLabel,
    placeholder,
    // Sent here, only after typing: the engine sends also after a reset.
    autoSubmit: _autoSubmit,
    ...rest
  } = options
  const boxes = pinCount(count)
  return {
    ...rest,
    id,
    // A label points at the hidden input, which passes focus to the box to type into.
    ids: { hiddenInput: field?.controlId ?? ownId, label: field?.labelId },
    count: boxes,
    value: cells,
    placeholder: placeholder ?? '',
    // A code copied from an SMS often has a space, a line break or a dash.
    sanitizeValue: (text) => text.replace(/[\s-]/g, ''),
    translations: {
      inputLabel: (index, length) => inputLabel?.(index, length) ?? `${index + 1} of ${length}`,
    },
    onValueChange: (details) => onCellsChange(clean(details.value, options.type)),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface PinInputApi<Props = Attrs> {
  /** The code, without the empty boxes. */
  value: string
  /** Whether every box is filled. */
  complete: boolean
  /** The index of each box, to render one input for each. */
  items: number[]
  /** Puts a code into the boxes: the change handler is called. */
  setValue(value: string): void
  /** Empties every box: the change handler is called with `''`. */
  clear(): void
  /**
   * Old name of `clear`. Goes in 0.3.
   * @deprecated Use `clear`.
   */
  clearValue(): void
  /** Moves the focus to the first box. */
  focus(): void
  getRootProps(): Props
  getLabelProps(): Props
  /** Around the boxes: a group named by the label. */
  getControlProps(): Props
  getInputProps(index: number): Props
  /** Sends the code with a form, and stops the form while it is not whole. Render it in the root. */
  getHiddenInputProps(): Props
}

export function connectPinInput<Props = Attrs>(
  service: Service,
  normalize: Normalize,
  field: FieldControl | undefined,
): PinInputApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('pin-input', normalize)
  const count = service.prop('count') ?? 4
  return {
    value: api.valueAsString,
    complete: api.complete,
    items: api.items,
    setValue: (value) => api.setValue(pinCells(value, [], count)),
    clear: api.clearValue,
    clearValue: deprecated('clearValue', 'clear', api.clearValue),
    focus: api.focus,
    getRootProps: () => part('root', api.getRootProps()),
    getLabelProps: () => {
      // The engine sends a click to the first box. As a plain label it goes to the hidden input,
      // which passes focus to the box to type into, as the label of a field does.
      const { onClick: _, ...label } = api.getLabelProps() as Attrs
      return part('label', label)
    },
    getControlProps: () => part('control', api.getControlProps()),
    getInputProps: (index) =>
      part('input', api.getInputProps({ index }), {
        'aria-describedby': joinIds(field?.describedBy),
      }),
    getHiddenInputProps: () => normalize.input(api.getHiddenInputProps()) as Props,
  }
}

const hiddenOf = (service: Service) =>
  service.scope.getById<HTMLInputElement>(
    service.prop('ids')?.hiddenInput ?? `pin-input:${service.prop('id')}:hidden`,
  )

/** The engine reads the number of boxes once: a new one is passed on here. */
export function syncPinCount(service: Service, count: number): void {
  if (service.context.get('count') !== count) service.context.set('count', count)
}

/**
 * Sends the form once a code typed or pasted into the boxes is whole: after the framework has
 * written it into the hidden input, and while focus is still in a box, so a reset or a code that
 * the app sets sends nothing.
 */
export function submitWhenTyped(service: Service): void {
  setTimeout(() => {
    const root = service.scope.getById(`pin-input:${service.prop('id')}`)
    const form = hiddenOf(service)?.form
    if (!form || !root?.contains(root.ownerDocument.activeElement)) return
    if (connect(service, plain).complete) form.requestSubmit()
  })
}

/** Writes the boxes and the hidden input; the engine writes them only when its value changes. */
function writeCells(service: Service, cells: string[]): void {
  const root = service.scope.getById(`pin-input:${service.prop('id')}`)
  const boxes = root?.querySelectorAll<HTMLInputElement>('[data-part="input"]') ?? []
  boxes.forEach((box, index) => {
    box.value = cells[index] ?? ''
  })
  const hidden = hiddenOf(service)
  if (hidden) hidden.value = cells.join('')
}

/** After a change that the app refused: the boxes show the code that the app kept. */
export function restorePinCells(service: Service): void {
  writeCells(service, service.prop('value') ?? [])
}

/**
 * After a form reset: the first code back. The engine does not follow resets, and in Vue the
 * browser empties a box that it fills by its value.
 */
export function resetPinInput(service: Service, value: unknown): void {
  const cells = pinCells(value, [], service.prop('count') ?? 4)
  writeCells(service, cells)
  connect(service, plain).setValue(cells)
}
