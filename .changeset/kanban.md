---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Kanban, a board of columns with cards, on the same drag and drop engine as SortableList. A card is dragged within its column or to another one, a column along the board by its handle or header, with a mouse, a finger or a pen; on a handle, the keys move them too: up and down in a column, left and right to the next column, Home and End to the ends. The board is the app's: `value` (React) or `v-model` (Vue) is the columns in order with the values of their cards, and `onValueChange` gets the new board with the move once it is put down. A column with `limit` takes no more cards from other columns once full, and shows its count ("2 / 3"); `canMove` passes over places a card or a column may not go to; `disabled` locks a card, a column or the board. `onMove` can save a move in the background: while its promise waits the card is marked pending, and if it fails the card goes back and the board says so. A column's cards can be collapsed (`collapsed`, `v-model:collapsed`). A live region says each step, with the column's name, in English, Uzbek and Russian. Parts, `useKanban`, `renderCard` (React) or the `card` slot (Vue), and kit styles.
