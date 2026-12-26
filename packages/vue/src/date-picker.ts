/**
 * Choose a day, or a range of days, by typing it or from a calendar.
 *
 * @packageDocumentation
 */

import {
  type DatePickerOptions as CoreDatePickerOptions,
  type DateRangePickerOptions as CoreDateRangePickerOptions,
  connectDatePicker,
  type DatePickerApi,
  type DateRange,
  dateMoment,
  datePickerDays,
  datePickerMachine,
  datePickerMachineProps,
  datePickerTexts,
  type IsoDate,
  inField,
  missingRoot,
  restoreDateText,
  splitFocusAttrs,
  toCalendarDate,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
import {
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import {
  type PopupContentOptions,
  type PortalTarget,
  popupContentProps,
  usePopup,
} from './internal/popup'
import { useTexts } from './internal/texts'

export type { DatePickerApi, DateRange, IsoDate, PortalTarget }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface DatePickerOptions extends Omit<CoreDatePickerOptions, 'readOnly'> {
  /** The value is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface DateRangePickerOptions extends Omit<CoreDateRangePickerOptions, 'readOnly'> {
  /** The value is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseDatePickerOptions extends DatePickerOptions {
  /** Called with the chosen day as `2026-12-18`, or `null` when the input is emptied. */
  onValueChange?: ((value: IsoDate | null) => void) | undefined
  /** Called when the calendar opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

export interface UseDateRangePickerOptions extends DateRangePickerOptions {
  /** Called with the chosen range once both of its days are there, or `null` when it is emptied. */
  onValueChange?: ((value: DateRange | null) => void) | undefined
  /** Called when the calendar opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

/** State and attributes of a date picker, for your own markup. */
export type UseDatePickerReturn = ComputedRef<DatePickerApi<HTMLAttributes, IsoDate>>

/** State and attributes of a date range picker, for your own markup. */
export type UseDateRangePickerReturn = ComputedRef<DatePickerApi<HTMLAttributes, DateRange>>

/** Either picker, for the parts, which work in both. */
type Picker = ComputedRef<DatePickerApi<HTMLAttributes>>

type Value = IsoDate | DateRange | null

const same = (a: Value, b: Value) =>
  a === b ||
  (a !== null &&
    b !== null &&
    typeof a === 'object' &&
    typeof b === 'object' &&
    a.start === b.start &&
    a.end === b.end)

/** The value of a list of days: a day, a range once both of its days are there, or `null`. */
const valueOfDays = (range: boolean, days: readonly IsoDate[]): Value | undefined => {
  if (days.length === 0) return null
  if (!range) return days[0] ?? null
  const [start, end] = days
  return start && end ? { start, end } : undefined
}

interface EngineOptions extends Omit<DatePickerOptions, 'value' | 'defaultValue' | 'name'> {
  value?: Value | undefined
  defaultValue?: Value | undefined
  name?: string | undefined
  startName?: string | undefined
  endName?: string | undefined
  startLabel?: string | undefined
  endLabel?: string | undefined
  maxDays?: number | undefined
  onValueChange?: ((value: never) => void) | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
}

function useEngine(range: boolean, options: MaybeRefOrGetter<EngineOptions>): Picker {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const open = useControlled(() => toValue(options).open, false)
  const controlled = useControlled(() => toValue(options).value, null)
  const own = shallowRef<Value>(toValue(options).defaultValue ?? null)
  const value = computed<Value>(() =>
    controlled.value === undefined ? own.value : (controlled.value as Value),
  )
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (given) => {
      if (first === undefined) first = given
    },
  )
  // Half a range while the second day is being chosen: the engine holds it, the app does not.
  const draft = shallowRef<IsoDate[] | null>(null)
  // A change that the app refused: the text of the inputs goes back after the render.
  const refused = shallowRef(0)
  const change = (next: Value) => {
    if (same(next, value.value)) return
    own.value = next
    ;(toValue(options).onValueChange as ((value: Value) => void) | undefined)?.(next)
    refused.value = dateMoment()
  }
  const texts = useTexts()
  const settings = () => {
    const {
      onValueChange: _change,
      onOpenChange: _open,
      readonly,
      value: _value,
      defaultValue: _default,
      ...rest
    } = toValue(options)
    return inField(
      { ...rest, locale: rest.locale ?? texts.value.locale, readOnly: readonly, open: open.value },
      control(),
    )
  }
  const service = useMachine(
    datePickerMachine,
    computed(() =>
      datePickerMachineProps(
        id,
        range,
        settings(),
        draft.value
          ? draft.value.map(toCalendarDate).filter((day) => day !== undefined)
          : datePickerDays(value.value),
        {
          onDaysChange: (days) => {
            const next = valueOfDays(range, days)
            if (next === undefined) {
              draft.value = days
              return
            }
            draft.value = null
            change(next)
          },
          onOpenChange: (isOpen) => {
            // Closed with half a range: the range stays as it was.
            if (!isOpen) draft.value = null
            toValue(options).onOpenChange?.(isOpen)
          },
        },
        control(),
        datePickerTexts(texts.value, settings().locale),
      ),
    ),
  )
  watch(
    refused,
    async (at) => {
      await nextTick()
      restoreDateText(service, at)
    },
    { flush: 'post' },
  )
  // A value from the app while half a range is chosen: the app's value wins.
  watch(
    () => JSON.stringify(value.value),
    () => {
      draft.value = null
    },
  )
  const api = computed(() => {
    const given = toValue(options)
    return connectDatePicker<HTMLAttributes>(
      service,
      normalizeProps,
      control(),
      {
        names: range ? [given.startName, given.endName] : [given.name],
        days: (datePickerDays(value.value) ?? []).map(String),
        labels: range ? [given.startLabel, given.endLabel] : undefined,
        format: given.format,
        maxDays: given.maxDays,
        isDateUnavailable: given.isDateUnavailable,
      },
      datePickerTexts(texts.value, settings().locale),
    )
  })
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = trackGroupReset(
      () => ({
        rootId: String(api.value.getRootProps().id),
        form: toValue(options).form,
        onReset: () => {
          draft.value = null
          const { defaultValue } = toValue(options)
          change(((defaultValue !== undefined ? defaultValue : first) as Value) ?? null)
          refused.value = dateMoment()
        },
      }),
      { current: false },
    )
  })
  onBeforeUnmount(() => stop?.())
  return madeIn(api, field, () => toValue(options))
}

