---
description: A month of events on a time engine of our own. Bars across days, a time zone for each event, a busy day that opens, and a grid you move through with the keys.
since: 0.10.0
---

<script setup>
import { Calendar } from '@shapeon/vue/calendar'
import { meetings } from '../configurators/items'
import { calendar } from '../configurators/calendar'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Calendar

The events of a month, on a time engine of our own (no date library). An event of several days is one bar across them, an event has its own time zone, and a day with more events than fit shows "+2 more".

<Demo name="calendar-basic" />

::: code-group

<<< @/snippets/calendar-basic.tsx [React]

<<< @/snippets/calendar-basic.vue [Vue]

:::

## When to use

Use `Calendar` to show events by their days: meetings, bookings, shifts, the days off of a team. To pick a day or a range in a form, use a [DatePicker](./date-picker); for a list of rows to sort and filter, use a [DataTable](./data-table).

## Examples

### Try the options

Choose where a week starts, the clock and how many events a day shows, and copy the code: only what differs from the defaults is written.

<Configurator :schema="calendar" v-slot="{ props }">
  <FreshPreview :of="Calendar" :events="meetings" default-date="2027-01-05" v-bind="props" />
</Configurator>

### Events

Each event has a `value`, a `label` and a `start`, and may have an `end`, a `timeZone`, a `color` and `disabled`. Other fields stay on it and come back with it.

- A day alone, `2027-01-05`, makes an all-day event; its `end` is its last day, included: `{ start: '2027-01-08', end: '2027-01-11' }` is Friday to Monday. An all-day event is on the same days in every time zone.
- A time, `2027-01-05T09:00`, is the wall time of the event's `timeZone`, or of the calendar's. Its `end` is not included: an event of 9:00 to 10:00 ends at 10:00. With `Z` or an offset (`…T09:00:00Z`, `…T14:00+05:00`) or as a `Date`, it is one moment.
- Without an `end`, an event ends as it starts.

An event of one day is a line with a dot of its colour, its name and its time. An event of several days, or of a whole day, is a bar; a bar that goes on into the next week goes on in its row, with an open end. `color` takes a CSS colour, as `#2563eb`, `rgb(…)`, `oklch(…)` or `var(--brand)`; anything else is left out, with a warning in development. `onEventClick` gets the event when it is clicked or pressed with <kbd>Enter</kbd>; a `disabled` event is shown and not told.

### The month shown

`date` (React, with `onDateChange`) or `v-model:date` (Vue) is the day the calendar is on, as `2027-01-05`: its month is shown. `defaultDate` is the day at first; without either, today. The buttons of the header go to the month before, the month after and today, as do `goToPrev`, `goToNext` and `goToToday`; the arrow keys go on past the days shown into the next month.

### Time zones

`timeZone` is the zone the calendar shows its events in; without it, the browser's. An event with a `timeZone` of its own keeps its times there and is shown in the calendar's: a call at 9:00 in New York is at 19:00 in Tashkent. A time that a zone skips, such as 2:30 on the night the clocks go forward, is read as the time after the jump; a time it has twice is read as the first.

```ts
{ value: 'call', label: 'Call with New York', start: '2027-01-06T09:00', timeZone: 'America/New_York' }
```

### A busy day

A day shows up to `maxEvents` events, 3 by default; past that, its last place says "+2 more". Pressing it shows every event of its week and becomes "Show less". `Infinity` shows them all: each week is then as tall as its busiest day.

### Words and languages

The names of months and days come from the provider's texts in English, Uzbek and Russian, and for another `locale` from `Intl`. A week starts on the day of the language, or on `startOfWeek` (0 for Sunday, 1 for Monday); times are in the clock of the language, or of `hourCycle` (12 or 24).

### On the server

The calendar is drawn on the server, with its days and events. The browser's time zone and today are not known there, so until the calendar is on the page it shows its times in UTC and marks no day as today; then it takes the browser's zone and marks today. The server's HTML and the browser's first render are the same, so there is no mismatch. Give a server-drawn calendar `timeZone` and `date` or `defaultDate`: it is then the same from the first paint, and in development the server asks for them.

### Your own markup

