---
description: Choose one item from a list. Sends the item's value with a form, works with the keyboard and screen readers, and comes as one element, as parts or as a hook.
since: 0.2.0
---

<script setup>
import { Select } from '@shapeon/vue/select'
import { cities } from '../configurators/items'
import { select } from '../configurators/select'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Select

Choose one item from a short list.

<Demo name="select-basic" />

::: code-group

<<< @/snippets/select-basic.tsx [React]

<<< @/snippets/select-basic.vue [Vue]

:::

## When to use

Use `Select` when there are a few to a few dozen choices and only one is picked. With many choices, or when people know what they look for, a list they can type into is faster: [Combobox](./combobox). With two to five choices that should all be visible, use [RadioGroup](./radio-group).

## Examples

### Try the options

Choose a city at first, a button that empties it, where the list opens and the state, and copy the code: only what differs from the defaults is written.

<Configurator :schema="select" v-slot="{ props }">
  <FreshPreview :of="Select" label="City" placeholder="Choose a city" :items="cities" v-bind="props" />
</Configurator>

### Items

`items` is a list of objects with `value`, `label` and, for a choice that cannot be picked, `disabled`. Keep your own fields: the change handler gives you the whole item as its second argument.

::: code-group

```tsx [React]
<Select
  items={cities}
  value={city}
  onValueChange={(value, { item }) => {
    setCity(value)
    setRegion(item?.region ?? null)
  }}
/>
```

```vue [Vue]
<Select
  v-model="city"
  :items="cities"
  @update:model-value="(value, { item }) => (region = item?.region ?? null)"
/>
```

:::

A number value comes back as a number. `null` means nothing is selected.

### Custom content of the items

Use the parts when an item needs more than its label. `SelectContent` without children shows every item; with children, the items are yours.

<Demo name="select-parts" />

::: code-group

<<< @/snippets/select-parts.tsx [React]

<<< @/snippets/select-parts.vue [Vue]

:::

The simple form takes `renderItem` (React) or an `item` slot (Vue) for the same, without the parts.

### Long lists, page by page

