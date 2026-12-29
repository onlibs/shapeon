---
description: A time typed in its parts, 14:30 or 02:30 PM, with a list of times to choose from. The value and the form get the time as 14:30; the text on screen follows the locale.
---

<script setup>
import { TimeInput } from '@shapeon/vue/time-input'
import { timeInput } from '../configurators/time-input'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# TimeInput

A time of day typed in its parts, with a list of times to choose from.

<Demo name="time-input-basic" />

::: code-group

<<< @/snippets/time-input-basic.tsx [React]

<<< @/snippets/time-input-basic.vue [Vue]

:::

## When to use

Use `TimeInput` for a time of day: opening hours, a delivery slot, an alarm. For a day, use [DatePicker](./date-picker); for a day and a time, put the two [side by side](#a-day-and-a-time). For a number of minutes, use [NumberInput](./number-input).

## Examples

### Try the options

Choose the clock, the seconds, a list of times and its step, and copy the code: only what differs from the defaults is written.

<Configurator :schema="timeInput" v-slot="{ props, style }">
  <FreshPreview :of="TimeInput" aria-label="Start" v-bind="props" :style="style" />
</Configurator>

### The value

The value is the time as `'14:30'`, with the hours from `00` to `23`, or `null` for none. With `seconds` it has a third part: `'14:30:05'`. It has no day and no time zone, so it can go to a server as it is. The form gets the same text through a hidden input under `name`; never the text on screen.

### Typing a time

The input shows the clock of `locale` (default: the provider's, else `en-US`). In English it has 12 hours and a day period, `02:30 PM`; in Uzbek and Russian it has 24 hours, `14:30`. `hourCycle` sets `12` or `24` for one input.

While you type, the input keeps the shape of a time:

- Only digits go in. The sign between the parts comes by itself: `1430` is `14:30`.
- A first digit that no second digit can follow goes in with its zero: `7` is `07:`.
- A second digit that makes no hour or minute (`25`, `61`) is not taken.
- A sign typed after one digit closes that part: `9:` is `09:`.
- Each part keeps its place. A digit deleted in the middle leaves a gap to type into, and a digit typed into a full part takes the place of the next one.

Pasted text is read loosely: `9:5`, `0930`, `9.30` and `2:30 pm` are all times.

On a 12-hour clock, the period comes once the time is whole: `AM` by default, and typing `a` or `p` changes it. A time on a 24-hour clock is read too: `1830` is `06:30 PM`. <kbd>Backspace</kbd> at the end takes the period and the digit before it.

In Uzbek, from `ShapeonProvider` with `uz`, the clock has 24 hours and the buttons have Uzbek names.

<Demo name="time-input-uz" />

::: code-group

<<< @/snippets/time-input-uz.tsx [React]

<<< @/snippets/time-input-uz.vue [Vue]

:::

A whole time that can be chosen becomes the value as soon as it is typed. Nothing is guessed when typing is over, as focus leaves the input or on <kbd>Enter</kbd>:

- An empty input makes the value `null`.
- A time before `min` or after `max` is not moved to the nearest one that can be chosen. Its text stays, and the input is marked `aria-invalid`, as soon as the time is whole: no more typing makes it one that can be chosen. The form does not go until the text is mended, and the browser gives the reason from the texts (`This time cannot be chosen`).
- A part of a time (`14:`) or other text makes the value `null`. It is marked the same way, with its own reason (`Enter the whole time`).

Typing again, a time from the list, the clear button or a new value from the app takes the mark off.

### The arrow keys

<kbd>↑</kbd> and <kbd>↓</kbd> move the part at the caret: the hours, the minutes, the seconds or the period. The minutes move by `step` and onto its multiples, so with a step of 15 minutes `09:05` goes up to `09:15`. They go round the hour without changing it, and the hours go round the day (or the half day on a 12-hour clock). In an empty input the first press gives `min`, or `00:00`; a part of a time is left as it is, to be typed on.

### The list

`list` adds a button with a clock, and a list of times under the input: every `step` minutes (every 30 minutes with no step), within `min` and `max`. The list opens on the time of the value, or the next one after it. The focus stays in the input, so typing goes on while the list is open.

`times` gives the list its own times instead, in their order. Times outside `min` and `max` are left out.

::: code-group

```tsx [React]
<TimeInput step={15} min="09:00" max="18:00" list />
<TimeInput list times={['08:00', '12:00', '16:00']} />
```

```vue [Vue]
<TimeInput :step="15" min="09:00" max="18:00" list />
<TimeInput list :times="['08:00', '12:00', '16:00']" />
```

:::

To draw the times your own way, build the input from its parts. `TimeInputContent` without children shows every time of the list. With children, give one `TimeInputItem` for each time of `times`: the keys move over those times. An item with a time outside `min` and `max`, or with no time, is marked `data-disabled` and is never taken.

::: code-group

```tsx [React]
<TimeInputRoot name="shift" list times={shifts}>
  <TimeInputControl>
    <TimeInputInput />
    <TimeInputClearTrigger />
    <TimeInputTrigger />
  </TimeInputControl>
  <TimeInputContent>
    {shifts.map((time) => (
      <TimeInputItem key={time} time={time}>
        Shift at {time}
      </TimeInputItem>
    ))}
  </TimeInputContent>
</TimeInputRoot>
```

```vue [Vue]
<TimeInputRoot name="shift" list :times="shifts">
  <TimeInputControl>
    <TimeInputInput />
    <TimeInputClearTrigger />
    <TimeInputTrigger />
  </TimeInputControl>
  <TimeInputContent>
    <TimeInputItem v-for="time in shifts" :key="time" :time="time">
      Shift at {{ time }}
    </TimeInputItem>
  </TimeInputContent>
</TimeInputRoot>
```

:::

The list's position works as in [Select](./select#position-of-the-list): `placement` and `offset`.

### Clearing the value

`clearable` shows a button that empties the input while it holds a time, or a text that was not taken. The focus stays in the input. A disabled or read-only input shows no button.

### A day and a time

A moment is a day and a time, so put a `DatePicker` and a `TimeInput` side by side, and join their values. The time zone is the app's to choose. Here the moment is read in the reader's own time zone, and sent as ISO text in UTC.

::: code-group

```tsx [React]
export function Meeting() {
  const [day, setDay] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const moment = day && time ? new Date(`${day}T${time}`).toISOString() : null
  return (
    <div className="row">
      <DatePicker label="Day" value={day} onValueChange={setDay} />
      <Field label="Time">
        <TimeInput value={time} onValueChange={setTime} step={15} list />
      </Field>
    </div>
  )
}
```

```vue [Vue]
<script setup lang="ts">
const day = ref<string | null>(null)
const time = ref<string | null>(null)
const moment = computed(() =>
  day.value && time.value ? new Date(`${day.value}T${time.value}`).toISOString() : null,
)
</script>

<template>
  <div class="row">
    <DatePicker v-model="day" label="Day" />
    <Field label="Time">
      <TimeInput v-model="time" :step="15" list />
    </Field>
  </div>
</template>
```

:::

### In a form

`required` stops the form until a time is typed. A form reset returns to `defaultValue`, or to the first value of a controlled input. If your change handler refuses a time, the input shows the app's time again: at once for a whole time or an emptied input, and for a part of a time when typing is over. `TimeInput` is written as its input, so it takes its name from a `Field`; outside one, give it an `aria-label`.

## Accessibility

In the input:

| Key | Does |
|---|---|
| <kbd>↑</kbd>, <kbd>↓</kbd> | Moves the part at the caret, and selects it. |
| <kbd>Enter</kbd> | Reads the typed time. |
| <kbd>Alt</kbd> + <kbd>↓</kbd> | Opens the list, as on the browser's own inputs. |

While the list is open:

| Key | Does |
|---|---|
| <kbd>↑</kbd>, <kbd>↓</kbd> | Moves to the time before or after. |
| <kbd>Home</kbd>, <kbd>End</kbd> | The first or last time. |
| <kbd>Enter</kbd> | Chooses the time. |
| <kbd>Esc</kbd> | Closes the list. |

With `list`, the input is a `combobox`, and the list is a `listbox` named `Times` whose time under the keys is the input's `aria-activedescendant`. The buttons are named `Show times` and `Clear`, or in the language of [`ShapeonProvider`](/guide/texts). The keyboard on a phone shows digits for a 24-hour clock, and letters too for a 12-hour one, for the period.

## Styling

| Part | Element | States |
|---|---|---|
| `time-input-root` | `<div>` | `data-state="open"` / `"closed"`, `data-disabled`, `data-readonly`, `data-invalid` |
| `time-input-control` | `<div>`, around the input and the buttons | `data-disabled`, `data-invalid` |
| `time-input-input` | `<input>` | `data-invalid`; `aria-invalid` while its typed time is not taken |
| `time-input-clear-trigger` | `<button>`, with `clearable` | `hidden` while there is nothing to empty, and in a disabled or read-only input |
| `time-input-trigger` | `<button>`, with `list` | `data-state`; `hidden` without `list`. Empty, the kit draws a clock. |
| `time-input-positioner` | `<div>` | |
| `time-input-content` | `<div>`, the list | `data-state`, `data-placement` |
| `time-input-item` | `<div>`, one time | `data-state="checked"` / `"unchecked"`, `data-highlighted`, `data-value`; `data-disabled` for a time that cannot be chosen |

## API

<!--@include: ../.generated/time-input.md-->
