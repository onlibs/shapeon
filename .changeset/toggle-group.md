---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: ToggleGroup, buttons that stay pressed: one of them (a `radiogroup`, the value one value or `null`, a click on the pressed button leaves none unless `deselectable` is false) or several with `multiple` (a `group` of `aria-pressed` buttons, the value a list in the order of `items`). The change handler's second argument has the whole items. The group is one stop for Tab, on the pressed button or else the first one that can be pressed, already in the server's HTML; the arrow keys move the focus at once, past disabled buttons and round (`loopFocus`), right to left with `dir="rtl"`, up and down with `orientation="vertical"`, and Home and End go to the ends. A value with no item stays in the value; one that is not a string or a number is left out. Keys with a modifier (Alt+Left) are left to the browser. Parts, `useToggleGroup`, `renderItem` (React) or the `item` slot (Vue), and kit styles: a pressed button is filled with the accent.
