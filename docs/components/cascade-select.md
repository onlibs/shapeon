---
description: A choice in a tree, level by level, such as a region, its district and its mahalla. Levels that load from a server, a search at every level that takes any Uzbek apostrophe, one level at a time on a phone. The form gets the last value of the path.
---

<script setup>
import { CascadeSelect } from '@shapeon/vue/cascade-select'
import { cascadeSelect } from '../configurators/cascade-select'
import { addressTree } from '../configurators/items'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# CascadeSelect

A choice in a tree, level by level: a region, then its district, then its mahalla.

<Demo name="cascade-select-basic" />

::: code-group

<<< @/snippets/cascade-select-basic.tsx [React]

<<< @/snippets/cascade-select-basic.vue [Vue]

:::

## When to use

Use `CascadeSelect` for a choice that lives in a tree: an address, a category of goods, a department of a company. Each level shows the items of the one chosen before it. For one flat list, use [Select](./select), or [Combobox](./combobox) when it is long.

## Examples

### Try the options

Choose a search, any level, the separator and the state, and copy the code: only what differs from the defaults is written.

<Configurator :schema="cascadeSelect" v-slot="{ props }">
  <FreshPreview :of="CascadeSelect" label="Address" :items="addressTree" v-bind="props" />
</Configurator>

### The value

`items` is the top level; each item has a `value`, a `label`, and `children` for the level under it, or none for a last item. `disabled` items cannot be chosen, nor anything under them.

The value is the path from the top: `['tashkent', 'chilanzar', 'ch-1']`, or `null` for none. `value` with `onValueChange` (React) or `v-model` (Vue) controls it; the change handler gets the items of the path too. A path that is not in the tree, goes through a disabled item, or ends on a branch, is not taken: given by the app, it shows as none and the form gets none.

The trigger names the path by its labels, `Toshkent / Chilonzor / 1-mavze`; `separator` puts other words between them.

### Any level

By default only a last item can be chosen. With `anyLevel`, any item can: a press or Enter on a branch chooses it, opens its level, and the levels stay open for a deeper choice.

### Levels that load

An item with `branch: true` has its items on a server: `loadChildren(item, { signal })` gets them when it opens.

<Demo name="cascade-select-load" />

::: code-group

<<< @/snippets/cascade-select-load.tsx [React]

<<< @/snippets/cascade-select-load.vue [Vue]

:::

- While a level loads, it says so, in the language of the texts.
- A level that loaded is kept for as long as the select is there, and is not asked for again.
- Moving to another branch calls off the one before it with `signal`. An answer that comes late is not taken.
- A level that failed says so, with a button that asks again.
- A value at first in a part that has not loaded loads its levels one after the other. The trigger names it once they come.

### Search

With `searchable`, a search field stands over the levels, and the focus goes to it when they open. A typed text shows the items that can be chosen, at every level, each with its path: `Toshkent / Chilonzor / Oʻzbekiston`, the text found in a `<mark>`. Case does not count, nor the shape of the Uzbek apostrophe: `oʻ`, `o'`, `o‘`, `o’` and `` o` `` find the same.

The search looks among the items it has, those of `items` and the levels that loaded, and shows the first 50 matches in the order of the tree: type more to find others. For items on a server, `searchItems(text, { signal })` gives the paths of the matches instead, each a list of items from the top; it is asked once typing stops, and the one before is called off. A match is chosen with its own items, so the trigger names it even when its levels never loaded; one that ends on a branch is left out, unless `anyLevel`.

### In a form

With `name`, a native select sends the last value of the path: the form gets `ch-1`, the id a server keeps for a mahalla. So the values of the last items should not repeat anywhere in the tree, and should not be empty texts: an empty one is what the form gets for none. `required` stops a form without a value, and the browser points at the trigger; a reset brings back `defaultValue`.

### On a narrow screen

With the kit, the levels stand side by side, each scrolling. On a screen narrower than 36rem only the last level shows, with a back button over it that goes up a level, as the left arrow key does.

## Accessibility

The trigger is a `combobox` that opens the levels. The focus stays on it, or in the search, and `aria-activedescendant` points at the item the keys are on. Each level is a `listbox` named by the item it belongs to, the first by the label. A branch says it has more after its label: "Toshkent, more inside". The items of the path chosen are `aria-selected`.

| Key | Does |
|---|---|
| <kbd>↓</kbd> <kbd>↑</kbd> | On the trigger: opens the levels. Then moves within a level, past disabled items. |
| <kbd>→</kbd> | Opens the level of a branch, and loads it if it must. <kbd>←</kbd> in right-to-left text. |
| <kbd>←</kbd> | Goes back up a level. <kbd>→</kbd> in right-to-left text. |
| <kbd>Home</kbd> <kbd>End</kbd> | The first and the last item of the level. In the search they move the caret. |
| <kbd>Enter</kbd> | On a last item: chooses it and closes. On a branch: opens it, and with `anyLevel` chooses it too. In a search: chooses the match. |
| <kbd>Space</kbd> | As <kbd>Enter</kbd>, on the trigger. In the search it types. |
| A letter | On the trigger: the next item of the level that starts with what is typed. |
| <kbd>Esc</kbd> | Closes, and the focus goes back to the trigger. |

## Styling

| Part | Element | States |
|---|---|---|
| `cascade-select-root` | `<div>` | `data-state="open"` / `"closed"`, `data-disabled`, `data-readonly`, `data-invalid` |
| `cascade-select-label` | `<label>` | `data-disabled`, `data-invalid` |
| `cascade-select-control` | `<div>` | `data-state`, `data-disabled`, `data-invalid` |
| `cascade-select-trigger` | `<button>` | `data-state`, `data-placeholder-shown`, `data-invalid` |
| `cascade-select-value-text` | `<span>` | `data-placeholder-shown` |
| `cascade-select-clear-trigger` | `<button>` | |
| `cascade-select-content` | `<div>` | `data-state`, `data-searching` |
| `cascade-select-search` | `<input>` | |
| `cascade-select-back-trigger` | `<button>` | |
| `cascade-select-levels` | `<div>` | `data-levels`, the number open |
| `cascade-select-column` | `<div>` | `data-depth`, `data-active` on the last, `data-state="ready"` / `"loading"` / `"error"` |
| `cascade-select-column-status` | `<div>` | `data-state` |
| `cascade-select-retry-trigger` | `<button>` | |
| `cascade-select-item` | `<div>` | `data-highlighted`, `data-state="checked"` on the path, `data-open` on a branch whose level is open, `data-has-children`, `data-disabled`, `data-depth`, `data-match` on a match |
| `cascade-select-item-text` | `<span>` | |
| `cascade-select-item-more` | `<span>` | Hidden but for screen readers |
| `cascade-select-item-indicator` | `<span>` | `data-has-children`, `data-state` |
| `cascade-select-match-list` | `<div>` | |
| `cascade-select-empty` | `<div>` | `data-state="loading"` / `"error"` / `"ready"` |
| `cascade-select-hidden-select` | `<select>` | |

The kit draws a chevron on a branch and a check on the last item of the value, from `--shapeon-icon-chevron` and `--shapeon-icon-check`.

## API

<!--@include: ../.generated/cascade-select.md-->
