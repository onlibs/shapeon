---
description: A board of columns with cards. Drag a card or a column with a mouse, a finger or a pen, or move it with the keys; a screen reader is told each step.
since: 0.9.0
---

<script setup>
import { Kanban } from '@shapeon/vue/kanban'
import { stages, work } from '../configurators/items'
import { kanban } from '../configurators/kanban'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Kanban

A board of columns with cards: drag a card to its place, or a column along the board, or move them with the keys from their handles.

<Demo name="kanban-basic" />

::: code-group

<<< @/snippets/kanban-basic.tsx [React]

<<< @/snippets/kanban-basic.vue [Vue]

:::

## When to use

Use `Kanban` when work moves through stages: tasks of a sprint, orders from new to delivered, candidates of a hiring. The column of a card is its state, and its place in the column is its priority. For one list put in order, use [SortableList](./sortable-list); for rows to sort and filter, use a [DataTable](./data-table).

## Examples

### Try the options

Lock the board and copy the code: only what differs from the defaults is written.

<Configurator :schema="kanban" v-slot="{ props }">
  <FreshPreview :of="Kanban" label="Sprint" :columns="stages" :cards="work" v-bind="props" />
</Configurator>

### The board is yours

`columns` are the columns, `cards` the cards; each card names its `column`. `value` (React) or `v-model` (Vue) is the board: the columns in order, each with the values of its cards in order, as `{ column, cards }`. The board does not change your data: while a card is dragged it only shows where the card would go, and once it is put down it calls `onValueChange` with the new board. The second argument has `columns`, the columns with their cards as items, and `move`:

- for a card, `type: 'card'`, its `value` and `item`, and the place it came `from` and went `to`, each as `{ column, index }` with the index from 0;
- for a column, `type: 'column'`, its `value` and `item`, and its places `from` and `to`.

Without a value the board keeps its own, from `defaultValue` or the order of `columns` and `cards`. Columns the value leaves out come after it; a card it does not place goes to the end of its own `column`; values that no column or card has are left out. So a card added to `cards` shows at the end of its column until it has a place.

### Dragging

A card is dragged by its handle, or by any part of it but its own controls; a column by its handle, or by its header. A mouse or a pen starts the drag once it moves a few pixels. A finger on a handle drags at once; a finger elsewhere holds still for a moment first, so the page still scrolls under it. A copy follows the pointer; the column a card would go to is marked with `data-over`. <kbd>Escape</kbd> puts it back.

Near an edge of the board, or of a column that scrolls its cards, they scroll on by themselves.

### Limits and rules

A column with `limit` takes no more cards from other columns once it holds that many: a drag and the keys pass over it, and `isFull` and `data-full` tell it. Its count shows "2 / 3".

`canMove` is asked for each place a card or a column could go to, with the same `move` as above. A place it refuses is passed over. `disabled` on a card keeps it in its place; on a column, it keeps its cards and takes none; on the board, it locks all.

### Saving a move

`onMove` is called once a move is shown. When it gives back a promise, the card or the column is marked with `data-pending` and cannot be moved again until the promise settles. If the promise fails, the board puts it back where it was, calls `onValueChange` with `move: null`, and says so aloud. A card goes back while it is still in the column the move put it in; a column, while it is still in the place the move put it in; otherwise the later move stays. Putting back does not look at `limit`: it shows what your app holds. So a board can show a move at once and save it in the background:

```ts
onMove: (move) => api.saveMove(move) // a failed request puts the card back
```

### Collapsed columns

The toggle in a column's header hides its cards. `collapsed` (React, with `onCollapsedChange`) or `v-model:collapsed` (Vue) are the values of the collapsed columns; `defaultCollapsed` the ones at first. A card dragged or moved to a collapsed column goes to its end.

### Your own markup

The parts are `KanbanRoot`, `KanbanLabel`, `KanbanContent`, `KanbanColumn`, `KanbanColumnHeader`, `KanbanColumnHandle`, `KanbanColumnTitle`, `KanbanColumnCount`, `KanbanColumnToggle`, `KanbanColumnContent`, `KanbanCard` and `KanbanCardHandle`. A column takes its `column` and a card its `card`; the other parts go inside them. `useKanban` gives their attributes for your own elements; then also render the root's parts for screen readers and the copy: `getInstructionsProps`, `getStatusProps` and `getOverlayProps`.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Space</kbd>, <kbd>Enter</kbd> | On a handle: picks its card or column up, and puts it down. |
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves the card held one place on or back in its column. |
| <kbd>→</kbd>, <kbd>←</kbd> | Moves the card held to the next column, or the column held one place along; right to left with `dir="rtl"`. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves it to the first or the last place. |
| <kbd>Escape</kbd> | Puts it back where it was. |
| <kbd>Tab</kbd> | Puts it back, and moves the focus on. |

Each column is a group named by its title, its cards a list. A handle is a button named after its card or column ("Move card Write the report", "Move column Done") that points at hidden instructions with `aria-describedby`. While something is held, a live region says where it is: picked up, each place it moves to, put down, put back, or sent back by the app, as "Doing, position 2 of 3". What is held by the keys moves itself and keeps the focus on its handle; the copy that follows a pointer is hidden from screen readers. The toggle of a column tells with `aria-expanded` whether its cards show. The words are in the texts of the provider, in English, Uzbek and Russian.

## Styling

| Part | Element | States |
|---|---|---|
| `kanban-root` | `<div>` | `data-dragging="pointer"` / `"keyboard"`, `data-disabled` |
| `kanban-label` | `<div>` | |
| `kanban-content` | `<div>` | |
| `kanban-column` | `<section>` | `data-value`, `data-dragging`, `data-over`, `data-full`, `data-collapsed`, `data-pending`, `data-disabled` |
| `kanban-column-header` | `<div>` | |
| `kanban-column-handle` | `<button>` | `data-disabled` |
| `kanban-column-title` | `<h3>` | |
| `kanban-column-count` | `<span>` | `data-full` |
| `kanban-column-toggle` | `<button>` | `aria-expanded` |
| `kanban-column-content` | `<ul>` | `hidden` while collapsed |
| `kanban-card` | `<li>` | `data-value`, `data-dragging`, `data-pending`, `data-disabled` |
| `kanban-card-handle` | `<button>` | `data-disabled` |
| `kanban-overlay` | `<div>` | the copy that follows the pointer, with `data-drag-copy` |

The kit sets the width of a column with `--shapeon-kanban-column` (18rem) and the most a column's cards take before they scroll with `--shapeon-kanban-height` (32rem). Cards and columns slide to their new places in 150 ms, and not at all for users who ask for less motion.

## API

<!--@include: ../.generated/kanban.md-->
