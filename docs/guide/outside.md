---
description: "Work a component from anywhere on the page: give it the state of its hook, then read that state and call its actions from your own buttons."
---

# Control from outside

A button far from the calendar that moves it to the next month, a "Clear" link above a list, a dialog that opens from a menu: give the component the state of its hook with `api`, and work that state from anywhere.

::: code-group

```tsx [React]
import { DatePicker, useDatePicker } from '@shapeon/react/date-picker'

function Delivery() {
  const day = useDatePicker({ name: 'delivery' })
  return (
    <>
      <DatePicker api={day} label="Delivery" />
      <button type="button" onClick={() => day.setOpen(true)}>
        Choose a day
      </button>
      <p>{day.open ? 'The calendar is open' : 'Closed'}</p>
    </>
  )
}
```

```vue [Vue]
<script setup lang="ts">
import { DatePicker, useDatePicker } from '@shapeon/vue/date-picker'

const day = useDatePicker({ name: 'delivery' })
</script>

<template>
  <DatePicker :api="day" label="Delivery" />
  <button type="button" @click="day.setOpen(true)">Choose a day</button>
  <p>{{ day.open ? 'The calendar is open' : 'Closed' }}</p>
</template>
```

:::

The hook is the same one as at the [third level](/guide/concepts#_3-the-hook), and the component draws as it always does. Its state is reactive: `day.open` changes on the page as the picker opens and closes, with nothing to subscribe to. The API table of each component lists what its hook gives: values such as `value` and `open`, and actions such as `setValue`, `setOpen` and `focus`.

Every component that has state takes `api`, in its simple form and in its root: Checkbox, CheckboxGroup, Combobox, DatePicker, DateRangePicker, Dialog, FileUpload, MaskInput, Menu, MultiSelect, NumberInput, Pagination, PinInput, RadioGroup, Select, Switch, Tabs and Tooltip. Toasts are worked from anywhere already, through their store (`toaster.show`), and ConfirmDialog through `open` and `onOpenChange` (`v-model:open`); Avatar has no state to work.

## The same names everywhere

What the components share has one name in all of them, so what you learn on one works on the next.

| What | Names |
|---|---|
| A popup open or closed | `open`, `setOpen(open)` |
| The value | `value`, `setValue(value)`, `clear()` |
| One value of many | `remove(value)` |
| A box that is ticked | `checked`, `setChecked(checked)` |
| The focus | `focus()` |
| The months of a calendar | `goToPrev()`, `goToNext()`, `canGoPrev`, `canGoNext` |
| Long lists | `hasMore`, `loading`, `loadMore()` |

A calendar with its buttons wherever the page needs them:

::: code-group

```tsx [React]
const day = useDatePicker({ name: 'delivery', max: '2027-06-30' })

<DatePicker api={day} label="Delivery" />
<button type="button" onClick={day.goToPrev} disabled={!day.canGoPrev}>Earlier</button>
<button type="button" onClick={day.goToNext} disabled={!day.canGoNext}>Later</button>
<button type="button" onClick={day.clear}>Clear</button>
```

```vue [Vue]
<script setup lang="ts">
const day = useDatePicker({ name: 'delivery', max: '2027-06-30' })
</script>

<template>
  <DatePicker :api="day" label="Delivery" />
  <button type="button" :disabled="!day.canGoPrev" @click="day.goToPrev()">Earlier</button>
  <button type="button" :disabled="!day.canGoNext" @click="day.goToNext()">Later</button>
  <button type="button" @click="day.clear()">Clear</button>
</template>
```

:::

## The options go to the hook

With `api`, the hook has the options: `name`, `items`, `value`, the handlers, and in Vue `v-model` and the events too. The component takes only what it draws, such as `label`, its icons or `renderItem`. Where a component needs an option (`items`, `mask`, `pageCount`), the types take it or an `api`, not both. For every component, in development the console names an option given to the component next to its `api`.

::: code-group

```tsx [React]
const city = useSelect({ items: cities, name: 'city', onValueChange: save })

<Select api={city} label="City" />
```

```vue [Vue]
const city = useSelect({ items: cities, name: 'city', onValueChange: save })

<Select :api="city" label="City" />
```

:::

## Where to call the hook

The state lives where the hook is called. To work a component from somewhere else on the page, call its hook in a component that holds both, as with any state of React or Vue.

Inside a [`Field`](/components/field), call the hook inside the field too: a hook takes its id, label and error from the field around it. A component in a Field whose hook was called outside it is left without the field's label, and the console says so in development.

::: code-group

```tsx [React]
// The hook inside the Field.
function Day() {
  const day = useDatePicker({ name: 'day' })
  return <DatePicker api={day} />
}

<Field label="Delivery day">
  <Day />
</Field>
```

```vue [Vue]
<!-- Day.vue: the hook inside the Field. -->
<script setup lang="ts">
const day = useDatePicker({ name: 'day' })
</script>

<template>
  <DatePicker :api="day" />
</template>

<!-- The page -->
<Field label="Delivery day">
  <Day />
</Field>
```

:::

Give `api` from the first render on, or never: a component keeps for its life the state it started with. React stops with an error when `api` comes or goes, and in Vue the console says so in development. A submenu takes no `api`; give it to the menu at the top.
