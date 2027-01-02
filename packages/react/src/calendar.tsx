/**
 * A calendar of events: the month, the week or the day of a day, with its events. In a month, an
 * event of several days runs as one bar across them, and the events that do not fit a day are
 * counted in its "+2 more", which shows the whole week. A week or a day has the times of its days,
 * with the events that overlap side by side. A year has its months, with a dot on each day with
 * events; a day opens it. With `onEventChange`, a drag or the keys move an event or change its end;
 * with `onEventCreate`, a drag over empty times makes a new one, named in a dialog; with
 * `onEventDelete`, the button on an event, or Delete on it, deletes it; with `onEventUpdate`, a
 * click on an event opens its editor, which renames it; with `timeZonePicker`, a button in the
 * header opens a list of time zones to show the events in.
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
  type CalendarRuntime,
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
  calendarOptionKeys,
  connectCalendar,
  createCalendarRuntime,
  type CalendarDayProps as DayPartProps,
  type CalendarEventProps as EventPartProps,
  type IsoDate,
  type CalendarMonthProps as MonthPartProps,
  missingRoot,
  splitProps,
  stopCalendar,
  type CalendarViewTriggerProps as ViewTriggerPartProps,
  type CalendarWeekdayProps as WeekdayPartProps,
  type CalendarWeekProps as WeekPartProps,
  type CalendarZoneOptionProps as ZoneOptionPartProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  Fragment,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { inert } from './internal/inert'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useHydrated } from './internal/popup'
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
  const { onDateChange, onViewChange, onTimeZoneChange, ...rest } = options
  const id = `${useId()}-calendar`
  const texts = useTexts()
  const [own, setOwn] = useState(rest.defaultDate)
  const [ownView, setOwnView] = useState(rest.defaultView)
  const [ownZone, setOwnZone] = useState(rest.defaultTimeZone)
  const [focus, setFocus] = useState<{ day: IsoDate | null; item: string | null }>({
    day: null,
    item: null,
  })
  const [expanded, setExpanded] = useState<string[]>([])
  const [drag, setDrag] = useState<CalendarDrag | null>(null)
  const [pending, setPending] = useState<ReadonlyMap<string, CalendarPlace>>(() => new Map())
  const [question, setQuestion] = useState<CalendarQuestionState | null>(null)
  const [creating, setCreating] = useState<CalendarCreating | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [zonePicker, setZonePicker] = useState<CalendarZonePicking | null>(null)
  const [announcement, announce] = useState('')
  const mounted = useHydrated()
  const runtime = useRef<CalendarRuntime | null>(null)
  if (!runtime.current) runtime.current = createCalendarRuntime()
  const api = connectCalendar<Event, HTMLAttributes<HTMLElement>>(
    {
      id,
      date: rest.date !== undefined ? rest.date : own,
      view: rest.view !== undefined ? rest.view : ownView,
      focused: focus.day,
      item: focus.item,
      expanded,
      options: { ...rest, timeZone: rest.timeZone !== undefined ? rest.timeZone : ownZone },
      texts,
      mounted,
      drag,
      pending,
      question,
      creating,
      editing,
      zonePicker,
      announcement,
    },
    {
      setDate: (date) => {
        setOwn(date)
        onDateChange?.(date)
      },
      setView: (view) => {
        setOwnView(view)
        onViewChange?.(view)
      },
      setFocused: (day, item) => setFocus({ day, item }),
      setExpanded,
      setDrag,
      setPending,
      setQuestion,
      setCreating,
      setEditing,
      setZonePicker,
      setTimeZone: (zone) => {
        setOwnZone(zone)
        onTimeZoneChange?.(zone)
      },
      announce,
    },
    runtime.current,
    normalizeProps,
  )
  useIsomorphicLayoutEffect(() => api.settle())
  // A drag going on when the calendar leaves the page stops with it.
  useEffect(() => {
    const own = runtime.current
    return () => {
      if (own) stopCalendar(own)
    }
  }, [])
  // The line of now moves on with each minute, in the times of a week or a day.
  const [, setMinute] = useState(0)
  const timed = mounted && (api.view === 'week' || api.view === 'day')
  useEffect(() => {
    if (!timed) return
    let timer: ReturnType<typeof setTimeout>
    const next = () => {
      timer = setTimeout(
        () => {
          setMinute((count) => count + 1)
          next()
        },
        60_000 - (Date.now() % 60_000),
      )
    }
    next()
    return () => clearTimeout(timer)
  }, [timed])
  // While the calendar asks, its header and grid wait: inert in the words of this React.
  const waiting = <Props extends { inert?: unknown }>(props: Props): Props =>
    props.inert ? { ...props, inert } : props
  return madeIn(
    {
      ...api,
      getHeaderProps: () => waiting(api.getHeaderProps()),
      getGridProps: () => waiting(api.getGridProps()),
    },
    undefined,
    options,
  )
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
  onViewChange: true,
  onTimeZoneChange: true,
}

/**
 * Holds the state. Renders a `<div>` with how the keys work for screen readers; without children,
 * the header and the grid.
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
          {api.question && <CalendarQuestion />}
          {api.newEvent && <CalendarNewEvent />}
          {api.editor && <CalendarEditor />}
          {api.zonePicker && <CalendarZonePicker />}
          <div {...api.getInstructionsProps()}>{api.instructions}</div>
          <div {...api.getStatusProps()}>{api.announcement}</div>
        </>,
      )}
    </CalendarContext.Provider>
  )
}) as never

export type CalendarHeaderProps = PartProps<'div'>

/**
 * The bar above the grid. Without children: `CalendarTodayTrigger`, `CalendarPrevTrigger`,
 * `CalendarNextTrigger`, `CalendarTitle`, `CalendarZoneTrigger` with `timeZonePicker`, and
 * `CalendarViews` when there are views to choose.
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
        {api.zoneTrigger && <CalendarZoneTrigger />}
        {api.views.length > 1 && <CalendarViews />}
      </>,
    )
  },
)

export type CalendarTitleProps = PartProps<'div'>

/**
 * What is shown, `January 2027`, or the day of a day: it names the grid for screen readers and
 * says when it changes.
 */