/** The date picker without components: bind the attributes to your own elements with `v-bind`. */
export function useDatePicker(
  options: MaybeRefOrGetter<UseDatePickerOptions>,
): UseDatePickerReturn {
  return useEngine(false, options as MaybeRefOrGetter<EngineOptions>) as UseDatePickerReturn
}

/** The date range picker without components: bind the attributes with `v-bind`. */
export function useDateRangePicker(
  options: MaybeRefOrGetter<UseDateRangePickerOptions>,
): UseDateRangePickerReturn {
  return useEngine(true, options as MaybeRefOrGetter<EngineOptions>) as UseDateRangePickerReturn
}

const pickerKey: InjectionKey<Picker> = /* @__PURE__ */ Symbol('shapeon-date-picker')

function usePicker(part: string): Picker {
  const picker = inject(pickerKey, null)
  if (!picker) throw missingRoot(part, 'DatePickerRoot')
  return picker
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const commonProps = {
  api: anyProp,
  ...controlProps,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  min: anyProp,
  max: anyProp,
  isDateUnavailable: anyProp,
  locale: anyProp,
  startOfWeek: anyProp,
  closeOnSelect: optionalBoolean,
  format: anyProp,
  placeholder: anyProp,
  placement: anyProp,
  offset: anyProp,
  triggerLabel: anyProp,
  previousLabel: anyProp,
  prevLabel: anyProp,
  nextLabel: anyProp,
  clearLabel: anyProp,
}

const rangeProps = {
  startName: anyProp,
  endName: anyProp,
  startLabel: anyProp,
  endLabel: anyProp,
  maxDays: anyProp,
}

const rootEmits = ['update:modelValue', 'update:open']

export interface DatePickerRootOptions
  extends Omit<DatePickerOptions, 'value'>,
    GivenApi<UseDatePickerReturn> {
  /** The chosen day as `2026-12-18`, for `v-model`. `null` for none. */
  modelValue?: IsoDate | null | undefined
  /** Called with the chosen day, or `null` when the input is emptied. */
  'onUpdate:modelValue'?: ((value: IsoDate | null) => void) | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

export interface DateRangePickerRootOptions
  extends Omit<DateRangePickerOptions, 'value'>,
    GivenApi<UseDateRangePickerReturn> {
  /** The chosen range, for `v-model`. `null` for none. */
  modelValue?: DateRange | null | undefined
  /** Called with the chosen range once both days are there, or `null` when it is emptied. */
  'onUpdate:modelValue'?: ((value: DateRange | null) => void) | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

export type DatePickerRootProps = PartProps<'div', DatePickerRootOptions>
export type DateRangePickerRootProps = PartProps<'div', DateRangePickerRootOptions>

function defineRoot(name: string, range: boolean) {
  return define(
    name,
    range ? { ...commonProps, ...rangeProps } : commonProps,
    rootEmits,
    (props, { attrs, slots, emit }) => {
      const engine = (range ? useDateRangePicker : useDatePicker) as (
        options: MaybeRefOrGetter<EngineOptions>,
      ) => Picker
      const picker = useGiven(name, props, () =>
        engine(() => {
          const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
          return {
            ...(options as object),
            value: modelValue,
            onValueChange: (value: unknown) => emit('update:modelValue', value),
            onOpenChange: (open: boolean) => emit('update:open', open),
          } as never
        }),
      )
      provide(pickerKey, picker)
      return () =>
        renderPart('div', props.as, attrs, raw(picker.value.getRootProps()), () => [
          slots.default?.(),
          ...picker.value.hiddenInputs.map((input) =>
            h('input', { key: input.name, type: 'hidden', name: input.name, value: input.value }),
          ),
        ])
    },
  )
}

/** Holds the state of one day. Renders a `<div>` with the hidden input that sends it. */
export const DatePickerRoot: PartComponent<'div', DatePickerRootOptions> =
  /* @__PURE__ */ defineRoot('DatePickerRoot', false) as never

/** Holds the state of a range. The parts of DatePicker work inside it. */
export const DateRangePickerRoot: PartComponent<'div', DateRangePickerRootOptions> =
  /* @__PURE__ */ defineRoot('DateRangePickerRoot', true) as never

export type DatePickerLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const DatePickerLabel: PartComponent<'label'> = /* @__PURE__ */ define(
  'DatePickerLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const picker = usePicker('DatePickerLabel')
    return () =>
      renderPart('label', props.as, attrs, raw(picker.value.getLabelProps()), slots.default)
  },
)

export type DatePickerControlProps = PartProps<'div'>

/** Around the inputs and the buttons. The calendar lines up with it. */
export const DatePickerControl: PartComponent<'div'> = /* @__PURE__ */ define(
  'DatePickerControl',
  {},
  [],
  (props, { attrs, slots }) => {
    const picker = usePicker('DatePickerControl')
    return () =>
      renderPart('div', props.as, attrs, raw(picker.value.getControlProps()), slots.default)
  },
)

export interface DatePickerInputOptions {
  /** 1 for the input of the last day of a range. Default 0. */
  index?: number | undefined
}

export type DatePickerInputProps = PartProps<'input', DatePickerInputOptions>

/** The text of a day, in the format of `locale`. */
export const DatePickerInput: PartComponent<'input', DatePickerInputOptions> =
  /* @__PURE__ */ define('DatePickerInput', { index: anyProp }, [], (props, { attrs }) => {
    const picker = usePicker('DatePickerInput')
    return () => {
      // The engine keeps the text; as an attribute a render does not reset it.
      const { defaultValue, ...own } = raw(
        picker.value.getInputProps(props.index as number | undefined),
      )
      return renderPart('input', props.as, attrs, { ...own, '^value': defaultValue })
    }
  })

export type DatePickerTriggerProps = PartProps<'button'>

/** The button that opens the calendar. Named for screen readers; draw an icon with CSS. */
export const DatePickerTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'DatePickerTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const picker = usePicker('DatePickerTrigger')
    return () =>
      renderPart('button', props.as, attrs, raw(picker.value.getTriggerProps()), slots.default)
  },
)

