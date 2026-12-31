---
description: A short hint in plain text on hover and focus. The simple form is the element itself, so it works in server components.
since: 0.2.0
---

<script setup>
import { Button } from '@shapeon/vue/button'
import { Tooltip } from '@shapeon/vue/tooltip'
import { tooltip } from '../configurators/tooltip'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Tooltip

A short hint on hover and focus.

<Demo name="tooltip-basic" />

::: code-group

<<< @/snippets/tooltip-basic.tsx [React]

<<< @/snippets/tooltip-basic.vue [Vue]

:::

## When to use

Use `Tooltip` for a short, plain-text hint about a control that people can live without. It is not shown on touch screens, so never put anything there that the user needs. For a longer text, or links and buttons, use a [Dialog](./dialog).

## Examples

### Try the options

Choose where the hint stands and how soon it comes and goes, and copy the code: only what differs from the defaults is written. On keyboard focus it opens at once, whatever the delay.

<Configurator :schema="tooltip" v-slot="{ props }">
  <FreshPreview :of="Tooltip" :as="Button" content="Copies the address of this page" v-bind="props">Copy link</FreshPreview>
</Configurator>

### The simple form

The simple `Tooltip` is the element itself: `as={Button}` makes the button the trigger, with no extra element around it. `content` is the hint.

### An icon-only button

A tooltip is not a name. An icon-only button needs `aria-label` too:

::: code-group

```tsx [React]
<Tooltip as={Button} aria-label="Delete" content="Delete">
  <TrashIcon />
</Tooltip>
```

```vue [Vue]
<Tooltip :as="Button" aria-label="Delete" content="Delete">
  <TrashIcon />
</Tooltip>
```

:::

### Timing and place

`openDelay` and `closeDelay` set the waits, and `placement` and `offset` the place next to the trigger. It flips when there is no room.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Focusing the trigger shows the hint. |
| <kbd>Esc</kbd> | Hides it. |

The hint is a `tooltip` that describes its trigger (`aria-describedby`), so screen readers read it after the trigger's name.

## Styling

| Part | Element | States |
|---|---|---|
| `tooltip-trigger` | the element you give | |
| `tooltip-positioner` | `<div>` | |
| `tooltip-content` | `<div>` | `data-state="open"` / `"closed"`, `data-placement`, `data-side` |

## API

<!--@include: ../.generated/tooltip.md-->
