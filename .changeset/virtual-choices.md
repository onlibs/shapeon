---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

Select, Combobox and MultiSelect take `virtual`: the list draws only the items in view and a few around them, so thousands of items open and scroll as fast as a few. The keyboard reaches every item (the list scrolls to it), and screen readers hear where it stands among all (`aria-posinset`, `aria-setsize`). `virtual` as `{ itemHeight, overscan }` tunes it; the item height is measured from the first items drawn.