export type DatePickerClearTriggerProps = PartProps<'button'>

/** The button that empties the value. */
export const DatePickerClearTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'DatePickerClearTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const picker = usePicker('DatePickerClearTrigger')
    return () =>
      renderPart('button', props.as, attrs, raw(picker.value.getClearTriggerProps()), slots.default)
  },
)

export type DatePickerContentOptions = PopupContentOptions

export type DatePickerContentProps = PartProps<'div', DatePickerContentOptions>

/** The popup. On the page only while it is open. Without a slot it shows the calendar. */
export const DatePickerContent: PartComponent<'div', DatePickerContentOptions> =
  /* @__PURE__ */ define('DatePickerContent', popupContentProps, [], (props, { attrs, slots }) => {
    const picker = usePicker('DatePickerContent')
    // Drawn in the browser only: "today" there is the day of the user, not of the server.
    const mounted = shallowRef(false)
    onMounted(() => {
      mounted.value = true
    })
    return usePopup(
      () => picker.value.open && mounted.value,
      props,
      attrs,
      () => picker.value.getPositionerProps(),
      () => picker.value.getContentProps(),
      () => (slots.default ? slots.default() : h(DatePickerCalendar)),
    )
  })

type View = ReturnType<Picker['value']['calendar']>

const viewKey: InjectionKey<ComputedRef<View>> = /* @__PURE__ */ Symbol('DatePickerCalendar')

