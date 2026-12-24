---
"@shapeon/core": patch
"@shapeon/react": patch
"@shapeon/vue": patch
---

Combobox with `multiple`: a pick empties the input at once. The engine wrote the emptied text into the input only after the next render, and a key typed in between went after the old text, so a quick next search became "tosh" + "sam" and found nothing.
