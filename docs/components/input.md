---
description: A text input with a value and a change handler that give the text, v-model in Vue, and the field's state inside a Field.
since: 0.2.0
---

# Input

A text input. It is a plain `<input>`, with a change handler that gives you the text and the state of the `Field` it is in.

<Demo name="input-basic" />

::: code-group

<<< @/snippets/input-basic.tsx [React]

<<< @/snippets/input-basic.vue [Vue]

:::

## When to use

Use `Input` for one line of free text: a name, an email, a search. For several lines, use [Textarea](./textarea). For numbers, a phone number or a code, use [NumberInput](./number-input), [MaskInput](./mask-input) or [PinInput](./pin-input): they keep the value clean and send it without the formatting.

## Examples

### Controlled and uncontrolled

`defaultValue` sets the first text, and a form reset returns to it. `value` with `onValueChange` (`v-model` in Vue) keeps the text in your state. `onValueChange` gets the text; `onChange` still works as on a plain `<input>`.

::: code-group

```tsx [React]
<Input name="city" defaultValue="Toshkent" />
<Input name="city" value={city} onValueChange={setCity} />
```

```vue [Vue]
<Input name="city" default-value="Toshkent" />
<Input v-model="city" name="city" />
```

:::

In Vue, `v-model.trim` and `v-model.number` work as on a plain `<input>`.

### Every input attribute

Every attribute of `<input>` works: `type`, `placeholder`, `autoComplete`, `inputMode`, `maxLength`, `pattern`.

## Accessibility

Name the input with a `Field`, a `<label for>`, or `aria-label`. Inside a `Field`, the input gets its id, its `aria-describedby` and `aria-invalid` from the field.

## Styling

| Part | Element | States |
|---|---|---|
| `input` | `<input>` | `data-disabled`, `data-readonly`, `data-invalid` |

## API

<!--@include: ../.generated/input.md-->
