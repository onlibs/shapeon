/**
 * A calendar of events: the month of a day, with the events on its days. An event of several
 * days runs as one bar across them; the events that do not fit a day are counted in its
 * "+2 more", which shows the whole week.
 *
 * @packageDocumentation
 */

import {
  type CalendarApi,
  type CalendarDayView,
  type CalendarEventData,
  type CalendarEventView,
  type CalendarOptions,
  type CalendarWeekdayView,
  type CalendarWeekView,
  connectCalendar,
  createCalendarRuntime,
  type IsoDate,
  missingRoot,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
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
  CalendarDayView,
  CalendarEventData,
  CalendarEventView,
  CalendarOptions,
  CalendarWeekdayView,
  CalendarWeekView,
  IsoDate,
}

export interface UseCalendarOptions<Event extends CalendarEventData = CalendarEventData>
  extends CalendarOptions<Event> {
  /** Called with the day the calendar goes to: the month before or after, today, or a day the keys went to. */
  onDateChange?: ((date: IsoDate) => void) | undefined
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
  const focused = shallowRef<IsoDate | null>(null)
  const item = shallowRef<string | null>(null)
  const expanded = shallowRef<string[]>([])
  const mounted = useMounted()
  const runtime = createCalendarRuntime()
  const api = computed(() => {
    const { onDateChange: _, ...rest } = toValue(options)
    return connectCalendar<Event, HTMLAttributes>(
      {
        id,
        date: rest.date !== undefined ? rest.date : own.value,
        focused: focused.value,
        item: item.value,
        expanded: expanded.value,
        options: rest,
        texts: texts.value,
        mounted: mounted.value,
      },
      {
        setDate: (date) => {
          own.value = date
          toValue(options).onDateChange?.(date)
        },
        setFocused: (day, key) => {
          focused.value = day
          item.value = key
        },
        setExpanded: (weeks) => {
          expanded.value = weeks
        },
      },
      runtime,
      normalizeProps,
    )
  })
  // The focus moves to the day the keys went to once it is drawn.
  watch(api, (now) => now.settle(), { flush: 'post' })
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
  locale: anyProp,
  startOfWeek: anyProp,
  hourCycle: anyProp,
  maxEvents: anyProp,
  onEventClick: anyProp,
}

export interface CalendarRootOptions<Event extends CalendarEventData = CalendarEventData>
  extends CalendarOptions<Event>,
    GivenApi<UseCalendarReturn<Event>> {
  /** The day the calendar goes to, for `v-model:date`. */
  'onUpdate:date'?: ((date: IsoDate) => void) | undefined
}

export type CalendarRootProps<Event extends CalendarEventData = CalendarEventData> = PartProps<
  'div',
  OptionsOrApi<CalendarRootOptions<Event>, UseCalendarReturn<Event>>
>

/**
 * Holds the state. Renders a `<div>` with how the keys work for screen readers; without a slot,
 * the header and the month.
 */
export const CalendarRoot: <Event extends CalendarEventData>(
  props: CalendarRootProps<Event>,
) => GenericResult<CalendarRootProps<Event>, DefaultSlot> = /* @__PURE__ */ define(
  'CalendarRoot',
  rootProps,
  ['update:date'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('CalendarRoot', props, () =>
      useCalendar(() => {
        const { as: _, api: _api, ...options } = props
        return {
          ...(options as unknown as CalendarOptions),
          onDateChange: (date) => emit('update:date', date),
        }
      }),
    )
    provide(calendarKey, api)
    return () => {
      const calendar = api.value
      return renderPart('div', props.as, attrs, raw(calendar.getRootProps()), () => [
        slots.default ? slots.default() : [h(CalendarHeader), h(CalendarGrid)],
        h('div', raw(calendar.getInstructionsProps()), calendar.instructions),
      ])
    }
  },
)

/** A part with no props of its own, whose attributes and default content come from the api. */
function simplePart<Tag extends 'div' | 'button' | 'span'>(
  name: string,
  tag: Tag,
  own: (api: CalendarApi<CalendarEventData, HTMLAttributes>) => HTMLAttributes,
  fallback: (api: CalendarApi<CalendarEventData, HTMLAttributes>) => VNodeChild,
): PartComponent<Tag> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const api = useCalendarContext(name)
    return () =>
      renderPart(
        tag,
        props.as,
        attrs,
        raw(own(api.value as never)),
        slots.default ?? (() => fallback(api.value as never)),
      )
  })
}

