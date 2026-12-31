---
description: Panels of one page, one at a time. Arrow keys move between tabs, only the open panel is drawn unless keepMounted, and a missing tab falls back to the first.
since: 0.2.0
---

<script setup>
import { Tabs } from '@shapeon/vue/tabs'
import { sections } from '../configurators/items'
import { tabs } from '../configurators/tabs'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Tabs

Panels of one page, shown one at a time.

<Demo name="tabs-basic" />

::: code-group

<<< @/snippets/tabs-basic.tsx [React]

<<< @/snippets/tabs-basic.vue [Vue]

:::

## When to use

Use `Tabs` to split one page into parts that people do not need side by side: details, reviews, delivery. For steps that must be done in order, or for going to other pages, use links instead.

## Examples

### Try the options

Choose the tab at first, the direction and what the arrow keys do, and copy the code: only what differs from the defaults is written.

<Configurator :schema="tabs" v-slot="{ props }">
  <FreshPreview :of="Tabs" aria-label="Product" :items="sections" v-bind="props" />
</Configurator>

### Which tab is open

Without `value` or `defaultValue`, the first tab that is not disabled opens. When the open tab leaves `items`, the first one opens again. `null` means no tab is open; the keyboard still reaches the tabs.

### Content

`items` take `value`, `label`, `disabled` and the `content` of their panel. `renderItem` and `renderContent` (React), or the `item` and `content` slots (Vue), draw them your way.

### Text for search engines

Only the open panel is drawn. When the text of every panel must be in the page, for search engines or for text typed into a hidden panel, give `keepMounted`: the others stay hidden on the page.

### Manual activation

By default the arrow keys open the tab they reach. `activation="manual"` only moves the focus, and <kbd>Enter</kbd> or <kbd>Space</kbd> opens it: better when a panel loads slowly.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves into the tabs, to the open one, and on to its panel. |
| <kbd>←</kbd>, <kbd>→</kbd> | Moves to the previous or next tab (<kbd>↑</kbd> and <kbd>↓</kbd> with `orientation="vertical"`). |
| <kbd>Home</kbd>, <kbd>End</kbd> | Goes to the first or last tab. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Opens the focused tab, with `activation="manual"`. |

The tabs are a `tablist` of `tab`s, each panel a `tabpanel` named by its tab. Give the tabs a name with `aria-label`.

## Styling

| Part | Element | States |
|---|---|---|
| `tabs-root` | `<div>` | `data-orientation` |
| `tabs-list` | `<div>` | `data-orientation` |
| `tabs-trigger` | `<button>` | `data-state="active"` / `"inactive"`, `data-selected`, `data-disabled`, `data-focus` |
| `tabs-content` | `<div>` | `data-state`, `data-selected` |

## API

<!--@include: ../.generated/tabs.md-->