export const CalendarTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarTitle',
  (props, ref) => {
    const api = useCalendarContext('CalendarTitle')
    return renderPart('div', props, { ...api.getTitleProps() }, ref, api.title)
  },
)

export type CalendarPrevTriggerProps = PartProps<'button'>

/** The button to the month, the week or the day before. Named for screen readers; `‹` without children. */
export const CalendarPrevTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarPrevTrigger',
  (props, ref) => {
    const api = useCalendarContext('CalendarPrevTrigger')
    return renderPart('button', props, { ...api.getPrevTriggerProps() }, ref, '‹')
  },
)

export type CalendarNextTriggerProps = PartProps<'button'>

/** The button to the month, the week or the day after. Named for screen readers; `›` without children. */
export const CalendarNextTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarNextTrigger',
  (props, ref) => {
    const api = useCalendarContext('CalendarNextTrigger')
    return renderPart('button', props, { ...api.getNextTriggerProps() }, ref, '›')
  },
)

export type CalendarTodayTriggerProps = PartProps<'button'>

/** The button to today. Without children, the word of the texts: `Today`. */
export const CalendarTodayTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarTodayTrigger',
  (props, ref) => {
    const api = useCalendarContext('CalendarTodayTrigger')
    const texts = useTexts()
    return renderPart('button', props, { ...api.getTodayTriggerProps() }, ref, texts.calendar.today)
  },
)

export type CalendarViewsProps = PartProps<'div'>

/** The buttons of the views: a group. Without children, a `CalendarViewTrigger` for each of `views`. */
export const CalendarViews: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarViews',
  (props, ref) => {
    const api = useCalendarContext('CalendarViews')
    return renderPart(
      'div',
      props,
      { ...api.getViewsProps() },
      ref,
      api.views.map((view) => <CalendarViewTrigger key={view} view={view} />),
    )
  },
)

export type CalendarQuestionProps = PartProps<'div'>

/**
 * The question of which times to change, when a time of an event that repeats is moved: a dialog,
 * drawn while it is asked. Without children, `CalendarQuestionTitle`, a `CalendarQuestionChoice`
 * for each answer there is, and `CalendarQuestionCancel`.
 */
