---
"@shapeon/core": patch
"@shapeon/react": patch
"@shapeon/vue": patch
---

Combobox: what the user does right after opening the list is no longer undone by the frame that opens it, on a slow device or under load. An arrow key, Home or End pressed before that frame keeps its item (the frame took the highlight back to the selected one), an input emptied before it gets no highlight, and text selected before it stays selected (Ctrl+A and Backspace took one letter, not the whole text).
