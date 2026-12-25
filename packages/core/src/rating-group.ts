import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/rating-group'
import {
  type Attrs,
  type Defined,
  flag,
  joinIds,
  keysOf,
  type Normalize,
  partsOf,
  plain,
} from './attrs'
import { type ControlOptions, controlOptionKeys, idOf, inField } from './control'
import type { FieldControl } from './field'
import { type NumberWords, numberShape } from './numbers'
import { around, overLabel } from './toggle'

export interface RatingGroupOptions extends ControlOptions {
  /**
   * The rating: from 1 to `count`, in halves with `allowHalf`; `null` for none. Set it together
   * with the change handler to control it.
   */
  value?: number | null | undefined
  /** The rating at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: number | null | undefined
  /** How many stars. Default 5, at most 100. */
  count?: number | undefined
  /** Halves can be chosen: with the pointer on the first half of a star, and with the arrow keys. */
  allowHalf?: boolean | undefined
}

export const ratingGroupOptionKeys: Record<keyof RatingGroupOptions, true> =
  /* @__PURE__ */ keysOf<RatingGroupOptions>(() => ({
    ...controlOptionKeys,
    value: true,
    defaultValue: true,
    count: true,
    allowHalf: true,
  }))

export const ratingGroupMachine: Machine = machine

/** More stars than this are a mistake, and a page that would draw a million of them. */
const maxCount = 100

/** The number of stars, whatever the app gives: a whole number from 1 to 100, or 5. */
export function ratingCount(count: unknown): number {
  return typeof count === 'number' && Number.isFinite(count) && count >= 1
    ? Math.min(maxCount, Math.floor(count))
    : 5
}

/**
 * The engine's number for a rating from the app: on a whole star, or a half with `allowHalf`, and
 * no more than `count`. None, and anything that is not a number, is -1, as the engine has it.
 */
function engineValue(value: unknown, count: number, half: boolean): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return -1
  const snapped = half ? Math.round(value * 2) / 2 : Math.round(value)
  return snapped > 0 ? Math.min(count, snapped) : -1
}

/** The engine's number as the app sees it: `null` for none. The arrow keys go down to 0. */
/** Inputs the browser is about to focus to ask for a rating: they keep the focus for its bubble. */
const asking = new WeakSet<EventTarget>()

const appValue = (value: number, count: number): number | null =>
  value > 0 ? Math.min(count, value) : null

/** The words the rating needs from the texts. */
export interface RatingGroupWords {
  /** The language the numbers are written in, as for `Intl`. */
  locale: string
  /** The name of a star for screen readers; `text` is the number in the language: "3,5 stars". */
  item: (value: number, text: string) => string
  number: NumberWords | undefined
}

function ratingFormat(words: RatingGroupWords): (value: number) => string {
  let shape: ReturnType<typeof numberShape>
  try {
    shape = numberShape(words.locale, undefined, words.number)
  } catch {
    // A language that `Intl` does not know, from a server: plain numbers, not a page that breaks.
    shape = numberShape('en-US', undefined, undefined)
  }
  return (value) => shape.format(value)
}

