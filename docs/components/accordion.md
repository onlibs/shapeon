---
description: Sections that open and close under their headings, one at a time or several. Each trigger stands in a heading, arrow keys move between them, and only open content is drawn unless keepMounted.
---

<script setup>
import { Accordion } from '@shapeon/vue/accordion'
import { questions } from '../configurators/items'
import { accordion } from '../configurators/accordion'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Accordion

Sections that open and close under their headings: questions and answers, filters, long settings.

<Demo name="accordion-basic" />

::: code-group

<<< @/snippets/accordion-basic.tsx [React]

<<< @/snippets/accordion-basic.vue [Vue]

:::

## When to use

Use `Accordion` when people read one or a few sections of many and the page would be long with all of them open: questions and answers, the filters of a catalog. When each section is one view of the same thing, use [Tabs](./tabs); when everything must be read, leave it open.

## Examples

### Try the options

Choose the item open at first, one open or several, and copy the code: only what differs from the defaults is written.

<Configurator :schema="accordion" v-slot="{ props }">
  <FreshPreview :of="Accordion" :items="questions" v-bind="props" />
</Configurator>

### Which items are open

`value` is a list of the open items, also with one at a time. Without `value` or `defaultValue` none is open.

### Several at once

By default opening one item closes the one that was open. With `multiple`, each opens and closes on its own.

### One that stays open

With one item at a time its trigger closes it again. `collapsible={false}` (React) or `:collapsible="false"` (Vue) keeps one open once one is: its trigger then says with `aria-disabled` that it cannot be pressed.

### Content

`items` take `value`, `label`, `disabled` and their `content`. `renderItem` and `renderContent` (React), or the `item` and `content` slots (Vue), draw them your way.

### Headings

Each trigger stands in a heading, so the items are in the page's outline and screen readers jump between them. It is an `<h3>`; `headingLevel` sets the level that fits the page, 2 to 6. With the parts, `AccordionHeading` takes `as="h2"`.

### Text for search engines

Only open items draw their content. When all of it must be in the page, for search engines or for text typed into a closed item, give `keepMounted`: the content of closed items stays on the page, hidden.

### Your own markup

The parts are `AccordionRoot`, `AccordionItem`, `AccordionHeading`, `AccordionTrigger`, `AccordionContent` and `AccordionIndicator`; `useAccordion` gives their attributes for your own elements.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves to the next trigger, or into open content. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Opens or closes the focused item. |
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves to the next or previous trigger. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Goes to the first or last trigger. |

Each trigger is a `button` in a heading with `aria-expanded`, and `aria-controls` while its item is open. The content is no `region` landmark: with many items open, one landmark each would crowd the list that screen readers jump through (WAI-ARIA advises against it), and the heading already names the item. Give `role="region"` and `aria-labelledby` to an `AccordionContent` yourself when a few large sections need it. A disabled item's trigger is a disabled button.

## Styling

| Part | Element | States |
|---|---|---|
| `accordion-root` | `<div>` | |
| `accordion-item` | `<div>` | `data-state="open"` / `"closed"`, `data-disabled`, `data-focus` |
| `accordion-heading` | `<h3>` | |
| `accordion-trigger` | `<button>` | `data-state`, `data-focus`, `aria-disabled` when it stays open |
| `accordion-content` | `<div>` | `data-state`, `hidden` when closed |
| `accordion-indicator` | `<span>` | `data-state`: turn a chevron with `[data-state="open"]` |

## API

<!--@include: ../.generated/accordion.md-->