export type CalendarHeaderProps = PartProps<'div'>

/**
 * The bar above the month. Without a slot: `CalendarTodayTrigger`, `CalendarPrevTrigger`,
 * `CalendarNextTrigger` and `CalendarTitle`.
 */
export const CalendarHeader: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarHeader',
  'div',
  (api) => api.getHeaderProps(),
  () => [h(CalendarTodayTrigger), h(CalendarPrevTrigger), h(CalendarNextTrigger), h(CalendarTitle)],
)

export type CalendarTitleProps = PartProps<'div'>

/** The month shown, `January 2027`: it names the month for screen readers and says when it changes. */
export const CalendarTitle: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarTitle',
  'div',
  (api) => api.getTitleProps(),
  (api) => api.title,
)

export type CalendarPrevTriggerProps = PartProps<'button'>

/** The button to the month before. Named for screen readers; `‹` without a slot. */
export const CalendarPrevTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarPrevTrigger',
  'button',
  (api) => api.getPrevTriggerProps(),
  () => '‹',
)

export type CalendarNextTriggerProps = PartProps<'button'>

/** The button to the month after. Named for screen readers; `›` without a slot. */
export const CalendarNextTrigger: PartComponent<'button'> = /* @__PURE__ */ simplePart(
  'CalendarNextTrigger',
  'button',
  (api) => api.getNextTriggerProps(),
  () => '›',
)

export type CalendarTodayTriggerProps = PartProps<'button'>

/** The button to the month of today. Without a slot, the word of the texts: `Today`. */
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

export type CalendarGridProps = PartProps<'div'>

/** The month: a grid of its weeks. Without a slot, the days of the week, then each week. */
export const CalendarGrid: PartComponent<'div'> = /* @__PURE__ */ simplePart(
  'CalendarGrid',
  'div',
  (api) => api.getGridProps(),
  (api) => [
    h(
      'div',
      raw(api.getHeadProps()),
      api.weekdays.map((weekday) => h(CalendarWeekday, { key: weekday.weekday, weekday })),
    ),
    api.weeks.map((week) => h(CalendarWeek, { key: week.key, week })),
  ],
)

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

/** One week: a row of the grid. Give it its `week`; without a slot, its days. */
export const CalendarWeek: PartComponent<'div', { week: CalendarWeekView }> =
  /* @__PURE__ */ define('CalendarWeek', { week: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarWeek')
    return () => {
      const week = props.week as CalendarWeekView
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getWeekProps({ week })),
        slots.default ?? (() => week.days.map((day) => h(CalendarDay, { key: day.date, day }))),
      )
    }
  })

export type CalendarDayProps = PartProps<'div', { day: CalendarDayView }>

/**
 * One day: a cell of the grid. Give it its `day`; without a slot, its number, which the arrow
 * keys move to, the events drawn from it, and its "+2 more".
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
 * The number of a day in its cell: the button the arrow keys move to, named by its whole date.
 * Give it its `day`.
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
 * One event on a week: a button, from its first day in the week across the days it covers. Give
 * it its `event`; without a slot, its name and its time.
 */
export const CalendarEvent: PartComponent<'button', { event: CalendarEventView }> =
  /* @__PURE__ */ define('CalendarEvent', { event: anyProp }, [], (props, { attrs, slots }) => {
    const api = useCalendarContext('CalendarEvent')
    const content = inject(eventSlotKey, () => undefined)
    return () => {
      const event = props.event as CalendarEventView
      const slot = content()
      const calendar = api.value
      return renderPart(
        'button',
        props.as,
        attrs,
        raw(calendar.getEventProps({ event })),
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
                ]),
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
 * A whole calendar in one element: the month of a day, with its events.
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
  ['update:date'],
  (props, { attrs, slots, emit }) =>
    () =>
      h(
        CalendarRoot as never,
        {
          ...props,
          ...attrs,
          'onUpdate:date': (date: unknown) => emit('update:date', date),
        },
        { default: () => h(CalendarWhole, { content: slots.event }) },
      ),
)
