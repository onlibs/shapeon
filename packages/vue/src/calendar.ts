/**
 * A calendar of events: the month, the week or the day of a day, with its events. In a month, an
 * event of several days runs as one bar across them, and the events that do not fit a day are
 * counted in its "+2 more", which shows the whole week. A week or a day has the times of its days,
 * with the events that overlap side by side. A year has its months, with a dot on each day with
 * events; a day opens it.
 *
 * @packageDocumentation
 */

import {
  type CalendarApi,
  type CalendarClockChangeView,
  type CalendarCreating,
  type CalendarDayView,
  type CalendarDrag,
  type CalendarEditorView,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarEventDeletion,
  type CalendarEventUpdate,
  type CalendarEventView,
  type CalendarHourView,
  type CalendarHourZoneView,
  type CalendarMonthView,
  type CalendarNewEventData,
  type CalendarNewEventView,
  type CalendarOccurrence,
  type CalendarOptions,
  type CalendarPlace,
  type CalendarQuestion as CalendarQuestionState,
  type CalendarQuestionView,
  type CalendarRange,
  type CalendarRecurrenceChange,
  type CalendarRecurrenceDeletion,
  type CalendarRepeatFields,
  type CalendarRepeatQuestion,
  type CalendarRepeatScope,
  type CalendarViewName,
  type CalendarWeekdayView,
  type CalendarWeekView,
  type CalendarWorkingHours,
  type CalendarZoneChoice,
  type CalendarZonePickerView,
  type CalendarZonePicking,
  type CalendarZoneTriggerView,
  type CalendarZoneView,
  type CalendarQuestionChoiceProps as ChoicePartProps,
  connectCalendar,
  createCalendarRuntime,
  type IsoDate,
  missingRoot,
  stopCalendar,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  getCurrentScope,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  onScopeDispose,
  provide,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { type GivenApi, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import {
  anyProp,
  type DefaultSlot,
  define,
  type GenericResult,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useMounted } from './internal/popup'
import { useTexts } from './internal/texts'

export type {
  CalendarClockChangeView,
  CalendarCreating,
  CalendarDayView,
  CalendarEditorView,
  CalendarEventChange,
  CalendarEventData,
  CalendarEventDeletion,
  CalendarEventUpdate,
  CalendarEventView,
  CalendarHourView,
  CalendarHourZoneView,
  CalendarMonthView,
  CalendarNewEventData,
  CalendarNewEventView,
  CalendarOccurrence,
  CalendarOptions,
  CalendarQuestionState,
  CalendarQuestionView,
  CalendarRange,
  CalendarRecurrenceChange,
  CalendarRecurrenceDeletion,
  CalendarRepeatFields,
  CalendarRepeatQuestion,
  CalendarRepeatScope,
  CalendarViewName,
  CalendarWeekdayView,
  CalendarWeekView,
  CalendarWorkingHours,
  CalendarZoneChoice,
  CalendarZonePickerView,
  CalendarZonePicking,
  CalendarZoneTriggerView,
  CalendarZoneView,
  IsoDate,
}

export interface UseCalendarOptions<Event extends CalendarEventData = CalendarEventData>
  extends CalendarOptions<Event> {
  /**
   * Called with the day the calendar goes to: the month, the week or the day before or after,
   * today, or a day the keys went to.
   */
  onDateChange?: ((date: IsoDate) => void) | undefined
  /** Called with the view the calendar goes to, from the buttons of the header or `setView`. */
  onViewChange?: ((view: CalendarViewName) => void) | undefined
  /** Called with the time zone chosen in the picker of `timeZonePicker`, or given to `setTimeZone`. */
  onTimeZoneChange?: ((timeZone: string) => void) | undefined
}

/** State and attributes of a calendar, for your own markup. */
export type UseCalendarReturn<Event extends CalendarEventData = CalendarEventData> = ComputedRef<
  CalendarApi<Event, HTMLAttributes>
>

/** The calendar without components: bind the attributes to your own elements with `v-bind`. */
export function useCalendar<Event extends CalendarEventData>(
  options: MaybeRefOrGetter<UseCalendarOptions<Event>>,
): UseCalendarReturn<Event> {
  const id = `${useId()}-calendar`
  const texts = useTexts()
  const own = shallowRef(toValue(options).defaultDate)
  const ownView = shallowRef(toValue(options).defaultView)
  const ownZone = shallowRef(toValue(options).defaultTimeZone)
  // The line of now moves on with each minute, in the times of a week or a day.
  const minute = shallowRef(0)
  const focused = shallowRef<IsoDate | null>(null)
  const item = shallowRef<string | null>(null)
  const expanded = shallowRef<string[]>([])
  const drag = shallowRef<CalendarDrag | null>(null)
  const pending = shallowRef<ReadonlyMap<string, CalendarPlace>>(new Map())
  const question = shallowRef<CalendarQuestionState | null>(null)
  const creating = shallowRef<CalendarCreating | null>(null)
  const editing = shallowRef<string | null>(null)
  const zonePicker = shallowRef<CalendarZonePicking | null>(null)
  const announcement = shallowRef('')
  const mounted = useMounted()
  const runtime = createCalendarRuntime()
  const api = computed(() => {
    const {
      onDateChange: _,
      onViewChange: _view,
      onTimeZoneChange: _zone,
      ...rest
    } = toValue(options)
    // Read to draw again when the minute changes.
    void minute.value
    return connectCalendar<Event, HTMLAttributes>(
      {
        id,
        date: rest.date !== undefined ? rest.date : own.value,
        view: rest.view !== undefined ? rest.view : ownView.value,
        focused: focused.value,
        item: item.value,
        expanded: expanded.value,
        options: { ...rest, timeZone: rest.timeZone !== undefined ? rest.timeZone : ownZone.value },
        texts: texts.value,
        mounted: mounted.value,
        drag: drag.value,
        pending: pending.value,
        question: question.value,
        creating: creating.value,
        editing: editing.value,
        zonePicker: zonePicker.value,
        announcement: announcement.value,
      },
      {
        setDate: (date) => {
          own.value = date
          toValue(options).onDateChange?.(date)
        },
        setView: (view) => {
          ownView.value = view
          toValue(options).onViewChange?.(view)
        },
        setFocused: (day, key) => {
          focused.value = day
          item.value = key
        },
        setExpanded: (weeks) => {
          expanded.value = weeks
        },
        setDrag: (next) => {
          drag.value = next
        },
        setPending: (next) => {
          pending.value = next
        },
        setQuestion: (next) => {
          question.value = next
        },
        setCreating: (next) => {
          creating.value = next
        },
        setEditing: (next) => {
          editing.value = next
        },
        setZonePicker: (next) => {
          zonePicker.value = next
        },
        setTimeZone: (zone) => {
          ownZone.value = zone
          toValue(options).onTimeZoneChange?.(zone)
        },
        announce: (text) => {
          announcement.value = text
        },
      },
      runtime,
      normalizeProps,
    )
  })
  // The focus moves to the day the keys went to once it is drawn.
  watch(api, (now) => now.settle(), { flush: 'post' })
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  const next = () => {
    timer = setTimeout(
      () => {
        minute.value++
        next()
      },
      60_000 - (Date.now() % 60_000),
    )
  }
  watch(
    () => mounted.value && (api.value.view === 'week' || api.value.view === 'day'),
    (timed) => {
      stop()
      if (timed) next()
    },
    { immediate: true },
  )
  if (getCurrentScope())
    onScopeDispose(() => {
      stop()
      // A drag going on when the calendar leaves the page stops with it.
      stopCalendar(runtime)
    })
  return madeIn(api, null, () => toValue(options))
}

const calendarKey: InjectionKey<UseCalendarReturn> = /* @__PURE__ */ Symbol('shapeon-calendar')

/** What the simple form draws in each event, when it is given. */
type EventSlot = (props: { event: CalendarEventView }) => VNodeChild
const eventSlotKey: InjectionKey<() => EventSlot | undefined> =
  /* @__PURE__ */ Symbol('shapeon-calendar-event')

function useCalendarContext(part: string): UseCalendarReturn {
  const api = inject(calendarKey, null)
  if (!api) throw missingRoot(part, 'CalendarRoot')
  return api
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  events: anyProp,
  date: anyProp,
  defaultDate: anyProp,
  timeZone: anyProp,
  defaultTimeZone: anyProp,
  locale: anyProp,
  startOfWeek: anyProp,
  hourCycle: anyProp,
  maxEvents: anyProp,
  onEventClick: anyProp,
  view: anyProp,
  defaultView: anyProp,
  views: anyProp,
  workingHours: anyProp,
  secondaryTimeZones: anyProp,
  // `time-zone-picker` alone is `true`, as the attribute of a boolean.
  timeZonePicker: { type: [Boolean, Array], default: undefined },
  onEventChange: anyProp,
  repeatScope: anyProp,
  onEventCreate: anyProp,
  onEventDelete: anyProp,
  onEventUpdate: anyProp,
  snap: anyProp,
  // Each option is a prop: one left out would land on the root as an attribute, unread.
} satisfies Record<keyof CalendarOptions | 'api', { type: unknown; default: undefined }>

export interface CalendarRootOptions<Event extends CalendarEventData = CalendarEventData>
  extends CalendarOptions<Event>,
    GivenApi<UseCalendarReturn<Event>> {
  /** The day the calendar goes to, for `v-model:date`. */
  'onUpdate:date'?: ((date: IsoDate) => void) | undefined
  /** The view the calendar goes to, for `v-model:view`. */
  'onUpdate:view'?: ((view: CalendarViewName) => void) | undefined
  /** The time zone chosen in the picker, for `v-model:time-zone`. */
  'onUpdate:timeZone'?: ((timeZone: string) => void) | undefined
}

export type CalendarRootProps<Event extends CalendarEventData = CalendarEventData> = PartProps<
  'div',
  OptionsOrApi<CalendarRootOptions<Event>, UseCalendarReturn<Event>>
>

/**
 * Holds the state. Renders a `<div>` with how the keys work for screen readers; without a slot,
 * the header and the grid.
 */
export const CalendarRoot: <Event extends CalendarEventData>(
  props: CalendarRootProps<Event>,
) => GenericResult<CalendarRootProps<Event>, DefaultSlot> = /* @__PURE__ */ define(
  'CalendarRoot',
  rootProps,
  ['update:date', 'update:view', 'update:timeZone'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('CalendarRoot', props, () =>
      useCalendar(() => {
        const { as: _, api: _api, ...options } = props
        return {
          ...(options as unknown as CalendarOptions),
          onDateChange: (date) => emit('update:date', date),
          onViewChange: (view) => emit('update:view', view),
          onTimeZoneChange: (zone) => emit('update:timeZone', zone),
        }
      }),
    )
    provide(calendarKey, api)
    return () => {
      const calendar = api.value
      return renderPart('div', props.as, attrs, raw(calendar.getRootProps()), () => [
        slots.default ? slots.default() : [h(CalendarHeader), h(CalendarGrid)],
        calendar.question ? h(CalendarQuestion) : null,
        calendar.newEvent ? h(CalendarNewEvent) : null,
        calendar.editor ? h(CalendarEditor) : null,
        calendar.zonePicker ? h(CalendarZonePicker) : null,
        h('div', raw(calendar.getInstructionsProps()), calendar.instructions),
        h('div', raw(calendar.getStatusProps()), calendar.announcement),
      ])
    }
  },
)

/**
 * A part with no props of its own, whose attributes and default content come from the api; a
 * field has no content.
 */
function simplePart<Tag extends 'div' | 'button' | 'span' | 'form' | 'input'>(
  name: string,
  tag: Tag,
  own: (api: CalendarApi<CalendarEventData, HTMLAttributes>) => HTMLAttributes,
  fallback?: (api: CalendarApi<CalendarEventData, HTMLAttributes>) => VNodeChild,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const api = useCalendarContext(name)
    return () =>
      renderPart(
        tag,
        props.as,
        attrs,
        raw(own(api.value as never)),
        slots.default ?? (fallback && (() => fallback(api.value as never))),
      )
  })
}

