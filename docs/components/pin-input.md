---
description: A code in boxes, such as one from an SMS. SMS autofill, paste of the whole code, auto submit, and the form gets the whole code.
since: 0.2.0
---

<script setup>
import { PinInput } from '@shapeon/vue/pin-input'
import { pinInput } from '../configurators/pin-input'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# PinInput

A code in boxes, such as the one from an SMS.

<Demo name="pin-input-basic" />

::: code-group

<<< @/snippets/pin-input-basic.tsx [React]

<<< @/snippets/pin-input-basic.vue [Vue]

:::

## When to use

Use `PinInput` for a short code of a fixed length: a confirmation code, a PIN. For longer text in a fixed shape, use [MaskInput](./mask-input).

## Examples

### Try the options

Choose how many boxes, what a box takes and what an empty one shows, and copy the code: only what differs from the defaults is written.

<Configurator :schema="pinInput" v-slot="{ props, style }">
  <FreshPreview :of="PinInput" label="Code" v-bind="props" :style="style" />
</Configurator>

### The value

The value is the code as a string (`"1234"`), and `onValueChange` gives `details.complete` once every box is filled. `count` sets the number of boxes, 4 by default. `type` decides what a box takes: `numeric` (the default), `alphabetic` or `alphanumeric`.

### A code from an SMS

`otp` lets the phone and the browser offer the code from an SMS (`autocomplete="one-time-code"`). A pasted code fills every box; spaces and dashes in it (`123-456`) are dropped.

### Sending the form by itself

`autoSubmit` sends the form once the boxes are filled by typing or a paste. A reset, or a code that your app sets, does not send it.

### In a form

Give `name`, and the form gets the whole code. A part of a code stops the form: the hidden input has a `pattern`, and with `required` the browser points at the first empty box.

### Deleting and refusing

Deleting a box in the middle moves the boxes after it to the left. If your change handler refuses a code, the boxes go back to what they were.

## Accessibility

| Key | Does |
|---|---|
| A character | Fills the box and moves to the next. |
| <kbd>Backspace</kbd> | Empties the box, or the one before it. |
| <kbd>Delete</kbd> | Deletes the character and moves the rest to the left. |
| <kbd>←</kbd>, <kbd>→</kbd> | Moves to the previous or next box. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves to the first or last box. |
| <kbd>Enter</kbd> | Sends the form. |

Every box has a name for screen readers (`1 of 6`, set with `inputLabel`), and the group is named by the label. A click on the label goes to the box to type into. An empty box shows nothing by default: a sign there would be read out.

## Styling

| Part | Element | States |
|---|---|---|
| `pin-input-root` | `<div>` | `data-complete`, `data-disabled`, `data-invalid`, `data-readonly` |
| `pin-input-label` | `<label>` | the same, and `data-required` |
| `pin-input-control` | `<div>`, around the boxes | |
| `pin-input-input` | `<input>`, one per box | `data-filled`, `data-complete`, `data-disabled`, `data-invalid` |

## API

<!--@include: ../.generated/pin-input.md-->
