---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: RatingGroup, a rating with stars chosen with the pointer or the arrow keys, in halves with `allowHalf`. The value is a number from 1 to `count` (5 by default, at most 100) or `null` for none, which is what the change handler gets when the arrow keys go below the first star or a form is reset. It works in a `Field` (its label names the stars and moves the focus to them, its hint and error describe them) and in a form: the rating is sent under `name`, nothing is sent while there is none, and `required` stops the form with the browser's own question. The stars are named for screen readers in the language of the texts ("3 stars", `uz`: "3,5 yulduz", `ru`: "2 звезды"). The keys work right after a click while the pointer still rests on the stars, and the focus stays on a star Tab can reach. A count or a value that is not a sound number falls back to a sound one. Parts, `useRatingGroup`, and kit styles: an empty star is an outline as visible as a field's border, a filled one solid.