function useView(part: string): ComputedRef<View> {
  const view = inject(viewKey, null)
  if (!view) throw missingRoot(part, 'DatePickerCalendar')
  return view
}

function viewPart<Tag extends 'div' | 'button' | 'table'>(
  name: string,
  tag: Tag,
  own: (view: View) => HTMLAttributes,
  fallback: (view: View) => VNodeChild,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const view = useView(name)
    return () =>
      renderPart(
        tag,
        props.as,
        attrs,
        raw(own(view.value)),
        slots.default ?? (() => fallback(view.value)),
      )
  }) as never
}

export type DatePickerPrevTriggerProps = PartProps<'button'>

/** The button to the month, year or decade before. Named for screen readers; `‹` without a slot. */
export const DatePickerPrevTrigger: PartComponent<'button'> = /* @__PURE__ */ viewPart(
  'DatePickerPrevTrigger',
  'button',
  (view) => view.getPrevProps(),
  () => '‹',
)

export type DatePickerNextTriggerProps = PartProps<'button'>

/** The button to the month, year or decade after. Named for screen readers; `›` without a slot. */
export const DatePickerNextTrigger: PartComponent<'button'> = /* @__PURE__ */ viewPart(
  'DatePickerNextTrigger',
  'button',
  (view) => view.getNextProps(),
  () => '›',
)

export type DatePickerViewTriggerProps = PartProps<'button'>

/** The title of the calendar (`December 2026`), a button to the months, then to the years. */
export const DatePickerViewTrigger: PartComponent<'button'> = /* @__PURE__ */ viewPart(
  'DatePickerViewTrigger',
  'button',
  (view) => view.getViewTriggerProps(),
  (view) => view.title,
)

export type DatePickerViewControlProps = PartProps<'div'>

/**
 * The header of the calendar. Without a slot: `DatePickerPrevTrigger`, `DatePickerViewTrigger`,
 * `DatePickerNextTrigger`.
 */
export const DatePickerViewControl: PartComponent<'div'> = /* @__PURE__ */ viewPart(
  'DatePickerViewControl',
  'div',
  (view) => view.getControlProps(),
  () => [h(DatePickerPrevTrigger), h(DatePickerViewTrigger), h(DatePickerNextTrigger)],
)

export type DatePickerTableProps = PartProps<'table'>

/** The days, months or years of the calendar, in rows. */
export const DatePickerTable: PartComponent<'table'> = /* @__PURE__ */ viewPart(
  'DatePickerTable',
  'table',
  (view) => view.getTableProps(),
  (view) => [
    view.head.length > 0 &&
      h('thead', raw(view.getHeadProps()), [
        h(
          'tr',
          raw(view.getHeadRowProps()),
          view.head.map((day) => h('th', { key: day.key, ...raw(day.getProps()) }, day.label)),
        ),
      ]),
    h(
      'tbody',
      raw(view.getBodyProps()),
      view.rows.map((row) =>
        h(
          'tr',
          { key: row.key, ...raw(row.getProps()) },
          row.cells.map((cell) =>
            h('td', { key: cell.key, ...raw(cell.getProps()) }, [
              h('div', raw(cell.getTriggerProps()), cell.label),
            ]),
          ),
        ),
      ),
    ),
  ],
)

export type DatePickerCalendarProps = PartProps<'div'>

/**
 * The calendar: the days of a month, or the months of a year, or the years of a decade. Without
 * a slot: `DatePickerViewControl` and `DatePickerTable`.
 */
export const DatePickerCalendar: PartComponent<'div'> = /* @__PURE__ */ define(
  'DatePickerCalendar',
  {},
  [],
  (props, { attrs, slots }) => {
    const picker = usePicker('DatePickerCalendar')
    const view = computed(() => picker.value.calendar())
    provide(viewKey, view)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(view.value.getViewProps()),
        slots.default ?? (() => [h(DatePickerViewControl), h(DatePickerTable)]),
      )
  },
)

