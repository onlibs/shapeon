---
description: Several lines of text, as a plain textarea, that can grow with its text. A value and change handler that give the text, v-model in Vue, and the state of a Field.
---

# Textarea

Several lines of text. It is a plain `<textarea>`, and it can grow with what is typed.

<Demo name="textarea-basic" />

::: code-group

<<< @/snippets/textarea-basic.tsx [React]

<<< @/snippets/textarea-basic.vue [Vue]

:::

## When to use

Use `Textarea` for text that can take more than one line: a note, a message, an address. For one line, use [Input](./input).

## Examples

### Growing with the text

`autoResize` makes the textarea as high as its text: from `rows` lines at least, up to the `max-height` that your CSS gives it. Past that it scrolls.

### Controlled and uncontrolled

As with `Input`: `defaultValue` sets the first text, and a form reset returns to it. `value` with `onValueChange` (`v-model` in Vue) keeps the text in your state. Every attribute of `<textarea>` works: `rows`, `maxLength`, `placeholder`, `name`.

## Accessibility

Name it with a `Field`, a `<label for>`, or `aria-label`. Inside a `Field` it gets its id, its `aria-describedby` and `aria-invalid` from the field.

## Styling

| Part | Element | States |
|---|---|---|
| `textarea` | `<textarea>` | `data-disabled`, `data-readonly`, `data-invalid` |

## API

<!--@include: ../.generated/textarea.md-->
