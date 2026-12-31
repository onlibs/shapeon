---
description: Several choices under one name. The form sends every ticked value, in the order of the items; numbers come back as numbers.
since: 0.2.0
---

# CheckboxGroup

Several choices under one name.

<Demo name="checkbox-group-basic" />

::: code-group

<<< @/snippets/checkbox-group-basic.tsx [React]

<<< @/snippets/checkbox-group-basic.vue [Vue]

:::

## When to use

Use `CheckboxGroup` when any number of choices can be picked from a short list: days, topics, permissions. For exactly one, use [RadioGroup](./radio-group), or [Select](./select) for a longer list.

## Examples

### The value

The value is an array of the ticked items' values, always in the order of `items`, whatever order they were ticked in. A number value comes back as a number.

### In a form

Give `name`, and the form sends each ticked value under it: `days=1&days=3`. A form reset returns to `defaultValue`, or to the first value of a controlled group.

`required` marks the group with `data-required`, but HTML has no rule for "at least one": check that in your code before sending.

### Your own checkboxes

Without `items`, put your own `Checkbox` elements inside `CheckboxGroupRoot`, each with a `value`. A checkbox with `checked` instead, such as an "All" box, can stand in the group without being part of its value.

::: code-group

```tsx [React]
<CheckboxGroupRoot name="chores" value={chosen} onValueChange={setChosen}>
  <CheckboxGroupLabel>Chores</CheckboxGroupLabel>
  <Checkbox value="dishes">Dishes</Checkbox>
  <Checkbox value="laundry">Laundry</Checkbox>
</CheckboxGroupRoot>
```

```vue [Vue]
<CheckboxGroupRoot v-model="chosen" name="chores">
  <CheckboxGroupLabel>Chores</CheckboxGroupLabel>
  <Checkbox value="dishes">Dishes</Checkbox>
  <Checkbox value="laundry">Laundry</Checkbox>
</CheckboxGroupRoot>
```

:::

### Side by side

`orientation="horizontal"` sets `data-orientation` for your CSS.

## Accessibility

Each checkbox is a tab stop of its own, and <kbd>Space</kbd> ticks the focused one. The group is a `group` named by its label, or by the label of the `Field` it is in.

## Styling

| Part | Element | States |
|---|---|---|
| `checkbox-group-root` | `<div>` | `data-orientation`, `data-disabled`, `data-invalid`, `data-required` |
| `checkbox-group-label` | `<div>` | |

Each item is a [Checkbox](./checkbox#styling), with its own parts.

## API

<!--@include: ../.generated/checkbox-group.md-->
