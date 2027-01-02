---
description: Events by month, week, day or year on a time engine of our own. Bars across days, times side by side, a zone for each event, and keys through it all.
since: 0.10.0
---

<script setup>
import { Calendar } from '@shapeon/vue/calendar'
import { meetings } from '../configurators/items'
import { calendar } from '../configurators/calendar'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Calendar

The events of a month, a week, a day or a year, on a time engine of our own (no date library). In a month, an event of several days is one bar across them and a day with more events than fit shows "+2 more"; a week and a day have the times of their days, with the events that overlap side by side; a year shows which days are busy. An event has its own time zone.

<Demo name="calendar-basic" />

::: code-group

<<< @/snippets/calendar-basic.tsx [React]

<<< @/snippets/calendar-basic.vue [Vue]

:::

## When to use

Use `Calendar` to show events by their days: meetings, bookings, shifts, the days off of a team. To pick a day or a range in a form, use a [DatePicker](./date-picker); for a list of rows to sort and filter, use a [DataTable](./data-table).

## Examples

### Try the options

Choose the view, where a week starts, the clock and how many events a day shows, and copy the code: only what differs from the defaults is written.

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

`date` (React, with `onDateChange`) or `v-model:date` (Vue) is the day the calendar is on, as `2027-01-05`: its month is shown. `defaultDate` is the day at first; without either, today. The buttons of the header go to the month before, the month after and today (in a week, a day or a year, the week, the day or the year), as do `goToPrev`, `goToNext` and `goToToday`; the arrow keys go on past the days shown into the next month.

### A week and a day

`view` (React, with `onViewChange`) or `v-model:view` (Vue) is what the calendar shows: `month`, `week`, `day` or `year`; `defaultView` is the view at first. The header has a button for each of `views`, in their order, all four by default; the first is the view at first, and with one there are no buttons. A `view` that `views` does not offer is shown all the same, with no button pressed. A view opens on the day the keys are on.

```tsx
<Calendar events={events} defaultView="week" views={['week', 'day']} />
```

A week and a day have a column for each day, with its hours at the side, and the offset of the time zone in the corner (`UTC+5`). An event with a time stands in the column of its day from its start to its end; events that overlap share the width of the day, side by side. An event that goes past midnight has a part in each day, and its name says all of it. Events of whole days, and events of a day or more, are bars in a row above the times. The line of now is on today, and moves with each minute.

`workingHours` shades the times around work, and the times open at its start (else at 08:00):

```ts
workingHours: { start: '09:00', end: '18:00', days: [1, 2, 3, 4, 5] }
```

`days` are the days of the week with work, 0 for Sunday, Monday to Friday by default; a day without work is shaded all day. In the kit, the grid of a week is 40rem tall (`--shapeon-calendar-height`) and scrolls its times under the heads of the days.

### A year

A year has its twelve months side by side, as many in a row as fit, each with six weeks so the months stand even. It draws no events: a day with events has a dot under its number, and its name says how many, "Tuesday, January 5, 2027, 4 events". A click on a day, or <kbd>Enter</kbd>, opens it in the day view, or in the week or the month when `views` has no day; with no other view, it opens nowhere. <kbd>Page Up</kbd> and <kbd>Page Down</kbd> go by a month, and with <kbd>Shift</kbd> by a year; the buttons of the header go by a year.

```tsx
<Calendar events={events} defaultView="year" views={['year', 'day']} />
```

### Repeating events

An event with `repeat` happens again by an iCalendar rule, in the form Google Calendar and Outlook give: `FREQ=WEEKLY;BYDAY=MO,WE`, with or without `RRULE:`, or the lines of its recurrence with their `EXDATE` lines, `['RRULE:FREQ=WEEKLY;BYDAY=MO', 'EXDATE;TZID=Asia/Tashkent:20270111T100000']`. Each time is at the wall time of its start, in its own zone: a meeting at 10:00 stays at 10:00 when the clocks change there. Each time lasts exactly as long as the first, as RFC 5545 has it for an event with an end. `except` leaves out times, in the forms of `start`; a day alone leaves out that day.

A rule has `FREQ` (`DAILY`, `WEEKLY`, `MONTHLY` or `YEARLY`) and may have:

- `INTERVAL`, and `COUNT` or `UNTIL`;
- `BYDAY`, with a place in a month or a year: `2MO`, `-1FR`;
- `BYMONTHDAY`, `BYMONTH` and `BYSETPOS`;
- `WKST`.

