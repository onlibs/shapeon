---
description: A yes-or-no choice. Always true or false, with a separate partly-checked state, a label that is part of it, and the value it sends with a form.
since: 0.2.0
---

# Checkbox

A yes-or-no choice, with its label.

<Demo name="checkbox-basic" />

::: code-group

<<< @/snippets/checkbox-basic.tsx [React]

<<< @/snippets/checkbox-basic.vue [Vue]

:::

## When to use

Use `Checkbox` for one choice that the user confirms later, with a button: "I agree", "Remember me". For a setting that takes effect at once, use [Switch](./switch). For several choices under one name, use [CheckboxGroup](./checkbox-group).

## Examples

### Checked and partly checked

`checked` is always `true` or `false`, so `onCheckedChange={setChecked}` needs no extra check. "Partly checked", as for an "All" box when only some are, is a separate `indeterminate`: it changes how the box looks and what screen readers hear, not the value.

### In a form

Give `name`, and the form sends `value` while the box is checked: `on` by default, as in HTML. Nothing is sent while it is not checked. `required` stops the form until it is checked.

::: code-group

```tsx [React]
<Checkbox name="terms" required>I agree to the terms</Checkbox>
```

```vue [Vue]
<Checkbox name="terms" required>I agree to the terms</Checkbox>
```

:::

### The mark in the box

The box is a `span` that you draw with CSS from `data-state`. To put an icon in it, give `indicator` (React) or the `indicator` slot (Vue).

### Inside a group

A `Checkbox` with a `value` inside a [CheckboxGroup](./checkbox-group) belongs to the group: it takes its state, `name` and `disabled` from it.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Space</kbd> | Checks or unchecks the box. |

The label is part of the checkbox, so a click on the text works too. A hidden native checkbox takes the focus, and screen readers hear it as one; with `indeterminate` they hear "mixed".

## Styling

| Part | Element | States |
|---|---|---|
| `checkbox-root` | `<label>` | `data-state`, `data-disabled`, `data-readonly`, `data-invalid`, `data-required`, `data-focus-visible`, `data-hover` |
| `checkbox-control` | `<span>`, the box | the same |
| `checkbox-indicator` | `<span>`, the mark | the same |
| `checkbox-label` | `<span>` | the same |
| `checkbox-input` | `<input type="checkbox">`, hidden | |

`data-state` is `checked`, `unchecked` or `indeterminate`.

## API

<!--@include: ../.generated/checkbox.md-->