/** Options for the engine. The names of the engine stay in this file. */
export function ratingGroupMachineProps(
  id: string,
  given: RatingGroupOptions,
  words: RatingGroupWords,
  onValueChange: (value: number | null) => void,
  field: FieldControl | undefined,
): Defined<EngineProps> {
  const options = inField(given, field)
  const {
    id: ownId,
    value,
    defaultValue,
    count: _count,
    allowHalf,
    // The input that the form sends is drawn here, not by the engine: see `getInputProps`.
    name: _name,
    form: _form,
    required: _required,
    invalid: _invalid,
    ...rest
  } = options
  const count = ratingCount(options.count)
  const half = Boolean(allowHalf)
  const format = ratingFormat(words)
  const inputId = field?.controlId ?? ownId
  return {
    ...rest,
    id,
    ids: {
      label: field?.labelId,
      ...(inputId !== undefined && { hiddenInput: inputId }),
      item: (index) => idOf(id, 'item', index),
    },
    count,
    allowHalf: half,
    value: value === undefined ? undefined : engineValue(value, count, half),
    defaultValue: engineValue(defaultValue, count, half),
    translations: { ratingValueText: (index) => words.item(index, format(index)) },
    onValueChange: (details) => onValueChange(appValue(details.value, count)),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

/**
 * Fewer stars than the rating, when `count` changes: the rating comes down to the last star.
 * Above every star none of them could take the focus. Call it when `count` changes.
 */
export function keepInCount(service: Service, count: unknown): void {
  const stars = ratingCount(count)
  // Not the engine's own way: that takes the star under the pointer, while there is one.
  if (service.context.get('value') > stars) service.context.set('value', stars)
}

/**
 * After a render: while the focus is on a star, it goes to the star of the rating. The engine
 * moves it a frame after a key and reads the rating then, but React can draw an app's new rating
 * in a later task than that frame (Firefox often runs the frame first), and the focus would stay on
 * the star before. Call it when the rating changes.
 */
export function focusRatingStar(service: Service): void {
  const api = connect(service, plain)
  const control = service.scope.getById(String((api.getControlProps() as Attrs).id))
  const active = service.scope.getActiveElement()
  if (!control || !active || !control.contains(active) || active.getAttribute('role') !== 'radio')
    return
  const now = appValue(api.value, api.count)
  const star = api.getItemProps({ index: Math.ceil(now ?? 1) }) as Attrs
  if (active.id !== star.id) (service.scope.getById(String(star.id)) as HTMLElement | null)?.focus()
}

/** What a star shows. */
export interface RatingGroupItemState {
  /** Filled: at or below the rating, or the rating under the pointer. */
  highlighted: boolean
  /** Filled by half: the rating ends in the middle of this star. */
  half: boolean
  /** The star of the rating; the one that takes the focus. */
  checked: boolean
}

export interface RatingGroupApi<Props = Attrs> {
  /** The rating, `null` for none. */
  value: number | null
  /** The rating under the pointer, `null` while it is not over the stars: what a click would choose. */
  hoveredValue: number | null
  /** How many stars there are. */
  count: number
  /** The stars, from 1 to `count`: draw one item for each. */
  items: number[]
  /** Sets the rating, `null` for none: the change handler is called. */
  setValue(value: number | null): void
  /** Moves the focus to the star of the rating, or to the first one. */
  focus(): void
  /** Writes a rating in the language of the texts: "3,5". */
  formatValue(value: number): string
  /** What a star shows: filled, filled by half, the star of the rating. */
  getItemState(index: number): RatingGroupItemState
  getRootProps(): Props
  /** A `<label>` of its own, outside a `Field`: a click on it moves the focus to the stars. */
  getLabelProps(): Props
  /** Around the stars: the group that screen readers name. */
  getControlProps(): Props
  /** One star, from 1. */
  getItemProps(index: number): Props
  /** The input that the form sends. Render it inside the control. */
  getInputProps(): Props
}

export function connectRatingGroup<Props = Attrs>(
  service: Service,
  given: RatingGroupOptions,
  words: RatingGroupWords,
  normalize: Normalize,
  field: FieldControl | undefined,
): RatingGroupApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('rating-group', normalize)
  const options = inField(given, field)
  const count = api.count
  const half = Boolean(options.allowHalf)
  const value = appValue(api.value, count)
  const disabled = service.computed('isDisabled')
  const states = {
    'data-disabled': flag(disabled),
    'data-readonly': flag(options.readOnly),
    'data-invalid': flag(options.invalid),
  }
  // The rating now, not when these attributes were made: a key can change it before a frame.
  const focus = () => {
    const now = appValue(service.context.get('value'), count)
    const star = api.getItemProps({ index: Math.ceil(now ?? 1) }) as Attrs
    ;(service.scope.getById(String(star.id)) as HTMLElement | null)?.focus()
  }
  return {
    value,
    hoveredValue: api.hovering ? api.hoveredValue : null,
    count,
    items: api.items,
    setValue: (next) => {
      const number = engineValue(next, count, half)
      if (number === -1) api.clearValue()
      // The engine's own way takes the star under the pointer instead, while there is one.
      else service.context.set('value', number)
    },
    focus,
    formatValue: ratingFormat(words),
    getItemState: (index) => api.getItemState({ index }),
    getRootProps: () => part('root', api.getRootProps(), states),
    getLabelProps: () => part('label', api.getLabelProps(), states),
    getControlProps: () =>
      part('control', api.getControlProps(), {
        ...states,
        ...around,
        'aria-describedby': joinIds(field?.describedBy),
        'aria-invalid': options.invalid ? 'true' : undefined,
        'aria-required': options.required ? 'true' : undefined,
      }),
    getItemProps: (index) => {
      const attrs = api.getItemProps({ index }) as Attrs
      const onKeyDown = attrs.onKeyDown as (event: KeyboardEvent) => void
      return part('item', attrs, {
        // The engine stops the pointer from focusing a star and focuses it itself after the
        // click; a browser takes that focus for one of the keys and rings the star. A star the
        // pointer focuses shows no ring.
        onPointerDown: undefined,
        onKeyDown: (event: KeyboardEvent) => {
          const handled = event.defaultPrevented
          // While the pointer rests on the stars, as after a click, the engine takes no keys: the
          // keys end what the pointer shows and work as without it.
          if (!handled && service.state.matches('hover'))
            service.send({ type: 'GROUP_POINTER_LEAVE' })
          onKeyDown(event)
          if (handled || !event.defaultPrevented) return
          // The arrow keys can go below the first star, where the engine has no star to move the
          // focus to: it would stay on one that Tab does not reach. The first star takes it, after
          // the engine's own move.
          requestAnimationFrame(() => {
            if (service.context.get('value') <= 0) focus()
          })
        },
      })
    },
    getInputProps: () => {
      const { id } = api.getHiddenInputProps() as Attrs
      return part(
        'input',
        {},
        {
          ...overLabel,
          // A radio: the browser asks for one with its own words when the rating is `required`,
          // and a form sends nothing while there is none. The engine's hidden text input would send
          // -1, and its bubble could not show.
          type: 'radio',
          id,
          name: options.name || undefined,
          form: options.form,
          // What the engine writes into it on each change, so the two always agree.
          value: String(api.value),
          checked: value !== null,
          // A read-only control is not checked by the browser.
          required: (options.required && !options.readOnly) || undefined,
          disabled: disabled || undefined,
          tabIndex: -1,
          // The stars are the radios that screen readers know; this one only sends and asks.
          'aria-hidden': 'true',
          onChange: () => {},
          // A `<label for>` clicks it and focuses it, in either order: the focus goes on to the
          // stars, the radio stays as it is.
          onClick: (event: Event) => {
            event.preventDefault()
            focus()
          },
          onFocus: (event: Event) => {
            if (!asking.has(event.currentTarget as EventTarget)) focus()
          },
          // To ask for a rating the browser focuses the input right after this, and shows its
          // bubble at it while it has the focus.
          onInvalid: (event: Event) => {
            const input = event.currentTarget as EventTarget
            asking.add(input)
            setTimeout(() => asking.delete(input))
          },
          // The keys belong to the stars.
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key === 'Tab') return
            event.preventDefault()
            focus()
          },
        },
      )
    },
  }
}