export type CalendarHeaderProps = PartProps<'div'>

/**
 * The bar above the grid. Without a slot: `CalendarTodayTrigger`, `CalendarPrevTrigger`,
 * `CalendarNextTrigger`, `CalendarTitle`, `CalendarZoneTrigger` with `timeZonePicker`, and
 * `CalendarViews` when there are views to choose.
 */
export const CalendarHeader: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarHeader',
  'div',
  (api) => api.getHeaderProps(),
  (api) => [
    h(CalendarTodayTrigger),
    h(CalendarPrevTrigger),
    h(CalendarNextTrigger),
    h(CalendarTitle),
    api.zoneTrigger && h(CalendarZoneTrigger),
    api.views.length > 1 && h(CalendarViews),
  ],
)

export type CalendarTitleProps = PartProps<'div'>

/**
 * What is shown, `January 2027`, or the day of a day: it names the grid for screen readers and
 * says when it changes.
 */
export const CalendarTitle: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarTitle',
  'div',
  (api) => api.getTitleProps(),
  (api) => api.title,
)

export type CalendarPrevTriggerProps = PartProps<'button'>

/** The button to the month, the week or the day before. Named for screen readers; `‹` without a slot. */
export const CalendarPrevTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarPrevTrigger',
  'button',
  (api) => api.getPrevTriggerProps(),
  () => '‹',
)

