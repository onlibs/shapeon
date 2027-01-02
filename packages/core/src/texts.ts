import type { NumberWords } from './numbers'

/**
 * The words that components say on their own: names of buttons, messages for screen readers,
 * reasons for a refused file. One set per language; a provider gives it to every component.
 */

/** What a calendar shows: the days of a month, the months of a year, or the years of a decade. */
export type CalendarView = 'day' | 'month' | 'year'

/** One day of a calendar, for the words that name it to screen readers. */
export interface CalendarDayState {
  /** The day as text in the language of the picker: `Friday, December 18, 2026`. */
  date: string
  selected: boolean
  unavailable: boolean
  inRange: boolean
  rangeStart: boolean
  rangeEnd: boolean
}

/**
 * The calendar in a language's own words. Browsers do not all know every language: Chromium
 * writes Uzbek months as `M12` and its days in English. With these, a calendar is the same in
 * every browser and on the server.
 */
export interface CalendarWords {
  /** The language of these words, as for `Intl`: `uz`. A picker of another language does not use them. */
  language: string
  /** How a day is typed and shown, with `dd`, `mm` and `yyyy`: `dd.mm.yyyy`. */
  format: string
  /** The names of the months, from January. */
  months: readonly string[]
  /** Their short names, for the view of a year. */
  monthsShort: readonly string[]
  /** The names of the days of a week, from Sunday. */
  weekdays: readonly string[]
  /** Their short names, for the head of a month, from Sunday. */
  weekdaysShort: readonly string[]
  /** The heading of a month: `Dekabr 2026`. The month counts from 1. */
  title: (month: number, year: number) => string
  /** A whole day, for screen readers: `juma, 18-dekabr, 2026`. The weekday counts from Sunday as 0. */
  date: (day: number, month: number, year: number, weekday: number) => string
}

