---
description: A label, a hint and an error around any control, wired for screen readers. Passes required, disabled and invalid to the control.
since: 0.2.0
---

# Field

A label, a hint and an error around a control, connected so that screen readers read them together.

<Demo name="field-basic" />

::: code-group

<<< @/snippets/field-basic.tsx [React]

<<< @/snippets/field-basic.vue [Vue]

:::

## When to use

Wrap every form control that needs a hint or an error in a `Field`. It works with every Shapeon control: `Input`, `Textarea`, `Select`, `NumberInput` and the others. For a control that needs only a name, its own `label` prop is enough.

## Examples

### Hint and error

`description` is a hint under the label. `error` is the message for a wrong value: when it is not empty, the field is invalid and the control is marked with `aria-invalid`. Leave `error` empty, or `undefined`, while the value is fine.

### Passing state to the control

`required`, `disabled`, `readOnly` and `invalid` on the field reach the control inside, unless the control sets them itself. The label gets `data-required` too, to draw a `*`.

::: code-group

```tsx [React]
<Field label="Email" required>
  <Input name="email" type="email" />
</Field>
```

```vue [Vue]
<Field label="Email" required>
  <Input name="email" type="email" />
</Field>
```

:::

### Your own layout

The parts let you put the label, the hint and the error where you want:

::: code-group

```tsx [React]
<FieldRoot invalid={Boolean(error)}>
  <FieldLabel>Email</FieldLabel>
  <Input name="email" />
  <FieldDescription>We never share it.</FieldDescription>
  <FieldError>{error}</FieldError>
</FieldRoot>
```

```vue [Vue]
<FieldRoot :invalid="Boolean(error)">
  <FieldLabel>Email</FieldLabel>
  <Input name="email" />
  <FieldDescription>We never share it.</FieldDescription>
  <FieldError>{{ error }}</FieldError>
</FieldRoot>
```

:::

In Vue, `label`, `description` and `error` can also be slots of `Field`.

## Accessibility

- The label points at the control (`for`), so a click on it focuses the control.
- The control has `aria-describedby` with the hint, and with the error while there is one.
- The error is announced politely (`aria-live="polite"`): it does not cut in while someone types.

## Styling

| Part | Element | States |
|---|---|---|
| `field` | `<div>` | `data-required`, `data-disabled`, `data-readonly`, `data-invalid` |
| `field-label` | `<label>` | the same |
| `field-description` | `<div>` | the same |
| `field-error` | `<div>` | |

## API

<!--@include: ../.generated/field.md-->