export const CalendarQuestion: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarQuestion',
  (props, ref) => {
    const api = useCalendarContext('CalendarQuestion')
    if (!api.question) return null
    return renderPart(
      'div',
      props,
      { ...api.getQuestionProps() },
      ref,
      <>
        <CalendarQuestionTitle />
        {api.question.choices.map((choice) => (
          <CalendarQuestionChoice key={choice.scope} scope={choice.scope} />
        ))}
        <CalendarQuestionCancel />
      </>,
    )
  },
)

export type CalendarQuestionTitleProps = PartProps<'div'>

/** The title of the question, which names it. Without children, the words of the texts. */
export const CalendarQuestionTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarQuestionTitle',
  (props, ref) => {
    const api = useCalendarContext('CalendarQuestionTitle')
    return renderPart('div', props, { ...api.getQuestionTitleProps() }, ref, api.question?.title)
  },
)

export type CalendarQuestionChoiceProps = PartProps<'button', ChoicePartProps>

/**
 * An answer of the question: which times change. Give it its `scope`; without children, the words
 * of the texts: `This event`.
 */
export const CalendarQuestionChoice: PartComponent<'button', ChoicePartProps> =
  /* @__PURE__ */ definePart<'button', ChoicePartProps>('CalendarQuestionChoice', (props, ref) => {
    const { scope, ...rest } = props as ChoicePartProps & Record<string, unknown>
    const api = useCalendarContext('CalendarQuestionChoice')
    const label = api.question?.choices.find((one) => one.scope === scope)?.label
    return renderPart('button', rest, { ...api.getQuestionChoiceProps({ scope }) }, ref, label)
  })

export type CalendarQuestionCancelProps = PartProps<'button'>

/** The button that calls the move off. Without children, the word of the texts: `Cancel`. */
export const CalendarQuestionCancel: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarQuestionCancel',
  (props, ref) => {
    const api = useCalendarContext('CalendarQuestionCancel')
    return renderPart(
      'button',
      props,
      { ...api.getQuestionCancelProps() },
      ref,
      api.question?.cancel,
    )
  },
)

export type CalendarEditorProps = PartProps<'div'>

/**
 * The editor of an event, drawn while it is open: a click on an event, or Enter on it, opens it.
 * Without children, `CalendarEditorTitle`, `CalendarEditorWhen` and `CalendarEditorForm`.
 */
export const CalendarEditor: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarEditor',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditor')
    if (!api.editor) return null
    return renderPart(
      'div',
      props,
      { ...api.getEditorProps() },
      ref,
      <>
        <CalendarEditorTitle />
        <CalendarEditorWhen />
        <CalendarEditorForm />
      </>,
    )
  },
)

export type CalendarEditorTitleProps = PartProps<'div'>

/** The title of the editor, which names it. Without children, the words of the texts: `Edit event`. */
export const CalendarEditorTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarEditorTitle',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditorTitle')
    return renderPart('div', props, { ...api.getEditorTitleProps() }, ref, api.editor?.title)
  },
)

export type CalendarEditorWhenProps = PartProps<'div'>

/** The day and times of the event, which describe the editor. */
export const CalendarEditorWhen: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarEditorWhen',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditorWhen')
    return renderPart('div', props, { ...api.getEditorWhenProps() }, ref, api.editor?.when)
  },
)

export type CalendarEditorFormProps = PartProps<'form'>

/**
 * The form of the editor: Enter or its button gives the app the new name. Without children,
 * `CalendarEditorInput`, `CalendarEditorSubmit`, `CalendarEditorDelete` (with `onEventDelete`)
 * and `CalendarEditorCancel`.
 */
export const CalendarEditorForm: PartComponent<'form'> = /* @__PURE__ */ definePart<'form'>(
  'CalendarEditorForm',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditorForm')
    return renderPart(
      'form',
      props,
      { ...api.getEditorFormProps() },
      ref,
      <>
        <CalendarEditorInput />
        <CalendarEditorSubmit />
        {api.editor?.deletable && <CalendarEditorDelete />}
        <CalendarEditorCancel />
      </>,
    )
  },
)

export type CalendarEditorInputProps = PartProps<'input'>

/** The field of the name: an `<input>` that keeps its own text, opened with the event's name. */
export const CalendarEditorInput: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'CalendarEditorInput',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditorInput')
    return renderPart('input', props, { ...api.getEditorInputProps() }, ref)
  },
)

