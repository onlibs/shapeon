---
description: A list put in order by hand. Drag an item with a mouse, a finger or a pen, or move it from its handle with the keys; a screen reader is told each step.
since: 0.9.0
---

<script setup>
import { SortableList } from '@shapeon/vue/sortable-list'
import { tasks } from '../configurators/items'
import { sortableList } from '../configurators/sortable-list'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# SortableList

A list put in order by hand: drag an item, or move it with the keys from its handle.

<Demo name="sortable-list-basic" />

::: code-group

<<< @/snippets/sortable-list-basic.tsx [React]

<<< @/snippets/sortable-list-basic.vue [Vue]

:::

## When to use

Use `SortableList` when the order itself is the data: priorities, the steps of a plan, the columns of a table, the photos of a product. To choose some items out of many, use [CheckboxGroup](./checkbox-group); to sort rows by a field, use the headers of a [DataTable](./data-table).

## Examples

### Try the options

Choose the way the list runs and lock it, and copy the code: only what differs from the defaults is written.

<Configurator :schema="sortableList" v-slot="{ props }">
  <FreshPreview :of="SortableList" label="Today" :items="tasks" v-bind="props" />
</Configurator>

### The order is yours

`value` (React) or `v-model` (Vue) is the order, as the values of the items. The list does not change your data: while an item is dragged it only shows where the item would go, and once it is put down it calls `onValueChange` with the new order. The second argument has `items`, the items in that order with your extra fields, and `move`: the `value`, the `item`, the place it came `from` and the place it went `to`, both counted from 0. Without a value it keeps its own order, from `defaultValue` or the order of `items`.

Items that the order leaves out come after it, in their own order; values that no item has are left out. So an item added to `items` shows at the end until it has a place.

### Dragging

An item is dragged by its handle, or by any part of it but its own controls: a field, a button or a link inside an item still works as it does. A mouse or a pen starts the drag once it moves a few pixels. A finger on the handle drags at once; a finger elsewhere on the item holds still for a moment first, so the page still scrolls under it. A copy of the item follows the pointer, and the item's place in the list shows where it will go. <kbd>Escape</kbd> puts it back.

Near an edge of the list, or of the box that scrolls it, the list scrolls on by itself.

### Places it may not go

`canMove` is asked for each place an item could go to, with the same `move` as above. A place it refuses is passed over: the keys go on to the next one, and a drag keeps the last place that was allowed. `disabled` on an item keeps it in its place; `disabled` on the list locks every item.

### In a form

With `name`, the order is sent as one hidden field for each item, in order, all under that name. A reset of the form brings back the order the list had at first.

### A row

`orientation="horizontal"` lays the items in a row, which scrolls when it is too long. The left and right arrows move an item, the way the row is read: in a page from right to left, the left arrow moves it on.

### Your own markup

The parts are `SortableListRoot`, `SortableListLabel`, `SortableListContent`, `SortableListItem` and `SortableListHandle`. An item takes its `item`; a handle goes inside its item. `useSortableList` gives their attributes for your own elements; then also render the root's parts for screen readers and the copy: `getInstructionsProps`, `getStatusProps` and `getOverlayProps`.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Space</kbd>, <kbd>Enter</kbd> | On a handle: picks its item up, and puts it down. |
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves the item held one place on or back, in a column. |
| <kbd>→</kbd>, <kbd>←</kbd> | The same in a row; right to left with `dir="rtl"`. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves it to the first or the last place. |
| <kbd>Escape</kbd> | Puts it back where it was. |
| <kbd>Tab</kbd> | Puts it back, and moves the focus on. |

The list is a `<ul>` named by its label, each item an `<li>`. A handle is a button named after its item ("Move Apples") that points at hidden instructions with `aria-describedby`. While an item is held, a live region says where it is: picked up, each place it moves to, put down or put back, as "position 2 of 5". The item held by the keys moves itself and keeps the focus on its handle; the copy that follows a pointer is hidden from screen readers. The words are in the texts of the provider, in English, Uzbek and Russian.

## Styling

| Part | Element | States |
|---|---|---|
| `sortable-list-root` | `<div>` | `data-orientation`, `data-dragging="pointer"` / `"keyboard"`, `data-disabled` |
| `sortable-list-label` | `<div>` | |
| `sortable-list-content` | `<ul>` | `data-orientation` |
| `sortable-list-item` | `<li>` | `data-value`, `data-dragging="pointer"` / `"keyboard"`, `data-disabled` |
| `sortable-list-handle` | `<button>` | `data-disabled` |
| `sortable-list-overlay` | `<div>` | the copy of the item that follows the pointer, with `data-drag-copy` |

The kit shows the place of an item dragged by a pointer as a dashed outline, and lifts an item held by the keys with a shadow and the accent colour. Items slide to their new places in 150 ms, and not at all for users who ask for less motion.

## API

<!--@include: ../.generated/sortable-list.md-->
