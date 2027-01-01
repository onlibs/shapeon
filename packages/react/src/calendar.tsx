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
  type CalendarRuntime,
  type CalendarWeekdayView,
  type CalendarWeekView,
  calendarOptionKeys,
  connectCalendar,
  createCalendarRuntime,
  type CalendarDayProps as DayPartProps,
  type CalendarEventProps as EventPartProps,
  type IsoDate,
  missingRoot,
  splitProps,
  type CalendarWeekdayProps as WeekdayPartProps,
  type CalendarWeekProps as WeekPartProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useHydrated } from './internal/popup'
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
export type UseCalendarReturn<Event extends CalendarEventData = CalendarEventData> = CalendarApi<
  Event,
  HTMLAttributes<HTMLElement>
>

// The focus moves to the day the keys went to before the page is painted.
const useIsomorphicLayoutEffect = typeof document === 'undefined' ? () => {} : useLayoutEffect

/** The calendar without components. Spread the attributes on your own elements. */
export function useCalendar<Event extends CalendarEventData>(
  options: UseCalendarOptions<Event>,
): UseCalendarReturn<Event> {
  const { onDateChange, ...rest } = options
  const id = `${useId()}-calendar`
  const texts = useTexts()
  const [own, setOwn] = useState(rest.defaultDate)
  const [focus, setFocus] = useState<{ day: IsoDate | null; item: string | null }>({
    day: null,
    item: null,
  })
  const [expanded, setExpanded] = useState<string[]>([])
  const mounted = useHydrated()
  const runtime = useRef<CalendarRuntime | null>(null)
  if (!runtime.current) runtime.current = createCalendarRuntime()
  const api = connectCalendar<Event, HTMLAttributes<HTMLElement>>(
    {
      id,
      date: rest.date !== undefined ? rest.date : own,
      focused: focus.day,
      item: focus.item,
      expanded,
      options: rest,
      texts,
      mounted,
    },
    {
      setDate: (date) => {
        setOwn(date)
        onDateChange?.(date)
      },
      setFocused: (day, item) => setFocus({ day, item }),
      setExpanded,
    },
    runtime.current,
    normalizeProps,
  )
  useIsomorphicLayoutEffect(() => api.settle())
  return madeIn(api, undefined, options)
}

const CalendarContext = /* @__PURE__ */ createContext<UseCalendarReturn | null>(null)

/** What the simple form draws in each event, when it is given. */
const EventContentContext = /* @__PURE__ */ createContext<
  ((event: CalendarEventView) => ReactNode) | undefined
>(undefined)

function useCalendarContext(part: string): UseCalendarReturn {
  const context = useContext(CalendarContext)
  if (!context) throw missingRoot(part, 'CalendarRoot')
  return context
}

export type CalendarRootProps<Event extends CalendarEventData = CalendarEventData> = OptionsOrApi<
  UseCalendarOptions<Event>,
  UseCalendarReturn<Event>
> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseCalendarOptions | 'api'>

const rootKeys: Record<keyof UseCalendarOptions, true> = {
  ...calendarOptionKeys,
  onDateChange: true,
}

/**
 * Holds the state. Renders a `<div>` with how the keys work for screen readers; without children,
 * the header and the month.
 */
export const CalendarRoot: <Event extends CalendarEventData>(
  props: CalendarRootProps<Event>,
) => ReactNode = /* @__PURE__ */ definePart('CalendarRoot', (props, ref) => {
  const { api: given, children, ...own } = props as CalendarRootProps & { children?: ReactNode }
  const [options, rest] = splitProps<UseCalendarOptions>(own, rootKeys)
  const api = useGiven('CalendarRoot', given, useCalendar, options) as UseCalendarReturn
  return (
    <CalendarContext.Provider value={api}>
      {renderPart(
        'div',
        rest,
        { ...api.getRootProps() },
        ref,
        <>
          {children ?? (
            <>
              <CalendarHeader />
              <CalendarGrid />
            </>
          )}
          <div {...api.getInstructionsProps()}>{api.instructions}</div>
        </>,
      )}
    </CalendarContext.Provider>
  )
}) as never