export type CalendarEditorSubmitProps = PartProps<'button'>

/** The button that gives the app the new name. Without children, the word of the texts: `Save`. */
export const CalendarEditorSubmit: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarEditorSubmit',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditorSubmit')
    return renderPart('button', props, { ...api.getEditorSubmitProps() }, ref, api.editor?.submit)
  },
)

export type CalendarEditorDeleteProps = PartProps<'button'>

/** The button that deletes the event, with `onEventDelete`. Without children: `Delete`. */
export const CalendarEditorDelete: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarEditorDelete',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditorDelete')
    return renderPart('button', props, { ...api.getEditorDeleteProps() }, ref, api.editor?.delete)
  },
)

export type CalendarEditorCancelProps = PartProps<'button'>

/** The button that closes the editor with the name as it was. Without children: `Cancel`. */
export const CalendarEditorCancel: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarEditorCancel',
  (props, ref) => {
    const api = useCalendarContext('CalendarEditorCancel')
    return renderPart('button', props, { ...api.getEditorCancelProps() }, ref, api.editor?.cancel)
  },
)

export type CalendarZoneTriggerProps = PartProps<'button'>

/**
 * With `timeZonePicker`: the button that opens the time zone picker, named for screen readers
 * with the calendar's zone. Without children, the zone and its offset: `Tashkent (UTC+5)`.
 */
export const CalendarZoneTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarZoneTrigger',
  (props, ref) => {
    const api = useCalendarContext('CalendarZoneTrigger')
    return renderPart('button', props, { ...api.getZoneTriggerProps() }, ref, api.zoneTrigger?.text)
  },
)

export type CalendarZonePickerProps = PartProps<'div'>

/**
 * The time zone picker, drawn while it is open, over the middle of the calendar. Without
 * children, `CalendarZonePickerTitle`, `CalendarZonePickerInput`, `CalendarZonePickerList`,
 * `CalendarZonePickerEmpty` when no zone matches, and `CalendarZonePickerCancel`.
 */
export const CalendarZonePicker: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarZonePicker',
  (props, ref) => {
    const api = useCalendarContext('CalendarZonePicker')
    if (!api.zonePicker) return null
    return renderPart(
      'div',
      props,
      { ...api.getZonePickerProps() },
      ref,
      <>
        <CalendarZonePickerTitle />
        <CalendarZonePickerInput />
        <CalendarZonePickerList />
        {api.zonePicker.choices.length === 0 && <CalendarZonePickerEmpty />}
        <CalendarZonePickerCancel />
      </>,
    )
  },
)

export type CalendarZonePickerTitleProps = PartProps<'div'>

/** The title of the picker, which names it. Without children, the words of the texts: `Time zone`. */
export const CalendarZonePickerTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarZonePickerTitle',
  (props, ref) => {
    const api = useCalendarContext('CalendarZonePickerTitle')
    return renderPart(
      'div',
      props,
      { ...api.getZonePickerTitleProps() },
      ref,
      api.zonePicker?.title,
    )
  },
)

export type CalendarZonePickerInputProps = PartProps<'input'>

/**
 * The search field: the list keeps the zones whose city, name or offset has what is typed. The
 * arrow keys and Page Up and Page Down go through them, and Enter chooses one.
 */
export const CalendarZonePickerInput: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'CalendarZonePickerInput',
  (props, ref) => {
    const api = useCalendarContext('CalendarZonePickerInput')
    return renderPart('input', props, { ...api.getZonePickerInputProps() }, ref)
  },
)

export type CalendarZonePickerListProps = PartProps<'div'>

/** The zones that match. Without children, a `CalendarZoneOption` for each of them. */
export const CalendarZonePickerList: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarZonePickerList',
  (props, ref) => {
    const api = useCalendarContext('CalendarZonePickerList')
    return renderPart(
      'div',
      props,
      { ...api.getZonePickerListProps() },
      ref,
      api.zonePicker?.choices.map((choice) => (
        <CalendarZoneOption key={choice.timeZone} choice={choice} />
      )),
    )
  },
)

export type CalendarZoneOptionProps = PartProps<'div', ZoneOptionPartProps>

