---
description: Text in a fixed shape, such as a phone or a card number. The value and the form get only the typed characters; an unfinished mask stops the form.
since: 0.2.0
---

<script setup>
import { MaskInput } from '@shapeon/vue/mask-input'
import { maskInput } from '../configurators/mask-input'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# MaskInput

Text in a fixed shape: a phone, a card number, a document number.

<Demo name="mask-input-basic" />

::: code-group

<<< @/snippets/mask-input-basic.tsx [React]

<<< @/snippets/mask-input-basic.vue [Vue]

:::

## When to use

Use `MaskInput` when every value has the same shape and the signs between the characters are always the same. For an amount, use [NumberInput](./number-input). For a short code in boxes, use [PinInput](./pin-input).

## Examples

### Try the options

Choose a mask and type into it, and copy the code: the mask is always written, the rest only where it differs from the defaults.

<Configurator :schema="maskInput" v-slot="{ props, style }">
  <FreshPreview :of="MaskInput" aria-label="Number" v-bind="props" :style="style" />
</Configurator>

### The mask

| Sign | Takes |
|---|---|
| `#` | a digit |
| `A` | a letter |
| `*` | a letter or a digit |
| `\` | writes the next sign as it is |
| anything else | is written as it is |

::: code-group

```tsx [React]
<MaskInput mask="+998 (##) ###-##-##" />   // a phone
<MaskInput mask="#### #### #### ####" />    // a card
<MaskInput mask="AA-####" />                // two letters, then four digits
```

```vue [Vue]
<MaskInput mask="+998 (##) ###-##-##" />   <!-- a phone -->
<MaskInput mask="#### #### #### ####" />    <!-- a card -->
<MaskInput mask="AA-####" />                <!-- two letters, then four digits -->
```

:::

### The value

The value is only what was typed into the places of the mask: `901234567`, not `+998 (90) 123-45-67`. A value from your code or the server may come with the signs (`+998 (90) 123-45-67`, `+998901234567`); the signs are taken off. `onValueChange` gives `details.complete` too.

### In a form

Give `name`, and the form sends the typed characters through a hidden input. An unfinished value stops the form: the visible input has a `pattern` made from the mask, and the browser shows its own message. An empty input stops it only with `required`.

### Editing

Typing in the middle, replacing a selection and pasting keep the caret where it belongs. Deleting a sign of the mask deletes the typed character next to it. A pasted full number drops the code in front of it (`+998`).

## Accessibility

It is a plain text input, so every key works as in one. Name it with a `Field`, a `<label for>` or `aria-label`, and show the shape in a `placeholder` or a description.

## Styling

| Part | Element | States |
|---|---|---|
| `mask-input` | `<input>` | `data-disabled`, `data-readonly`, `data-invalid` |

## API

<!--@include: ../.generated/mask-input.md-->
