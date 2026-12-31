---
description: A short message from anywhere in the app, in one line. Waits while hovered or focused, queues past five, and reaches keyboard users with Alt+T.
since: 0.2.0
---

<script setup>
import { toast } from '../configurators/toast'
import ToastPreview from '../configurators/ToastPreview.vue'
</script>

# Toast

A short message from anywhere in the app.

<Demo name="toast-basic" />

::: code-group

<<< @/snippets/toast-basic.tsx [React]

<<< @/snippets/toast-basic.vue [Vue]

:::

## When to use

Use a toast to tell what just happened: "Saved", "Sent", "No connection". It goes away by itself, and not everyone sees it in time, so never put the only way to do something in it. For a message that must stay, use an [Alert](./alert). For a question, use a [ConfirmDialog](./confirm-dialog).

## Examples

### Try the options

Choose the kind of toast, where toasts come, how long they stay and how many show at once. Press the button a few times: the toasts come at that place of the screen, as in an app. Copy the code: only what differs from the defaults is written.

<Configurator :schema="toast" v-slot="{ props, values }">
  <ToastPreview :type="String(values.type)" :options="props" />
</Configurator>

### One line from anywhere

Put `<Toaster />` on the page once. Then call `toaster` from any code, also outside components:

```ts
import { toaster } from '@shapeon/react/toast' // or '@shapeon/vue/toast'

toaster.success('Saved')
toaster.error({ title: 'Not sent', description: 'No connection.' })
toaster.info('Sending again')
toaster.warning('Your session ends in 5 minutes')
```

### Work that takes time

`toaster.promise(work, { loading, success, error })` shows one toast that follows the promise: the `loading` text first, then `success` or `error`. Each can be a function of the result.

### An action

`action: { label, onClick }` adds a button to the toast, such as "Retry" or "Undo". Offer the same action somewhere else on the page too.

### How long it stays

The time stops while the pointer is over a toast, while keyboard focus is in it, and while the browser tab is hidden. `duration: 0` (or `Infinity`) keeps a toast until it is closed. At most 5 show at once; the rest wait in a queue.

### A second place for toasts

`createToaster()` makes another toaster with its own `<Toaster toaster={chat} />`, for example for chat messages in another corner.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Alt</kbd> + <kbd>T</kbd> | Moves the focus to the toasts (set with `hotkey`), also from inside a dialog. |
| <kbd>Esc</kbd> | Moves the focus back to where it was. |

Errors and warnings are said at once (`role="alert"`); the other types wait for the screen reader to finish (`role="status"`). An open dialog, menu or list does not close when a toast is clicked.

## Styling

| Part | Element | States |
|---|---|---|
| `toaster` | `<div role="region">`, the place for toasts | `data-placement` |
| `toast-root` | `<div>` | `data-type`, `data-state="open"` / `"closed"` |
| `toast-title` | `<div>` | |
| `toast-description` | `<div>` | |
| `toast-action` | `<button>` | |
| `toast-close` | `<button>` | |

## API

`toaster` and `createToaster()` are plain functions; the components are below.

<!--@include: ../.generated/toast.md-->
