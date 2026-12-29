---
description: Choose one item by typing a part of its label. Search that ignores case, marks and the kind of apostrophe, results from a server, and the item's value in the form.
---

<script setup>
import { Combobox } from '@shapeon/vue/combobox'
import { cities } from '../configurators/items'
import { combobox } from '../configurators/combobox'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# Combobox

Choose one item by typing a part of its label.

<Demo name="combobox-basic" />

::: code-group

<<< @/snippets/combobox-basic.tsx [React]

<<< @/snippets/combobox-basic.vue [Vue]

:::

## When to use

Use `Combobox` when the list is long, or comes from a server, and people know what they look for: a city, a customer, a product. For a short list to look through, use [Select](./select).

## Examples

### Try the options

Choose one city or several, how the list opens and the state, and copy the code: only what differs from the defaults is written.

<Configurator :schema="combobox" v-slot="{ props }">
  <FreshPreview :of="Combobox" label="City" placeholder="Type a city" :items="cities" v-bind="props" />
</Configurator>

### The value

The value works as in Select: the `value` of one of the `items`, or `null`. The change handler gives the whole item as its second argument. The input shows the text being typed, and the selected item's label otherwise.

### Search

Typed text narrows the list to the items whose label has it. Capital and small letters, letters with and without marks, and the kinds of apostrophe (`'`, `ʻ`, `‘`) make no difference, so `fargona` finds Fargʻona. <kbd>Enter</kbd> picks the first match. After a pick the input shows its label, and the list opens with every item again.

`filter` sets your own rule: `(item, search) => boolean`.

### Results from a server

Give `filter={false}`, so the items are shown as they come, and look them up in `onSearchChange` (`@search-change` in Vue). It gets the typed text, and `''` once the search is over, with a `signal` that ends when the next text comes: give it to `fetch`, and an old answer never lands over a new one. While `loading` is on, screen readers hear that results are loading.

<Demo name="combobox-server" />

::: code-group

<<< @/snippets/combobox-server.tsx [React]

<<< @/snippets/combobox-server.vue [Vue]

:::

The selected item's label stays in the input even when the next results leave that item out.

### Long lists, page by page

Give `hasMore` and `onLoadMore` (`has-more` and `@load-more` in Vue). When the list is scrolled near its end, or its last item is highlighted with the keyboard, the next page is asked for, once per page; after a request that ended with an error, the next scroll asks again. A list too short to scroll asks at once, until it fills. Pages count all the items: with results from a server, search there too (`filter={false}` and `onSearchChange`), as below. A new search ends the `signal` of the page that was coming, and no page is asked for until its results are in.

While `loading` is on, the loading part shows under the items: put your spinner in it, with `renderLoading` (React), the `loading` slot (Vue), or `ComboboxLoading` among the parts. For a button of your own, `loadMore()` of the hook asks for the next page at once. With `position: sticky; bottom: 0` the loading part stays in view at the bottom of the list, where the eye is.

<Demo name="combobox-pages" />

::: code-group

<<< @/snippets/combobox-pages.tsx [React]

<<< @/snippets/combobox-pages.vue [Vue]

:::

### Thousands of items at once

With `virtual`, the list draws only the matches in view and a few around them, with empty space for the rest, so a list of thousands opens and scrolls as fast as a short one. The keyboard still reaches every match: the list scrolls to it, and screen readers hear where it stands among all (`aria-posinset` of `aria-setsize`).

The list needs a height of its own, such as the `max-height` that the [kit](/guide/kit) gives it, and every match has one height: it is measured from the first ones drawn, and `itemHeight` in `virtual` (`{ itemHeight: 40 }`) is the guess until then, 36 pixels by default. It works when the list draws its matches itself: the simple component, or `ComboboxContent` without children. Pages and `virtual` go together.

::: code-group

```tsx [React]
<Combobox label="City" items={cities} virtual />
```

```vue [Vue]
<Combobox v-model="city" label="City" :items="cities" virtual />
```

:::

### Leaving without a pick

<kbd>Esc</kbd>, or focus leaving the input, puts the selected item's label back. Emptying the input clears the value (`null`). If your change handler refuses a pick, the old label stays.

### Clearing the value