Give `hasMore` and `onLoadMore` (`has-more` and `@load-more` in Vue): when the list is scrolled near its end, or its last item is highlighted, the next page is asked for, once per page, as in [Combobox](./combobox#long-lists-page-by-page). While `loading` is on, the list is busy (`aria-busy`) and the loading part shows under the items: `loadingLabel` (`Loading more`), or your spinner with `renderLoading` (React), the `loading` slot (Vue) or `SelectLoading` among the parts. Screen readers hear `loadingLabel` from a status of the select itself, out of sight and out of the list, so a spinner needs no words.

::: code-group

```tsx [React]
<Select
  label="Spot"
  items={spots}
  loading={loading}
  hasMore={hasMore}
  onLoadMore={({ signal }) => loadNextPage(signal)}
  renderLoading={() => <><Spinner /> Loading more</>}
/>
```

```vue [Vue]
<Select
  v-model="spot"
  label="Spot"
  :items="spots"
  :loading="loading"
  :has-more="hasMore"
  @load-more="({ signal }) => loadNextPage(signal)"
>
  <template #loading><Spinner /> Loading more</template>
</Select>
```

:::

### Thousands of items at once

With `virtual`, the list draws only the items in view and a few around them, with empty space for the rest, so a list of thousands opens and scrolls as fast as a short one. The keyboard still reaches every item: the list scrolls to it, and screen readers hear where it stands among all (`aria-posinset` of `aria-setsize`).

The list needs a height of its own, such as the `max-height` that the [kit](/guide/kit) gives it, and every item has one height: it is measured from the first ones drawn, and `itemHeight` in `virtual` (`{ itemHeight: 40 }`) is the guess until then, 36 pixels by default. It works when the list draws its items itself: the simple component, or `SelectContent` without children. Pages and `virtual` go together.

::: code-group

```tsx [React]
<Select label="City" items={cities} virtual />
```

```vue [Vue]
<Select v-model="city" label="City" :items="cities" virtual />
```

:::

### Clearing the choice

`clearable` shows a button that empties the select, while something is selected. It sits over the end of the trigger, before the chevron, and is named by `clearLabel` (default: the provider's texts, `Clear`). A click closes the list if it is open, and the focus goes back to the trigger. A disabled or read-only select shows no button, nor one inside a disabled `<fieldset>`.

::: code-group

```tsx [React]
<Select label="Status" items={statuses} placeholder="Any" clearable />
```

```vue [Vue]
<Select label="Status" :items="statuses" placeholder="Any" clearable />
```

:::

With the parts, put `SelectClearTrigger` next to the trigger in `SelectControl`: a button cannot be inside another.

```vue
<SelectRoot :items="statuses">
  <SelectLabel>Status</SelectLabel>
  <SelectControl>
    <SelectTrigger />
    <SelectClearTrigger />
  </SelectControl>
  <SelectContent />
</SelectRoot>
```

### In a form

Give `name`, and the form sends the selected item's `value`. Nothing is sent while nothing is selected. `required` stops the form until something is selected, and the browser points at the select. A form reset returns to `defaultValue`.

### Inside a Field

Leave out `label` inside a `Field`: the field's label names the select, and a click on it moves focus to the trigger.

::: code-group

```tsx [React]
<Field label="City" description="Where we deliver.">
  <Select name="city" items={cities} />
</Field>
```

```vue [Vue]
<Field label="City" description="Where we deliver.">
  <Select name="city" :items="cities" />
</Field>
```

:::

### Position of the list

The list opens below the trigger and flips when there is no room. `placement` and `offset` change that. Its size follows the trigger through `--shapeon-anchor-width` and `--shapeon-available-height` (see [Styling](/guide/styling#popups)).

## Accessibility

With focus on the trigger, while the list is closed:

| Key | Does |
|---|---|
| <kbd>Enter</kbd>, <kbd>Space</kbd>, <kbd>↓</kbd>, <kbd>↑</kbd> | Opens the list. |
| <kbd>←</kbd>, <kbd>→</kbd> | Selects the previous or next item, without opening. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Selects the first or last item. |
| Letters | Selects the item whose label starts with them. |

While the list is open:

| Key | Does |
|---|---|
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves the highlight. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves the highlight to the first or last item. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Selects the highlighted item and closes the list. |
| Letters | Moves the highlight to the item whose label starts with them. |
| <kbd>Esc</kbd> | Closes the list; focus goes back to the trigger. |
| <kbd>Tab</kbd> | Closes the list and moves on. |

The trigger is a `combobox` with the selected label as its value, and the list is a `listbox`. Disabled items are skipped.

The clear button comes after the trigger in the tab order, as a plain button: <kbd>Enter</kbd> or <kbd>Space</kbd> on it empties the select and moves focus back to the trigger.

## Styling

| Part | Element | States |
|---|---|---|
| `select-root` | `<div>` | `data-invalid`, `data-readonly` |
| `select-label` | `<label>` | `data-disabled`, `data-invalid`, `data-readonly`, `data-required` |
| `select-trigger` | `<button>` | `data-state="open"` / `"closed"`, `data-placeholder-shown`, `data-disabled`, `data-invalid`, `data-readonly` |
| `select-value` | `<span>` | `data-disabled`, `data-invalid`, `data-focus` |
| `select-control` | `<div>` around the trigger and the clear button, with `clearable` | `data-state`, `data-focus`, `data-disabled`, `data-invalid` |
| `select-clear-trigger` | `<button>` | `data-invalid`; `hidden` while nothing is selected, and in a disabled or read-only select |
| `select-positioner` | `<div>` | |
| `select-content` | `<div>` | `data-state` |
| `select-item` | `<div>` | `data-highlighted`, `data-state="checked"` / `"unchecked"`, `data-disabled` |
| `select-item-indicator` | `<span>` | `data-state`; `hidden` unless its item is selected |
| `select-loading` | `<div>`, in the list while `loading` | |
| `select-status` | `<span role="status">`, out of sight | |

## API

<!--@include: ../.generated/select.md-->
