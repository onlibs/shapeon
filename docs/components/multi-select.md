---
description: Choose several items from a list. Sends every selected value under one name, keeps them in the order of the items, and stays open while you pick.
---

# MultiSelect

Choose several items from a list.

<Demo name="multi-select-basic" />

::: code-group

<<< @/snippets/multi-select-basic.tsx [React]

<<< @/snippets/multi-select-basic.vue [Vue]

:::

## When to use

Use `MultiSelect` when several of a few dozen choices can be picked and the page has no room to show them all. With a handful of choices that should all stay visible, use [CheckboxGroup](./checkbox-group). For one choice, use [Select](./select).

## Examples

### The value

The value is a list of the `value`s of the selected `items`, always in the order of `items`, whatever order they were picked in. A number stays a number. Nothing selected is `[]`. The change handler gives the selected items, with your own fields, as its second argument.

A value whose item is not in `items` yet, such as one from a server list that is still loading, is kept: it stays at the end of the value after other changes, but is not shown on the trigger.

### Picking

The list stays open after each pick, so that several can be picked at once. <kbd>Esc</kbd>, <kbd>Tab</kbd> or a click outside closes it. The trigger shows the labels of the selected items, joined with commas, or the placeholder.

The simple form takes `renderItem` (React) or an `item` slot (Vue) for the content of the items. For your own markup, use the parts, as in [Select](./select#custom-content-of-the-items).

### In a form

Give `name`, and the form sends every selected value under it (`days=1&days=3`), through a hidden `<select multiple>`. `required` stops the form until at least one item is selected, and the browser points at the trigger. A form reset returns to `defaultValue`, or to the first value of a controlled select. If your change handler refuses a pick, the old selection stays.

### Inside a Field

Leave out `label` inside a `Field`: the field's label names the trigger, and a click on it moves focus there.

## Accessibility

With focus on the trigger, while the list is closed:

| Key | Does |
|---|---|
| <kbd>Enter</kbd>, <kbd>Space</kbd>, <kbd>↓</kbd>, <kbd>↑</kbd> | Opens the list. |

Unlike in Select, arrows, <kbd>Home</kbd>, <kbd>End</kbd> and letters do not change the value of a closed list: with several values, there is no "next" one.

While the list is open:

| Key | Does |
|---|---|
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves the highlight. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves the highlight to the first or last item. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Selects the highlighted item, or takes it out. The list stays open. |
| Letters | Moves the highlight to the item whose label starts with them. |
| <kbd>Esc</kbd> | Closes the list; focus goes back to the trigger. |
| <kbd>Tab</kbd> | Closes the list and moves on. |

The trigger is a `combobox`, and the list a `listbox` that says it takes several items (`aria-multiselectable`). Disabled items are skipped.

## Styling

| Part | Element | States |
|---|---|---|
| `multi-select-root` | `<div>` | `data-invalid`, `data-readonly` |
| `multi-select-label` | `<label>` | `data-disabled`, `data-invalid`, `data-readonly`, `data-required` |
| `multi-select-trigger` | `<button>` | `data-state="open"` / `"closed"`, `data-placeholder-shown`, `data-disabled`, `data-invalid`, `data-readonly` |
| `multi-select-value` | `<span>` | `data-disabled`, `data-invalid`, `data-focus` |
| `multi-select-positioner` | `<div>` | |
| `multi-select-content` | `<div>` | `data-state` |
| `multi-select-item` | `<div>` | `data-highlighted`, `data-state="checked"` / `"unchecked"`, `data-disabled` |
| `multi-select-item-indicator` | `<span>` | `data-state`; `hidden` unless its item is selected |

The list follows the trigger's width through `--shapeon-anchor-width`, as in [Select](./select#position-of-the-list).

## API

<!--@include: ../.generated/multi-select.md-->
