---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Popover, a panel next to a button with things to read or to use, such as filters or a share link. Focus goes into it and back to the button, unless the user clicked or tabbed to something else outside; the panel is rendered at the end of `<body>`, but Tab keeps the order of the page, from the button into the panel and on to what follows it. It closes on Escape, on a click or focus outside, and with `PopoverClose`, whose own words name it for screen readers (the engine's English "close" label is not set). A Select or a Combobox inside closes first and leaves the popover open; messages do not close it. `modal` keeps focus inside like a dialog. Its content is a `dialog` named by `PopoverTitle` or an `aria-label`, and its trigger can have a Tooltip. The simple `Popover`, parts, `usePopover`, `placement`, `offset`, `initialFocus`, `finalFocus`, and kit styles.
