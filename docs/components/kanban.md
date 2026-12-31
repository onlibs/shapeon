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

A board of columns with cards: drag a card to its place, or a column along the board, or move them with the keys from their handles. Lanes split the board into rows, such as teams or people.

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

### Lanes

`lanes` are rows across the board, such as teams or people. Each card names its `lane`, and each column has a part in every lane.

<Demo name="kanban-lanes" />

::: code-group

<<< @/snippets/kanban-lanes.tsx [React]

<<< @/snippets/kanban-lanes.vue [Vue]

:::

The value then has one entry for each lane's part of each column, `{ column, lane, cards }`, lane after lane. The columns keep one order in every lane: a column dragged along the board moves in all of them. A card whose lane is not in `lanes` is left out, as is one whose column is not in `columns`. `onValueChange` also gets `lanes`: each lane with its parts of the columns, with the items.

A card dragged over another lane goes to that lane's part of the column under the pointer; `data-over` marks the lane and the part. With the keys, <kbd>↓</kbd> past the last card of a part goes on to the top of the same column in the lane below, and <kbd>↑</kbd> past the first goes to the end of the lane above. `move.from` and `move.to` then also have the `lane`.

A `limit` counts a column's cards in all its lanes. A card that only changes lanes stays in its column, so a full column does not stop it. `disabled` on a lane keeps its cards and takes none.

The toggle in a lane's header hides its cards. `collapsedLanes` (React, with `onCollapsedLanesChange`) or `v-model:collapsedLanes` (Vue) are the values of the collapsed lanes; `defaultCollapsedLanes` the ones at first. A collapsed column hides its part in every lane.

### Columns of many cards

`virtual` draws only the cards in view in each column, and a few around them, with empty space for the rest: a column of thousands of cards scrolls and drags as fast as a short one. It is `true`, or `{ itemHeight, overscan }`, as in Select.

<Demo name="kanban-virtual" />

::: code-group

<<< @/snippets/kanban-virtual.tsx [React]

<<< @/snippets/kanban-virtual.vue [Vue]

:::

All cards are then one height: the board measures it from the first cards drawn, `itemHeight` (36 px by default) until then; the kit keeps a card's text on one line. Each list then scrolls on its own: it gets `max-block-size: var(--shapeon-kanban-height, 32rem)` and `overflow-y: auto` inline, kit or not, so set the variable for another height. With lanes, each lane's part of a column scrolls too. The card being moved, and the one with the focus, are always drawn, so the focus stays when the list scrolls. Each card has `aria-posinset` and `aria-setsize`, so a screen reader still says "card 57 of 1000".

`KanbanColumnContent` and `KanbanCellContent` draw their cards themselves when they have no children; give them `renderCard` (React) or a `card` slot (Vue) for the content of a card. A list given its own children draws them all.

### Moving several cards

With `multiple`, cards can be picked and moved together. Ctrl or Command and a click picks a card or lets it go; Shift and a click picks the cards between it and the last one picked, in the same part of a column. On a handle, <kbd>Shift</kbd> <kbd>Space</kbd> picks the card or lets it go, and <kbd>Escape</kbd> on the board lets them all go. A picked card has `data-selected`, and its handle says so: "Move card Write the report, selected".

<Demo name="kanban-multiple" />

::: code-group

<<< @/snippets/kanban-multiple.tsx [React]

<<< @/snippets/kanban-multiple.vue [Vue]

:::

A drag that starts on a picked card moves all the picked cards that may move: they gather where it is and go together into one part of a column, one after another, in the order of the board (lane after lane, column after column, down each part). The copy under the pointer has `data-count`, and the kit shows the count on it. A drag that starts on a card that is not picked moves that card alone. `selected` (React, with `onSelectedChange`) or `v-model:selected` (Vue) are the values of the picked cards, in the order of the board; `defaultSelected` the ones at first. They stay picked after a move.

`onMove` and `onValueChange` get one move for the whole group, `{ type: 'cards', values, items, from, to }`, with a place in `from` and in `to` for each card. `canMove` is still asked for each card, as a `'card'` move to its own place, so the rules written for one card hold: the group goes only where each of its cards may go. A column with `limit` takes the group only with room for all its cards that come from other columns. When `onMove` gives back a promise, every card of the group waits; if it fails, each card goes back where it was, while all of them are still in the part the move put them in.