export type CalendarHeaderProps = PartProps<'div'>

/**
 * The bar above the month. Without children: `CalendarTodayTrigger`, `CalendarPrevTrigger`,
 * `CalendarNextTrigger` and `CalendarTitle`.
 */
export const CalendarHeader: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarHeader',
  (props, ref) => {
    const api = useCalendarContext('CalendarHeader')
    return renderPart(
      'div',
      props,
      { ...api.getHeaderProps() },
      ref,
      <>
        <CalendarTodayTrigger />
        <CalendarPrevTrigger />
        <CalendarNextTrigger />
        <CalendarTitle />
      </>,
    )
  },
)

export type CalendarTitleProps = PartProps<'div'>

/** The month shown, `January 2027`: it names the month for screen readers and says when it changes. */
export const CalendarTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarTitle',
  (props, ref) => {
    const api = useCalendarContext('CalendarTitle')
    return renderPart('div', props, { ...api.getTitleProps() }, ref, api.title)
  },
)

export type CalendarPrevTriggerProps = PartProps<'button'>

/** The button to the month before. Named for screen readers; `‹` without children. */
export const CalendarPrevTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarPrevTrigger',
  (props, ref) => {
    const api = useCalendarContext('CalendarPrevTrigger')
    return renderPart('button', props, { ...api.getPrevTriggerProps() }, ref, '‹')
  },
)

export type CalendarNextTriggerProps = PartProps<'button'>

/** The button to the month after. Named for screen readers; `›` without children. */
export const CalendarNextTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarNextTrigger',
  (props, ref) => {
    const api = useCalendarContext('CalendarNextTrigger')
    return renderPart('button', props, { ...api.getNextTriggerProps() }, ref, '›')
  },
)

export type CalendarTodayTriggerProps = PartProps<'button'>

/** The button to the month of today. Without children, the word of the texts: `Today`. */
export const CalendarTodayTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarTodayTrigger',
  (props, ref) => {
    const api = useCalendarContext('CalendarTodayTrigger')
    const texts = useTexts()
    return renderPart('button', props, { ...api.getTodayTriggerProps() }, ref, texts.calendar.today)
  },
)

export type CalendarGridProps = PartProps<'div'>

/** The month: a grid of its weeks. Without children, the days of the week, then each week. */
export const CalendarGrid: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarGrid',
  (props, ref) => {
    const api = useCalendarContext('CalendarGrid')
    return renderPart(
      'div',
      props,
      { ...api.getGridProps() },
      ref,
      <>
        <div {...api.getHeadProps()}>
          {api.weekdays.map((weekday) => (
            <CalendarWeekday key={weekday.weekday} weekday={weekday} />
          ))}
        </div>
        {api.weeks.map((week) => (
          <CalendarWeek key={week.key} week={week} />
        ))}
      </>,
    )
  },
)

export type CalendarWeekdayProps = PartProps<'div', WeekdayPartProps>

/** A day of the week in the head of the month: its short name, and its whole name for screen readers. */
export const CalendarWeekday: PartComponent<'div', WeekdayPartProps> = /* @__PURE__ */ definePart<
  'div',
  WeekdayPartProps
>('CalendarWeekday', (props, ref) => {
  const { weekday, ...rest } = props as WeekdayPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarWeekday')
  return renderPart('div', rest, { ...api.getWeekdayProps(weekday) }, ref, weekday.short)
})

export type CalendarWeekProps = PartProps<'div', WeekPartProps>

/** One week: a row of the grid. Give it its `week`; without children, its days. */
export const CalendarWeek: PartComponent<'div', WeekPartProps> = /* @__PURE__ */ definePart<
  'div',
  WeekPartProps
