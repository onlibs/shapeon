---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Calendar, the events of a month, on a time engine of our own (no date library). An event has a `start` and an `end` as a day (an all-day event, the same days in every time zone), as a wall time of its own `timeZone` or the calendar's, or as a moment; a time a zone skips or has twice is read as Temporal does. An event of several days is one bar across them, going on into the next week; a day with more events than `maxEvents` (3) shows "+2 more", which opens its week. The month is the app's (`date` with `onDateChange`, `v-model:date` in Vue), with buttons for the month before, after and today. The grid is one Tab stop: the arrow keys move between days and months, Enter goes into a day's events and Escape back; every button is named with the words it shows, and the month's title is said aloud. Names of months and days in English, Uzbek and Russian, or from `Intl`, with the week's start and the clock of the language or of `startOfWeek` and `hourCycle`. Drawn on the server without a mismatch: the browser's zone and today are read once the calendar is on the page. Parts, `useCalendar`, `renderEvent` (React) or the `event` slot (Vue), `onEventClick`, and kit styles.
