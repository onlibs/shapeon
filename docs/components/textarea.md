---
description: Accessible textarea for React and Vue that can grow with its text. A value and change handler, v-model in Vue, and the state of a Field.
since: 0.2.0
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

Its corner can still be dragged, when your CSS gives it `resize` (the kit does). A drag follows the pointer and goes no lower than the text. The height it is dragged to stays as its least, and more text grows it past that; dragged back down to the text, it follows the text again.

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