/**
 * A zone of the list: a click chooses it. Give it its `choice`; without children,
 * `CalendarZoneOptionName` and `CalendarZoneOptionOffset`, a space apart, as a screen reader
 * says them: `Tashkent UTC+5`.
 */
export const CalendarZoneOption: PartComponent<'div', ZoneOptionPartProps> =
  /* @__PURE__ */ definePart<'div', ZoneOptionPartProps>('CalendarZoneOption', (props, ref) => {
    const { choice, ...rest } = props as ZoneOptionPartProps & Record<string, unknown>
    const api = useCalendarContext('CalendarZoneOption')
    return renderPart(
      'div',
      rest,
      { ...api.getZoneOptionProps({ choice }) },
      ref,
      <>
        <CalendarZoneOptionName choice={choice} /> <CalendarZoneOptionOffset choice={choice} />
      </>,
    )
  })

export type CalendarZoneOptionNameProps = PartProps<'span', ZoneOptionPartProps>

/** The name of a zone of the list: its city, or its name in the texts. Give it its `choice`. */
export const CalendarZoneOptionName: PartComponent<'span', ZoneOptionPartProps> =
  /* @__PURE__ */ definePart<'span', ZoneOptionPartProps>(
    'CalendarZoneOptionName',
    (props, ref) => {
      const { choice, ...rest } = props as ZoneOptionPartProps & Record<string, unknown>
      const api = useCalendarContext('CalendarZoneOptionName')
      return renderPart('span', rest, { ...api.getZoneOptionNameProps() }, ref, choice.name)
    },
  )

export type CalendarZoneOptionOffsetProps = PartProps<'span', ZoneOptionPartProps>

/** The offset of a zone of the list on the first day shown: `UTC+5`. Give it its `choice`. */
export const CalendarZoneOptionOffset: PartComponent<'span', ZoneOptionPartProps> =
  /* @__PURE__ */ definePart<'span', ZoneOptionPartProps>(
    'CalendarZoneOptionOffset',
    (props, ref) => {
      const { choice, ...rest } = props as ZoneOptionPartProps & Record<string, unknown>
      const api = useCalendarContext('CalendarZoneOptionOffset')
      return renderPart('span', rest, { ...api.getZoneOptionOffsetProps() }, ref, choice.offset)
    },
  )

export type CalendarZonePickerEmptyProps = PartProps<'div'>

/** Drawn when no zone matches. Without children, the words of the texts: `No time zone found`. */
export const CalendarZonePickerEmpty: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarZonePickerEmpty',
  (props, ref) => {
    const api = useCalendarContext('CalendarZonePickerEmpty')
    return renderPart(
      'div',
      props,
      { ...api.getZonePickerEmptyProps() },
      ref,
      api.zonePicker?.empty,
    )
  },
)

export type CalendarZonePickerCancelProps = PartProps<'button'>

/** The button that closes the picker with the zone as it was. Without children: `Cancel`. */
export const CalendarZonePickerCancel: PartComponent<'button'> =
  /* @__PURE__ */ definePart<'button'>('CalendarZonePickerCancel', (props, ref) => {
    const api = useCalendarContext('CalendarZonePickerCancel')
    return renderPart(
      'button',
      props,
      { ...api.getZonePickerCancelProps() },
      ref,
      api.zonePicker?.cancel,
    )
  })

export type CalendarNewEventProps = PartProps<'div'>

/**
 * The dialog that asks the name of a new event a drag made, drawn while it asks. Without children,
 * `CalendarNewEventTitle`, `CalendarNewEventWhen` and `CalendarNewEventForm`.
 */
export const CalendarNewEvent: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarNewEvent',
  (props, ref) => {
    const api = useCalendarContext('CalendarNewEvent')
    if (!api.newEvent) return null
    return renderPart(
      'div',
      props,
      { ...api.getNewEventProps() },
      ref,
      <>
        <CalendarNewEventTitle />
        <CalendarNewEventWhen />
        <CalendarNewEventForm />
      </>,
    )
  },
)

export type CalendarNewEventTitleProps = PartProps<'div'>

/** The title of the dialog, which names it. Without children, the words of the texts: `New event`. */
export const CalendarNewEventTitle: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarNewEventTitle',
  (props, ref) => {
    const api = useCalendarContext('CalendarNewEventTitle')
    return renderPart('div', props, { ...api.getNewEventTitleProps() }, ref, api.newEvent?.title)
  },
)

