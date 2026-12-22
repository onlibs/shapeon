---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

Select: `clearable` shows a button that empties the choice, over the end of the trigger, while something is selected; `clearLabel` names it (texts: `select.clear`). A click closes an open list, and the focus goes back to the trigger. A disabled or read-only select shows no button and cannot be emptied by it. A full `Texts` of your own needs the new `select.clear`; an override with `withTexts` does not. With the parts: `SelectControl` holds `SelectTrigger` and `SelectClearTrigger`. The kit draws the button with a new `--shapeon-icon-close`.
