---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

DateRangePicker: `maxDays` is the longest range, with both ends counted. Once the first day is picked in the calendar, the days too far from it cannot be the end, and a longer typed range is not taken.

DatePicker and DateRangePicker: a typed day that cannot be chosen (before `min`, after `max`, or unavailable) is no longer moved to the nearest day that can be, nor dropped. Its text stays, the input is marked `aria-invalid`, and the form does not go until it is mended, with the reason from the new texts `datePicker.unavailable` and `datePicker.tooLong`. Typing again, a pick or a new value from the app takes the mark off. The kit draws the control red while one of its inputs is marked. A full `Texts` of your own needs the two new texts.
