---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: TimeInput, a time of day typed in its parts, with a list of times to choose from. The value and the form get the time as `14:30` (`14:30:05` with `seconds`), with no day and no time zone; the text follows the clock of the locale, `02:30 PM` in English and `14:30` in Uzbek and Russian, or `hourCycle` 12 or 24. While typed, the text keeps the shape of a time: the signs come by themselves, a first digit that no second can follow goes in with its zero, a second digit that makes no hour or minute is not taken, and a 12-hour clock reads a 24-hour time (`1830` is `06:30 PM`) and takes `a` or `p` for its period. Pasted text is read loosely (`9:5`, `0930`, `2:30 pm`). A time before `min` or after `max`, or a part of a time, is not moved or guessed: its text stays, marked `aria-invalid`, and the form does not go, with the reason from the texts. The arrow keys move the part at the caret, the minutes by `step`. `list` adds a list of times every `step` minutes, or the app's own `times`, which keeps the focus in the input and opens on the time of the value. `clearable`, `required`, form reset, a change handler that refuses a time, parts with `useTimeInput`, texts in English, Uzbek and Russian, and kit styles with a clock icon.