export type CalendarNewEventWhenProps = PartProps<'div'>

/** The day and times of the new event, which describe the dialog. */
export const CalendarNewEventWhen: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarNewEventWhen',
  (props, ref) => {
    const api = useCalendarContext('CalendarNewEventWhen')
    return renderPart('div', props, { ...api.getNewEventWhenProps() }, ref, api.newEvent?.when)
  },
)

export type CalendarNewEventFormProps = PartProps<'form'>

/**
 * The form of the dialog: Enter or its button gives the app the new event. Without children,
 * `CalendarNewEventInput`, `CalendarNewEventSubmit` and `CalendarNewEventCancel`.
 */
export const CalendarNewEventForm: PartComponent<'form'> = /* @__PURE__ */ definePart<'form'>(
  'CalendarNewEventForm',
  (props, ref) => {
    const api = useCalendarContext('CalendarNewEventForm')
    return renderPart(
      'form',
      props,
      { ...api.getNewEventFormProps() },
      ref,
      <>
        <CalendarNewEventInput />
        <CalendarNewEventSubmit />
        <CalendarNewEventCancel />
      </>,
    )
  },
)

export type CalendarNewEventInputProps = PartProps<'input'>

/** The field of the name: an `<input>` that keeps its own text. Give it no `value`. */
export const CalendarNewEventInput: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'CalendarNewEventInput',
  (props, ref) => {
    const api = useCalendarContext('CalendarNewEventInput')
    return renderPart('input', props, { ...api.getNewEventInputProps() }, ref)
  },
)

export type CalendarNewEventSubmitProps = PartProps<'button'>

/** The button that gives the app the new event. Without children, the word of the texts: `Add`. */
export const CalendarNewEventSubmit: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarNewEventSubmit',
  (props, ref) => {
    const api = useCalendarContext('CalendarNewEventSubmit')
    return renderPart(
      'button',
      props,
      { ...api.getNewEventSubmitProps() },
      ref,
      api.newEvent?.submit,
    )
  },
)

export type CalendarNewEventCancelProps = PartProps<'button'>

/** The button that closes the dialog with nothing made. Without children: `Cancel`. */
export const CalendarNewEventCancel: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CalendarNewEventCancel',
  (props, ref) => {
    const api = useCalendarContext('CalendarNewEventCancel')
    return renderPart(
      'button',
      props,
      { ...api.getNewEventCancelProps() },
      ref,
      api.newEvent?.cancel,
    )
  },
)

export type CalendarViewTriggerProps = PartProps<'button', ViewTriggerPartProps>

/**
 * The button of a view, pressed while it is shown. Give it its `view`; without children, the word
 * of the texts: `Week`.
 */
export const CalendarViewTrigger: PartComponent<'button', ViewTriggerPartProps> =
  /* @__PURE__ */ definePart<'button', ViewTriggerPartProps>(
    'CalendarViewTrigger',
    (props, ref) => {
      const { view, ...rest } = props as ViewTriggerPartProps & Record<string, unknown>
      const api = useCalendarContext('CalendarViewTrigger')
      const texts = useTexts()
      return renderPart(
        'button',
        rest,
        { ...api.getViewTriggerProps({ view }) },
        ref,
        texts.calendar.views[view],
      )
    },
  )

export type CalendarGridProps = PartProps<'div'>

/**
 * The grid. Without children: in a month, the days of the week, then each week; in a week or a
 * day, the head of each day, the row of whole days, then the times; in a year, each month.
 */
