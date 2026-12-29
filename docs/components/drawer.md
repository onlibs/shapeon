---
description: A panel that slides in from an edge of the screen, for details or a form next to a list. Keeps focus inside and gives it back, and closes on Escape, a click outside or a swipe back to its edge.
---

<script setup>
import { Drawer, DrawerClose } from '@shapeon/vue/drawer'
import { drawer } from '../configurators/drawer'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# Drawer

A panel that slides in from an edge of the screen.

<Demo name="drawer-basic" />

::: code-group

<<< @/snippets/drawer-basic.tsx [React]

<<< @/snippets/drawer-basic.vue [Vue]

:::

## When to use

Use `Drawer` for details or a form that belong next to the page: the record of a row in a table, filters, a menu on a small screen. It leaves the page in sight at its side. For a short task in the middle of the screen, use a [Dialog](./dialog); for a few controls next to a button, a [Popover](./popover).

## Examples

### Try the options

Choose the edge it comes from and what closes it, and copy the code: only what differs from the defaults is written. The button inside closes it also when nothing else does.

<Configurator :schema="drawer" v-slot="{ props }">
  <FreshPreview :of="Drawer" trigger="Order 1024" title="Order 1024" description="Paid, not shipped yet." v-bind="props">
    <p>Two items, to be delivered in Tashkent.</p>
    <DrawerClose>Close</DrawerClose>
  </FreshPreview>
</Configurator>

### Side

`side` is the edge it comes from: `end` (the default, at the right of a left-to-right page), `start`, `top` or `bottom`. `start` and `end` follow the direction of the text (`dir`, or that of `<html>`), so they swap places on a right-to-left page. From the `bottom` it is a sheet, as on phones.

### Opening from code

`trigger` gives the drawer its own button. Leave it out and open the drawer with `open` and `onOpenChange` (`v-model:open` in Vue):

::: code-group

```tsx [React]
<Drawer open={open} onOpenChange={setOpen} title={order.name}>
  <OrderForm order={order} />
</Drawer>
```

```vue [Vue]
<Drawer v-model:open="open" :title="order.name">
  <OrderForm :order="order" />
</Drawer>
```

:::

`DrawerClose` closes it; `event.preventDefault()` in its click handler keeps it open. In the parts, `DrawerBackdrop` is the shade behind a modal drawer and `DrawerTrigger` takes `as`. With `role="alertdialog"`, for a question that must be answered, a click outside does not close it.

### Swipe

On a touch screen a swipe back to its edge closes the drawer, and a short one lets it go back in place. An app that controls `open` and keeps it open after a swipe, for unsaved changes, gets it back in place too. A mouse can drag it too, from a place without text: on a text it selects. Fields, sliders and areas that scroll inside take their own gestures.

### Focus

Focus goes to the first element inside that can take it, or to `initialFocus`. When the drawer closes it goes back to the element that had it before, or to `finalFocus`. The app hears of the close once, when it is asked for, even though the panel stays on the page until its animation ends.

### Not modal

`modal={false}` leaves the page usable beside the drawer: no focus trap, no shade, the page scrolls and screen readers still reach it. A click outside still closes it, unless `closeOnInteractOutside={false}`.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd>, <kbd>Shift</kbd> + <kbd>Tab</kbd> | Moves through the drawer; focus stays inside while a modal drawer is open. |
| <kbd>Esc</kbd> | Closes the drawer (unless `closeOnEscape={false}`). |

The content is a `dialog` named by its title and described by its description; without a title, give it an `aria-label`. The page behind is hidden from screen readers while a modal drawer is open.

## Styling

| Part | Element | States |
|---|---|---|
| `drawer-trigger` | `<button>` | `data-state="open"` / `"closed"` |
| `drawer-backdrop` | `<div>` | `data-state`, `data-swiping` |
| `drawer-positioner` | `<div>`, the full-screen layer that places the content | `data-swipe-direction` |
| `drawer-content` | `<div>` | `data-state`, `data-swipe-direction`, `data-swiping`, `data-dragging` |
| `drawer-title` | `<h2>` | |
| `drawer-description` | `<p>` | |
| `drawer-close` | `<button>` | |

`data-swipe-direction` is the way a swipe closes it, on the screen: `left`, `right`, `up` or `down`. A closing drawer keeps `data-state="closed"` until its CSS animation ends, so it can slide out. While a finger moves it, the content's `transform` follows, and the backdrop has `--drawer-swipe-progress`, from 0 to 1.

## API

<!--@include: ../.generated/drawer.md-->
