---
"@shapeon/core": patch
"@shapeon/react": patch
"@shapeon/vue": patch
"@shapeon/kit": patch
---

Combobox, DatePicker and DateRangePicker: `clearable` shows a button that empties the value, as on Select. It sits before the button that opens the list or the calendar, is named by `clearLabel`, and shows only while there is something to clear. A combobox loses its text with the value, and a picker a refused text with it; the focus goes to the input. The kit draws it as the clear button of Select.

`ComboboxClearTrigger` and `DatePickerClearTrigger` hide in a disabled or read-only control, where the engine showed them though a click did nothing; the one of a combobox also hides for a value whose item is not known yet, as the input shows nothing to clear.