export type CalendarNextTriggerProps = PartProps<'button'>

/** The button to the month, the week or the day after. Named for screen readers; `›` without a slot. */
export const CalendarNextTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarNextTrigger',
  'button',
  (api) => api.getNextTriggerProps(),
  () => '›',
)

export type CalendarTodayTriggerProps = PartProps<'button'>

/** The button to today. Without a slot, the word of the texts: `Today`. */
export const CalendarTodayTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'CalendarTodayTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarTodayTrigger')
    const texts = useTexts()
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(api.value.getTodayTriggerProps()),
        slots.default ?? (() => texts.value.calendar.today),
      )
  },
)

export type CalendarViewsProps = PartProps<'div'>

/** The buttons of the views: a group. Without a slot, a `CalendarViewTrigger` for each of `views`. */
export const CalendarViews: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarViews',
  'div',
  (api) => api.getViewsProps(),
  (api) => api.views.map((view) => h(CalendarViewTrigger, { key: view, view })),
)

export type CalendarQuestionProps = PartProps<'div'>

/**
 * The question of which times to change, when a time of an event that repeats is moved: a dialog,
 * drawn while it is asked. Without a slot, `CalendarQuestionTitle`, a `CalendarQuestionChoice` for
 * each answer there is, and `CalendarQuestionCancel`.
 */
export const CalendarQuestion: PartComponent<'div'> = /* @__PURE__ */ define(
  'CalendarQuestion',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarQuestion')
    return () => {
      const asked = api.value.question
      if (!asked) return null
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getQuestionProps()),
        slots.default ??
          (() => [
            h(CalendarQuestionTitle),
            ...asked.choices.map((choice) =>
              h(CalendarQuestionChoice, { key: choice.scope, scope: choice.scope }),
            ),
            h(CalendarQuestionCancel),
          ]),
      )
    }
  },
)

export type CalendarQuestionTitleProps = PartProps<'div'>

/** The title of the question, which names it. Without a slot, the words of the texts. */
export const CalendarQuestionTitle: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarQuestionTitle',
  'div',
  (api) => api.getQuestionTitleProps(),
  (api) => api.question?.title,
)