>('CalendarWeek', (props, ref) => {
  const { week, ...rest } = props as WeekPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarWeek')
  return renderPart(
    'div',
    rest,
    { ...api.getWeekProps({ week }) },
    ref,
    week.days.map((day) => <CalendarDay key={day.date} day={day} />),
  )
})

export type CalendarDayProps = PartProps<'div', DayPartProps>

/**
 * One day: a cell of the grid. Give it its `day`; without children, its number, which the arrow
 * keys move to, the events drawn from it, and its "+2 more".
 */
export const CalendarDay: PartComponent<'div', DayPartProps> = /* @__PURE__ */ definePart<
  'div',
  DayPartProps
>('CalendarDay', (props, ref) => {
  const { day, ...rest } = props as DayPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarDay')
  return renderPart(
    'div',
    rest,
    { ...api.getDayProps({ day }) },
    ref,
    <>
      <CalendarDayNumber day={day} />
      {day.events.map((event) => (
        <CalendarEvent key={event.key} event={event} />
      ))}
      {day.more > 0 && <CalendarMore day={day} />}
    </>,
  )
})

export type CalendarDayNumberProps = PartProps<'button', DayPartProps>

/**
 * The number of a day in its cell: the button the arrow keys move to, named by its whole date.
 * Give it its `day`.
 */
export const CalendarDayNumber: PartComponent<'button', DayPartProps> = /* @__PURE__ */ definePart<
  'button',
  DayPartProps
>('CalendarDayNumber', (props, ref) => {
  const { day, ...rest } = props as DayPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarDayNumber')
  return renderPart('button', rest, { ...api.getDayNumberProps({ day }) }, ref, day.day)
})

export type CalendarEventProps = PartProps<'button', EventPartProps>

/**
 * One event on a week: a button, from its first day in the week across the days it covers. Give
 * it its `event`; without children, its name and its time.
 */
export const CalendarEvent: PartComponent<'button', EventPartProps> = /* @__PURE__ */ definePart<
  'button',
  EventPartProps
>('CalendarEvent', (props, ref) => {
  const { event, ...rest } = props as EventPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarEvent')
  const content = useContext(EventContentContext)
  // Built only when it is drawn: children of the app replace it.
  const drawn =
    rest.children !== undefined ? undefined : content ? (
      content(event)
    ) : (
      <>
        <span {...api.getEventTitleProps({ event })}>{event.event.label}</span>
        {/* A space between: its words are two, as it is read and as it is said. */}
        {event.time && (
          <>
            {' '}
            <span {...api.getEventTimeProps({ event })}>{event.time}</span>
          </>
        )}
      </>
    )
  return renderPart('button', rest, { ...api.getEventProps({ event }) }, ref, drawn)
})

export type CalendarMoreProps = PartProps<'button', DayPartProps>

/**
 * The button of a day whose events do not all fit: `+2 more` shows the whole week, then says
 * `Show less`. Give it its `day`.
 */
export const CalendarMore: PartComponent<'button', DayPartProps> = /* @__PURE__ */ definePart<
  'button',
  DayPartProps
>('CalendarMore', (props, ref) => {
  const { day, ...rest } = props as DayPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarMore')
  return renderPart('button', rest, { ...api.getMoreProps({ day }) }, ref, api.moreText(day))
})

export type CalendarProps<Event extends CalendarEventData = CalendarEventData> =
  CalendarRootProps<Event> & {
    /** Content of an event. Default: its name, and its time for an event of one day. */
    renderEvent?: ((event: CalendarEventView<Event>) => ReactNode) | undefined
  }

/**
 * A whole calendar in one element: the month of a day, with its events.
 *
 * @example
 * ```tsx
 * <Calendar events={events} date={date} onDateChange={setDate} onEventClick={open} />
 * ```
 */
export function Calendar<Event extends CalendarEventData>({
  renderEvent,
  ...root
}: CalendarProps<Event>): ReactNode {
  return (
    <EventContentContext.Provider value={renderEvent as never}>
      <CalendarRoot {...(root as CalendarRootProps<Event>)} />
    </EventContentContext.Provider>
  )
}
