---
"@shapeon/core": patch
"@shapeon/react": patch
"@shapeon/vue": patch
---

DatePicker: text typed right after a day is chosen is no longer written over, and a refused day keeps its mark.

- After a day was chosen (typed and Enter, or picked), the engine wrote its text into the input a frame later, over whatever the user had typed since. Typing went on in the input and a fast typist's text was replaced. Now a day that the user chose does not overwrite text typed after it; a day that the app sets on its own is still written.
- A day typed and refused (after `max`, before `min`, unavailable, a range too long) right after another day was chosen kept its text and mark only when the render of the first day came first: in React it often did not, and in Vue the value and the refusal could come in one render. The steps that follow a change (the render of the new value, the restore after a change the app refused, the engine's own writes) now leave a refusal made after that change alone.
