---
description: How much of a task is done, or that it is running when nobody knows how much. The length comes from CSS, and screen readers hear a text you write.
since: 0.2.0
---

# Progress

How much of a task is done.

<Demo name="progress-basic" />

::: code-group

<<< @/snippets/progress-basic.tsx [React]

<<< @/snippets/progress-basic.vue [Vue]

:::

## When to use

Use `Progress` for work that takes more than a moment: an upload, an import, steps of a long task. When nobody knows how much is left, leave out `value`, and it shows that the work runs.

## Examples

### Known and unknown

`value` between `min` and `max` (0 and 100 by default) shows how much is done. Without `value`, or with `null`, the amount is unknown: `data-state="indeterminate"`. The percent is rounded down, so 100% shows only when the work is done.

### The length from CSS

No inline `width` is set. The root has `--shapeon-progress`, a number from 0 to 100, and your CSS draws the bar from it, so your own `width` rule wins without `!important`. A ring can be drawn from the same number.

```css
[data-shapeon~="progress-range"] {
  inline-size: calc(var(--shapeon-progress) * 1%);
}
```

### What screen readers hear

`valueText` is a template: `{value} of {max} files`. It is plain text, not a function, so it works in server components too.

## Accessibility

The root is a `progressbar` named by `label` (which is drawn) or `aria-label`, with `aria-valuenow` and the `valueText`. Without a value it has no `aria-valuenow`, which tells screen readers that the amount is not known.

## Styling

| Part | Element | States |
|---|---|---|
| `progress-root` | `<div>` | `data-state="loading"` / `"complete"` / `"indeterminate"` |
| `progress-label` | `<div>` | `data-state` |
| `progress-track` | `<div>` | `data-state` |
| `progress-range` | `<div>` | `data-state` |
| `progress-value-text` | `<div>` | `data-state` |

## API

<!--@include: ../.generated/progress.md-->
