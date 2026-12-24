---
"@shapeon/core": patch
"@shapeon/react": patch
"@shapeon/vue": patch
---

Combobox: Enter right after results from a server came picks the first one. The engine highlights new results a moment after they are on the page; an Enter in that moment picked nothing, and with `multiple` it also emptied the input. Now, only where the engine is about to highlight the first result (after typing, with results that came after it, none of them highlighted and none on their way), Enter picks it as a click would. A list opened again without typing, results from before the last typing, and results still loading are left as they were.