export type CalendarQuestionChoiceProps = PartProps<'button', ChoicePartProps>

/**
 * An answer of the question: which times change. Give it its `scope`; without a slot, the words of
 * the texts: `This event`.
 */
export const CalendarQuestionChoice: PartComponent<'button', ChoicePartProps> =
  /* @__PURE__ */ define(
    'CalendarQuestionChoice',
    { scope: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCalendarContext('CalendarQuestionChoice')
      return () => {
        const scope = props.scope as CalendarRepeatScope
        return renderPart(
          'button',
          props.as,
          attrs,
          raw(api.value.getQuestionChoiceProps({ scope })),
          slots.default ??
            (() => api.value.question?.choices.find((one) => one.scope === scope)?.label),
        )
      }
    },
  )

export type CalendarQuestionCancelProps = PartProps<'button'>

/** The button that calls the move off. Without a slot, the word of the texts: `Cancel`. */
export const CalendarQuestionCancel: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarQuestionCancel',
  'button',
  (api) => api.getQuestionCancelProps(),
  (api) => api.question?.cancel,
)

export type CalendarEditorProps = PartProps<'div'>

/**
 * The editor of an event, drawn while it is open: a click on an event, or Enter on it, opens it.
 * Without a slot, `CalendarEditorTitle`, `CalendarEditorWhen` and `CalendarEditorForm`.
 */
export const CalendarEditor: PartComponent<'div'> = /* @__PURE__ */ define(
  'CalendarEditor',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarEditor')
    return () => {
      if (!api.value.editor) return null
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getEditorProps()),
        slots.default ??
          (() => [h(CalendarEditorTitle), h(CalendarEditorWhen), h(CalendarEditorForm)]),
      )
    }
  },
)

export type CalendarEditorTitleProps = PartProps<'div'>

/** The title of the editor, which names it. Without a slot, the words of the texts: `Edit event`. */
export const CalendarEditorTitle: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarEditorTitle',
  'div',
  (api) => api.getEditorTitleProps(),
  (api) => api.editor?.title,
)

export type CalendarEditorWhenProps = PartProps<'div'>

/** The day and times of the event, which describe the editor. */
export const CalendarEditorWhen: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarEditorWhen',
  'div',
  (api) => api.getEditorWhenProps(),
  (api) => api.editor?.when,
)

export type CalendarEditorFormProps = PartProps<'form'>

/**
 * The form of the editor: Enter or its button gives the app the new name. Without a slot,
 * `CalendarEditorInput`, `CalendarEditorSubmit`, `CalendarEditorDelete` (with `onEventDelete`)
 * and `CalendarEditorCancel`.
 */
export const CalendarEditorForm: PartComponent<'form'> = /* @__PURE__ */ simplePart(
  'CalendarEditorForm',
  'form',
  (api) => api.getEditorFormProps(),
  (api) => [
    h(CalendarEditorInput),
    h(CalendarEditorSubmit),
    api.editor?.deletable ? h(CalendarEditorDelete) : null,
    h(CalendarEditorCancel),
  ],
)

export type CalendarEditorInputProps = PartProps<'input'>

/** The field of the name: an `<input>` that keeps its own text, opened with the event's name. */
export const CalendarEditorInput: PartComponent<'input'> = /* @__PURE__ */ simplePart(
  'CalendarEditorInput',
  'input',
  (api) => api.getEditorInputProps(),
)

export type CalendarEditorSubmitProps = PartProps<'button'>

/** The button that gives the app the new name. Without a slot, the word of the texts: `Save`. */
export const CalendarEditorSubmit: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarEditorSubmit',
  'button',
  (api) => api.getEditorSubmitProps(),
  (api) => api.editor?.submit,
)

export type CalendarEditorDeleteProps = PartProps<'button'>

/** The button that deletes the event, with `onEventDelete`. Without a slot: `Delete`. */
export const CalendarEditorDelete: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarEditorDelete',
  'button',
  (api) => api.getEditorDeleteProps(),
  (api) => api.editor?.delete,
)

export type CalendarEditorCancelProps = PartProps<'button'>

/** The button that closes the editor with the name as it was. Without a slot: `Cancel`. */
export const CalendarEditorCancel: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarEditorCancel',
  'button',
  (api) => api.getEditorCancelProps(),
  (api) => api.editor?.cancel,
)

export type CalendarZoneTriggerProps = PartProps<'button'>

/**
 * With `timeZonePicker`: the button that opens the time zone picker, named for screen readers
 * with the calendar's zone. Without a slot, the zone and its offset: `Tashkent (UTC+5)`.
 */
export const CalendarZoneTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarZoneTrigger',
  'button',
  (api) => api.getZoneTriggerProps(),
  (api) => api.zoneTrigger?.text,
)

export type CalendarZonePickerProps = PartProps<'div'>

/**
 * The time zone picker, drawn while it is open, over the middle of the calendar. Without a slot,
 * `CalendarZonePickerTitle`, `CalendarZonePickerInput`, `CalendarZonePickerList`,
 * `CalendarZonePickerEmpty` when no zone matches, and `CalendarZonePickerCancel`.
 */
