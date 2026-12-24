---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Drawer, a panel that slides in from an edge of the screen, for the details of a row or a form next to a list. `side` is `end` (the default), `start`, `top` or `bottom` (a sheet); `start` and `end` follow the direction of the text. Like a dialog it keeps focus inside and gives it back, hides the page from screen readers and stops it from scrolling, and closes on Escape or a click outside (not with `role="alertdialog"`); `modal={false}` leaves the page usable, with no backdrop. On a touch screen a swipe back to its edge closes it, and an app that keeps it open then gets it back in place; a mouse can drag it from a place without text. Without `dir`, the side follows that of `<html>`. The app hears of a close once, when it is asked for, also after a swipe, and the panel leaves the page when its CSS animation ends. `event.preventDefault()` in a `DrawerClose` click handler keeps it open. The simple `Drawer`, parts, `useDrawer`, `role`, `initialFocus`, `finalFocus`, and kit styles.