The parts are `CalendarRoot`, `CalendarHeader`, `CalendarTitle`, `CalendarPrevTrigger`, `CalendarNextTrigger`, `CalendarTodayTrigger`, `CalendarGrid`, `CalendarWeekday`, `CalendarWeek`, `CalendarDay`, `CalendarDayNumber`, `CalendarEvent` and `CalendarMore`. Without children, the root draws the header and the grid, the grid its weeks, a week its days, and a day its number, its events and its "+2 more". A week takes its `week`, a day and its number their `day`, and an event its `event`, from the `weeks` of the calendar. `renderEvent` (React) or the `event` slot (Vue) draws the content of each event; keep its name and time in it, in that order, as the name for screen readers has them. `useCalendar` gives the attributes for your own elements; then also render `getInstructionsProps` with the `instructions` in it.

## Accessibility

| Key | Does |
|---|---|
| <kbd>←</kbd>, <kbd>→</kbd> | The day before or after; right to left with `dir="rtl"`. |
| <kbd>↑</kbd>, <kbd>↓</kbd> | The same day of the week before or after. On an event: the one above or below. |
| <kbd>Home</kbd>, <kbd>End</kbd> | The first or last day of the week. On an event: the first or last of the day. |
| <kbd>Page Up</kbd>, <kbd>Page Down</kbd> | The month before or after; with <kbd>Shift</kbd>, the year. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | On a day: goes to its events. On an event: tells `onEventClick`. On "+2 more": shows the week. |
| <kbd>Escape</kbd> | From an event, back to its day. |
| <kbd>Tab</kbd> | Leaves the grid; it is one stop, and <kbd>Tab</kbd> back comes to the same day. |

The grid is a `grid` named by the month, with a column header for each day of the week, and hidden instructions with `aria-describedby`. The number of a day is the button the keys move to, named by the whole date and how many events it has, "Tuesday, January 5, 2027, 4 events"; today has `aria-current="date"`. An event is a button named by its name and its time or days, "Planning, 09:00 AM to 10:00 AM"; a bar is named once by all its days. Each name has the words the button shows, in their order, so one who speaks to the page finds it by them. "+2 more" says which day it is for and has `aria-expanded`. The month's title is a live region, so a screen reader says the new month. The words are in the texts of the provider, in English, Uzbek and Russian.

## Styling

| Part | Element | States |
|---|---|---|
| `calendar-root` | `<div>` | |
| `calendar-header` | `<div>` | |
| `calendar-title` | `<div>` | `aria-live="polite"` |
| `calendar-prev-trigger` | `<button>` | |
| `calendar-next-trigger` | `<button>` | |
| `calendar-today-trigger` | `<button>` | |
| `calendar-grid` | `<div>` | `role="grid"` |
| `calendar-head` | `<div>` | `role="row"` |
| `calendar-weekday` | `<div>` | `data-weekday` (0 for Sunday) |
| `calendar-week` | `<div>` | `data-expanded`; `--shapeon-calendar-slots`, the rows of events it holds |
| `calendar-day` | `<div>` | `data-date`, `data-weekday`, `data-outside`, `data-today`, `data-focused` |
| `calendar-day-number` | `<button>` | `data-date`, `data-day`, `aria-current="date"` for today |
| `calendar-event` | `<button>` | `data-all-day`, `data-timed`, `data-starts-before`, `data-ends-after`, `data-colored`, `data-disabled`; `--shapeon-calendar-slot`, its row, `--shapeon-calendar-span`, its days, and `--shapeon-calendar-event-color` |
| `calendar-event-title` | `<span>` | |
| `calendar-event-time` | `<span>` | |
| `calendar-more` | `<button>` | `data-expanded`; `--shapeon-calendar-slot` |
| `calendar-instructions` | `<div>` | `hidden` |

The weeks are rows of seven days. An event stands in its day by its row, `--shapeon-calendar-slot`, and a bar reaches across `--shapeon-calendar-span` days; a day makes room for `--shapeon-calendar-slots` rows. The kit sets their sizes with `--shapeon-calendar-event-height` (1.375rem), `--shapeon-calendar-event-gap` (2px) and `--shapeon-calendar-number-height` (1.75rem). Days of the months around are muted, and the number of today is on the accent. A bar is tinted with its colour, with a stripe of it at its start; an event of one day has a dot of its colour, and its time stays at its end while a long name is cut.

## API

<!--@include: ../.generated/calendar.md-->
