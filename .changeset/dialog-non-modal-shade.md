---
"@shapeon/core": patch
"@shapeon/react": patch
"@shapeon/vue": patch
---

Dialog: `modal={false}` draws no shade behind the window, as its docs say. `DialogBackdrop` renders only while the dialog is modal, like `DrawerBackdrop`, and `DialogApi` (and `useDialog`) tells it with `modal`.
