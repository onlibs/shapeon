---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Slider, a number or a range chosen by dragging a thumb along a track or with the keys. A number gives one thumb and a list several, and the change handler gets back the shape it was given; `onValueChangeEnd` (React) or `valueChangeEnd` (Vue) comes once when a drag or a key press ends. It works in a `Field` (its label names the thumbs, its hint and error describe them) and in a form (each thumb's number under `name`), writes the value for screen readers in the language of the texts with `formatOptions`, and names the two thumbs of a range "Minimum" and "Maximum" (`uz`: "Eng kami", "Eng ko‘pi"; `ru`: "Минимум", "Максимум") or by `thumbLabels`. Thumbs stand on their value already in the server's HTML. Values that are not numbers, a range the wrong way round and a step of zero or less fall back to sound ones. Parts, `useSlider`, `marks`, `showValue`, and kit styles.