A rule with anything else is not read, and the event is shown once. The calendar warns in development, also of a time zone it does not know and of a count that is not reached. It draws at most 1000 times of one event in the days shown, and reads at most 1000 exceptions.

Each time is a button of its own, whose name says it repeats. A click tells which time it is: `onEventClick` gets its start and end as the second argument, in the forms of `start` and `end`. With `onEventChange`, a time moved by a drag or the keys asks which of the times change: see [Moving a time that repeats](#moving-a-time-that-repeats).

```tsx
const events = [
  {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    timeZone: 'Asia/Tashkent',
    repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
    except: ['2027-01-15T10:00'],
  },
]

<Calendar events={events} onEventClick={(event, occurrence) => open(event, occurrence?.start)} />
```

### Moving events

With `onEventChange`, a drag moves an event to another day or time, and a drag of its edge makes it end earlier or later: the foot of an event in the times, the end of an event of whole days. A drag over empty times, or across empty days, makes the times of a new event: with `onEventCreate`, the calendar then asks its name, and gives you the new event. Times move by `snap` minutes, 15 by default. The events stay yours: the calendar tells the new times, and you give them to the event.

<Demo name="calendar-move" />

::: code-group

<<< @/snippets/calendar-move.tsx [React]

<<< @/snippets/calendar-move.vue [Vue]

:::

- **The new times** come in the forms you gave: an event of whole days has its first and last day, `2027-01-05`; a time you wrote without an offset stays a wall time of the event's zone, `2027-01-05T10:30`; one with an offset, or a `Date`, comes with the offset of its zone, `2027-01-05T10:30+05:00`. `{ ...event, start, end }` is always right. The new event's times are wall times of the calendar's `timeZone`, which comes with them.
- **Saving**: give back a promise from `onEventChange`, and update the events once it resolves. Until then the event stays at its new place and is not moved again; if the promise fails, it is back where it was, and the calendar says so.
- **What moves**: an event with a time moves within the times of a week or a day, or by days in a month, keeping its time and how long it lasts; an event of whole days moves by days. In the times, the foot of an event taken to another day's column makes it end on that day, past midnight. An event with `editable: false`, or `disabled`, stays where it is.
- **The keys**: on an event, <kbd>Shift</kbd> with an arrow picks it up and moves it, and <kbd>Shift</kbd> with <kbd>Page Up</kbd> or <kbd>Page Down</kbd> makes it end earlier or later; then the arrows go on without <kbd>Shift</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> puts it down, and <kbd>Escape</kbd> calls it off. The view follows the event, and the focus stays on it.
- **A finger** holds an event still for a moment before it drags, so that the page still scrolls; the edge of an event takes a finger at once.
- **A new event**: once the drag is put down, a dialog over the calendar asks its name, with the new event drawn where it goes. <kbd>Enter</kbd> or Add gives `onEventCreate` the event as you add it: `{ start, end, allDay, timeZone, label }`, the name without the spaces around it and never empty, so `{ value: yourId(), ...event }` is a whole event. <kbd>Escape</kbd> or Cancel closes it with nothing made. A promise from `onEventCreate` keeps the dialog waiting, its field read-only, until it settles; if it fails, the name stays in the field to be sent again, and the calendar says the event was not added.

### Moving a time that repeats

A time of an event that repeats, moved or made longer, asks over the calendar which times change: "This event", "This and following events", "All events", or "Cancel". The first time has no "This and following events". A rule that cannot go with the move offers "This event" alone: a monthly rule on the 31st has no day a day later in a short month. So does an event with more exceptions than the calendar reads, as it could not move them all; "This event" keeps every one of them. While the calendar asks, the time waits where it went, and the rest of the calendar waits too.

<Demo name="calendar-repeat-move" />

::: code-group

<<< @/snippets/calendar-repeat-move.tsx [React]

<<< @/snippets/calendar-repeat-move.vue [Vue]

:::

`onEventChange` then gets `recurrence`, the change worked out for you: set `{ ...event, ...recurrence.update }` on the event, and when there is `recurrence.add`, add `{ ...event, ...recurrence.add, value }` with a value of your own. `start` and `end` are the new times of the time moved.

- **This event**: the time goes into `except`, and `add` is the time alone, at its new place.
- **This and following events**: the repeat ends before the time, by `UNTIL` or by the `COUNT` of the times before it, and `add` is a repeat of its own from the new place, with the times that are left. The other lines of the repeat, such as `EXDATE`, stay with it.
- **All events**: the start and the end move, and the rule and `except` with them: moved a day later, `BYDAY=MO,WE` becomes `BYDAY=TU,TH`. There is no `add`.

`repeatScope` decides without the question: `'this'`, `'following'` or `'all'` always changes those times, and a move they cannot take goes back. A function asks in your own way: it gets the event, the time moved, its new times and the answers there are, and gives back one of them, `null` to call the move off, or a promise of one. Until then the time waits where it went; the answer goes to the event as it is by then, and if it is gone, or no longer has that time, the move goes back. An answer that is not on offer calls the move off, and the calendar warns in development.

```tsx
<Calendar events={events} repeatScope="all" onEventChange={change} />
<Calendar events={events} repeatScope={(question) => myDialog(question)} onEventChange={change} />
```

### Deleting events

With `onEventDelete`, an event has a button that deletes it, at its end, and <kbd>Delete</kbd> or <kbd>Backspace</kbd> on it does the same. With a mouse, the button shows on the event the pointer is over or the keys are on; on a touch screen, where nothing is under a pointer, it always shows. `onEventDelete` gets `{ event }`: take it out of your events.

<Demo name="calendar-delete" />

::: code-group

<<< @/snippets/calendar-delete.tsx [React]

<<< @/snippets/calendar-delete.vue [Vue]

:::

- **A time that repeats** asks first which times go, as a move does: "This event", "This and following events", "All events", or "Cancel"; the first time has no "This and following events". `onEventDelete` then gets `recurrence`, with the time deleted as `occurrence`. For "This event" and "This and following events" the event stays, with `{ ...event, ...recurrence.update }`: the time goes into `except`, or the repeat ends before it. For "All events" there is no `update`: the whole event goes. `repeatScope` answers here too; its function gets a question of the `type` `delete`.
- **Saving**: a promise from `onEventDelete` keeps the event, faded, until it settles, and it is not deleted twice; if the promise fails, the event stays, and the calendar says so.
- **What is deleted**: an event with `editable: false`, or `disabled`, has no button, and the keys leave it. A held key deletes one event, not the ones the focus goes to after it.

### Editing events

With `onEventUpdate`, a click on an event, or <kbd>Enter</kbd> on it, opens its editor over the middle of the calendar: its name in a field, selected, its day and times under the title, and Save and Cancel; with `onEventDelete`, Delete too. `onEventClick` is still called. Save, or <kbd>Enter</kbd> in the field, gives `onEventUpdate` `{ event, label }`: set the new name on your event. <kbd>Escape</kbd> or Cancel closes it with the name as it was, and the keys go back to the event.

<Demo name="calendar-edit" />

::: code-group

<<< @/snippets/calendar-edit.tsx [React]

<<< @/snippets/calendar-edit.vue [Vue]

:::

- **A time that repeats** asks first which times take the name, with the answers of a move. `onEventUpdate` then gets `recurrence`, as `onEventChange` does: set `{ ...event, ...recurrence.update }`, and add `{ ...event, ...recurrence.add, value }` when there is `add`. For "All events", `update` is `{ label }`; for the others, the new name is on the event added. `repeatScope` answers here too; its function gets a question of the `type` `update`, with the new `label`.
- **The name** loses the spaces around it. No name, spaces, or marks that are not drawn send nothing, and the field keeps the focus; the same name sends nothing either.
- **Saving**: a promise from `onEventUpdate` keeps the event, faded, until it settles; if it fails, the event keeps its name, and the calendar says so.
- **What opens it**: an event with `editable: false`, or `disabled`, opens no editor, though its click still calls `onEventClick`. An event locked while its editor was open keeps its name, and one taken away closes it. While it is open, the rest of the calendar waits.

### Time zones

`timeZone` is the zone the calendar shows its events in; without it, the browser's. An event with a `timeZone` of its own keeps its times there and is shown in the calendar's: a call at 9:00 in New York is at 19:00 in Tashkent. A time that a zone skips, such as 2:30 on the night the clocks go forward, is read as the time after the jump; a time it has twice is read as the first.

```ts
{ value: 'call', label: 'Call with New York', start: '2027-01-06T09:00', timeZone: 'America/New_York' }
```

In a week and a day, such an event also shows its time there, under its time here: "09:00 to 10:00 in New York". It does so when the clock there differs from the calendar's on that day, and when all of the event is in the day shown.

`secondaryTimeZones` puts more zones at the side of the times, up to three: each hour is also shown in each of them, and their offsets are in the corner, before the calendar's own. The offsets and hours are those of the first day shown. A zone the browser does not know is left out, with a warning in development; so are a second copy and the calendar's own zone, which a list may well hold when the calendar takes the browser's zone. An hour the clocks skip that day has no time in the other zones.

<Demo name="calendar-zones" />

::: code-group

<<< @/snippets/calendar-zones.tsx [React]

<<< @/snippets/calendar-zones.vue [Vue]

:::

A zone is named by the city of its name, `New York` for `America/New_York`, and the offset in the corner carries the name as its `title`. `zoneNames` in the calendar's texts gives names of your own, in your language:

```ts
calendar: { zoneNames: { 'America/New_York': 'Nyu-York' } }
```

### Choosing the time zone

With `timeZonePicker`, the header has a button with the zone the calendar shows, "Tashkent (UTC+5)", at its end. It opens a list of zones over the middle of the calendar, with a field that finds one by its city, its name, as `America/New_York`, or its offset, as `utc+5` or `gmt+5`, which finds UTC+5:30 and UTC+5:45 too but not UTC+15, while `utc+5:30` finds that one only; the words can come in any order. <kbd>↑</kbd> and <kbd>↓</kbd> go through the list, <kbd>Page Up</kbd> and <kbd>Page Down</kbd> by ten, and <kbd>Enter</kbd> or a click shows the calendar in the zone: every event is shown at its time there. <kbd>Escape</kbd> or Cancel closes it with the zone as it was.

<Demo name="calendar-zone-picker" />

::: code-group

<<< @/snippets/calendar-zone-picker.tsx [React]

<<< @/snippets/calendar-zone-picker.vue [Vue]

:::

- **The zone chosen** goes to `onTimeZoneChange` (React) or `v-model:time-zone` (Vue): with `timeZone`, set it there; without it, the calendar keeps it, from `defaultTimeZone` at first, or the browser's zone. `setTimeZone` of `useCalendar` does the same from your own code.
- **The zones**: `true` lists every zone the browser knows, one for each city; a list, as `['Asia/Tashkent', 'Europe/London']`, only those, with the calendar's own zone always in it. A zone the browser does not know is left out, with a warning in development. The list is in the order of the offsets, west to east, then of the names, and the offsets are those of the first day shown.
- **The names** are the cities of the zones, with the names they have now, as `Kyiv` and `Kolkata` for zones the browser still calls `Europe/Kiev` and `Asia/Calcutta`; `zoneNames` in the texts gives your own, and the search finds a zone by them too.

### Clock changes

On a day the clocks of the calendar's zone change, its name says so, "Sunday, March 28, 2027. Clocks go forward 1 hour at 02:00", in every view. In a week and a day, the times they skip, or pass twice when they go back, are marked in its column, with the times the clocks show before and after: `02:00 → 03:00`. The calendar finds the changes itself, from the zones the browser knows: summer time, half an hour in some zones, a zone that moves to another offset for good, and a change at midnight, which is marked on the day whose times it skips or repeats. `day.clockChange` has them: its `direction`, `forward` or `back`, the times `before` and `after`, the minutes `from` and `to` in the day, and the `label` that is said.

<Demo name="calendar-clock-change" />

::: code-group

<<< @/snippets/calendar-clock-change.tsx [React]

<<< @/snippets/calendar-clock-change.vue [Vue]

:::

### A busy day

A day shows up to `maxEvents` events, 3 by default; past that, its last place says "+2 more". Pressing it shows every event of its week and becomes "Show less". `Infinity` shows them all: each week is then as tall as its busiest day.

### Words and languages

The names of months and days come from the provider's texts in English, Uzbek and Russian, and for another `locale` from `Intl`. A week starts on the day of the language, or on `startOfWeek` (0 for Sunday, 1 for Monday); times are in the clock of the language, or of `hourCycle` (12 or 24).

### On the server

The calendar is drawn on the server, with its days and events. The browser's time zone and today are not known there, so until the calendar is on the page it shows its times in UTC and marks no day as today; then it takes the browser's zone and marks today. The server's HTML and the browser's first render are the same, so there is no mismatch. Give a server-drawn calendar `timeZone` and `date` or `defaultDate`: it is then the same from the first paint, and in development the server asks for them.

### Your own markup

The parts are `CalendarRoot`, `CalendarHeader`, `CalendarTitle`, `CalendarPrevTrigger`, `CalendarNextTrigger`, `CalendarTodayTrigger`, `CalendarViews`, `CalendarViewTrigger`, `CalendarGrid`, `CalendarWeekday`, `CalendarWeek`, `CalendarDay`, `CalendarDayNumber`, `CalendarEvent`, `CalendarMore`, for a week and a day `CalendarDayHeader`, `CalendarTimes`, `CalendarColumn`, `CalendarClockChange` and `CalendarNow`, and for a year `CalendarMonth`. Without children, the root draws the header and the grid, the grid its weeks, a week its days, and a day its number, its events and its "+2 more". In a week or a day, the grid draws the head of each day (its name and number), the row of whole days as a week, then the times, with a column for each day: on a day the clocks change, a `CalendarClockChange` with the times they skip or pass twice, then its events at their times and the line of now. In a year, the grid draws a `CalendarMonth` for each of `months`: its name, then a grid of its weeks, whose days draw a number on the days of their own month only. A week takes its `week`, a day, its number, its head and its column their `day`, a view button its `view`, and an event its `event`, from the `weeks` of the calendar; `day.timed` are the events in its times. `renderEvent` (React) or the `event` slot (Vue) draws the content of each event; keep its name and time in it, in that order, as the name for screen readers has them. The question is `CalendarQuestion`, drawn while `question` is asked: without children, `CalendarQuestionTitle`, a `CalendarQuestionChoice` for each of its `choices` (give it its `scope`) and `CalendarQuestionCancel`. The dialog of a new event's name is `CalendarNewEvent`, drawn while there is a `newEvent`: without children, `CalendarNewEventTitle`, `CalendarNewEventWhen` and `CalendarNewEventForm`, whose `CalendarNewEventInput` keeps its own text (give it no `value`), with `CalendarNewEventSubmit` and `CalendarNewEventCancel`. The editor of an event is `CalendarEditor`, drawn while there is an `editor`: without children, `CalendarEditorTitle`, `CalendarEditorWhen` and `CalendarEditorForm`, whose `CalendarEditorInput` keeps its own text (give it no `value`: the calendar puts the name in it as it opens), with `CalendarEditorSubmit`, `CalendarEditorDelete` when `editor.deletable`, and `CalendarEditorCancel`. With `timeZonePicker`, the header draws a `CalendarZoneTrigger` after the title, and the root draws the list, `CalendarZonePicker`, while `zonePicker` is open: without children, `CalendarZonePickerTitle`, `CalendarZonePickerInput`, `CalendarZonePickerList` with a `CalendarZoneOption` for each of `zonePicker.choices` (give it its `choice`; without children, `CalendarZoneOptionName` and `CalendarZoneOptionOffset`), `CalendarZonePickerEmpty` when nothing is found, and `CalendarZonePickerCancel`. `useCalendar` gives the attributes for your own elements; then also render `getInstructionsProps` with the `instructions` in it, `getStatusProps` with the `announcement`, in the column of a day with a `clockChange` a `<div>` with `getClockChangeProps`, in a `resizable` event a `<span>` with `getEventResizeProps`, in a `deletable` one a `<span>` with `getEventDeleteProps`, while there is a `question`, the question with `getQuestionProps`, while there is a `newEvent`, its dialog with `getNewEventProps` and its form with `getNewEventFormProps`, and while there is an `editor`, it with `getEditorProps` and its form with `getEditorFormProps`; with a `zoneTrigger`, its button with `getZoneTriggerProps`, and while there is a `zonePicker`, its dialog with `getZonePickerProps`, its field with `getZonePickerInputProps` and its list with `getZonePickerListProps`, and each option with `getZoneOptionProps`.

## Accessibility

| Key | Does |
|---|---|
| <kbd>←</kbd>, <kbd>→</kbd> | The day before or after; right to left with `dir="rtl"`. |
| <kbd>↑</kbd>, <kbd>↓</kbd> | The same day of the week before or after. On an event: the one above or below. |
| <kbd>Home</kbd>, <kbd>End</kbd> | The first or last day of the week. On an event: the first or last of the day. |
| <kbd>Page Up</kbd>, <kbd>Page Down</kbd> | The month, the week or the day before or after, as the view, and in a year the month; with <kbd>Shift</kbd>, the year. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | On a day: goes to its events, those of whole days first, then those in its times; in a year, opens the day. On an event: tells `onEventClick`, and with `onEventUpdate` opens its editor; while it is moved, puts it down. On "+2 more": shows the week. |
| <kbd>Shift</kbd> + arrows | With `onEventChange`, on an event: picks it up and moves it, in the times by `snap` minutes up and down and a day to the sides; on the days, by a day, and in a month by a week up and down. |
| <kbd>Shift</kbd> + <kbd>Page Up</kbd>, <kbd>Page Down</kbd> | With `onEventChange`, on an event: makes it end earlier or later, by `snap` minutes in the times, by a day for an event of whole days. |
| <kbd>Delete</kbd>, <kbd>Backspace</kbd> | With `onEventDelete`, on an event: deletes it; a time of an event that repeats asks first which times go. |
| <kbd>Escape</kbd> | From an event, back to its day; while it is moved, or asked which times change, calls the move off; in the editor of an event, closes it. |
| <kbd>Tab</kbd> | Leaves the grid; it is one stop, and <kbd>Tab</kbd> back comes to the same day. |

In the list of time zones, <kbd>↑</kbd> and <kbd>↓</kbd> go to the zone above or below, <kbd>Page Up</kbd> and <kbd>Page Down</kbd> ten zones, <kbd>Enter</kbd> chooses the zone, and <kbd>Escape</kbd> closes the list.

The grid is a `grid` named by the month, with a column header for each day of the week, and hidden instructions with `aria-describedby`. The number of a day is the button the keys move to, named by the whole date and how many events it has, "Tuesday, January 5, 2027, 4 events"; today has `aria-current="date"`. An event is a button named by its name and its time or days, "Planning, 09:00 AM to 10:00 AM"; a bar is named once by all its days. On a day the clocks change, the name of its number says so after its events, "Sunday, March 28, 2027. Clocks go forward 1 hour at 02:00"; the mark in its times is only seen. An event that repeats says so after its time, "Standup, 10:00 to 10:15, repeats". An event with a time zone of its own says its time there too, "Call, 19:00 to 20:00, 09:00 to 10:00 in New York", in a month as well. Each name has the words the button shows, in their order, so one who speaks to the page finds it by them. "+2 more" says which day it is for and has `aria-expanded`. The month's title is a live region, so a screen reader says the new month. In a week or a day, the head of each day is a column header with its number as the button the keys move to; the row of whole days is named "all day"; each day's times are a cell, and the words at the side of the rows (the zones, the hours) are only seen. In a year, the grid is a group named by the year, and each month a `grid` named by its month: the arrow keys go on from one month into the next, and the days of the months around are empty cells. The buttons of the views are a group, with the one shown pressed. With `onEventChange`, the instructions also say how the keys move an event; each step is said in a status region, "Planning, Tuesday, January 5, 2027, 09:15 to 10:15", and so is where it was put down, that it stays where it was, or that the app did not take the move. The new event a drag makes is only seen: it is not an event until the app adds it. Its name is asked in a `dialog` named "New event" and described by its day and times, with the focus in its field, named "Name"; meanwhile the header and the grid are `inert`. Added, it is said, "Added Retro: Saturday, January 9, 2027, 11:00 to 12:00.", and the focus goes to its day; closed, to its day too. The question of which times change is a `dialog` named by its title, "Standup repeats: which times to change?", with the focus on its first answer; meanwhile the header and the grid are `inert`, the time waits with `aria-busy`, and the Space or a held Enter that put the time down does not answer it. Once answered, the focus goes to the day the time went to; called off, back to the time. With `onEventDelete`, the instructions also say that <kbd>Delete</kbd> or <kbd>Backspace</kbd> deletes an event; the button on it is only seen, `aria-hidden`, as the keys do the same. Deleted, it is said, "Deleted Planning: Tuesday, January 5, 2027, 09:00 to 10:00.", and the focus goes to its day; a time that repeats asks "Standup repeats: which times to delete?" first. With `onEventUpdate`, an event has `aria-haspopup="dialog"`; its editor is a `dialog` named "Edit event" and described by its day and times, with the focus in its field, named "Name", and the name selected; meanwhile the header and the grid are `inert`. Saved, it is said, "Saved Planning 2.", and the focus goes back to the event, as it does when the editor is closed; deleted from it, to its day. A time that repeats asks "Standup repeats: which times to change?" first. With `timeZonePicker`, the button of the zone is named with what it shows, "Time zone: Tashkent (UTC+5)", and has `aria-haspopup="dialog"` and `aria-expanded`. The list is a `dialog` named "Time zone", with the focus in its field, a `combobox` named "Search by city or UTC offset" that keeps the focus while the keys go through the list: its `aria-activedescendant` is the zone they are on, which has `aria-selected`; the zone shown has `aria-current`. Each zone is named by its city and offset, "Tashkent UTC+5". When nothing is found, it is said once; meanwhile the header and the grid are `inert`. Chosen, it is said, "Time zone changed to New York (UTC-5).", and the focus goes back to the button. The words are in the texts of the provider, in English, Uzbek and Russian.

## Styling

| Part | Element | States |
|---|---|---|
| `calendar-root` | `<div>` | `data-view`, `data-question`, `data-new-event`, `data-editing` or `data-zone-picker` while it asks; in a week or a day with `secondaryTimeZones`, `--shapeon-calendar-zones`, how many are shown |
| `calendar-header` | `<div>` | |
| `calendar-title` | `<div>` | `aria-live="polite"` |
| `calendar-prev-trigger` | `<button>` | |
| `calendar-next-trigger` | `<button>` | |
| `calendar-today-trigger` | `<button>` | |
| `calendar-zone-trigger` | `<button>` | With `timeZonePicker`; `aria-haspopup="dialog"`, `aria-expanded` |
| `calendar-views` | `<div>` | `role="group"` |
| `calendar-view-trigger` | `<button>` | `aria-pressed`, `data-view` |
| `calendar-grid` | `<div>` | `role="grid"`; in a year, `role="group"` |
| `calendar-head` | `<div>` | `role="row"` |
| `calendar-weekday` | `<div>` | `data-weekday` (0 for Sunday) |
| `calendar-corner` | `<div>` | In a week or a day; `aria-hidden` |
| `calendar-zone` | `<span>` | In the corner, for each of `secondaryTimeZones`; `data-zone`, `title`; `--shapeon-calendar-zone`, its column from the calendar's own |
| `calendar-day-header` | `<div>` | `data-date`, `data-weekday`, `data-today` |
| `calendar-day-name` | `<span>` | `aria-hidden` |
| `calendar-all-day-label` | `<div>` | `aria-hidden` |
| `calendar-week` | `<div>` | `data-expanded`; `--shapeon-calendar-slots`, the rows of events it holds |
| `calendar-day` | `<div>` | `data-date`, `data-weekday`, `data-outside`, `data-today`, `data-focused`, `data-clock-change` (`forward` or `back`) on a day the clocks change; in a year, `data-count` on a day with events |
| `calendar-day-number` | `<button>` | `data-date`, `data-day`, `aria-current="date"` for today |
| `calendar-event` | `<button>` | `data-area` (`days` or `times`), `data-all-day`, `data-timed`, `data-starts-before`, `data-ends-after`, `data-colored`, `data-disabled`, `data-movable`, `data-deletable`, `aria-haspopup="dialog"` when a click opens its editor, `data-dragging`, `data-pending` (`aria-busy`), `data-repeat` for a time of an event that repeats, `data-draft` for the new event of a drag (`aria-hidden`); on the days `--shapeon-calendar-slot`, its row, and `--shapeon-calendar-span`, its days; in the times `--shapeon-calendar-from` and `--shapeon-calendar-to`, in minutes of the day, `--shapeon-calendar-lane` and `--shapeon-calendar-lanes`; and `--shapeon-calendar-event-color` |
| `calendar-event-title` | `<span>` | |
| `calendar-event-time` | `<span>` | |
| `calendar-event-zone` | `<span>` | In the times, for an event in a zone of its own |
| `calendar-event-resize` | `<span>` | In a `resizable` event; `data-area`; `aria-hidden` |
| `calendar-event-delete` | `<span>` | In a `deletable` event; `data-area`; `aria-hidden` |
| `calendar-more` | `<button>` | `data-expanded`; `--shapeon-calendar-slot` |
| `calendar-times` | `<div>` | `role="row"` |
| `calendar-axis` | `<div>` | `aria-hidden` |
| `calendar-hour` | `<div>` | `data-hour`; `--shapeon-calendar-hour` |
| `calendar-hour-zone` | `<span>` | In each hour, for each of `secondaryTimeZones`; `data-zone`; `--shapeon-calendar-zone` |
| `calendar-column` | `<div>` | `role="gridcell"`, `data-date`, `data-today`, `data-working`, `data-clock-change`; `--shapeon-calendar-work-from` and `--shapeon-calendar-work-to`, in minutes |
| `calendar-clock-change` | `<div>` | On a day the clocks change, in its column: `aria-hidden`, `title`, `data-direction`; `--shapeon-calendar-change-from` and `--shapeon-calendar-change-to`, in minutes |
| `calendar-now` | `<div>` | `aria-hidden`; `--shapeon-calendar-now`, in minutes |
| `calendar-month` | `<div>` | In a year; `data-month`, as `2027-01` |
| `calendar-month-title` | `<div>` | In a year |
| `calendar-month-grid` | `<div>` | In a year; `role="grid"`, named by its title |
| `calendar-question` | `<div>` | `role="dialog"`, named by its title |
| `calendar-question-title` | `<div>` | |
| `calendar-question-choice` | `<button>` | `data-scope` (`this`, `following` or `all`) |
| `calendar-question-cancel` | `<button>` | |
| `calendar-new-event` | `<div>` | `role="dialog"`, named by its title and described by its times; `data-pending` while the app adds it |
| `calendar-new-event-title` | `<div>` | |
| `calendar-new-event-when` | `<div>` | |
| `calendar-new-event-form` | `<form>` | |
| `calendar-new-event-input` | `<input>` | `readonly` while the app adds it |
| `calendar-new-event-submit` | `<button>` | `aria-disabled="true"` while the app adds it |
| `calendar-new-event-cancel` | `<button>` | |
| `calendar-editor` | `<div>` | `role="dialog"`, named by its title and described by its times |
| `calendar-editor-title` | `<div>` | |
| `calendar-editor-when` | `<div>` | |
| `calendar-editor-form` | `<form>` | |
| `calendar-editor-input` | `<input>` | |
| `calendar-editor-submit` | `<button>` | |
| `calendar-editor-delete` | `<button>` | With `onEventDelete` |
| `calendar-editor-cancel` | `<button>` | |
| `calendar-zone-picker` | `<div>` | `role="dialog"`, named by its title |
| `calendar-zone-picker-title` | `<div>` | |
| `calendar-zone-picker-input` | `<input>` | `role="combobox"`, `aria-activedescendant` |
| `calendar-zone-picker-list` | `<div>` | `role="listbox"` |
| `calendar-zone-option` | `<div>` | `role="option"`, `aria-selected` and `data-highlighted` for the zone the keys are on, `aria-current` and `data-current` for the zone shown, `data-value` |
| `calendar-zone-option-name` | `<span>` | |
| `calendar-zone-option-offset` | `<span>` | |
| `calendar-zone-picker-empty` | `<div>` | When nothing is found |
| `calendar-zone-picker-cancel` | `<button>` | |
| `calendar-instructions` | `<div>` | `hidden` |
| `calendar-status` | `<div>` | `role="status"`, visually hidden |

The weeks are rows of seven days. An event stands in its day by its row, `--shapeon-calendar-slot`, and a bar reaches across `--shapeon-calendar-span` days; a day makes room for `--shapeon-calendar-slots` rows. The kit sets their sizes with `--shapeon-calendar-event-height` (1.375rem), `--shapeon-calendar-event-gap` (2px) and `--shapeon-calendar-number-height` (1.75rem). Days of the months around are muted, and the number of today is on the accent. A bar is tinted with its colour, with a stripe of it at its start; an event of one day has a dot of its colour, and its time stays at its end while a long name is cut. In a week, an hour is `--shapeon-calendar-hour-height` (3rem) tall, the side is `--shapeon-calendar-axis-width` (4.25rem) wide and `--shapeon-calendar-zone-width` (3.75rem) more for each of `secondaryTimeZones`, and the head of the days `--shapeon-calendar-head-height` (4.25rem); an event is at least half an hour tall, and the line of now is in the danger colour. The times the clocks skip or pass twice are a band striped in the colour of the lines, behind the events, with dashed edges and the times before and after at its top. An event that can move has a hand that takes it; while it is dragged it is lifted, while its change waits it is faded, and the new event of a drag is a dashed outline. The button that deletes an event is a close icon (`--shapeon-icon-close`) at the top of its end, on the event's own look, and never over the edge that makes it longer: with a mouse it shows on the event under the pointer or the keys, and on a touch screen always, with the event's words stopping before it. The question stands over the middle of the calendar, a card with its answers one under another; so does the dialog of a new event's name, with its times muted under its title, the field, and its buttons at the end, and the editor of an event, drawn as that dialog, with its Delete in the danger colour. The button of the time zone is at the end of the header, before the views; its list is that card too, with the field, the zones under it in a box of their own that scrolls (at most 16rem, or half the screen), the zone shown in the accent's colour and its offset at the end of its row. In a year, the months are at least 14rem wide, a day is its number only, and a busy day's dot is drawn in the colour of its number (it keeps it in forced colours).

## API

<!--@include: ../.generated/calendar.md-->