/** The words of every component, in one language. */
export interface Texts {
  /** The language of dates, numbers and sizes, as for `Intl`: `en-US`, `uz`, `ru`. */
  locale: string
  /** How numbers are written; without it, the browser's `Intl` writes them. */
  number?: NumberWords | undefined
  breadcrumbs: {
    /** The name of the navigation. */
    label: string
  }
  calendar: {
    /** The button to the month, the week, the day or the year before. */
    prev: { month: string; week: string; day: string; year: string }
    /** The button to the month, the week, the day or the year after. */
    next: { month: string; week: string; day: string; year: string }
    /** The button to today. */
    today: string
    /** The buttons of the views, and the name of their group. */
    views: { label: string; month: string; week: string; day: string; year: string }
    /** The text of the button of a day whose events do not all fit: "+2 more". */
    more: (count: number) => string
    /**
     * Its name for screen readers, with the words of `more` in it, in their order: "Show 2 more
     * events of Tuesday, January 5, 2027". One who says what they see finds the button by them.
     */
    showMore: (count: number, day: string) => string
    /** The same button once the week shows all its events. */
    less: string
    /** A day, for screen readers: "Tuesday, January 5, 2027, 3 events". */
    day: (day: string, events: number) => string
    /**
     * The time of an event of a whole day, for screen readers: "all day". In a week, it also
     * names the row of such events, with its first letter up.
     */
    allDay: string
    /** From one time or day to another, for screen readers: "10:00 to 11:00". */
    range: (from: string, to: string) => string
    /** A time on a day, for an event of several days: "Tuesday, January 5, 2027, 22:00". */
    at: (day: string, time: string) => string
    /** An event, for screen readers: "Standup, 10:00 to 10:15". */
    event: (label: string, when: string) => string
    /** Said after the time of an event that repeats: "Standup, 10:00 to 10:15, repeats". */
    repeats: string
    /**
     * On a day the clocks of the calendar's time zone change, said after the day and shown on its
     * times: "Clocks go forward 1 hour at 02:00". `time` is what the clocks show just before.
     */
    clockChange: (forward: boolean, time: string, minutes: number) => string
    /**
     * When an event with a time zone of its own is there, shown and said after its time:
     * "09:00 to 10:00 in New York".
     */
    inZone: (when: string, zone: string) => string
    /**
     * Names of time zones, by the names the browser gives them: `{ 'America/New_York': 'Nyu-York' }`.
     * Without one, a zone is named by its city, `New York`.
     */
    zoneNames?: Readonly<Record<string, string>> | undefined
    /**
     * The time zone picker of `timeZonePicker`: its title; the name of its button, with the zone
     * as the button shows it (`Tashkent (UTC+5)`), so that the name holds the words seen; the
     * name of its search field; what it shows when nothing is found; its button that closes it;
     * and what is said once a zone is chosen.
     */
    zonePicker: {
      title: string
      trigger: (zone: string) => string
      search: string
      empty: string
      cancel: string
      chosen: (zone: string) => string
    }
    /** How the keys work in the calendar, in each view, for screen readers. */
    instructions: { month: string; week: string; day: string; year: string }
    /**
     * With `onEventChange`, said after `instructions`: how the keys move an event and change its
     * end, in a month, and in the times of a week or a day, by `minutes`.
     */
    moveInstructions: { month: string; times: (minutes: number) => string }
    /** With `onEventDelete`, said after them: how the keys delete an event. */
    deleteInstructions: string
    /** Said when an event is deleted, and when the app did not take it: `when` has its day. */
    deleted: (label: string, when: string) => string
    notDeleted: (label: string) => string
    /** The name of the new event a drag makes, as it is drawn, and the title of its dialog. */
    newEvent: string
    /**
     * The dialog that asks the name of a new event: the name of its field, its buttons, and what
     * it says once the app has the event, or when the app turned it down (`kept` while its name is
     * still in the field).
     */
    /** The editor of an event: its title, its buttons, and what is said once it is saved or not. */
    edit: {
      title: string
      submit: string
      delete: string
      cancel: string
      saved: (label: string) => string
      notSaved: (label: string) => string
    }
    create: {
      name: string
      submit: string
      cancel: string
      added: (label: string, when: string) => string
      failed: (label: string, kept: boolean) => string
    }
    /**
     * Said when an event is put down at its new times, called off or put down where it was, and
     * when the app did not take the change: `when` has its day.
     */
    dropped: (label: string, when: string) => string
    canceled: (label: string, when: string) => string
    failed: (label: string, when: string) => string
    /**
     * The question when a time of an event that repeats is moved: its title, its answers, and the
     * button that calls the move off.
     */
    question: {
      title: (label: string) => string
      /** The title when a time is deleted. */
      deleteTitle: (label: string) => string
      this: string
      following: string
      all: string
      cancel: string
    }
  }
  combobox: {
    /** The button that opens the list. */
    trigger: string
    /** The button that empties the value. */
    clear: string
    /** Shown and said when no item matches. */
    empty: string
    /** Said while results load. */
    loading: string
    /** Said once typing stops. */
    results: (count: number) => string
  }
  confirmDialog: {
    confirm: string
    cancel: string
  }
  dataTable: {
    /** The name of the search field. */
    search: string
    /** Shown when there are no rows at all. */
    empty: string
    /** Shown when the search or the filters let no row through. */
    noResults: string
    /** Said when the search or a filter changes. */
    results: (count: number) => string
    /** The name of the pages of a table, from the table's own name when it has one. */
    pages: (table: string | undefined) => string
    /** The box in the header that selects the rows of the page. */
    selectAll: string
    /** The box of a row, named by its first cell. */
    selectRow: (row: string) => string
    /** A row by its number, for a box when its first cell is empty. */
    row: (n: number) => string
    /** In the empty table while its first rows are on their way. */
    loading: string
    /** The box in the header of a virtual table, which selects every row that matches. */
    selectAllRows: string
  }
  datePicker: {
    /** The button that opens or closes the calendar. */
    trigger: (open: boolean) => string
    /** The button to the month, year or decade before. */
    prev: (view: CalendarView) => string
    /** The button to the month, year or decade after. */
    next: (view: CalendarView) => string
    /** The button with the month's name, which turns the calendar to another view. */
    view: (next: CalendarView) => string
    /** One day of the calendar. */
    day: (state: CalendarDayState) => string
    /** The calendar. */
    calendar: string
    /** The button that empties the value. */
    clear: string
    /** Why a typed day is not taken: before `min`, after `max`, or unavailable. */
    unavailable: string
    /** Why a typed range is not taken: it is longer than `maxDays`. */
    tooLong: (days: number) => string
    /** The input of the first day of a range. */
    start: string
    /** The input of the last day of a range. */
    end: string
    /** The letters of an empty input: `mm/dd/yyyy`. */
    placeholder: { day: string; month: string; year: string }
    /** The calendar's own words; without them, the browser's `Intl` names months and days. */
    words?: CalendarWords | undefined
  }
  emptyState: {
    /** The title of an EmptyState that has none of its own. */
    title: string
  }
  fileUpload: {
    /** The text of the drop zone, before its button. */
    drop: (many: boolean) => string
    /** The button that opens the picker. */
    choose: (many: boolean) => string
    /** The button that takes one file out. */
    remove: string
    /** The same button, for screen readers. */
    removeFile: (name: string) => string
    invalidType: string
    tooLarge: (size: string) => string
    tooSmall: (size: string) => string
    tooMany: (max: number) => string
    exists: string
    notTaken: string
  }
  numberInput: {
    increase: string
    decrease: string
  }
  select: {
    /** Shown and said while more items load. */
    loading: string
    /** The button that empties the choice. */
    clear: string
  }
  tag: {
    /** The button that takes a tag out; the tag's words follow: `Remove Paid`. */
    remove: string
  }
  slider: {
    /** The name of the first thumb of a range, after the label: "Price, Minimum". */
    start: string
    /** The name of the last thumb of a range. */
    end: string
  }
  carousel: {
    /** The buttons that go to the next and to the previous page. */
    next: string
    prev: string
    /** The button that goes to a page, from 1: "Go to slide 3". */
    indicator: (page: number) => string
    /** The name of a slide, from 0: "3 of 10". */
    item: (index: number, count: number) => string
    /** The autoplay button, while it stands and while it runs. */
    autoplayStart: string
    autoplayStop: string
  }
  sortableList: {
    /** The name of an item's handle: "Move Apples". */
    handle: (label: string) => string
    /** Said on a handle: how to move an item with the keys. */
    instructions: string
    /** Said when an item is picked up, moved, put down, and when the move is called off; the place is from 0. */
    picked: (label: string, index: number, count: number) => string
    moved: (label: string, index: number, count: number) => string
    dropped: (label: string, index: number, count: number) => string
    canceled: (label: string, index: number, count: number) => string
  }
  kanban: {
    /**
     * The name of a card's handle: "Move card Write the report"; `selected` with `multiple`, for a
     * picked card.
     */
    cardHandle: (label: string, selected?: boolean) => string
    /** The name of a column's handle: "Move column To do". */
    columnHandle: (label: string) => string
    /** The name of the button that shows or hides the cards of a column: "Cards in To do". */
    columnCards: (label: string) => string
    /** The name of the button that shows or hides the cards of a lane: "Cards in lane Design". */
    laneCards: (label: string) => string
    /** Said on a handle: how to move a card or a column with the keys. */
    instructions: string
    /** `instructions` for a board with lanes: up and down also go on to the next lane. */
    laneInstructions: string
    /** With `multiple`, said after `instructions`: how to pick several cards. */
    multipleInstructions: string
    /** With `multiple`: said when a card is picked or let go, and how many are picked now. */
    cardSelected: (label: string, count: number) => string
    cardUnselected: (label: string, count: number) => string
    /** With `multiple`: how many cards are picked, after Shift and a click or when all are let go (0). */
    selectedCount: (count: number) => string
    /**
     * Said when picked cards are picked up, moved and put down together: how many, and the place of
     * the first, from 0, among the `size` places of the part.
     */
    cardsPicked: (
      count: number,
      column: string,
      index: number,
      size: number,
      lane?: string,
    ) => string
    cardsMoved: (
      count: number,
      column: string,
      index: number,
      size: number,
      lane?: string,
    ) => string
    cardsDropped: (
      count: number,
      column: string,
      index: number,
      size: number,
      lane?: string,
    ) => string
    /** Said when picked cards went back where each was: the move called off, or turned down by the app. */
    cardsCanceled: (count: number) => string
    cardsFailed: (count: number) => string
    /**
     * Said when a card is picked up, moved, put down, when the move is called off, and when the
     * app turned the move down and the card went back; the place is from 0, in the lane's part of
     * the column when the board has lanes, and `lane` is then the lane's name.
     */
    cardPicked: (
      label: string,
      column: string,
      index: number,
      count: number,
      lane?: string,
    ) => string
    cardMoved: (
      label: string,
      column: string,
      index: number,
      count: number,
      lane?: string,
    ) => string
    cardDropped: (
      label: string,
      column: string,
      index: number,
      count: number,
      lane?: string,
    ) => string
    cardCanceled: (
      label: string,
      column: string,
      index: number,
      count: number,
      lane?: string,
    ) => string
    cardFailed: (
      label: string,
      column: string,
      index: number,
      count: number,
      lane?: string,
    ) => string
    /** The same for a column; the place is from 0. */
    columnPicked: (label: string, index: number, count: number) => string
    columnMoved: (label: string, index: number, count: number) => string
    columnDropped: (label: string, index: number, count: number) => string
    columnCanceled: (label: string, index: number, count: number) => string
    columnFailed: (label: string, index: number, count: number) => string
    /** The text of the button that opens the form for a new card. */
    addCard: string
    /**
     * The name of that button: "Add a card to To do"; `lane` with lanes, and `full` while the
     * column has as many cards as its limit.
     */
    addCardTo: (column: string, lane?: string, full?: boolean) => string
    /** The name of the field of the new card's name. */
    newCard: (column: string, lane?: string) => string
    /** The button that adds the card, and the one that closes the form. */
    addCardSubmit: string
    addCardCancel: string
    /** Said once the app has the new card: its name and where it went. */
    cardAdded: (label: string, column: string, lane?: string) => string
    /** Said when the app turned the new card down; `kept` while its name is still in the field. */
    cardNotAdded: (column: string, lane?: string, kept?: boolean) => string
    /** Said when a card is to be added to a column at its limit. */
    columnFull: (column: string) => string
  }
  cascadeSelect: {
    /** Shown while nothing is chosen. */
    placeholder: string
    /** The button that goes back up a level, where one level shows at a time. */
    back: string
    /** Shown and said while a level loads. */
    loading: string
    /** Shown when a search finds nothing. */
    empty: string
    /** The name of the search field. */
    search: string
    /** The button that empties the choice. */
    clear: string
    /** Shown when a level could not load. */
    error: string
    /** The button that loads it again. */
    retry: string
    /** Said after an item that has more inside: "Tashkent, more inside". */
    more: string
  }
  timeInput: {
    /** The name of the list of times. */
    list: string
    /** The button that opens the list. */
    openList: string
    /** The button that empties the time. */
    clear: string
    /** Why a typed time is not taken: a part is missing, or it is no time. */
    incomplete: string
    /** Why a typed time is not taken: before `min` or after `max`. */
    unavailable: string
  }
  timer: {
    /** The time for screen readers. Days and hours only when there are some: "2 minutes 5 seconds". */
    label: (time: { days: number; hours: number; minutes: number; seconds: number }) => string
    /** The buttons, by what they do. */
    start: string
    pause: string
    resume: string
    reset: string
    restart: string
  }
  ratingGroup: {
    /**
     * The name of a star for screen readers: "3 stars". `text` is the number written in the
     * language, `value` the number itself, to choose the form of the word: "3,5 звезды".
     */
    item: (value: number, text: string) => string
  }
  passwordInput: {
    /** The button that shows the password as text. */
    show: string
    /** The same button while the password shows. */
    hide: string
  }
  steps: {
    /** The name of the list of steps. */
    label: string
    /** Said after the label of a step that is done: "Address, completed". */
    complete: string
    /** The button that opens the next step. */
    next: string
    /** The button that opens the step before. */
    prev: string
  }
  pagination: {
    /** The name of the navigation. */
    label: string
    previous: string
    next: string
    page: (page: number) => string
  }
  toast: {
    /** The name of the region of the messages. */
    region: string
    close: string
  }
}

/** Some of the words: they go over the ones that are already there. */
export type TextsOverride = { locale?: string; number?: NumberWords | undefined } & {
  [Group in Exclude<keyof Texts, 'locale' | 'number'>]?: Partial<Texts[Group]>
}

/** The groups of words: those of `en`, and the numbers, which `en` leaves to the browser. */
const isGroup = (group: string): boolean =>
  group === 'number' || (group !== '__proto__' && Object.keys(en).includes(group))

