---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: SortableList, a list put in order by hand, on a drag and drop engine of our own (no library). An item is dragged with a mouse, a finger or a pen, or moved with the keys from its handle. The order is the app's: `value` (React) or `v-model` (Vue) is the list of values, and `onValueChange` gets the new order, with the items and the move (`value`, `item`, `from`, `to`), once the item is put down; items the order leaves out come after it, values no item has are left out. A mouse or a pen drags after a few pixels, from the handle or the item; a finger on the handle drags at once, elsewhere it holds still for a moment so the page still scrolls. A copy follows the pointer, the list scrolls on near an edge, Escape puts the item back, and controls inside an item work as they do. On the handle, Space or Enter picks the item up and puts it down, the arrows move it the way the list is read (right to left too), Home and End go to the ends, Escape and Tab put it back; a live region says each step, in English, Uzbek and Russian. `canMove` passes over places an item may not go to, `disabled` locks an item or the list, `name` sends the order with a form (one hidden field for each item) and a reset brings the first order back. Items slide to their places in 150 ms, not at all with reduced motion. Parts, `useSortableList`, `renderItem` (React) or the `item` slot (Vue), and kit styles: a dashed place for an item held by a pointer, a lifted item held by the keys.
