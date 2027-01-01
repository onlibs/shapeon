---
"@shapeon/core": patch
---

Fix: a `Textarea` with `autoResize` no longer shakes when its corner is dragged. It used to snap back to the height of its text every frame, and after the drag. Now a drag follows the pointer and goes no lower than the text; the height it is dragged to stays as the least, and more text grows it past that. The auto-resize engine is our own now, one outside package fewer.
