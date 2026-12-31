---
description: A question before an action, with two buttons. Stays open while the work runs, and stays open with the error when the work fails.
since: 0.2.0
---

# ConfirmDialog

A question before an action that cannot be undone.

<Demo name="confirm-dialog-basic" />

::: code-group

<<< @/snippets/confirm-dialog-basic.tsx [React]

<<< @/snippets/confirm-dialog-basic.vue [Vue]

:::

## When to use

Use `ConfirmDialog` before an action that cannot be undone or costs something: deleting, paying, sending to many people. Do not use it for actions that can be undone; let them happen, and offer "Undo" in a [Toast](./toast).

## Examples

### Waiting for the work

When `onConfirm` returns a promise, the confirm button is busy until it settles, and the dialog stays open. It closes when the promise resolves. If it rejects, or `onConfirm` returns `false`, the question stays open, so the user can try again or cancel.

### Opening from code

Without `trigger`, open it with `open` and `onOpenChange` (`v-model:open` in Vue), for example from a menu item.

### The buttons

`confirmLabel` and `cancelLabel` set their text (`Confirm` and `Cancel` by default). `confirmProps` and `cancelProps` pass attributes to each, such as a class for a red button.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves between the two buttons. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Presses the focused button. |
| <kbd>Esc</kbd> | Cancels. |

The content is an `alertdialog`. Focus starts on the button that cancels, so a hasty <kbd>Enter</kbd> does not confirm.

## Styling

It is a [Dialog](./dialog#styling), with these parts too:

| Part | Element | States |
|---|---|---|
| `confirm-dialog-actions` | `<div>`, around the buttons | |
| `confirm-dialog-cancel` | `<button>` | |
| `confirm-dialog-confirm` | `<button>` | `data-loading` while the work runs |

## API

<!--@include: ../.generated/confirm-dialog.md-->