`clearable` shows a button that empties the value and the text, while something is selected. It sits between the input and the button that opens the list, and is named by `clearLabel` (default: the provider's texts, `Clear`). A click closes the list if it is open, and the focus stays in the input. With `multiple` it takes out every tag. A disabled or read-only combobox shows no button.

::: code-group

```tsx [React]
<Combobox label="City" items={cities} value={city} onValueChange={setCity} clearable />
```

```vue [Vue]
<Combobox v-model="city" label="City" :items="cities" clearable />
```

:::

With the parts, put `ComboboxClearTrigger` in `ComboboxControl`, before `ComboboxTrigger`.

### Several values

`multiple` makes the value a list. The picked items show as tags before the input, each with a button that takes it out, and the list stays open after a pick, with the input empty for the next search. A click on a picked item in the list takes it out again. <kbd>Backspace</kbd> in the empty input takes out the last tag. Search, results from a server and long lists work as with one value: a picked item stays a tag when the results leave it out.

::: code-group

```tsx [React]
const [towns, setTowns] = useState<number[]>([])

<Combobox label="Towns" multiple items={cities} value={towns} onValueChange={setTowns} />
```

```vue [Vue]
<script setup lang="ts">
const towns = ref<number[]>([])
</script>

<template>
  <Combobox v-model="towns" label="Towns" multiple :items="cities" />
</template>
```

:::

The change handler gets the list of values and `details.items`, the whole items. With the parts, put `ComboboxTags` before the input in `ComboboxControl`: it draws the tags with [`Tag`](/components/tag), and nothing without `multiple`. `renderTag` (React) or the `tag` slot (Vue) changes what a tag says. A disabled or read-only combobox shows its tags with no buttons.

### In a form

Give `name`, and the form sends the selected item's `value` through a hidden input, not the text of the input; with `multiple`, each value under the same name. Nothing is sent while nothing is selected. A form reset returns to `defaultValue`, or to the first value of a controlled combobox.

## Accessibility

| Key | Does |
|---|---|
| Typing | Opens the list with the matches. |
| <kbd>↓</kbd>, <kbd>↑</kbd> | Opens the list, and moves the highlight. |
| <kbd>Alt</kbd> + <kbd>↓</kbd> | Opens the list without moving the highlight. |
| <kbd>Home</kbd>, <kbd>End</kbd> | In an open list, moves the highlight to the first or last item. |
| <kbd>Enter</kbd> | Picks the highlighted item. |
| <kbd>Esc</kbd> | Closes the list; the input shows the selected label again. |
| <kbd>Backspace</kbd> | With `multiple`, in the empty input: takes out the last tag. |
| <kbd>Tab</kbd> | Closes the list and moves on. |

The input is a `combobox`, and the list a `listbox`. Screen readers hear how many results there are, or that there are none, once typing stops (`resultsLabel`, `emptyLabel`). The visible "no results" text is hidden from them, so it is not read twice. The button next to the input opens the list and is not a tab stop; nor is the clear button: emptying the input clears the value too, and with `multiple` <kbd>Backspace</kbd> takes out the tags.

With `multiple`, the list is `aria-multiselectable` and picked items are `aria-selected`. Each tag's button is a tab stop before the input, named "Remove" and the tag's words. When a tag goes, the focus moves to the next tag's button, or to the input after the last one.

## Styling

| Part | Element | States |
|---|---|---|
| `combobox-root` | `<div>` | `data-invalid`, `data-readonly` |
| `combobox-label` | `<label>` | `data-disabled`, `data-invalid`, `data-readonly`, `data-required`, `data-focus` |
| `combobox-control` | `<div>`, around the input and buttons | `data-state="open"` / `"closed"`, `data-focus`, `data-disabled`, `data-invalid` |
| `combobox-input` | `<input>` | `data-state`, `data-invalid` |
| `tag`, `tag-label`, `tag-remove` | the tags of `multiple`, in the control before the input (see [Tag](/components/tag#styling)) | |
| `combobox-trigger` | `<button>` | `data-state`, `data-disabled`, `data-readonly`, `data-invalid` |
| `combobox-clear-trigger` | `<button>`, with `clearable` | `data-invalid`; `hidden` while nothing is selected, and in a disabled or read-only combobox |
| `combobox-positioner` | `<div>` | |
| `combobox-content` | `<div>`, the list | `data-state`, `data-empty`, `data-loading` |
| `combobox-item` | `<div>` | `data-highlighted`, `data-state="checked"` / `"unchecked"`, `data-disabled` |
| `combobox-item-indicator` | `<span>` | `data-state` |
| `combobox-empty` | `<div>` | |
| `combobox-loading` | `<div>`, while `loading` | |

The list follows the input's width through `--shapeon-anchor-width`, as in [Select](./select#position-of-the-list).

## API

<!--@include: ../.generated/combobox.md-->