export const CalendarGrid: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarGrid',
  (props, ref) => {
    const api = useCalendarContext('CalendarGrid')
    const days = api.weeks[0]?.days ?? []
    return renderPart(
      'div',
      props,
      { ...api.getGridProps() },
      ref,
      api.view === 'year' ? (
        api.months.map((month) => <CalendarMonth key={month.key} month={month} />)
      ) : api.view === 'month' ? (
        <>
          <div {...api.getHeadProps()}>
            {api.weekdays.map((weekday) => (
              <CalendarWeekday key={weekday.weekday} weekday={weekday} />
            ))}
          </div>
          {api.weeks.map((week) => (
            <CalendarWeek key={week.key} week={week} />
          ))}
        </>
      ) : (
        <>
          <div {...api.getHeadProps()}>
            <div {...api.getCornerProps()}>
              {/* A space after each: its words are apart with no styles too. */}
              {api.zones.map((zone) => (
                <Fragment key={zone.timeZone}>
                  <span {...api.getZoneProps({ zone })}>{zone.offset}</span>{' '}
                </Fragment>
              ))}
              {api.offset}
            </div>
            {days.map((day) => (
              <CalendarDayHeader key={day.date} day={day} />
            ))}
          </div>
          {api.weeks.map((week) => (
            <CalendarWeek key={week.key} week={week} />
          ))}
          <CalendarTimes />
        </>
      ),
    )
  },
)

export type CalendarMonthProps = PartProps<'div', MonthPartProps>

/**
 * A month of a year. Give it its `month`; without children, its name, then the grid of its days
 * with the days of the week at its head.
 */
export const CalendarMonth: PartComponent<'div', MonthPartProps> = /* @__PURE__ */ definePart<
  'div',
  MonthPartProps
>('CalendarMonth', (props, ref) => {
  const { month, ...rest } = props as MonthPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarMonth')
  return renderPart(
    'div',
    rest,
    { ...api.getMonthProps({ month }) },
    ref,
    <>
      <div {...api.getMonthTitleProps({ month })}>{month.title}</div>
      <div {...api.getMonthGridProps({ month })}>
        <div {...api.getHeadProps()}>
          {api.weekdays.map((weekday) => (
            <CalendarWeekday key={weekday.weekday} weekday={weekday} />
          ))}
        </div>
        {month.weeks.map((week) => (
          <CalendarWeek key={week.key} week={week} />
        ))}
      </div>
    </>,
  )
})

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

/**
 * One week: a row of the grid; in a week or a day, the row of whole days above the times. Give it
 * its `week`; without children, its days, after the words at its side in a week or a day.
 */
export const CalendarWeek: PartComponent<'div', WeekPartProps> = /* @__PURE__ */ definePart<
  'div',
  WeekPartProps
>('CalendarWeek', (props, ref) => {
  const { week, ...rest } = props as WeekPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarWeek')
  const texts = useTexts()
  return renderPart(
    'div',
    rest,
    { ...api.getWeekProps({ week }) },
    ref,
    <>
      {(api.view === 'week' || api.view === 'day') && (
        <div {...api.getAllDayLabelProps()}>{texts.calendar.allDay}</div>
      )}
      {week.days.map((day) => (
        <CalendarDay key={day.date} day={day} />
      ))}
    </>,
  )
})

export type CalendarDayProps = PartProps<'div', DayPartProps>

/**
 * One day: a cell of the grid. Give it its `day`; without children, its number, which the arrow
 * keys move to (in a week or a day, it is in the head of the day), the events drawn from it, and
 * its "+2 more".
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
      {(api.view === 'month' || (api.view === 'year' && !day.outside)) && (
        <CalendarDayNumber day={day} />
      )}
      {day.events.map((event) => (
        <CalendarEvent key={event.key} event={event} />
      ))}
      {day.more > 0 && <CalendarMore day={day} />}
    </>,
  )
})

export type CalendarDayNumberProps = PartProps<'button', DayPartProps>

/**
 * The number of a day, in its cell or the head of its day: the button the arrow keys move to,
 * named by its whole date. Give it its `day`.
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
 * One event: a button, on a week from its first day across the days it covers, or in the times of
 * its day. Give it its `event`; without children, its name and its time. A `resizable` one also
 * has the edge that a drag makes it end earlier or later by.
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
        {event.zoneTime && (
          <>
            {' '}
            <span {...api.getEventZoneProps({ event })}>{event.zoneTime}</span>
          </>
        )}
      </>
    )
  // The edge and the delete button go after what the event shows, its own or the app's.
  const shown =
    event.resizable || event.deletable ? (
      <>
        {rest.children !== undefined ? (rest.children as ReactNode) : drawn}
        {event.resizable && <span {...api.getEventResizeProps({ event })} />}
        {event.deletable && <span {...api.getEventDeleteProps({ event })} />}
      </>
    ) : undefined
  return renderPart(
    'button',
    shown ? { ...rest, children: shown } : rest,
    { ...api.getEventProps({ event }) },
    ref,
    drawn,
  )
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

export type CalendarDayHeaderProps = PartProps<'div', DayPartProps>

/**
 * In a week or a day, the head of a day: its short name, seen only, and its number. Give it its
 * `day`.
 */