export const CalendarZonePicker: PartComponent<'div'> = /* @__PURE__ */ define(
  'CalendarZonePicker',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarZonePicker')
    return () => {
      const picker = api.value.zonePicker
      if (!picker) return null
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getZonePickerProps()),
        slots.default ??
          (() => [
            h(CalendarZonePickerTitle),
            h(CalendarZonePickerInput),
            h(CalendarZonePickerList),
            picker.choices.length === 0 ? h(CalendarZonePickerEmpty) : null,
            h(CalendarZonePickerCancel),
          ]),
      )
    }
  },
)

export type CalendarZonePickerTitleProps = PartProps<'div'>

/** The title of the picker, which names it. Without a slot, the words of the texts: `Time zone`. */
export const CalendarZonePickerTitle: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarZonePickerTitle',
  'div',
  (api) => api.getZonePickerTitleProps(),
  (api) => api.zonePicker?.title,
)

export type CalendarZonePickerInputProps = PartProps<'input'>

/**
 * The search field: the list keeps the zones whose city, name or offset has what is typed. The
 * arrow keys and Page Up and Page Down go through them, and Enter chooses one.
 */
export const CalendarZonePickerInput: PartComponent<'input'> = /* @__PURE__ */ simplePart(
  'CalendarZonePickerInput',
  'input',
  (api) => api.getZonePickerInputProps(),
)

export type CalendarZonePickerListProps = PartProps<'div'>

/** The zones that match. Without a slot, a `CalendarZoneOption` for each of them. */
export const CalendarZonePickerList: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarZonePickerList',
  'div',
  (api) => api.getZonePickerListProps(),
  (api) =>
    api.zonePicker?.choices.map((choice) =>
      h(CalendarZoneOption, { key: choice.timeZone, choice }),
    ),
)

export type CalendarZoneOptionProps = PartProps<'div', { choice: CalendarZoneChoice }>

/**
 * A zone of the list: a click chooses it. Give it its `choice`; without a slot,
 * `CalendarZoneOptionName` and `CalendarZoneOptionOffset`, a space apart, as a screen reader
 * says them: `Tashkent UTC+5`.
 */
export const CalendarZoneOption: PartComponent<'div', { choice: CalendarZoneChoice }> =
  /* @__PURE__ */ define(
    'CalendarZoneOption',
    { choice: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCalendarContext('CalendarZoneOption')
      return () => {
        const choice = props.choice as CalendarZoneChoice
        return renderPart(
          'div',
          props.as,
          attrs,
          raw(api.value.getZoneOptionProps({ choice })),
          slots.default ??
            (() => [
              h(CalendarZoneOptionName, { choice }),
              ' ',
              h(CalendarZoneOptionOffset, { choice }),
            ]),
        )
      }
    },
  )

export type CalendarZoneOptionNameProps = PartProps<'span', { choice: CalendarZoneChoice }>

/** The name of a zone of the list: its city, or its name in the texts. Give it its `choice`. */
export const CalendarZoneOptionName: PartComponent<'span', { choice: CalendarZoneChoice }> =
  /* @__PURE__ */ define(
    'CalendarZoneOptionName',
    { choice: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCalendarContext('CalendarZoneOptionName')
      return () =>
        renderPart(
          'span',
          props.as,
          attrs,
          raw(api.value.getZoneOptionNameProps()),
          slots.default ?? (() => (props.choice as CalendarZoneChoice).name),
        )
    },
  )

export type CalendarZoneOptionOffsetProps = PartProps<'span', { choice: CalendarZoneChoice }>

/** The offset of a zone of the list on the first day shown: `UTC+5`. Give it its `choice`. */
export const CalendarZoneOptionOffset: PartComponent<'span', { choice: CalendarZoneChoice }> =
  /* @__PURE__ */ define(
    'CalendarZoneOptionOffset',
    { choice: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCalendarContext('CalendarZoneOptionOffset')
      return () =>
        renderPart(
          'span',
          props.as,
          attrs,
          raw(api.value.getZoneOptionOffsetProps()),
          slots.default ?? (() => (props.choice as CalendarZoneChoice).offset),
        )
    },
  )

export type CalendarZonePickerEmptyProps = PartProps<'div'>

/** Drawn when no zone matches. Without a slot, the words of the texts: `No time zone found`. */
export const CalendarZonePickerEmpty: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarZonePickerEmpty',
  'div',
  (api) => api.getZonePickerEmptyProps(),
  (api) => api.zonePicker?.empty,
)

export type CalendarZonePickerCancelProps = PartProps<'button'>

/** The button that closes the picker with the zone as it was. Without a slot: `Cancel`. */
export const CalendarZonePickerCancel: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarZonePickerCancel',
  'button',
  (api) => api.getZonePickerCancelProps(),
  (api) => api.zonePicker?.cancel,
)

export type CalendarNewEventProps = PartProps<'div'>

/**
 * The dialog that asks the name of a new event a drag made, drawn while it asks. Without a slot,
 * `CalendarNewEventTitle`, `CalendarNewEventWhen` and `CalendarNewEventForm`.
 */
export const CalendarNewEvent: PartComponent<'div'> = /* @__PURE__ */ define(
  'CalendarNewEvent',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarNewEvent')
    return () => {
      if (!api.value.newEvent) return null
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getNewEventProps()),
        slots.default ??
          (() => [h(CalendarNewEventTitle), h(CalendarNewEventWhen), h(CalendarNewEventForm)]),
      )
    }
  },
)

