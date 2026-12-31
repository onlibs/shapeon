---
description: An on-or-off setting that takes effect at once. Always true or false, sends its value with a form, and screen readers hear it as a switch.
since: 0.2.0
---

# Switch

An on-or-off setting that takes effect at once.

<Demo name="switch-basic" />

::: code-group

<<< @/snippets/switch-basic.tsx [React]

<<< @/snippets/switch-basic.vue [Vue]

:::

## When to use

Use `Switch` when the change happens as soon as it is flipped: notifications, dark mode. When the choice waits for a button ("I agree"), use [Checkbox](./checkbox).

## Examples

### Checked

`checked` is always `true` or `false`. `defaultChecked` sets the first state; `checked` with `onCheckedChange` (`v-model` in Vue) keeps it in your state.

### In a form

Give `name`, and the form sends `value` while it is on: `on` by default. Nothing is sent while it is off.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Space</kbd> | Turns it on or off. |

A hidden native input with `role="switch"` takes the focus, so screen readers say "switch, on". The label is part of the switch.

## Styling

| Part | Element | States |
|---|---|---|
| `switch-root` | `<label>` | `data-state="checked"` / `"unchecked"`, `data-disabled`, `data-readonly`, `data-invalid`, `data-focus-visible`, `data-hover` |
| `switch-control` | `<span>`, the track | the same |
| `switch-thumb` | `<span>`, the knob | the same |
| `switch-label` | `<span>` | the same |
| `switch-input` | `<input>`, hidden | |

## API

<!--@include: ../.generated/switch.md-->
