---
description: Choose one item from a list. Sends the item's value with a form, works with the keyboard and screen readers, and comes as one element, as parts or as a hook.
---

# Select

Choose one item from a short list.

<Demo name="select-basic" />

::: code-group

<<< @/snippets/select-basic.tsx [React]

<<< @/snippets/select-basic.vue [Vue]

:::

## When to use

Use `Select` when there are a few to a few dozen choices and only one is picked. With many choices, or when people know what they look for, a list they can type into is faster: [Combobox](./combobox). With two to five choices that should all be visible, use [RadioGroup](./radio-group).

## Examples

### Items

`items` is a list of objects with `value`, `label` and, for a choice that cannot be picked, `disabled`. Keep your own fields: the change handler gives you the whole item as its second argument.

```tsx
<Select
  items={cities}
  value={city}
  onValueChange={(value, { item }) => setRegion(item?.region ?? null)}
/>
```

A number value comes back as a number. `null` means nothing is selected.

### Custom content of the items

Use the parts when an item needs more than its label. `SelectContent` without children shows every item; with children, the items are yours.

<Demo name="select-parts" />

::: code-group

<<< @/snippets/select-parts.tsx [React]

<<< @/snippets/select-parts.vue [Vue]

:::

The simple form takes `renderItem` (React) or an `item` slot (Vue) for the same, without the parts.

### In a form

Give `name`, and the form sends the selected item's `value`. Nothing is sent while nothing is selected. `required` stops the form until something is selected, and the browser points at the select. A form reset returns to `defaultValue`.

### Inside a Field

Leave out `label` inside a `Field`: the field's label names the select, and a click on it moves focus to the trigger.

```tsx
<Field label="City" description="Where we deliver.">
  <Select name="city" items={cities} />
</Field>
```

### Position of the list

The list opens below the trigger and flips when there is no room. `placement` and `offset` change that. Its size follows the trigger through `--shapeon-anchor-width` and `--shapeon-available-height` (see [Styling](/guide/styling#popups)).

## Accessibility

With focus on the trigger, while the list is closed:

| Key | Does |
|---|---|
| <kbd>Enter</kbd>, <kbd>Space</kbd>, <kbd>↓</kbd>, <kbd>↑</kbd> | Opens the list. |
| <kbd>←</kbd>, <kbd>→</kbd> | Selects the previous or next item, without opening. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Selects the first or last item. |
| Letters | Selects the item whose label starts with them. |

While the list is open:

| Key | Does |
|---|---|
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves the highlight. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves the highlight to the first or last item. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Selects the highlighted item and closes the list. |
| Letters | Moves the highlight to the item whose label starts with them. |
| <kbd>Esc</kbd> | Closes the list; focus goes back to the trigger. |
| <kbd>Tab</kbd> | Closes the list and moves on. |

The trigger is a `combobox` with the selected label as its value, and the list is a `listbox`. Disabled items are skipped.

## Styling

| Part | Element | States |
|---|---|---|
| `select-root` | `<div>` | `data-invalid`, `data-readonly` |
| `select-label` | `<label>` | `data-disabled`, `data-invalid`, `data-readonly`, `data-required` |
| `select-trigger` | `<button>` | `data-state="open"` / `"closed"`, `data-placeholder-shown`, `data-disabled`, `data-invalid`, `data-readonly` |
| `select-value` | `<span>` | `data-disabled`, `data-invalid`, `data-focus` |
| `select-positioner` | `<div>` | |
| `select-content` | `<div>` | `data-state` |
| `select-item` | `<div>` | `data-highlighted`, `data-state="checked"` / `"unchecked"`, `data-disabled` |
| `select-item-indicator` | `<span>` | `data-state`; `hidden` unless its item is selected |

## API

<!--@include: ../.generated/select.md-->