export type CalendarNewEventTitleProps = PartProps<'div'>

/** The title of the dialog, which names it. Without a slot, the words of the texts: `New event`. */
export const CalendarNewEventTitle: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarNewEventTitle',
  'div',
  (api) => api.getNewEventTitleProps(),
  (api) => api.newEvent?.title,
)

export type CalendarNewEventWhenProps = PartProps<'div'>

/** The day and times of the new event, which describe the dialog. */
export const CalendarNewEventWhen: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarNewEventWhen',
  'div',
  (api) => api.getNewEventWhenProps(),
  (api) => api.newEvent?.when,
)

export type CalendarNewEventFormProps = PartProps<'form'>

/**
 * The form of the dialog: Enter or its button gives the app the new event. Without a slot,
 * `CalendarNewEventInput`, `CalendarNewEventSubmit` and `CalendarNewEventCancel`.
 */
export const CalendarNewEventForm: PartComponent<'form'> = /* @__PURE__ */ simplePart(
  'CalendarNewEventForm',
  'form',
  (api) => api.getNewEventFormProps(),
  () => [h(CalendarNewEventInput), h(CalendarNewEventSubmit), h(CalendarNewEventCancel)],
)

export type CalendarNewEventInputProps = PartProps<'input'>

/** The field of the name: an `<input>` that keeps its own text. Give it no `v-model`. */
export const CalendarNewEventInput: PartComponent<'input'> = /* @__PURE__ */ simplePart(
  'CalendarNewEventInput',
  'input',
  (api) => api.getNewEventInputProps(),
)

export type CalendarNewEventSubmitProps = PartProps<'button'>

/** The button that gives the app the new event. Without a slot, the word of the texts: `Add`. */
export const CalendarNewEventSubmit: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarNewEventSubmit',
  'button',
  (api) => api.getNewEventSubmitProps(),
  (api) => api.newEvent?.submit,
)

export type CalendarNewEventCancelProps = PartProps<'button'>

/** The button that closes the dialog with nothing made. Without a slot: `Cancel`. */
export const CalendarNewEventCancel: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarNewEventCancel',
  'button',
  (api) => api.getNewEventCancelProps(),
  (api) => api.newEvent?.cancel,
)

export type CalendarViewTriggerProps = PartProps<'button', { view: CalendarViewName }>

/**
 * The button of a view, pressed while it is shown. Give it its `view`; without a slot, the word of
 * the texts: `Week`.
 */
export const CalendarViewTrigger: PartComponent<'button', { view: CalendarViewName }> =
  /* @__PURE__ */ define(
    'CalendarViewTrigger',
    { view: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCalendarContext('CalendarViewTrigger')
      const texts = useTexts()
      return () => {
        const view = props.view as CalendarViewName
        return renderPart(
          'button',
          props.as,
          attrs,
          raw(api.value.getViewTriggerProps({ view })),
          slots.default ?? (() => texts.value.calendar.views[view]),
        )
      }
    },
  )

export type CalendarGridProps = PartProps<'div'>

/**
 * The grid. Without a slot: in a month, the days of the week, then each week; in a week or a
 * day, the head of each day, the row of whole days, then the times; in a year, each month.
 */
export const CalendarGrid: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarGrid',
  'div',
  (api) => api.getGridProps(),
  (api) =>
    api.view === 'year'
      ? api.months.map((month) => h(CalendarMonth, { key: month.key, month }))
      : api.view === 'month'
        ? [
            h(
              'div',
              raw(api.getHeadProps()),
              api.weekdays.map((weekday) => h(CalendarWeekday, { key: weekday.weekday, weekday })),
            ),
            api.weeks.map((week) => h(CalendarWeek, { key: week.key, week })),
          ]
        : [
            h('div', raw(api.getHeadProps()), [
              h('div', raw(api.getCornerProps()), [
                // A space after each: its words are apart with no styles too.
                ...api.zones.flatMap((zone: CalendarZoneView) => [
                  h(
                    'span',
                    { key: zone.timeZone, ...raw(api.getZoneProps({ zone })) },
                    zone.offset,
                  ),
                  ' ',
                ]),
                api.offset,
              ]),
              (api.weeks[0]?.days ?? []).map((day) => h(CalendarDayHeader, { key: day.date, day })),
            ]),
            api.weeks.map((week) => h(CalendarWeek, { key: week.key, week })),
            h(CalendarTimes),
          ],
)

export type CalendarMonthProps = PartProps<'div', { month: CalendarMonthView }>

/**
 * A month of a year. Give it its `month`; without a slot, its name, then the grid of its days with
 * the days of the week at its head.
 */
export const CalendarMonth: PartComponent<'div', { month: CalendarMonthView }> =
  /* @__PURE__ */ define('CalendarMonth', { month: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarMonth')
    return () => {
      const month = props.month as CalendarMonthView
      const calendar = api.value
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(calendar.getMonthProps({ month })),
        slots.default ??
          (() => [
            h('div', raw(calendar.getMonthTitleProps({ month })), month.title),
            h('div', raw(calendar.getMonthGridProps({ month })), [
              h(
                'div',
                raw(calendar.getHeadProps()),
                calendar.weekdays.map((weekday) =>
                  h(CalendarWeekday, { key: weekday.weekday, weekday }),
                ),
              ),
              month.weeks.map((week) => h(CalendarWeek, { key: week.key, week })),
            ]),
          ]),
      )
    }
  })

