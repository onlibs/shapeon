---
description: One choice from a few, all of them visible. Arrow keys move the choice, the form sends the item's value, and items can carry your own fields.
since: 0.2.0
---

# RadioGroup

One choice from a few, all of them on the screen.

<Demo name="radio-group-basic" />

::: code-group

<<< @/snippets/radio-group-basic.tsx [React]

<<< @/snippets/radio-group-basic.vue [Vue]

:::

## When to use

Use `RadioGroup` for two to five choices that people should compare at a glance: a delivery method, a plan. With more choices, use [Select](./select). For several at once, use [CheckboxGroup](./checkbox-group).

## Examples

### Items with more in them

`items` take `value`, `label` and `disabled`, plus your own fields. The change handler gives the whole item as its second argument, and `renderItem` (React) or the `item` slot (Vue) draws its content.

### In a form

Give `name`, and the form sends the selected value. `required` stops the form while nothing is selected. A form reset returns to `defaultValue`. A read-only group is sent but cannot be changed.

### Side by side

`orientation="horizontal"` sets `data-orientation` for your CSS.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves into the group, to the selected item or the first one, and out of it. |
| <kbd>↓</kbd> <kbd>→</kbd>, <kbd>↑</kbd> <kbd>←</kbd> | Moves to the next or previous item and selects it. |
| <kbd>Space</kbd> | Selects the focused item. |

The group is a `radiogroup` named by its label. `aria-*` attributes go to the group; `autoFocus` focuses the selected item, or the first.

## Styling

| Part | Element | States |
|---|---|---|
| `radio-group-root` | `<div>` | `data-orientation`, `data-disabled`, `data-invalid`, `data-required` |
| `radio-group-label` | `<div>` | the same |
| `radio-group-item` | `<label>` | `data-state="checked"` / `"unchecked"`, `data-disabled`, `data-focus-visible` |
| `radio-group-item-control` | `<span>`, the circle | the same |
| `radio-group-item-label` | `<span>` | the same |
| `radio-group-item-input` | `<input type="radio">`, hidden | |

## API

<!--@include: ../.generated/radio-group.md-->