export const CalendarDayHeader: PartComponent<'div', DayPartProps> = /* @__PURE__ */ definePart<
  'div',
  DayPartProps
>('CalendarDayHeader', (props, ref) => {
  const { day, ...rest } = props as DayPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarDayHeader')
  const name = api.weekdays.find((one) => one.weekday === day.weekday)?.short
  return renderPart(
    'div',
    rest,
    { ...api.getDayHeaderProps({ day }) },
    ref,
    <>
      <span {...api.getDayNameProps({ day })}>{name}</span>
      <CalendarDayNumber day={day} />
    </>,
  )
})

export type CalendarTimesProps = PartProps<'div'>

/** In a week or a day, the row of the times: the hours at its side, then a column for each day. */
export const CalendarTimes: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarTimes',
  (props, ref) => {
    const api = useCalendarContext('CalendarTimes')
    return renderPart(
      'div',
      props,
      { ...api.getTimesProps() },
      ref,
      <>
        <div {...api.getAxisProps()}>
          {api.hours.map((hour) => (
            <div key={hour.hour} {...api.getHourProps(hour)}>
              {hour.zones.map((zone) => (
                <Fragment key={zone.timeZone}>
                  <span {...api.getHourZoneProps({ zone })}>{zone.label}</span>{' '}
                </Fragment>
              ))}
              {hour.label}
            </div>
          ))}
        </div>
        {(api.weeks[0]?.days ?? []).map((day) => (
          <CalendarColumn key={day.date} day={day} />
        ))}
      </>,
    )
  },
)

export type CalendarColumnProps = PartProps<'div', DayPartProps>

/**
 * The times of one day: a cell of the grid. Give it its `day`; without children, on a day the
 * clocks change the times they skip or pass twice, its events at their times, and the line of now
 * on today.
 */
export const CalendarColumn: PartComponent<'div', DayPartProps> = /* @__PURE__ */ definePart<
  'div',
  DayPartProps
>('CalendarColumn', (props, ref) => {
  const { day, ...rest } = props as DayPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarColumn')
  return renderPart(
    'div',
    rest,
    { ...api.getColumnProps({ day }) },
    ref,
    <>
      {day.clockChange && <CalendarClockChange day={day} />}
      {day.timed.map((event) => (
        <CalendarEvent key={event.key} event={event} />
      ))}
      {day.today && <CalendarNow />}
    </>,
  )
})

export type CalendarNowProps = PartProps<'div'>

/** The line of now, at the time of the calendar's zone: seen only. */
export const CalendarNow: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CalendarNow',
  (props, ref) => {
    const api = useCalendarContext('CalendarNow')
    return renderPart('div', props, { ...api.getNowProps() }, ref, null)
  },
)

export type CalendarClockChangeProps = PartProps<'div', DayPartProps>

/**
 * On a day the clocks change, the times they skip or pass twice, in its column: seen only, as the
 * name of the day says it. Give it its `day`; without children, the times the clocks show before
 * and after, `02:00 → 03:00`.
 */
export const CalendarClockChange: PartComponent<'div', DayPartProps> = /* @__PURE__ */ definePart<
  'div',
  DayPartProps
>('CalendarClockChange', (props, ref) => {
  const { day, ...rest } = props as DayPartProps & Record<string, unknown>
  const api = useCalendarContext('CalendarClockChange')
  const change = day.clockChange
  return renderPart('div', rest, { ...api.getClockChangeProps({ day }) }, ref, change?.text ?? null)
})

export type CalendarProps<Event extends CalendarEventData = CalendarEventData> =
  CalendarRootProps<Event> & {
    /** Content of an event. Default: its name, and its time for an event of one day. */
    renderEvent?: ((event: CalendarEventView<Event>) => ReactNode) | undefined
  }

/**
 * A whole calendar in one element: the month, the week or the day of a day, with its events.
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
