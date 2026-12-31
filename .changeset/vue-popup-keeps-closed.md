---
"@shapeon/vue": patch
---

Popups: a closed popup no longer stays in memory. Every popup kept the content it had last shown, out of the page, until it opened again; in the playground that was 2575 nodes and 393 listeners.
