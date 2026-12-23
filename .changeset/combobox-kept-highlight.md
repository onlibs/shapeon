---
"@shapeon/core": patch
---

Combobox: after a hover or the arrows, typing that keeps the same matches highlights the first one, as typing that changes them does. The engine highlighted none there, so Enter picked nothing and emptied the input. Results from a server and an emptied input stay as they were.
