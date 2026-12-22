---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

Combobox: `multiple` makes the value a list. The picked items show as tags before the input, each with a button that takes it out; the list stays open after a pick and the input empties for the next search; Backspace in the empty input takes out the last tag. Search, results from a server and long lists work as with one value, and a picked item stays a tag when server results leave it out. The form gets each value under the same name. New: `ComboboxTags`, `renderTag` / the `tag` slot, `ComboboxValue` and `ComboboxChange` types, and in the API `values`, `selected`, `removeValue`, `multiple` and `editable`. Without `multiple`, the types and the DOM are as before. The kit wraps the tags in the control.
