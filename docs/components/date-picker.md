---
description: Choose a day, or a range of days, by typing it or from a calendar. The value and the form get ISO dates, the same day in every time zone; the text on screen follows the locale.
---

<script setup>
import { DatePicker } from '@shapeon/vue/date-picker'
import { datePicker } from '../configurators/date-picker'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# DatePicker

Choose a day by typing it or from a calendar. `DateRangePicker` chooses a range of days.

<Demo name="date-picker-basic" />

::: code-group

<<< @/snippets/date-picker-basic.tsx [React]

<<< @/snippets/date-picker-basic.vue [Vue]

:::

## When to use

Use `DatePicker` for a day near today, or one that people pick by looking at a calendar: a delivery, a booking, a deadline. For a day that people know by heart, such as a birthday, the calendar is not needed, but typing still works: the input takes the whole date.

## Examples

### Try the options

Choose the shape of a date, the first day of a week and how the calendar opens, and copy the code: only what differs from the defaults is written. Uzbek and Russian come with the texts of the language, which carry their own months and days: see [Dates in every browser](../guide/texts#dates-in-every-browser).

<Configurator :schema="datePicker" v-slot="{ props, style }">
  <FreshPreview :of="DatePicker" label="Delivery" v-bind="props" :style="style" />
</Configurator>

### The value

The value is an ISO date, `'2026-12-18'`, or `null` for none. It has no time and no time zone, so it is the same day in every country, and it can go to a server as it is. The form gets the same text through a hidden input under `name`; never the text on screen.

### Typing a date

The input shows the day in the order of `locale` (default `en-US`, `12/18/2026`), in the Gregorian calendar with Latin digits. In Uzbek and Russian it is `18.12.2026`, the same in every browser (see [Texts and languages](/guide/texts#dates-in-every-browser)). While you type, the input keeps the shape of a date: only digits go in, the signs between the parts come by themselves (`12182026` is `12/18/2026`), and nothing goes past the year. Each part keeps its place: a digit deleted in the middle leaves a gap to type into, and a digit typed into a full part takes the place of the next one. A month and a day stay real while you type: `7` goes in as `07/`, and a second digit that makes no month or day (`13`, `32`, `00`, or `31` in April) is not taken. A sign typed after one digit closes that part, so `1/5/2026` is `01/05/2026`, also when pasted; pasted ISO text such as `2026-12-18` becomes the text of its day.

In Uzbek, from `ShapeonProvider` with `uz`, the day comes first and the signs are dots: `18.12.2026`, with the calendar in Uzbek too.

<Demo name="date-picker-uz" />

::: code-group

<<< @/snippets/date-picker-uz.tsx [React]

<<< @/snippets/date-picker-uz.vue [Vue]

:::

Typed text is read when focus leaves the input or on <kbd>Enter</kbd>: the day, month and four-digit year in the order of `locale`, or an ISO date. Read strictly, nothing is guessed:

- a real day becomes the value;
- a real day that cannot be chosen (before `min`, after `max`, or unavailable) is not taken, nor moved to the nearest one that can be: its text stays, the input is marked `aria-invalid`, and the form does not go until the text is mended, with the reason from the texts (`This day cannot be chosen`). Typing again, a pick in the calendar or a new value from the app takes the mark off;
- an empty input makes the value `null`;
- a day that does not exist (`02/31/2026`), a part of a date (`12/18`) or other text puts back the text of the old value.

### Your own format

`format` sets the shape of the text: `dd`, `mm` and `yyyy` once each, in any order, with any signs between them. Typing, the placeholder and the reading of typed text follow it. The value and the form stay ISO.

::: code-group

```tsx [React]
<DatePicker label="Delivery" format="dd/mm/yyyy" />     {/* 18/12/2026 */}
<DatePicker label="Delivery" format="yyyy-mm-dd" />     {/* 2026-12-18 */}
<DatePicker label="Delivery" format="dd | mm | yyyy" /> {/* 18 | 12 | 2026 */}
```

```vue [Vue]
<DatePicker label="Delivery" format="dd/mm/yyyy" />     <!-- 18/12/2026 -->
<DatePicker label="Delivery" format="yyyy-mm-dd" />     <!-- 2026-12-18 -->
<DatePicker label="Delivery" format="dd | mm | yyyy" /> <!-- 18 | 12 | 2026 -->
```

:::

A format without its three parts is no format: development says so in the console, and the shape of `locale` stays.

### Limits

`min` and `max` are ISO dates. `isDateUnavailable` gets each day as an ISO date and returns `true` for one that cannot be chosen, such as a holiday. Such days are marked in the calendar and cannot be picked.

::: code-group

```tsx [React]
<DatePicker min="2026-01-01" isDateUnavailable={(day) => holidays.includes(day)} />
```

```vue [Vue]
<DatePicker min="2026-01-01" :is-date-unavailable="(day) => holidays.includes(day)" />
```

:::

### A range

`DateRangePicker` has two inputs, and a value `{ start, end }` or `null`. The first click in the calendar is the start, the second the end; an end before the start swaps them. A range closed with only its start chosen leaves the value as it was: half a range is never sent. The form gets the days under `startName` and `endName`.

`maxDays` is the longest range, with both ends counted: `7` lets a week be chosen. Once the first day is picked in the calendar, the days a week or more away from it cannot be the end. A longer typed range is not taken, as a day that cannot be chosen: its text stays, marked, with the reason (`The range can be 7 days at most`). It limits what the user picks; a value from the app is not checked.

::: code-group

```tsx [React]
<DateRangePicker label="Report" maxDays={31} />
```

```vue [Vue]
<DateRangePicker label="Report" :max-days="31" />
```

:::

<Demo name="date-picker-range" />

::: code-group

<<< @/snippets/date-picker-range.tsx [React]

<<< @/snippets/date-picker-range.vue [Vue]

:::

### Clearing the value

`clearable` shows a button that empties the value, while there is one: a day, a range, or half a range picked in the calendar. It sits before the button that opens the calendar, and is named by `clearLabel` (default: the provider's texts, `Clear`). A refused text goes with the value, and the focus goes to the (first) input. A disabled or read-only picker shows no button.

::: code-group

```tsx [React]
<DateRangePicker label="Period" value={period} onValueChange={setPeriod} clearable />
```

```vue [Vue]
<DateRangePicker v-model="period" label="Period" clearable />
```

:::

With the parts, put `DatePickerClearTrigger` in `DatePickerControl`, before `DatePickerTrigger`.

### The calendar

The calendar shows the days of a month; the button with the month's name turns it to the months of a year, then the years of a decade. It closes once a day (or the end of a range) is chosen; `closeOnSelect` turns that off. `startOfWeek` sets the first day of a week: `0` for Sunday, `1` for Monday. By default it comes from `locale`: Sunday in `en-US`, Monday in `uz`, `ru` and most of Europe.

The calendar is drawn only in the browser, so "today" is the reader's day, not the server's.

### The buttons of the calendar

The buttons to the month before and after show `‹` and `›`. Give your icons with `prevTrigger` and `nextTrigger` (React), or the `prev-trigger` and `next-trigger` slots (Vue). `null` leaves a button empty, for an icon drawn with CSS. The buttons keep their names for screen readers (`Previous month`, in the language of the [texts](/guide/texts)), so an icon needs no words. Words of your own in a button need the same words as its name, with `aria-label`: what a reader sees and what a screen reader says must match.

::: code-group

```tsx [React]
<DatePicker
  label="Delivery"
  name="delivery"
  prevTrigger={<ChevronLeft />}
  nextTrigger={<ChevronRight />}
/>
```

```vue [Vue]
<DatePicker v-model="day" label="Delivery" name="delivery">
  <template #prev-trigger><ChevronLeft /></template>
  <template #next-trigger><ChevronRight /></template>
</DatePicker>
```

:::

For a calendar of your own shape, build it from its parts: `DatePickerCalendar` holds `DatePickerViewControl` (the header: `DatePickerPrevTrigger`, `DatePickerViewTrigger` with the month's name, `DatePickerNextTrigger`) and `DatePickerTable`. Each part left without children draws what it draws by default, so change only what you need: here the header goes under the days, the title first.

::: code-group

```tsx [React]
<DatePickerRoot name="delivery">
  <DatePickerLabel>Delivery</DatePickerLabel>
  <DatePickerControl>
    <DatePickerInput />
    <DatePickerTrigger />
  </DatePickerControl>
  <DatePickerContent>
    <DatePickerCalendar>
      <DatePickerTable />
      <DatePickerViewControl>
        <DatePickerViewTrigger />
        <DatePickerPrevTrigger><ChevronLeft /></DatePickerPrevTrigger>
        <DatePickerNextTrigger><ChevronRight /></DatePickerNextTrigger>
      </DatePickerViewControl>
    </DatePickerCalendar>
  </DatePickerContent>
</DatePickerRoot>
```

```vue [Vue]
<DatePickerRoot v-model="day" name="delivery">
  <DatePickerLabel>Delivery</DatePickerLabel>
  <DatePickerControl>
    <DatePickerInput />
    <DatePickerTrigger />
  </DatePickerControl>
  <DatePickerContent>
    <DatePickerCalendar>
      <DatePickerTable />
      <DatePickerViewControl>
        <DatePickerViewTrigger />
        <DatePickerPrevTrigger><ChevronLeft /></DatePickerPrevTrigger>
        <DatePickerNextTrigger><ChevronRight /></DatePickerNextTrigger>
      </DatePickerViewControl>
    </DatePickerCalendar>
  </DatePickerContent>
</DatePickerRoot>
```

:::

### In a form

`required` stops the form until a day is chosen. A form reset returns to `defaultValue`, or to the first value of a controlled picker. If your change handler refuses a day, the old day and its text stay. Inside a `Field`, leave out `label`: the field's label names the input.

## Accessibility

In the input:

| Key | Does |
|---|---|
| <kbd>Enter</kbd> | Reads the typed date. |
| <kbd>Alt</kbd> + <kbd>↓</kbd> | Opens the calendar, as on the browser's own date input. |
| <kbd>Tab</kbd> | Moves on: with `clearable` and a value, to the clear button, where <kbd>Enter</kbd> or <kbd>Space</kbd> empties the picker. |

In the calendar:

| Key | Does |
|---|---|
| <kbd>←</kbd>, <kbd>→</kbd>, <kbd>↑</kbd>, <kbd>↓</kbd> | Moves to the day before or after, or a week up or down. |
| <kbd>PageUp</kbd>, <kbd>PageDown</kbd> | The month before or after; with <kbd>Shift</kbd>, the year. |
| <kbd>Home</kbd>, <kbd>End</kbd> | The first or last day of the month. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Chooses the day. |
| <kbd>Esc</kbd> | Closes the calendar; focus goes back to the input. |

The days are a `grid`, each cell named with its whole date. The two inputs of a range are a group named by the label, and are called `Start date` and `End date` (`startLabel`, `endLabel`). The buttons are named `Open calendar`, `Previous month`, `Next month` and `Clear`, or in the language of [`ShapeonProvider`](/guide/texts); `triggerLabel`, `previousLabel`, `nextLabel` and `clearLabel` change that for one picker.

## Styling

| Part | Element | States |
|---|---|---|
| `date-picker-root` | `<div>` | `data-state="open"` / `"closed"`, `data-empty`, `data-disabled`, `data-readonly` |
| `date-picker-label` | `<label>` | `data-state`, `data-disabled`, `data-readonly`, `data-invalid` |
| `date-picker-control` | `<div>`, around the inputs and the button | `data-placeholder-shown`, `data-disabled`, `data-invalid` |
| `date-picker-input` | `<input>` | `data-state`, `data-placeholder-shown`, `data-invalid`; `aria-invalid` while its typed day is not taken |
| `date-picker-trigger` | `<button>` | `data-state`, `data-placement`, `data-disabled`, `data-invalid` |
| `date-picker-clear-trigger` | `<button>`, with `clearable` | `hidden` while there is no value, and in a disabled or read-only picker |
| `date-picker-positioner` | `<div>` | |
| `date-picker-content` | `<div>`, the calendar | `data-state`, `data-placement` |
| `date-picker-view` | `<div>`, the calendar | `data-view="day"` / `"month"` / `"year"` |
| `date-picker-view-control` | `<div>`, around the three buttons | `data-view` |
| `date-picker-prev-trigger`, `date-picker-next-trigger` | `<button>` | `data-disabled` |
| `date-picker-view-trigger` | `<button>`, the month's name | `data-view` |
| `date-picker-table`, `date-picker-table-head`, `-header`, `-body`, `-row`, `-cell` | the table | `data-view` |
| `date-picker-table-cell-trigger` | `<div>`, one day, month or year | `data-selected`, `data-today`, `data-in-range`, `data-range-start`, `data-range-end`, `data-unavailable`, `data-disabled`, `data-outside-range`, `data-weekend`, `data-focus` |

The calendar's position works as in [Select](./select#position-of-the-list).

## API

<!--@include: ../.generated/date-picker.md-->
