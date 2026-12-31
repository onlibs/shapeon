---
description: A message that stays in the page. Screen readers say it when it appears; errors and warnings at once.
since: 0.2.0
---

<script setup>
import { Alert } from '@shapeon/vue/alert'
import { alert } from '../configurators/alert'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Alert

A message that stays in the page.

<Demo name="alert-basic" />

::: code-group

<<< @/snippets/alert-basic.tsx [React]

<<< @/snippets/alert-basic.vue [Vue]

:::

## When to use

Use `Alert` for a message about the page or the form that stays until the problem is gone: a full storage, a failed save, a note before a form. For a short note about something that just happened, use a [Toast](./toast).

## Examples

### Try the options

Choose what the message is about, and copy the code: the kit gives each its colour, and an error or a warning is said at once.

<Configurator :schema="alert" v-slot="{ props }">
  <FreshPreview :of="Alert" title="Your storage is almost full" description="Delete old files or move to a bigger plan." v-bind="props" />
</Configurator>

### Types

`type` is `info`, `success`, `warning` or `error`, and your CSS sees it as `data-type`. It also decides how screen readers hear the alert.

### More inside

Children go under the description, such as a button that fixes the problem. With the parts, the title can be a heading:

::: code-group

```tsx [React]
<AlertRoot type="info" role="note">
  <AlertTitle as="h3">Good to know</AlertTitle>
  <AlertDescription>Prices include tax.</AlertDescription>
</AlertRoot>
```

```vue [Vue]
<AlertRoot type="info" role="note">
  <AlertTitle as="h3">Good to know</AlertTitle>
  <AlertDescription>Prices include tax.</AlertDescription>
</AlertRoot>
```

:::

## Accessibility

An `error` or `warning` alert has `role="alert"`: screen readers stop and say it when it appears. The others have `role="status"` and wait for their turn. A message that is on the page from the start, and needs no announcing, can take another role such as `role="note"`.

## Styling

| Part | Element | States |
|---|---|---|
| `alert-root` | `<div>` | `data-type` |
| `alert-title` | `<div>` | |
| `alert-description` | `<div>` | |

## API

<!--@include: ../.generated/alert.md-->
