---
description: What Shapeon does for keyboard and screen reader users, what you still have to do, and how it is tested.
---

# Accessibility

Shapeon handles focus, keyboard and ARIA for you. Some things only you can give: names, sensible text and enough contrast. This page says which is which.

## What Shapeon does

- **Keyboard.** Every component works without a mouse, as the [WAI-ARIA patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) describe. Each component page has a keyboard table.
- **Focus.** Dialogs keep focus inside and give it back when they close. Lists move a highlight, not focus, so the screen reader follows. A loading button keeps focus instead of dropping it to the page.
- **Names and descriptions.** A `label`, or a `Field`'s label, names its control. A field's description and error are read with the control (`aria-describedby`), and an error marks it `aria-invalid`.
- **Announcements.** A field's error is announced politely, so it does not cut in while someone types. Error and warning toasts are announced at once, the others politely. A combobox says how many results it found once typing stops.
- **Forms.** `required` uses the browser's own check and message, in the user's language.

## What you do

- **Name every control.** Give `label`, wrap it in a `Field`, or give `aria-label`. An icon-only button needs `aria-label` too: a tooltip is not a name.
- **Write errors that say how to fix the value:** "Enter an email with @", not "Invalid".
- **Check contrast** in your styles: at least 4.5:1 for text, and a visible focus outline. Shapeon has no styles, so this part is yours.
- **Keep `disabled` for things that truly cannot be used.** A disabled control is skipped by the keyboard and not sent with the form; `readOnly` keeps both.

## How it is tested

On every change, CI runs:

- [axe](https://github.com/dequelabs/axe-core) on the playground, with popups closed and open;
- keyboard scenarios for each component in Chromium, Firefox and WebKit;
- a comparison of the DOM that React and Vue render, which must be the same.

Checks with VoiceOver and NVDA by hand are planned before 1.0.