/** Words over words: each group of `over` goes over the same group of `base`. */
export function withTexts(base: Texts, over: TextsOverride | undefined): Texts {
  if (!over) return base
  const out = { ...base } as Record<string, unknown>
  for (const [group, words] of Object.entries(over)) {
    // Words from a file can carry any key: only the groups of words are taken, never `__proto__`.
    if (words === undefined || !isGroup(group)) continue
    // The language and its numbers go as a whole; the words of a component, one by one.
    out[group] =
      group === 'locale' || group === 'number'
        ? words
        : { ...(base[group as keyof Texts] as object), ...(words as object) }
  }
  return out as unknown as Texts
}

const match = <Value>(view: CalendarView, words: Record<CalendarView, Value>) => words[view]

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/** The names of money that people use; other currencies keep their code. */
const uzMoney: Record<string, string> = { UZS: 'so‘m', USD: '$', EUR: '€', RUB: '₽' }
const ruMoney: Record<string, string> = { UZS: 'сум', USD: '$', EUR: '€', RUB: '₽' }

const uzMonths = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
]
const uzDays = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba']

const ruMonths = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
]
/** Months after a day number: `18 декабря`. */
const ruOfMonths = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]
const ruDays = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']

/** "1 card" or "3 cards". */
const enCards = (count: number) => (count === 1 ? '1 card' : `${count} cards`)

