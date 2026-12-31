---
description: A window over the page. Keeps focus inside and gives it back, closes on Escape, ignores clicks while it closes, and works from server components.
since: 0.2.0
---

# Dialog

A window over the page.

<Demo name="dialog-basic" />

::: code-group

<<< @/snippets/dialog-basic.tsx [React]

<<< @/snippets/dialog-basic.vue [Vue]

:::

## When to use

Use `Dialog` for a task that needs attention before going on: editing a record, a form that is not part of the page. For a yes-or-no question before an action, use [ConfirmDialog](./confirm-dialog). For a message that needs no answer, use a [Toast](./toast) or an [Alert](./alert).

## Examples

### Opening from code

`trigger` gives the dialog its own button. Leave it out and open the dialog with `open` and `onOpenChange` (`v-model:open` in Vue):

::: code-group

```tsx [React]
<Dialog open={open} onOpenChange={setOpen} title="Session ended">
  <Button onClick={() => setOpen(false)}>Sign in again</Button>
</Dialog>
```

```vue [Vue]
<Dialog v-model:open="open" title="Session ended">
  <Button @click="open = false">Sign in again</Button>
</Dialog>
```

:::

`DialogClose` closes it; any button inside can close it through your state as well.

### Your own trigger

`DialogTrigger` takes `as`, so another component can open the dialog: `<DialogTrigger as={Button}>`. In the parts, the title and description are `DialogTitle` and `DialogDescription`, and `DialogBackdrop` is the shade behind, drawn only while the dialog is modal.

### Focus

Focus goes to the first element inside that can take it, or to `initialFocus`. When the dialog closes, it goes back to the element that had it before, or to `finalFocus`.

### Not modal

`modal={false}` leaves the page usable behind the dialog: no focus trap and no shade, and a click outside does not close it.

### While it closes

A closing dialog takes no clicks, so a quick double click does not run an action twice or drop the focus.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd>, <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves through the dialog; focus stays inside while it is open. |
| <kbd>Esc</kbd> | Closes the dialog (unless `closeOnEscape={false}`). |

The content is a `dialog` named by its title and described by its description. The page behind is hidden from screen readers while a modal dialog is open.

## Styling

| Part | Element | States |
|---|---|---|
| `dialog-trigger` | `<button>` | `data-state="open"` / `"closed"` |
| `dialog-backdrop` | `<div>` | `data-state` |
| `dialog-positioner` | `<div>`, the full-screen layer that places the content | |
| `dialog-content` | `<div>` | `data-state` |
| `dialog-title` | `<h2>` | |
| `dialog-description` | `<p>` | |
| `dialog-close` | `<button>` | |

A closing dialog keeps `data-state="closed"` until its CSS animation ends, so it can fade out.

## API

<!--@include: ../.generated/dialog.md-->