```ts
onMove: (move) => (move.type === 'cards' ? api.saveMany(move) : api.saveMove(move))
```

### Adding a card

With `onAdd`, each column has a button under its cards, and with lanes each lane's part of a column has one. It opens a field for the new card's name: <kbd>Enter</kbd> adds the card and leaves the field open for the next one; <kbd>Escape</kbd> or Cancel closes it. One form is open at a time. The board does not make the card: `onAdd` gets `{ text, column, lane }`, the name without the spaces around it and never empty, and the app adds a card to `cards` with a value of its own. A card that `value` does not place comes last in its column, so nothing else is needed.

<Demo name="kanban-add" />

::: code-group

<<< @/snippets/kanban-add.tsx [React]

<<< @/snippets/kanban-add.vue [Vue]

:::

When `onAdd` gives back a promise, the form waits: the field keeps the name and is read-only, the form has `data-pending`, and another press adds nothing. If the promise fails, the name stays in the field and the board says the card was not added; if the form was closed meanwhile, it says only that. A column at its `limit` takes no new card: its button stays, with `aria-disabled` and a name that says the column is full, and a press says so too. A collapsed column or lane has no form, and collapsing it closes its form; the button is off on a disabled board, column or lane.

```ts
onAdd: async ({ text, column, lane }) => {
  const card = await api.createCard({ text, column, lane })
  setCards((all) => [...all, card])
}
```

The field is an `<input>` that keeps its own text: give it no `value` (React) or `v-model` (Vue). In your own markup it may be a `<textarea>`: <kbd>Enter</kbd> then adds the card too, and <kbd>Shift</kbd> <kbd>Enter</kbd> starts a new line.

### Your own markup

The parts are `KanbanRoot`, `KanbanLabel`, `KanbanContent`, `KanbanColumn`, `KanbanColumnHeader`, `KanbanColumnHandle`, `KanbanColumnTitle`, `KanbanColumnCount`, `KanbanColumnToggle`, `KanbanColumnContent`, `KanbanCard` and `KanbanCardHandle`. A column takes its `column` and a card its `card`; the other parts go inside them. `useKanban` gives their attributes for your own elements; then also render the root's parts for screen readers and the copy: `getInstructionsProps`, `getStatusProps` and `getOverlayProps`.

With lanes, the content holds a `KanbanColumnRow` with each `KanbanColumn` and its header only, then each `KanbanLane` with its `lane`. A lane has a `KanbanLaneHeader` (`KanbanLaneToggle`, `KanbanLaneTitle`, `KanbanLaneCount`) and a `KanbanLaneContent` with a `KanbanCell` for each column, given its `column`, each with a `KanbanCellContent` of cards.

With `onAdd`, a `KanbanAdd` goes after the cards of a column, or with lanes of a cell. It holds the `KanbanAddTrigger` button, or once it is open the `KanbanAddForm` with `KanbanAddInput`, `KanbanAddSubmit` and `KanbanAddCancel`; without children it draws them. `canAdd` and `isAdding` tell your own markup which to draw.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Space</kbd>, <kbd>Enter</kbd> | On a handle: picks its card or column up, and puts it down. |
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves the card held one place on or back in its column; with lanes, past the end, on to the lane below or above. |
| <kbd>→</kbd>, <kbd>←</kbd> | Moves the card held to the next column, or the column held one place along; right to left with `dir="rtl"`. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves it to the first or the last place. |
| <kbd>Escape</kbd> | Puts it back where it was; with nothing held, lets the picked cards go. In the form for a new card, closes it. |
| <kbd>Enter</kbd> | In the field of a new card: adds it. |
| <kbd>Shift</kbd> <kbd>Space</kbd> | With `multiple`, on a card's handle: picks the card or lets it go. |
| <kbd>Tab</kbd> | Puts it back, and moves the focus on. |

