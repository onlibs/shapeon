---
description: A panel next to a button, with things to read or to use. Focus goes into it and comes back, Tab keeps the order of the page, and it closes on Escape or a click outside.
---

<script setup>
import { Checkbox } from '@shapeon/vue/checkbox'
import { Popover, PopoverClose } from '@shapeon/vue/popover'
import { popover } from '../configurators/popover'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# Popover

A panel next to a button, with things to read or to use.

<Demo name="popover-basic" />

::: code-group

<<< @/snippets/popover-basic.tsx [React]

<<< @/snippets/popover-basic.vue [Vue]

:::

## When to use

Use `Popover` for a few controls or a short text that belong to one button: filters, a share link, the details of a row. The page stays usable around it. For plain text on hover, use a [Tooltip](./tooltip); for a list of actions, a [Menu](./menu); for a task that needs the whole attention, a [Dialog](./dialog).

## Examples

### Try the options

Choose where it opens and what closes it, and copy the code: only what differs from the defaults is written. The button inside closes it also when nothing else does.

<Configurator :schema="popover" v-slot="{ props }">
  <FreshPreview :of="Popover" trigger="Filters" title="Filters" description="Show only these orders." v-bind="props">
    <Checkbox default-checked>Paid</Checkbox>
    <Checkbox>Shipped</Checkbox>
    <PopoverClose>Apply</PopoverClose>
  </FreshPreview>
</Configurator>

### Opening from code

`trigger` gives the popover its own button. Leave it out, put a `PopoverTrigger` where you need it, and open it from your state with `open` and `onOpenChange` (`v-model:open` in Vue):

::: code-group

```tsx [React]
<PopoverRoot open={open} onOpenChange={setOpen}>
  <PopoverTrigger as={Button}>Share</PopoverTrigger>
  <PopoverContent aria-label="Share">
    <a href={link}>Open the link</a>
  </PopoverContent>
</PopoverRoot>
```

```vue [Vue]
<PopoverRoot v-model:open="open">
  <PopoverTrigger :as="Button">Share</PopoverTrigger>
  <PopoverContent aria-label="Share">
    <a :href="link">Open the link</a>
  </PopoverContent>
</PopoverRoot>
```

:::

`PopoverClose` closes it. Its words name it for screen readers; a button with only an icon needs an `aria-label`.

### Place

`placement` and `offset` set where it stands next to the trigger. It flips when there is no room. In the kit its height stays within the screen, and the content scrolls.

### Focus

Focus goes to the first element inside that can take it, or to `initialFocus`. When it closes it goes back to the trigger, or to `finalFocus`; but a click on a field or a button outside, or <kbd>Tab</kbd> out of the panel, leaves it where the user put it. The panel is rendered at the end of `<body>`, but <kbd>Tab</kbd> keeps the order of the page: from the trigger into the panel, and from its last element to what follows the trigger. Focus leaving the panel closes it.

### Modal

`modal` keeps focus inside, stops the page from scrolling and hides the rest from screen readers until it closes, like a dialog next to its button.

### With a tooltip

The trigger can have a hint too: `<Tooltip as={PopoverTrigger} content="…">`.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Enter</kbd>, <kbd>Space</kbd> | On the trigger: opens or closes the popover. |
| <kbd>Tab</kbd>, <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves through the panel, then on to the page. With `modal`, focus stays inside. |
| <kbd>Esc</kbd> | Closes it (unless `closeOnEscape={false}`). |

The trigger has `aria-haspopup="dialog"` and `aria-expanded`. The content is a `dialog` named by its title and described by its description; without a title, give it an `aria-label`.

## Styling

| Part | Element | States |
|---|---|---|
| `popover-trigger` | `<button>` | `data-state="open"` / `"closed"`, `data-placement`, `data-side` |
| `popover-positioner` | `<div>` | |
| `popover-content` | `<div>` | `data-state`, `data-placement`, `data-side` |
| `popover-title` | `<h2>` | |
| `popover-description` | `<p>` | |
| `popover-close` | `<button>` | |

A closing popover keeps `data-state="closed"` until its CSS animation ends, so it can fade out. Its height is limited by `--shapeon-available-height`, the room left on the screen.

## API

<!--@include: ../.generated/popover.md-->