export type CalendarWeekdayProps = PartProps<'div', { weekday: CalendarWeekdayView }>

/** A day of the week in the head of the month: its short name, and its whole name for screen readers. */
export const CalendarWeekday: PartComponent<'div', { weekday: CalendarWeekdayView }> =
  /* @__PURE__ */ define('CalendarWeekday', { weekday: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarWeekday')
    return () => {
      const weekday = props.weekday as CalendarWeekdayView
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getWeekdayProps(weekday)),
        slots.default ?? (() => weekday.short),
      )
    }
  })

export type CalendarWeekProps = PartProps<'div', { week: CalendarWeekView }>

/**
 * One week: a row of the grid; in a week or a day, the row of whole days above the times. Give it
 * its `week`; without a slot, its days, after the words at its side in a week or a day.
 */
export const CalendarWeek: PartComponent<'div', { week: CalendarWeekView }> =
  /* @__PURE__ */ define('CalendarWeek', { week: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarWeek')
    const texts = useTexts()
    return () => {
      const week = props.week as CalendarWeekView
      const calendar = api.value
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(calendar.getWeekProps({ week })),
        slots.default ??
          (() => [
            (calendar.view === 'week' || calendar.view === 'day') &&
              h('div', raw(calendar.getAllDayLabelProps()), texts.value.calendar.allDay),
            week.days.map((day) => h(CalendarDay, { key: day.date, day })),
          ]),
      )
    }
  })

export type CalendarDayProps = PartProps<'div', { day: CalendarDayView }>

/**
 * One day: a cell of the grid. Give it its `day`; without a slot, its number, which the arrow
 * keys move to (in a week or a day, it is in the head of the day), the events drawn from it, and
 * its "+2 more".
 */
export const CalendarDay: PartComponent<'div', { day: CalendarDayView }> = /* @__PURE__ */ define(
  'CalendarDay',
  { day: anyProp },
  [],
  (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarDay')
    return () => {
      const day = props.day as CalendarDayView
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getDayProps({ day })),
        slots.default ??
          (() => [
            (api.value.view === 'month' || (api.value.view === 'year' && !day.outside)) &&
              h(CalendarDayNumber, { day }),
            day.events.map((event) => h(CalendarEvent, { key: event.key, event })),
            day.more > 0 && h(CalendarMore, { day }),
          ]),
      )
    }
  },
)

export type CalendarDayNumberProps = PartProps<'button', { day: CalendarDayView }>

/**
 * The number of a day, in its cell or the head of its day: the button the arrow keys move to,
 * named by its whole date. Give it its `day`.
 */
export const CalendarDayNumber: PartComponent<'button', { day: CalendarDayView }> =
  /* @__PURE__ */ define('CalendarDayNumber', { day: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarDayNumber')
    return () => {
      const day = props.day as CalendarDayView
      return renderPart(
        'button',
        props.as,
        attrs,
        raw(api.value.getDayNumberProps({ day })),
        slots.default ?? (() => day.day),
      )
    }
  })

export type CalendarEventProps = PartProps<'button', { event: CalendarEventView }>

/**
 * One event: a button, on a week from its first day across the days it covers, or in the times of
 * its day. Give it its `event`; without a slot, its name and its time. A `resizable` one also has
 * the edge that a drag makes it end earlier or later by.
 */
export const CalendarEvent: PartComponent<'button', { event: CalendarEventView }> =
  /* @__PURE__ */ define('CalendarEvent', { event: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarEvent')
    const content = inject(eventSlotKey, () => undefined)
    return () => {
      const event = props.event as CalendarEventView
      const slot = content()
      const calendar = api.value
      const shown =
        slots.default ??
        (() =>
          slot
            ? slot({ event })
            : [
                h('span', raw(calendar.getEventTitleProps({ event })), event.event.label),
                // A space between: its words are two, as it is read and as it is said.
                ...(event.time
                  ? [' ', h('span', raw(calendar.getEventTimeProps({ event })), event.time)]
                  : []),
                ...(event.zoneTime
                  ? [' ', h('span', raw(calendar.getEventZoneProps({ event })), event.zoneTime)]
                  : []),
              ])
      return renderPart(
        'button',
        props.as,
        attrs,
        raw(calendar.getEventProps({ event })),
        // The edge and the delete button go after what the event shows, its own or the app's.
        event.resizable || event.deletable
          ? () => [
              shown(),
              event.resizable ? h('span', raw(calendar.getEventResizeProps({ event }))) : null,
              event.deletable ? h('span', raw(calendar.getEventDeleteProps({ event }))) : null,
            ]
          : shown,
      )
    }
  })

export type CalendarMoreProps = PartProps<'button', { day: CalendarDayView }>

/**
 * The button of a day whose events do not all fit: `+2 more` shows the whole week, then says
 * `Show less`. Give it its `day`.
 */
