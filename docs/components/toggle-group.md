---
description: Buttons that stay pressed, one of them or several, such as the alignment of a text or bold and italic. One stop for Tab, the arrow keys between the buttons.
since: 0.7.0
---

<script setup>
import { ToggleGroup } from '@shapeon/vue/toggle-group'
import { alignments } from '../configurators/items'
import { toggleGroup } from '../configurators/toggle-group'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# ToggleGroup

Buttons that stay pressed: one of them, or several with `multiple`.

<Demo name="toggle-group-basic" />

::: code-group

<<< @/snippets/toggle-group-basic.tsx [React]

<<< @/snippets/toggle-group-basic.vue [Vue]

:::

## When to use

Use `ToggleGroup` for settings that take effect at once and sit close to what they change: the alignment of a text, bold and italic, a list or a grid view. It is not a form control: for a choice that a form sends, use [RadioGroup](./radio-group) or [CheckboxGroup](./checkbox-group). To switch between panels of content, use [Tabs](./tabs).

## Examples

### Try the options

Choose one pressed button or several, what a click on the pressed one does, and the direction, and copy the code: only what differs from the defaults is written.

<Configurator :schema="toggleGroup" v-slot="{ props }">
  <FreshPreview :of="ToggleGroup" aria-label="Alignment" :items="alignments" v-bind="props" />
</Configurator>

### One or several

Without `multiple`, `value` (React) or `v-model` (Vue) is one value or `null`, and a click on the pressed button leaves none pressed; `deselectable={false}` keeps one pressed. With `multiple` the value is a list, in the order of `items`. The change handler's second argument has the whole items, with your extra fields.

### Items

Each item has a `value`, a `label`, and `disabled` for a button that cannot be pressed. A value that no item has presses nothing but stays in the value, after those of the items, so it is not lost while its item has not come yet; one that is not a string or a number is left out.

### Icons

`renderItem` (React) or the `item` slot (Vue) gives a button its own content, with its state. A button with only an icon needs a name: put an `aria-label` on the element inside it, or a hidden text.

### A column

`orientation="vertical"` stands the buttons in a column, and the up and down arrows move between them.

### Your own markup

The parts are `ToggleGroupRoot` and `ToggleGroupItem`; `useToggleGroup` gives their attributes for your own elements.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves the focus into the group: to the pressed button, else the first one that can be pressed; again, out of it. |
| <kbd>→</kbd>, <kbd>←</kbd> | Next or previous button in a row, past those that cannot be pressed, and round from the last to the first (`loopFocus`). Right to left with `dir="rtl"`. |
| <kbd>↓</kbd>, <kbd>↑</kbd> | The same in a column. |
| <kbd>Home</kbd>, <kbd>End</kbd> | The first or the last button. |
| <kbd>Space</kbd>, <kbd>Enter</kbd> | Presses the focused button. |

Without `multiple` the group is a `radiogroup` of `radio` buttons with `aria-checked`; with it, a `group` of buttons with `aria-pressed`. Name the group with `aria-label` or `aria-labelledby`. The arrows move the focus without pressing, as in a toolbar.

## Styling

| Part | Element | States |
|---|---|---|
| `toggle-group-root` | `<div>` | `data-orientation`, `data-disabled` |
| `toggle-group-item` | `<button>` | `data-state="on"` / `"off"`, `data-disabled`, `data-orientation` |

The kit fills a pressed button with the accent colour, so it differs by more than a shade.

## API

<!--@include: ../.generated/toggle-group.md-->