interface SimpleTexts {
  /** Leave it out inside a `Field`, which has its own. */
  label?: string | undefined
  /** Shows a button that empties the value, while there is one. Its name is `clearLabel`. */
  clearable?: boolean | undefined
  /** Focuses the input when the page opens. */
  autofocus?: boolean | undefined
}

export type DatePickerProps = PartProps<'div', DatePickerRootOptions & SimpleTexts>
export type DateRangePickerProps = PartProps<'div', DateRangePickerRootOptions & SimpleTexts>

export interface DatePickerSlots {
  label?: (() => VNodeChild) | undefined
  /** What the button to the month before shows, such as an icon: `‹` when left out. */
  'prev-trigger'?: (() => VNodeChild) | undefined
  /** What the button to the month after shows, such as an icon: `›` when left out. */
  'next-trigger'?: (() => VNodeChild) | undefined
}

export interface DateRangePickerSlots extends DatePickerSlots {
  /** What stands between the two inputs: `–` when left out. Not read aloud. */
  separator?: (() => VNodeChild) | undefined
}

/** A slot of the simple form as the default slot of a part: its own content when left out. */
const slotOf = (slot: (() => VNodeChild) | undefined) => (slot ? { default: slot } : undefined)

function defineSimple(name: string, range: boolean) {
  const Root = range ? DateRangePickerRoot : DatePickerRoot
  return define(
    name,
    {
      ...commonProps,
      ...(range ? rangeProps : {}),
      label: anyProp,
      clearable: Boolean,
    },
    rootEmits,
    (props, { attrs, slots, emit }) =>
      () => {
        const { label, clearable, modelModifiers: _, ...root } = props as Record<string, unknown>
        const labelSlot = shownSlot(slots.label, label as string | undefined)
        const [focus, rest] = splitFocusAttrs(attrs)
        const inputs = range
          ? [
              h(DatePickerInput, { ...focus, index: 0 }),
              h(
                'span',
                { 'aria-hidden': 'true', 'data-shapeon': 'date-picker-separator' },
                slots.separator ? slots.separator() : '–',
              ),
              h(DatePickerInput, { index: 1 }),
            ]
          : [h(DatePickerInput, focus)]
        return h(
          Root as never,
          {
            ...root,
            ...rest,
            'onUpdate:modelValue': (value: unknown) => emit('update:modelValue', value),
            'onUpdate:open': (open: boolean) => emit('update:open', open),
          },
          {
            default: () => [
              labelSlot && h(DatePickerLabel, null, { default: labelSlot }),
              h(DatePickerControl, null, {
                default: () => [
                  ...inputs,
                  ...(clearable ? [h(DatePickerClearTrigger)] : []),
                  h(DatePickerTrigger),
                ],
              }),
              h(DatePickerContent, null, {
                default: () =>
                  h(DatePickerCalendar, null, {
                    default: () => [
                      h(DatePickerViewControl, null, {
                        default: () => [
                          h(DatePickerPrevTrigger, null, slotOf(slots['prev-trigger'])),
                          h(DatePickerViewTrigger),
                          h(DatePickerNextTrigger, null, slotOf(slots['next-trigger'])),
                        ],
                      }),
                      h(DatePickerTable),
                    ],
                  }),
              }),
            ],
          },
        )
      },
  )
}

/**
 * A whole date picker in one element: a label, an input, a button and the calendar. ARIA
 * attributes, `tabindex`, `autofocus`, `@focus` and `@blur` go to the input.
 *
 * @example
 * ```vue
 * <DatePicker v-model="day" label="Delivery" name="delivery" />
 * ```
 */
export const DatePicker: PartComponent<
  'div',
  DatePickerRootOptions & SimpleTexts,
  DatePickerSlots
> = /* @__PURE__ */ defineSimple('DatePicker', false) as never

/**
 * A whole date range picker in one element: a label, two inputs, a button and the calendar.
 *
 * @example
 * ```vue
 * <DateRangePicker v-model="stay" label="Stay" start-name="from" end-name="to" />
 * ```
 */
export const DateRangePicker: PartComponent<
  'div',
  DateRangePickerRootOptions & SimpleTexts,
  DateRangePickerSlots
> = /* @__PURE__ */ defineSimple('DateRangePicker', true) as never