export const CalendarMore: PartComponent<'button', { day: CalendarDayView }> =
  /* @__PURE__ */ define('CalendarMore', { day: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarMore')
    return () => {
      const day = props.day as CalendarDayView
      return renderPart(
        'button',
        props.as,
        attrs,
        raw(api.value.getMoreProps({ day })),
        slots.default ?? (() => api.value.moreText(day)),
      )
    }
  })

export type CalendarDayHeaderProps = PartProps<'div', { day: CalendarDayView }>

/**
 * In a week or a day, the head of a day: its short name, seen only, and its number. Give it its
 * `day`.
 */
export const CalendarDayHeader: PartComponent<'div', { day: CalendarDayView }> =
  /* @__PURE__ */ define('CalendarDayHeader', { day: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarDayHeader')
    return () => {
      const day = props.day as CalendarDayView
      const calendar = api.value
      const name = calendar.weekdays.find((one) => one.weekday === day.weekday)?.short
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(calendar.getDayHeaderProps({ day })),
        slots.default ??
          (() => [
            h('span', raw(calendar.getDayNameProps({ day })), name),
            h(CalendarDayNumber, { day }),
          ]),
      )
    }
  })

export type CalendarTimesProps = PartProps<'div'>

/** In a week or a day, the row of the times: the hours at its side, then a column for each day. */
export const CalendarTimes: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarTimes',
  'div',
  (api) => api.getTimesProps(),
  (api) => [
    h(
      'div',
      raw(api.getAxisProps()),
      api.hours.map((hour: CalendarHourView) =>
        h('div', { key: hour.hour, ...raw(api.getHourProps(hour)) }, [
          ...hour.zones.flatMap((zone: CalendarHourZoneView) => [
            h('span', { key: zone.timeZone, ...raw(api.getHourZoneProps({ zone })) }, zone.label),
            ' ',
          ]),
          hour.label,
        ]),
      ),
    ),
    (api.weeks[0]?.days ?? []).map((day) => h(CalendarColumn, { key: day.date, day })),
  ],
)

export type CalendarColumnProps = PartProps<'div', { day: CalendarDayView }>

/**
 * The times of one day: a cell of the grid. Give it its `day`; without a slot, on a day the clocks
 * change the times they skip or pass twice, its events at their times, and the line of now on
 * today.
 */
export const CalendarColumn: PartComponent<'div', { day: CalendarDayView }> =
  /* @__PURE__ */ define('CalendarColumn', { day: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarColumn')
    return () => {
      const day = props.day as CalendarDayView
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getColumnProps({ day })),
        slots.default ??
          (() => [
            day.clockChange && h(CalendarClockChange, { day }),
            day.timed.map((event) => h(CalendarEvent, { key: event.key, event })),
            day.today && h(CalendarNow),
          ]),
      )
    }
  })

export type CalendarClockChangeProps = PartProps<'div', { day: CalendarDayView }>

/**
 * On a day the clocks change, the times they skip or pass twice, in its column: seen only, as the
 * name of the day says it. Give it its `day`; without a slot, the times the clocks show before and
 * after, `02:00 → 03:00`.
 */
export const CalendarClockChange: PartComponent<'div', { day: CalendarDayView }> =
  /* @__PURE__ */ define('CalendarClockChange', { day: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarClockChange')
    return () => {
      const day = props.day as CalendarDayView
      const change = day.clockChange
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getClockChangeProps({ day })),
        slots.default ?? (() => change?.text ?? null),
      )
    }
  })

export type CalendarNowProps = PartProps<'div'>

/** The line of now, at the time of the calendar's zone: seen only. */
export const CalendarNow: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarNow',
  'div',
  (api) => api.getNowProps(),
  () => null,
)

/** The calendar of the simple form, with the app's content of events. */
const CalendarWhole = /* @__PURE__ */ define<PartComponent<'div', { content?: unknown }>>(
  'CalendarWhole',
  { content: anyProp },
  [],
  (props) => {
    provide(eventSlotKey, () => props.content as EventSlot | undefined)
    return () => [h(CalendarHeader), h(CalendarGrid)]
  },
)

export type CalendarProps<Event extends CalendarEventData = CalendarEventData> =
  CalendarRootProps<Event>

export interface CalendarSlots<Event extends CalendarEventData = CalendarEventData> {
  /** Content of an event. Default: its name, and its time for an event of one day. */
  event?: ((props: { event: CalendarEventView<Event> }) => VNodeChild) | undefined
}

/**
 * A whole calendar in one element: the month, the week or the day of a day, with its events.
 *
 * @example
 * ```vue
 * <Calendar v-model:date="date" :events="events" @event-click="open" />
 * ```
 */
export const Calendar: <Event extends CalendarEventData>(
  props: CalendarProps<Event>,
) => GenericResult<CalendarProps<Event>, CalendarSlots<Event>> = /* @__PURE__ */ define(
  'Calendar',
  rootProps,
  ['update:date', 'update:view', 'update:timeZone'],
  (props, { attrs, slots, emit }) =>
    () =>
      h(
        CalendarRoot as never,
        {
          ...props,
          ...attrs,
          'onUpdate:date': (date: unknown) => emit('update:date', date),
          'onUpdate:view': (view: unknown) => emit('update:view', view),
          'onUpdate:timeZone': (zone: unknown) => emit('update:timeZone', zone),
        },
        { default: () => h(CalendarWhole, { content: slots.event }) },
      ),
)