Each column is a group named by its title, its cards a list. A handle is a button named after its card or column ("Move card Write the report", "Move column Done") that points at hidden instructions with `aria-describedby`. While something is held, a live region says where it is: picked up, each place it moves to, put down, put back, or sent back by the app, as "Doing, position 2 of 3". What is held by the keys moves itself and keeps the focus on its handle; the copy that follows a pointer is hidden from screen readers. The toggle of a column tells with `aria-expanded` whether its cards show. The button for a new card is named after its column, "Add a card to To do", and says when the column is full; its field is "New card in To do". Opening the form puts the focus in the field, and closing it gives the focus back to the button; the live region says when a card was added or turned down. With lanes, each lane is a group named by its title, the list of each of its parts is named by its column and its lane ("To do Design"), and what is said names the lane too: "Doing, lane Build, position 1 of 2". With `virtual`, each card has `aria-posinset` and `aria-setsize`, so a screen reader says where it is in the whole column. With `multiple`, the instructions also tell how to pick cards; picking one says how many are picked, and a group is said by its count: "2 cards: Doing, positions 2 to 3 of 3". The words are in the texts of the provider, in English, Uzbek and Russian.

## Styling

| Part | Element | States |
|---|---|---|
| `kanban-root` | `<div>` | `data-dragging="pointer"` / `"keyboard"`, `data-disabled` |
| `kanban-label` | `<div>` | |
| `kanban-content` | `<div>` | `data-lanes` with lanes |
| `kanban-column-row` | `<div>` | with lanes: the columns' headers |
| `kanban-column` | `<section>` | `data-value`, `data-dragging`, `data-over`, `data-full`, `data-collapsed`, `data-pending`, `data-disabled` |
| `kanban-column-header` | `<div>` | |
| `kanban-column-handle` | `<button>` | `data-disabled` |
| `kanban-column-title` | `<h3>` | |
| `kanban-column-count` | `<span>` | `data-full` |
| `kanban-column-toggle` | `<button>` | `aria-expanded` |
| `kanban-column-content` | `<ul>` | `hidden` while collapsed, `data-virtual` |
| `kanban-lane` | `<div>` | `data-value`, `data-over`, `data-collapsed`, `data-disabled` |
| `kanban-lane-header` | `<div>` | |
| `kanban-lane-toggle` | `<button>` | `aria-expanded` |
| `kanban-lane-title` | `<h3>` | |
| `kanban-lane-count` | `<span>` | |
| `kanban-lane-content` | `<div>` | `hidden` while collapsed |
| `kanban-cell` | `<div>` | `data-column`, `data-lane`, `data-over`, `data-dragging` (its column's), `data-full`, `data-collapsed`, `data-disabled` |
| `kanban-cell-content` | `<ul>` | `hidden` while its column is collapsed, `data-virtual` |
| `kanban-card` | `<li>` | `data-value`, `data-dragging`, `data-pending`, `data-disabled`; with `multiple`, `data-selected`; with `virtual`, `aria-posinset` and `aria-setsize` |
| `kanban-space` | `<li>` | with `virtual`: the empty space of the cards not drawn, `aria-hidden` |
| `kanban-card-handle` | `<button>` | `data-disabled` |
| `kanban-add` | `<div>` | `data-open`; `hidden` while it has no form |
| `kanban-add-trigger` | `<button>` | `aria-expanded`, `data-disabled`; `aria-disabled` while the column is full |
| `kanban-add-form` | `<form>` | `data-pending` while the app has not answered |
| `kanban-add-input` | `<input>` | `readonly` while the app has not answered |
| `kanban-add-submit` | `<button>` | `aria-disabled` while the app has not answered |
| `kanban-add-cancel` | `<button>` | |
| `kanban-overlay` | `<div>` | the copy that follows the pointer, with `data-drag-copy`; for picked cards moved together, `data-count` |

The kit sets the width of a column with `--shapeon-kanban-column` (18rem) and the most a column's cards take before they scroll with `--shapeon-kanban-height` (32rem). With lanes, a lane grows with its cards and the page scrolls, unless the board is `virtual`: then each lane's part of a column scrolls at the same height. The name of a lane stays in view while the board scrolls along. With `virtual`, a card's text stays on one line. With `multiple`, a picked card has the accent border and background, and the copy of a group shows how many cards it holds. Cards and columns slide to their new places in 150 ms, and not at all for users who ask for less motion.

## API

<!--@include: ../.generated/kanban.md-->