export const en: Texts = {
  locale: 'en-US',
  breadcrumbs: { label: 'Breadcrumb' },
  calendar: {
    prev: {
      month: 'Previous month',
      week: 'Previous week',
      day: 'Previous day',
      year: 'Previous year',
    },
    next: { month: 'Next month', week: 'Next week', day: 'Next day', year: 'Next year' },
    today: 'Today',
    views: { label: 'View', month: 'Month', week: 'Week', day: 'Day', year: 'Year' },
    more: (count) => `+${count} more`,
    showMore: (count, day) =>
      `Show ${count === 1 ? '1 more event' : `${count} more events`} of ${day}`,
    less: 'Show less',
    day: (day, events) =>
      events === 0 ? day : `${day}, ${events === 1 ? '1 event' : `${events} events`}`,
    allDay: 'all day',
    range: (from, to) => `${from} to ${to}`,
    at: (day, time) => `${day}, ${time}`,
    event: (label, when) => `${label}, ${when}`,
    repeats: 'repeats',
    clockChange: (forward, time, minutes) =>
      `Clocks go ${forward ? 'forward' : 'back'} ${[
        minutes >= 60 && `${Math.floor(minutes / 60)} hour${minutes >= 120 ? 's' : ''}`,
        minutes % 60 > 0 && `${minutes % 60} minute${minutes % 60 === 1 ? '' : 's'}`,
      ]
        .filter(Boolean)
        .join(' ')} at ${time}`,
    inZone: (when, zone) => `${when} in ${zone}`,
    zonePicker: {
      title: 'Time zone',
      trigger: (zone) => `Time zone: ${zone}`,
      search: 'Search by city or UTC offset',
      empty: 'No time zone found',
      cancel: 'Cancel',
      chosen: (zone) => `Time zone changed to ${zone}.`,
    },
    instructions: {
      month:
        'The arrow keys move between days, Page Up and Page Down between months. Enter goes to the events of a day, Escape back to the day.',
      week: 'The arrow keys move between days, Page Up and Page Down between weeks. Enter goes to the events of a day, Escape back to the day.',
      day: 'The arrow keys, Page Up and Page Down move between days. Enter goes to the events of the day, Escape back to the day.',
      year: 'The arrow keys move between days, Page Up and Page Down between months, with Shift between years. Enter opens the day.',
    },
    moveInstructions: {
      month:
        'On an event, Shift with the arrow keys moves it by a day or a week, and Shift with Page Up or Page Down makes an event of whole days end a day earlier or later. Enter puts it down, Escape cancels.',
      times: (minutes) =>
        `On an event, Shift with the arrow keys moves it by ${minutes} minutes or a day, and Shift with Page Up or Page Down makes it end ${minutes} minutes earlier or later. Enter puts it down, Escape cancels.`,
    },
    deleteInstructions: 'Delete or Backspace on an event deletes it.',
    deleted: (label, when) => `Deleted ${label}: ${when}.`,
    notDeleted: (label) => `${label} could not be deleted.`,
    newEvent: 'New event',
    edit: {
      title: 'Edit event',
      submit: 'Save',
      delete: 'Delete',
      cancel: 'Cancel',
      saved: (label) => `Saved ${label}.`,
      notSaved: (label) => `${label} was not saved.`,
    },
    create: {
      name: 'Name',
      submit: 'Add',
      cancel: 'Cancel',
      added: (label, when) => `Added ${label}: ${when}.`,
      failed: (label, kept) =>
        `${label} was not added.${kept ? ' Its name is still in the field.' : ''}`,
    },
    dropped: (label, when) => `${label} moved to ${when}`,
    canceled: (label, when) => `${label} stays at ${when}`,
    failed: (label, when) => `${label} could not be moved, and is back at ${when}`,
    question: {
      title: (label) => `${label} repeats: which times to change?`,
      deleteTitle: (label) => `${label} repeats: which times to delete?`,
      this: 'This event',
      following: 'This and following events',
      all: 'All events',
      cancel: 'Cancel',
    },
  },
  combobox: {
    trigger: 'Show suggestions',
    clear: 'Clear',
    empty: 'No results',
    loading: 'Loading results',
    results: (count) => (count === 1 ? '1 result' : `${count} results`),
  },
  confirmDialog: { confirm: 'Confirm', cancel: 'Cancel' },
  dataTable: {
    search: 'Search',
    empty: 'No rows yet',
    noResults: 'Nothing found',
    results: (count) => (count === 1 ? '1 row' : `${count} rows`),
    pages: (table) => (table ? `Pages of ${table}` : 'Pages of the table'),
    selectAll: 'Select the rows of this page',
    selectRow: (row) => `Select ${row}`,
    row: (n) => `row ${n}`,
    loading: 'Loading…',
    selectAllRows: 'Select all rows',
  },
  datePicker: {
    trigger: (open) => (open ? 'Close calendar' : 'Open calendar'),
    prev: (view) =>
      match(view, { day: 'Previous month', month: 'Previous year', year: 'Previous decade' }),
    next: (view) => match(view, { day: 'Next month', month: 'Next year', year: 'Next decade' }),
    view: (next) => match(next, { day: 'Show days', month: 'Show months', year: 'Show years' }),
    day: ({ date, selected, unavailable, rangeStart, rangeEnd, inRange }) =>
      unavailable
        ? `${date}, not available`
        : rangeStart
          ? `${date}, start of the range`
          : rangeEnd
            ? `${date}, end of the range`
            : inRange
              ? `${date}, in the range`
              : selected
                ? `${date}, selected`
                : date,
    calendar: 'Calendar',
    clear: 'Clear',
    unavailable: 'This day cannot be chosen',
    tooLong: (days) => `The range can be ${days} ${days === 1 ? 'day' : 'days'} at most`,
    start: 'Start date',
    end: 'End date',
    placeholder: { day: 'dd', month: 'mm', year: 'yyyy' },
  },
  emptyState: { title: 'Nothing here yet' },
  fileUpload: {
    drop: (many) => (many ? 'Drop files here, or' : 'Drop a file here, or'),
    choose: (many) => (many ? 'Choose files' : 'Choose a file'),
    remove: 'Remove',
    removeFile: (name) => `Remove ${name}`,
    invalidType: 'This kind of file is not taken.',
    tooLarge: (size) => `Larger than ${size}.`,
    tooSmall: (size) => `Smaller than ${size}.`,
    tooMany: (max) => (max === 1 ? 'Only one file.' : `No more than ${max} files.`),
    exists: 'Already added.',
    notTaken: 'Not taken.',
  },
  numberInput: { increase: 'Increase', decrease: 'Decrease' },
  select: { loading: 'Loading more', clear: 'Clear' },
  tag: { remove: 'Remove' },
  passwordInput: { show: 'Show password', hide: 'Hide password' },
  steps: { label: 'Steps', complete: 'completed', next: 'Next', prev: 'Back' },
  slider: { start: 'Minimum', end: 'Maximum' },
  ratingGroup: { item: (value, text) => (value === 1 ? '1 star' : `${text} stars`) },
  carousel: {
    next: 'Next slide',
    prev: 'Previous slide',
    indicator: (page) => `Go to slide ${page}`,
    item: (index, count) => `${index + 1} of ${count}`,
    autoplayStart: 'Start slide rotation',
    autoplayStop: 'Stop slide rotation',
  },
  sortableList: {
    handle: (label) => `Move ${label}`,
    instructions:
      'To pick up an item, press Space or Enter. Move it with the arrow keys, then press Space or Enter to put it down, or Escape to cancel.',
    picked: (label, index, count) => `Picked up ${label}. Position ${index + 1} of ${count}.`,
    moved: (label, index, count) => `${label}: position ${index + 1} of ${count}.`,
    dropped: (label, index, count) => `Dropped ${label} at position ${index + 1} of ${count}.`,
    canceled: (label, index, count) =>
      `Move cancelled. ${label} is back at position ${index + 1} of ${count}.`,
  },
  kanban: {
    cardHandle: (label, selected) => `Move card ${label}${selected ? ', selected' : ''}`,
    columnHandle: (label) => `Move column ${label}`,
    columnCards: (label) => `Cards in ${label}`,
    laneCards: (label) => `Cards in lane ${label}`,
    instructions:
      'To pick up a card or a column, press Space or Enter. Move a card with the arrow keys: up and down in its column, left and right to the next column. Move a column with the left and right arrow keys. Press Space or Enter to put it down, or Escape to cancel.',
    laneInstructions:
      'To pick up a card or a column, press Space or Enter. Move a card with the arrow keys: up and down in its column and on to the lane above or below, left and right to the next column. Move a column with the left and right arrow keys. Press Space or Enter to put it down, or Escape to cancel.',
    multipleInstructions:
      'To select several cards, press Shift and Space on each, or click them with Ctrl or Command held; a click with Shift also selects the cards between. Selected cards move together. Press Escape to clear the selection.',
    cardSelected: (label, count) => `${label} selected. ${enCards(count)} selected.`,
    cardUnselected: (label, count) =>
      `${label} unselected. ${count ? `${enCards(count)} selected.` : 'No card selected.'}`,
    selectedCount: (count) => (count ? `${enCards(count)} selected.` : 'No card selected.'),
    cardsPicked: (count, column, index, size, lane) =>
      `Picked up ${count} cards. ${column}${lane === undefined ? '' : `, lane ${lane}`}, positions ${index + 1} to ${index + count} of ${size}.`,
    cardsMoved: (count, column, index, size, lane) =>
      `${count} cards: ${column}${lane === undefined ? '' : `, lane ${lane}`}, positions ${index + 1} to ${index + count} of ${size}.`,
    cardsDropped: (count, column, index, size, lane) =>
      `Dropped ${count} cards in ${column}${lane === undefined ? '' : `, lane ${lane},`} at positions ${index + 1} to ${index + count} of ${size}.`,
    cardsCanceled: (count) => `Move cancelled. The ${count} cards are back where they were.`,
    cardsFailed: (count) =>
      `The move did not go through. The ${count} cards are back where they were.`,
    cardPicked: (label, column, index, count, lane) =>
      `Picked up ${label}. ${column}${lane === undefined ? '' : `, lane ${lane}`}, position ${index + 1} of ${count}.`,
    cardMoved: (label, column, index, count, lane) =>
      `${label}: ${column}${lane === undefined ? '' : `, lane ${lane}`}, position ${index + 1} of ${count}.`,
    cardDropped: (label, column, index, count, lane) =>
      `Dropped ${label} in ${column}${lane === undefined ? '' : `, lane ${lane},`} at position ${index + 1} of ${count}.`,
    cardCanceled: (label, column, index, count, lane) =>
      `Move cancelled. ${label} is back in ${column}${lane === undefined ? '' : `, lane ${lane},`} at position ${index + 1} of ${count}.`,
    cardFailed: (label, column, index, count, lane) =>
      `The move did not go through. ${label} is back in ${column}${lane === undefined ? '' : `, lane ${lane},`} at position ${index + 1} of ${count}.`,
    columnPicked: (label, index, count) =>
      `Picked up column ${label}. Position ${index + 1} of ${count}.`,
    columnMoved: (label, index, count) => `Column ${label}: position ${index + 1} of ${count}.`,
    columnDropped: (label, index, count) =>
      `Dropped column ${label} at position ${index + 1} of ${count}.`,
    columnCanceled: (label, index, count) =>
      `Move cancelled. Column ${label} is back at position ${index + 1} of ${count}.`,
    columnFailed: (label, index, count) =>
      `The move did not go through. Column ${label} is back at position ${index + 1} of ${count}.`,
    addCard: 'Add a card',
    addCardTo: (column, lane, full) =>
      `Add a card to ${column}${lane === undefined ? '' : `, lane ${lane}`}${full ? ': the column is full' : ''}`,
    newCard: (column, lane) => `New card in ${column}${lane === undefined ? '' : `, lane ${lane}`}`,
    addCardSubmit: 'Add card',
    addCardCancel: 'Cancel',
    cardAdded: (label, column, lane) =>
      `Added ${label} to ${column}${lane === undefined ? '' : `, lane ${lane}`}.`,
    cardNotAdded: (column, lane, kept) =>
      `The card was not added to ${column}${lane === undefined ? '' : `, lane ${lane}`}.${kept ? ' Its name is still in the field.' : ''}`,
    columnFull: (column) => `${column} is full: it takes no more cards.`,
  },
  cascadeSelect: {
    placeholder: 'Choose',
    back: 'Back',
    loading: 'Loading',
    empty: 'Nothing found',
    search: 'Search',
    clear: 'Clear',
    error: 'Could not load',
    retry: 'Try again',
    more: 'more inside',
  },
  timeInput: {
    list: 'Times',
    openList: 'Show times',
    clear: 'Clear',
    incomplete: 'Enter the whole time',
    unavailable: 'This time cannot be chosen',
  },
  timer: {
    label: ({ days, hours, minutes, seconds }) => {
      const say = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`
      return [
        days > 0 && say(days, 'day'),
        (days > 0 || hours > 0) && say(hours, 'hour'),
        say(minutes, 'minute'),
        say(seconds, 'second'),
      ]
        .filter(Boolean)
        .join(' ')
    },
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    restart: 'Restart',
  },
  pagination: {
    label: 'Pagination',
    previous: 'Previous page',
    next: 'Next page',
    page: (page) => `Page ${page}`,
  },
  toast: { region: 'Notifications', close: 'Close' },
}

/** Uzbek, in the Latin script. */
export const uz: Texts = {
  locale: 'uz',
  number: {
    language: 'uz',
    decimal: ',',
    group: '\u00a0',
    percent: (number) => `${number}%`,
    currency: (number, code) => `${number}\u00a0${uzMoney[code] ?? code}`,
    units: { byte: 'bayt', kilobyte: 'kB', megabyte: 'MB', gigabyte: 'GB' },
  },
  breadcrumbs: { label: 'Sahifa yo‘li' },
  calendar: {
    prev: { month: 'Oldingi oy', week: 'Oldingi hafta', day: 'Oldingi kun', year: 'Oldingi yil' },
    next: { month: 'Keyingi oy', week: 'Keyingi hafta', day: 'Keyingi kun', year: 'Keyingi yil' },
    today: 'Bugun',
    views: { label: 'Ko‘rinish', month: 'Oy', week: 'Hafta', day: 'Kun', year: 'Yil' },
    more: (count) => `yana ${count} ta`,
    showMore: (count, day) => `Yana ${count} ta tadbirni ko‘rsatish: ${day}`,
    less: 'Kamroq ko‘rsatish',
    day: (day, events) => (events === 0 ? day : `${day}, ${events} ta tadbir`),
    allDay: 'kun bo‘yi',
    range: (from, to) => `${from} – ${to}`,
    at: (day, time) => `${day}, ${time}`,
    event: (label, when) => `${label}, ${when}`,
    repeats: 'takrorlanadi',
    clockChange: (forward, time, minutes) =>
      `Soat ${time} da vaqt ${[
        minutes >= 60 && `${Math.floor(minutes / 60)} soat`,
        minutes % 60 > 0 && `${minutes % 60} daqiqa`,
      ]
        .filter(Boolean)
        .join(' ')} ${forward ? 'oldinga' : 'orqaga'} suriladi`,
    inZone: (when, zone) => `${when} (${zone})`,
    zonePicker: {
      title: 'Vaqt mintaqasi',
      trigger: (zone) => `Vaqt mintaqasi: ${zone}`,
      search: 'Shahar yoki UTC farqi bo‘yicha qidirish',
      empty: 'Vaqt mintaqasi topilmadi',
      cancel: 'Bekor qilish',
      chosen: (zone) => `Vaqt mintaqasi o‘zgardi: ${zone}.`,
    },
    instructions: {
      month:
        'Strelkalar kunlar orasida, Page Up va Page Down oylar orasida yuradi. Enter kunning tadbirlariga o‘tadi, Escape kunga qaytaradi.',
      week: 'Strelkalar kunlar orasida, Page Up va Page Down haftalar orasida yuradi. Enter kunning tadbirlariga o‘tadi, Escape kunga qaytaradi.',
      day: 'Strelkalar, Page Up va Page Down kunlar orasida yuradi. Enter kunning tadbirlariga o‘tadi, Escape kunga qaytaradi.',
      year: 'Strelkalar kunlar orasida, Page Up va Page Down oylar orasida, Shift bilan yillar orasida yuradi. Enter kunni ochadi.',
    },
    moveInstructions: {
      month:
        'Tadbirda Shift va strelkalar uni bir kunga yoki bir haftaga suradi, Shift va Page Up yoki Page Down kun bo‘yi tadbirni bir kun oldin yoki keyin tugatadi. Enter qo‘yadi, Escape bekor qiladi.',
      times: (minutes) =>
        `Tadbirda Shift va strelkalar uni ${minutes} daqiqaga yoki bir kunga suradi, Shift va Page Up yoki Page Down uni ${minutes} daqiqa oldin yoki keyin tugatadi. Enter qo‘yadi, Escape bekor qiladi.`,
    },
    deleteInstructions: 'Tadbirda Delete yoki Backspace uni o‘chiradi.',
    deleted: (label, when) => `${label} o‘chirildi: ${when}.`,
    notDeleted: (label) => `${label} o‘chirilmadi.`,
    newEvent: 'Yangi tadbir',
    edit: {
      title: 'Tadbirni tahrirlash',
      submit: 'Saqlash',
      delete: 'O‘chirish',
      cancel: 'Bekor qilish',
      saved: (label) => `${label} saqlandi.`,
      notSaved: (label) => `${label} saqlanmadi.`,
    },
    create: {
      name: 'Nomi',
      submit: 'Qo‘shish',
      cancel: 'Bekor qilish',
      added: (label, when) => `${label} qo‘shildi: ${when}.`,
      failed: (label, kept) => `${label} qo‘shilmadi.${kept ? ' Nomi maydonda qoldi.' : ''}`,
    },
    dropped: (label, when) => `${label} ko‘chirildi: ${when}`,
    canceled: (label, when) => `${label} joyida qoldi: ${when}`,
    failed: (label, when) => `${label} ko‘chirilmadi, joyiga qaytdi: ${when}`,
    question: {
      title: (label) => `${label} takrorlanadi: qaysi vaqtlarini o‘zgartirish kerak?`,
      deleteTitle: (label) => `${label} takrorlanadi: qaysi vaqtlarini o‘chirish kerak?`,
      this: 'Shu tadbir',
      following: 'Shu va keyingi tadbirlar',
      all: 'Barcha tadbirlar',
      cancel: 'Bekor qilish',
    },
  },
  combobox: {
    trigger: 'Variantlarni ko‘rsatish',
    clear: 'Tozalash',
    empty: 'Hech narsa topilmadi',
    loading: 'Natijalar yuklanmoqda',
    results: (count) => `${count} ta natija`,
  },
  confirmDialog: { confirm: 'Tasdiqlash', cancel: 'Bekor qilish' },
  dataTable: {
    search: 'Qidirish',
    empty: 'Hozircha qator yo‘q',
    noResults: 'Hech narsa topilmadi',
    results: (count) => `${count} ta qator`,
    pages: (table) => (table ? `${table}: sahifalar` : 'Jadval sahifalari'),
    selectAll: 'Sahifadagi qatorlarni tanlash',
    selectRow: (row) => `${row}: tanlash`,
    row: (n) => `${n}-qator`,
    loading: 'Yuklanmoqda…',
    selectAllRows: 'Barcha qatorlarni tanlash',
  },
  datePicker: {
    trigger: (open) => (open ? 'Kalendarni yopish' : 'Kalendarni ochish'),
    prev: (view) =>
      match(view, { day: 'Oldingi oy', month: 'Oldingi yil', year: 'Oldingi o‘n yillik' }),
    next: (view) =>
      match(view, { day: 'Keyingi oy', month: 'Keyingi yil', year: 'Keyingi o‘n yillik' }),
    view: (next) =>
      match(next, {
        day: 'Kunlarni ko‘rsatish',
        month: 'Oylarni ko‘rsatish',
        year: 'Yillarni ko‘rsatish',
      }),
    day: ({ date, selected, unavailable, rangeStart, rangeEnd, inRange }) =>
      unavailable
        ? `${date}, tanlab bo‘lmaydi`
        : rangeStart
          ? `${date}, oraliq boshi`
          : rangeEnd
            ? `${date}, oraliq oxiri`
            : inRange
              ? `${date}, oraliq ichida`
              : selected
                ? `${date}, tanlangan`
                : date,
    calendar: 'Kalendar',
    clear: 'Tozalash',
    unavailable: 'Bu kunni tanlab bo‘lmaydi',
    tooLong: (days) => `Oraliq ko‘pi bilan ${days} kun bo‘lishi mumkin`,
    start: 'Boshlanish sanasi',
    end: 'Tugash sanasi',
    placeholder: { day: 'kk', month: 'oo', year: 'yyyy' },
    words: {
      language: 'uz',
      format: 'dd.mm.yyyy',
      months: uzMonths,
      monthsShort: [
        'yan',
        'fev',
        'mar',
        'apr',
        'may',
        'iyn',
        'iyl',
        'avg',
        'sen',
        'okt',
        'noy',
        'dek',
      ],
      weekdays: ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'],
      weekdaysShort: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'],
      title: (month, year) => `${capital(uzMonths[month - 1] ?? '')} ${year}`,
      date: (day, month, year, weekday) =>
        `${uzDays[weekday] ?? ''}, ${day}-${uzMonths[month - 1] ?? ''}, ${year}`,
    },
  },
  emptyState: { title: 'Hozircha hech narsa yo‘q' },
  fileUpload: {
    drop: (many) => (many ? 'Fayllarni shu yerga tashlang yoki' : 'Faylni shu yerga tashlang yoki'),
    choose: (many) => (many ? 'fayllarni tanlang' : 'faylni tanlang'),
    remove: 'Olib tashlash',
    removeFile: (name) => `${name} faylini olib tashlash`,
    invalidType: 'Bu turdagi fayl qabul qilinmaydi.',
    tooLarge: (size) => `Hajmi ${size} dan katta.`,
    tooSmall: (size) => `Hajmi ${size} dan kichik.`,
    tooMany: (max) => (max === 1 ? 'Faqat bitta fayl.' : `Ko‘pi bilan ${max} ta fayl.`),
    exists: 'Bu fayl allaqachon qo‘shilgan.',
    notTaken: 'Qabul qilinmadi.',
  },
  numberInput: { increase: 'Oshirish', decrease: 'Kamaytirish' },
  select: { loading: 'Yana yuklanmoqda', clear: 'Tozalash' },
  tag: { remove: 'Olib tashlash' },
  passwordInput: { show: 'Parolni ko‘rsatish', hide: 'Parolni yashirish' },
  steps: { label: 'Qadamlar', complete: 'bajarilgan', next: 'Keyingi', prev: 'Orqaga' },
  slider: { start: 'Eng kami', end: 'Eng ko‘pi' },
  ratingGroup: { item: (_, text) => `${text} yulduz` },
  carousel: {
    next: 'Keyingi slayd',
    prev: 'Oldingi slayd',
    indicator: (page) => `${page}-slaydga o‘tish`,
    item: (index, count) => `${count} tadan ${index + 1}-slayd`,
    autoplayStart: 'Slaydlarni aylantirish',
    autoplayStop: 'Aylantirishni to‘xtatish',
  },
  sortableList: {
    handle: (label) => `Ko‘chirish: ${label}`,
    instructions:
      'Elementni olish uchun Space yoki Enter tugmasini bosing. Strelkalar bilan ko‘chiring, qo‘yish uchun yana Space yoki Enter, bekor qilish uchun Escape tugmasini bosing.',
    picked: (label, index, count) => `${label} olindi. ${count} tadan ${index + 1}-o‘rin.`,
    moved: (label, index, count) => `${label}: ${count} tadan ${index + 1}-o‘rin.`,
    dropped: (label, index, count) => `${label} qo‘yildi: ${count} tadan ${index + 1}-o‘rin.`,
    canceled: (label, index, count) =>
      `Bekor qilindi. ${label} yana ${count} tadan ${index + 1}-o‘rinda.`,
  },
  kanban: {
    cardHandle: (label, selected) => `Kartani ko‘chirish: ${label}${selected ? ', tanlangan' : ''}`,
    columnHandle: (label) => `Ustunni ko‘chirish: ${label}`,
    columnCards: (label) => `${label} kartalari`,
    laneCards: (label) => `${label} qatori kartalari`,
    instructions:
      'Karta yoki ustunni olish uchun Space yoki Enter tugmasini bosing. Kartani strelkalar bilan ko‘chiring: yuqoriga va pastga o‘z ustunida, chapga va o‘ngga qo‘shni ustunga. Ustunni chap va o‘ng strelkalar bilan ko‘chiring. Qo‘yish uchun yana Space yoki Enter, bekor qilish uchun Escape tugmasini bosing.',
    laneInstructions:
      'Karta yoki ustunni olish uchun Space yoki Enter tugmasini bosing. Kartani strelkalar bilan ko‘chiring: yuqoriga va pastga o‘z ustunida va undan yuqoridagi yoki pastdagi qatorga, chapga va o‘ngga qo‘shni ustunga. Ustunni chap va o‘ng strelkalar bilan ko‘chiring. Qo‘yish uchun yana Space yoki Enter, bekor qilish uchun Escape tugmasini bosing.',
    multipleInstructions:
      'Bir nechta kartani tanlash uchun har birida Shift va Space tugmalarini bosing yoki Ctrl yoki Command tugmasini bosib turib ularni bosing; Shift bilan bosish oradagi kartalarni ham tanlaydi. Tanlangan kartalar birga ko‘chadi. Tanlovni tozalash uchun Escape tugmasini bosing.',
    cardSelected: (label, count) => `${label} tanlandi. ${count} ta karta tanlangan.`,
    cardUnselected: (label, count) =>
      `${label} tanlovdan olindi. ${count ? `${count} ta karta tanlangan.` : 'Hech bir karta tanlanmagan.'}`,
    selectedCount: (count) =>
      count ? `${count} ta karta tanlangan.` : 'Hech bir karta tanlanmagan.',
    cardsPicked: (count, column, index, size, lane) =>
      `${count} ta karta olindi. ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}, ${size} tadan ${index + 1}–${index + count}-o‘rinlar.`,
    cardsMoved: (count, column, index, size, lane) =>
      `${count} ta karta: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}, ${size} tadan ${index + 1}–${index + count}-o‘rinlar.`,
    cardsDropped: (count, column, index, size, lane) =>
      `${count} ta karta qo‘yildi: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}, ${size} tadan ${index + 1}–${index + count}-o‘rinlar.`,
    cardsCanceled: (count) => `Bekor qilindi. ${count} ta karta yana o‘z joyida.`,
    cardsFailed: (count) => `Ko‘chirib bo‘lmadi. ${count} ta karta yana o‘z joyida.`,
    cardPicked: (label, column, index, count, lane) =>
      `${label} olindi. ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}, ${count} tadan ${index + 1}-o‘rin.`,
    cardMoved: (label, column, index, count, lane) =>
      `${label}: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}, ${count} tadan ${index + 1}-o‘rin.`,
    cardDropped: (label, column, index, count, lane) =>
      `${label} qo‘yildi: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}, ${count} tadan ${index + 1}-o‘rin.`,
    cardCanceled: (label, column, index, count, lane) =>
      `Bekor qilindi. ${label} yana ${column} ustunida${lane === undefined ? '' : `, ${lane} qatorida`}, ${count} tadan ${index + 1}-o‘rinda.`,
    cardFailed: (label, column, index, count, lane) =>
      `Ko‘chirib bo‘lmadi. ${label} yana ${column} ustunida${lane === undefined ? '' : `, ${lane} qatorida`}, ${count} tadan ${index + 1}-o‘rinda.`,
    columnPicked: (label, index, count) =>
      `${label} ustuni olindi. ${count} tadan ${index + 1}-o‘rin.`,
    columnMoved: (label, index, count) => `${label} ustuni: ${count} tadan ${index + 1}-o‘rin.`,
    columnDropped: (label, index, count) =>
      `${label} ustuni qo‘yildi: ${count} tadan ${index + 1}-o‘rin.`,
    columnCanceled: (label, index, count) =>
      `Bekor qilindi. ${label} ustuni yana ${count} tadan ${index + 1}-o‘rinda.`,
    columnFailed: (label, index, count) =>
      `Ko‘chirib bo‘lmadi. ${label} ustuni yana ${count} tadan ${index + 1}-o‘rinda.`,
    addCard: 'Karta qo‘shish',
    addCardTo: (column, lane, full) =>
      `Karta qo‘shish: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}${full ? ' (ustun to‘lgan)' : ''}`,
    newCard: (column, lane) =>
      `Yangi karta: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}`,
    addCardSubmit: 'Qo‘shish',
    addCardCancel: 'Bekor qilish',
    cardAdded: (label, column, lane) =>
      `${label} qo‘shildi: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}.`,
    cardNotAdded: (column, lane, kept) =>
      `Karta qo‘shilmadi: ${column} ustuni${lane === undefined ? '' : `, ${lane} qatori`}.${kept ? ' Nomi maydonda qoldi.' : ''}`,
    columnFull: (column) => `${column} ustuni to‘lgan: unga boshqa karta qo‘shib bo‘lmaydi.`,
  },
  cascadeSelect: {
    placeholder: 'Tanlang',
    back: 'Orqaga',
    loading: 'Yuklanmoqda',
    empty: 'Hech narsa topilmadi',
    search: 'Qidirish',
    clear: 'Tozalash',
    error: 'Yuklab bo‘lmadi',
    retry: 'Qayta urinish',
    more: 'ichida yana bor',
  },
  timeInput: {
    list: 'Vaqtlar',
    openList: 'Vaqtlarni ko‘rsatish',
    clear: 'Tozalash',
    incomplete: 'Vaqtni to‘liq kiriting',
    unavailable: 'Bu vaqtni tanlab bo‘lmaydi',
  },
  timer: {
    label: ({ days, hours, minutes, seconds }) =>
      [
        days > 0 && `${days} kun`,
        (days > 0 || hours > 0) && `${hours} soat`,
        `${minutes} daqiqa`,
        `${seconds} soniya`,
      ]
        .filter(Boolean)
        .join(' '),
    start: 'Boshlash',
    pause: 'To‘xtatish',
    resume: 'Davom ettirish',
    reset: 'Boshiga qaytarish',
    restart: 'Qayta boshlash',
  },
  pagination: {
    label: 'Sahifalar',
    previous: 'Oldingi sahifa',
    next: 'Keyingi sahifa',
    page: (page) => `${page}-sahifa`,
  },
  toast: { region: 'Bildirishnomalar', close: 'Yopish' },
}

const russian = /* @__PURE__ */ new Intl.PluralRules('ru')

/** The Russian word for a count: `one` for 1 and 21, `few` for 2 to 4, `many` for 5 and more. */
const forCount = (count: number, one: string, few: string, many: string) => {
  const kind = russian.select(count)
  return kind === 'one' ? one : kind === 'few' ? few : many
}

/** Russian. */
/** "дня" or "дней": a number of days after "не больше" in Russian. */
const ruDaysAfter = (count: number) => {
  const tens = count % 100
  const ones = count % 10
  if (ones === 1 && tens !== 11) return 'дня'
  return 'дней'
}

export const ru: Texts = {
  locale: 'ru',
  number: {
    language: 'ru',
    decimal: ',',
    group: '\u00a0',
    percent: (number) => `${number}\u00a0%`,
    currency: (number, code) => `${number}\u00a0${ruMoney[code] ?? code}`,
    units: { byte: 'Б', kilobyte: 'кБ', megabyte: 'МБ', gigabyte: 'ГБ' },
  },
  breadcrumbs: { label: 'Навигационная цепочка' },
  calendar: {
    prev: {
      month: 'Предыдущий месяц',
      week: 'Предыдущая неделя',
      day: 'Предыдущий день',
      year: 'Предыдущий год',
    },
    next: {
      month: 'Следующий месяц',
      week: 'Следующая неделя',
      day: 'Следующий день',
      year: 'Следующий год',
    },
    today: 'Сегодня',
    views: { label: 'Вид', month: 'Месяц', week: 'Неделя', day: 'День', year: 'Год' },
    more: (count) => `ещё ${count}`,
    showMore: (count, day) =>
      `${day}: показать ещё ${count} ${forCount(count, 'событие', 'события', 'событий')}`,
    less: 'Свернуть',
    day: (day, events) =>
      events === 0 ? day : `${day}, ${events} ${forCount(events, 'событие', 'события', 'событий')}`,
    allDay: 'весь день',
    range: (from, to) => `${from} – ${to}`,
    at: (day, time) => `${day}, ${time}`,
    event: (label, when) => `${label}, ${when}`,
    repeats: 'повторяется',
    clockChange: (forward, time, minutes) =>
      `В ${time} часы переводятся на ${[
        minutes >= 60 &&
          `${Math.floor(minutes / 60)} ${forCount(Math.floor(minutes / 60), 'час', 'часа', 'часов')}`,
        minutes % 60 > 0 &&
          `${minutes % 60} ${forCount(minutes % 60, 'минуту', 'минуты', 'минут')}`,
      ]
        .filter(Boolean)
        .join(' ')} ${forward ? 'вперёд' : 'назад'}`,
    inZone: (when, zone) => `${when} (${zone})`,
    zonePicker: {
      title: 'Часовой пояс',
      trigger: (zone) => `Часовой пояс: ${zone}`,
      search: 'Поиск по городу или смещению от UTC',
      empty: 'Часовой пояс не найден',
      cancel: 'Отмена',
      chosen: (zone) => `Часовой пояс изменён: ${zone}.`,
    },
    instructions: {
      month:
        'Стрелки переходят между днями, Page Up и Page Down — между месяцами. Enter переходит к событиям дня, Escape возвращает к дню.',
      week: 'Стрелки переходят между днями, Page Up и Page Down — между неделями. Enter переходит к событиям дня, Escape возвращает к дню.',
      day: 'Стрелки, Page Up и Page Down переходят между днями. Enter переходит к событиям дня, Escape возвращает к дню.',
      year: 'Стрелки переходят между днями, Page Up и Page Down — между месяцами, с Shift — между годами. Enter открывает день.',
    },
    moveInstructions: {
      month:
        'На событии Shift со стрелками переносит его на день или неделю, а Shift с Page Up или Page Down заканчивает событие на весь день днём раньше или позже. Enter ставит его, Escape отменяет.',
      times: (minutes) =>
        `На событии Shift со стрелками переносит его на ${minutes} мин или на день, а Shift с Page Up или Page Down заканчивает его на ${minutes} мин раньше или позже. Enter ставит его, Escape отменяет.`,
    },
    deleteInstructions: 'На событии Delete или Backspace удаляет его.',
    deleted: (label, when) => `Событие «${label}» удалено: ${when}.`,
    notDeleted: (label) => `Не удалось удалить событие «${label}».`,
    newEvent: 'Новое событие',
    edit: {
      title: 'Изменить событие',
      submit: 'Сохранить',
      delete: 'Удалить',
      cancel: 'Отмена',
      saved: (label) => `Событие «${label}» сохранено.`,
      notSaved: (label) => `Не удалось сохранить событие «${label}».`,
    },
    create: {
      name: 'Название',
      submit: 'Добавить',
      cancel: 'Отмена',
      added: (label, when) => `Событие «${label}» добавлено: ${when}.`,
      failed: (label, kept) =>
        `Не удалось добавить событие «${label}».${kept ? ' Название осталось в поле.' : ''}`,
    },
    dropped: (label, when) => `Перенесено: ${label}, ${when}`,
    canceled: (label, when) => `Осталось на месте: ${label}, ${when}`,
    failed: (label, when) => `Не удалось перенести: ${label}, снова ${when}`,
    question: {
      title: (label) => `${label} повторяется: какие повторы изменить?`,
      deleteTitle: (label) => `${label} повторяется: какие повторы удалить?`,
      this: 'Это событие',
      following: 'Это и последующие события',
      all: 'Все события',
      cancel: 'Отмена',
    },
  },
  combobox: {
    trigger: 'Показать варианты',
    clear: 'Очистить',
    empty: 'Ничего не найдено',
    loading: 'Загрузка результатов',
    results: (count) => `${count} ${forCount(count, 'результат', 'результата', 'результатов')}`,
  },
  confirmDialog: { confirm: 'Подтвердить', cancel: 'Отмена' },
  dataTable: {
    search: 'Поиск',
    empty: 'Пока нет строк',
    noResults: 'Ничего не найдено',
    results: (count) => `${count} ${forCount(count, 'строка', 'строки', 'строк')}`,
    pages: (table) => (table ? `${table}: страницы` : 'Страницы таблицы'),
    selectAll: 'Выбрать строки на странице',
    selectRow: (row) => `Выбрать: ${row}`,
    row: (n) => `строка ${n}`,
    loading: 'Загрузка…',
    selectAllRows: 'Выбрать все строки',
  },
  datePicker: {
    trigger: (open) => (open ? 'Закрыть календарь' : 'Открыть календарь'),
    prev: (view) =>
      match(view, {
        day: 'Предыдущий месяц',
        month: 'Предыдущий год',
        year: 'Предыдущее десятилетие',
      }),
    next: (view) =>
      match(view, {
        day: 'Следующий месяц',
        month: 'Следующий год',
        year: 'Следующее десятилетие',
      }),
    view: (next) =>
      match(next, { day: 'Показать дни', month: 'Показать месяцы', year: 'Показать годы' }),
    day: ({ date, selected, unavailable, rangeStart, rangeEnd, inRange }) =>
      unavailable
        ? `${date}, недоступно`
        : rangeStart
          ? `${date}, начало периода`
          : rangeEnd
            ? `${date}, конец периода`
            : inRange
              ? `${date}, в периоде`
              : selected
                ? `${date}, выбрано`
                : date,
    calendar: 'Календарь',
    clear: 'Очистить',
    unavailable: 'Этот день нельзя выбрать',
    tooLong: (days) => `Период — не больше ${days} ${ruDaysAfter(days)}`,
    start: 'Дата начала',
    end: 'Дата окончания',
    placeholder: { day: 'дд', month: 'мм', year: 'гггг' },
    words: {
      language: 'ru',
      format: 'dd.mm.yyyy',
      months: ruMonths,
      monthsShort: [
        'янв',
        'фев',
        'мар',
        'апр',
        'май',
        'июн',
        'июл',
        'авг',
        'сен',
        'окт',
        'ноя',
        'дек',
      ],
      weekdays: ruDays,
      weekdaysShort: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
      title: (month, year) => `${capital(ruMonths[month - 1] ?? '')} ${year}`,
      date: (day, month, year, weekday) =>
        `${ruDays[weekday] ?? ''}, ${day} ${ruOfMonths[month - 1] ?? ''} ${year} г.`,
    },
  },
  emptyState: { title: 'Здесь пока ничего нет' },
  fileUpload: {
    drop: (many) => (many ? 'Перетащите файлы сюда или' : 'Перетащите файл сюда или'),
    choose: (many) => (many ? 'выберите файлы' : 'выберите файл'),
    remove: 'Удалить',
    removeFile: (name) => `Удалить ${name}`,
    invalidType: 'Этот тип файла не принимается.',
    tooLarge: (size) => `Больше ${size}.`,
    tooSmall: (size) => `Меньше ${size}.`,
    tooMany: (max) =>
      max === 1
        ? 'Только один файл.'
        : `Не больше ${max} ${forCount(max, 'файла', 'файлов', 'файлов')}.`,
    exists: 'Уже добавлен.',
    notTaken: 'Не принят.',
  },
  numberInput: { increase: 'Увеличить', decrease: 'Уменьшить' },
  select: { loading: 'Загрузка', clear: 'Очистить' },
  tag: { remove: 'Удалить' },
  passwordInput: { show: 'Показать пароль', hide: 'Скрыть пароль' },
  steps: { label: 'Шаги', complete: 'выполнен', next: 'Далее', prev: 'Назад' },
  slider: { start: 'Минимум', end: 'Максимум' },
  ratingGroup: {
    // A part of a star takes the form of one: "3,5 звезды".
    item: (value, text) =>
      `${text} ${Number.isInteger(value) ? forCount(value, 'звезда', 'звезды', 'звёзд') : 'звезды'}`,
  },
  carousel: {
    next: 'Следующий слайд',
    prev: 'Предыдущий слайд',
    indicator: (page) => `Перейти к слайду ${page}`,
    item: (index, count) => `${index + 1} из ${count}`,
    autoplayStart: 'Запустить смену слайдов',
    autoplayStop: 'Остановить смену слайдов',
  },
  sortableList: {
    handle: (label) => `Переместить: ${label}`,
    instructions:
      'Чтобы взять элемент, нажмите пробел или Enter. Перемещайте его стрелками, затем нажмите пробел или Enter, чтобы отпустить, или Escape, чтобы отменить.',
    picked: (label, index, count) => `Элемент «${label}» взят. Позиция ${index + 1} из ${count}.`,
    moved: (label, index, count) => `«${label}»: позиция ${index + 1} из ${count}.`,
    dropped: (label, index, count) =>
      `Элемент «${label}» перемещён на позицию ${index + 1} из ${count}.`,
    canceled: (label, index, count) =>
      `Перемещение отменено. Элемент «${label}» снова на позиции ${index + 1} из ${count}.`,
  },
  kanban: {
    cardHandle: (label, selected) => `Переместить карточку: ${label}${selected ? ', выбрана' : ''}`,
    columnHandle: (label) => `Переместить колонку: ${label}`,
    columnCards: (label) => `Карточки колонки «${label}»`,
    laneCards: (label) => `Карточки дорожки «${label}»`,
    instructions:
      'Чтобы взять карточку или колонку, нажмите пробел или Enter. Карточку перемещайте стрелками: вверх и вниз в её колонке, влево и вправо в соседнюю колонку. Колонку перемещайте стрелками влево и вправо. Нажмите пробел или Enter, чтобы отпустить, или Escape, чтобы отменить.',
    laneInstructions:
      'Чтобы взять карточку или колонку, нажмите пробел или Enter. Карточку перемещайте стрелками: вверх и вниз в её колонке и дальше на дорожку выше или ниже, влево и вправо в соседнюю колонку. Колонку перемещайте стрелками влево и вправо. Нажмите пробел или Enter, чтобы отпустить, или Escape, чтобы отменить.',
    multipleInstructions:
      'Чтобы выбрать несколько карточек, нажмите Shift и пробел на каждой или щёлкните по ним, удерживая Ctrl или Command; щелчок с Shift выбирает и карточки между ними. Выбранные карточки перемещаются вместе. Нажмите Escape, чтобы снять выбор.',
    cardSelected: (label, count) => `«${label}» выбрана. Выбрано карточек: ${count}.`,
    cardUnselected: (label, count) =>
      `«${label}»: выбор снят. ${count ? `Выбрано карточек: ${count}.` : 'Ни одна карточка не выбрана.'}`,
    selectedCount: (count) =>
      count ? `Выбрано карточек: ${count}.` : 'Ни одна карточка не выбрана.',
    cardsPicked: (count, column, index, size, lane) =>
      `Взяты карточки: ${count}. Колонка «${column}»${lane === undefined ? '' : `, дорожка «${lane}»`}, позиции ${index + 1}–${index + count} из ${size}.`,
    cardsMoved: (count, column, index, size, lane) =>
      `Карточки (${count}): колонка «${column}»${lane === undefined ? '' : `, дорожка «${lane}»`}, позиции ${index + 1}–${index + count} из ${size}.`,
    cardsDropped: (count, column, index, size, lane) =>
      `Карточки (${count}) перемещены в колонку «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`} на позиции ${index + 1}–${index + count} из ${size}.`,
    cardsCanceled: (count) => `Перемещение отменено. Карточки (${count}) снова на своих местах.`,
    cardsFailed: (count) => `Не удалось переместить. Карточки (${count}) снова на своих местах.`,
    cardPicked: (label, column, index, count, lane) =>
      `Карточка «${label}» взята. Колонка «${column}»${lane === undefined ? '' : `, дорожка «${lane}»`}, позиция ${index + 1} из ${count}.`,
    cardMoved: (label, column, index, count, lane) =>
      `«${label}»: колонка «${column}»${lane === undefined ? '' : `, дорожка «${lane}»`}, позиция ${index + 1} из ${count}.`,
    cardDropped: (label, column, index, count, lane) =>
      `Карточка «${label}» перемещена в колонку «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`} на позицию ${index + 1} из ${count}.`,
    cardCanceled: (label, column, index, count, lane) =>
      `Перемещение отменено. Карточка «${label}» снова в колонке «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`} на позиции ${index + 1} из ${count}.`,
    cardFailed: (label, column, index, count, lane) =>
      `Не удалось переместить. Карточка «${label}» снова в колонке «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`} на позиции ${index + 1} из ${count}.`,
    columnPicked: (label, index, count) =>
      `Колонка «${label}» взята. Позиция ${index + 1} из ${count}.`,
    columnMoved: (label, index, count) => `Колонка «${label}»: позиция ${index + 1} из ${count}.`,
    columnDropped: (label, index, count) =>
      `Колонка «${label}» перемещена на позицию ${index + 1} из ${count}.`,
    columnCanceled: (label, index, count) =>
      `Перемещение отменено. Колонка «${label}» снова на позиции ${index + 1} из ${count}.`,
    columnFailed: (label, index, count) =>
      `Не удалось переместить. Колонка «${label}» снова на позиции ${index + 1} из ${count}.`,
    addCard: 'Добавить карточку',
    addCardTo: (column, lane, full) =>
      `Добавить карточку в колонку «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`}${full ? ': колонка заполнена' : ''}`,
    newCard: (column, lane) =>
      `Новая карточка в колонке «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`}`,
    addCardSubmit: 'Добавить',
    addCardCancel: 'Отмена',
    cardAdded: (label, column, lane) =>
      `Карточка «${label}» добавлена в колонку «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`}.`,
    cardNotAdded: (column, lane, kept) =>
      `Не удалось добавить карточку в колонку «${column}»${lane === undefined ? '' : ` (дорожка «${lane}»)`}.${kept ? ' Название осталось в поле.' : ''}`,
    columnFull: (column) => `Колонка «${column}» заполнена: в неё нельзя добавить карточки.`,
  },
  cascadeSelect: {
    placeholder: 'Выберите',
    back: 'Назад',
    loading: 'Загрузка',
    empty: 'Ничего не найдено',
    search: 'Поиск',
    clear: 'Очистить',
    error: 'Не удалось загрузить',
    retry: 'Повторить',
    more: 'есть вложенные',
  },
  timeInput: {
    list: 'Время',
    openList: 'Показать время',
    clear: 'Очистить',
    incomplete: 'Введите время полностью',
    unavailable: 'Это время нельзя выбрать',
  },
  timer: {
    label: ({ days, hours, minutes, seconds }) =>
      [
        days > 0 && `${days} ${forCount(days, 'день', 'дня', 'дней')}`,
        (days > 0 || hours > 0) && `${hours} ${forCount(hours, 'час', 'часа', 'часов')}`,
        `${minutes} ${forCount(minutes, 'минута', 'минуты', 'минут')}`,
        `${seconds} ${forCount(seconds, 'секунда', 'секунды', 'секунд')}`,
      ]
        .filter(Boolean)
        .join(' '),
    start: 'Старт',
    pause: 'Пауза',
    resume: 'Продолжить',
    reset: 'Сбросить',
    restart: 'Заново',
  },
  pagination: {
    label: 'Страницы',
    previous: 'Предыдущая страница',
    next: 'Следующая страница',
    page: (page) => `Страница ${page}`,
  },
  toast: { region: 'Уведомления', close: 'Закрыть' },
}

/** The first day of a week in `locale`: 0 for Sunday, 1 for Monday, 6 for Saturday. */
export function weekStartOf(locale: string): number {
  // Not in the types of ES2019, which this package is built against.
  const Locale = (Intl as unknown as { Locale?: new (tag: string) => LocaleInfo }).Locale
  try {
    if (!Locale) return 0
    const info = new Locale(locale)
    const firstDay = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay
    // `Intl` counts from Monday as 1 to Sunday as 7.
    if (firstDay !== undefined) return firstDay % 7
    // Firefox has no week data: the regions that do not start on Monday.
    const region = info.maximize().region ?? ''
    if (sunday.includes(` ${region} `)) return 0
    if (saturday.includes(` ${region} `)) return 6
    return region === 'MV' ? 5 : 1
  } catch {
    return 0
  }
}

interface LocaleInfo {
  getWeekInfo?: () => { firstDay: number }
  weekInfo?: { firstDay: number }
  maximize(): { region?: string }
}

// From CLDR's week data, as ICU has it: the regions whose week does not start on Monday.
// Plain text, so that nothing runs when this module loads and bundles leave it out.
const sunday =
  ' AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT' +
  ' MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW '
const saturday = ' AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY '
