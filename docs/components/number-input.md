---
description: A number, or null when empty. Limits, steps and Intl formatting such as currency; the form gets the plain number, whatever the screen shows.
since: 0.2.0
---

<script setup>
import { NumberInput } from '@shapeon/vue/number-input'
import { numberInput } from '../configurators/number-input'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# NumberInput

A number, with limits, steps and the formatting of your choice.

<Demo name="number-input-basic" />

::: code-group

<<< @/snippets/number-input-basic.tsx [React]

<<< @/snippets/number-input-basic.vue [Vue]

:::

## When to use

Use `NumberInput` for an amount that people type or step: a quantity, a price, a percent. For digits that are not an amount (a phone, a card, a code), use [MaskInput](./mask-input) or [PinInput](./pin-input): leading zeros matter there, and no one steps a phone number up.

## Examples

### Try the options

Choose how the number is written, the step of the buttons and the state, and copy the code: only what differs from the defaults is written.

<Configurator :schema="numberInput" v-slot="{ props, style }">
  <FreshPreview :of="NumberInput" label="Amount" v-bind="props" :style="style" />
</Configurator>

### The value

The value is a number, or `null` when the input is empty. `onValueChange` is called while typing too, and the value is always inside `min` and `max`. Without limits it stays inside the safe integer range, where numbers keep all their digits.

Text that is not finished yet (`1.`, `-`, `007`) is not rewritten while it means the same number. Text out of range is brought back when the input loses focus or on <kbd>Enter</kbd>.

### Formatting

`formatOptions` takes the options of `Intl.NumberFormat`: a currency, a percent, the digits after the point. `locale` comes from [`ShapeonProvider`](/guide/texts), else `en-US`, so the server and the browser write the same. Typed text is read strictly: the signs between thousands count only where they belong, so `1,5` in English is not read as 15, and a text that is no whole number gives no value.

::: code-group

```tsx [React]
<NumberInput label="Price" formatOptions={{ style: 'currency', currency: 'USD' }} defaultValue={1234.5} />
```

```vue [Vue]
<NumberInput label="Price" :format-options="{ style: 'currency', currency: 'USD' }" :default-value="1234.5" />
```

:::

### In Uzbek and Russian

With `uz` or `ru` texts, Shapeon writes and reads the number itself, the same in every browser: `1 234 567,50 so‘m`, `12,5%`. People can type `1234,5` or `1234.5`, with spaces between thousands or without. A text that could mean two numbers, such as `1,234.5`, is not read at all, rather than read wrong. See [Texts and languages](/guide/texts#numbers-in-every-browser).

### In a form

Give `name`, and the form sends the plain number through a hidden input: `price=1234.5`, never the `$1,234.50` on the screen. A form reset returns to `defaultValue`, or to the first value of a controlled input.

### Refusing a value

If your change handler keeps the old value, the input stays on it, as everywhere in Shapeon. A value from your code that is out of range is not changed; the input is marked `aria-invalid` instead.

## Accessibility

| Key | Does |
|---|---|
| <kbd>↑</kbd>, <kbd>↓</kbd> | Adds or takes away one `step`. |
| <kbd>Shift</kbd> + <kbd>↑</kbd> / <kbd>↓</kbd> | Ten steps. |
| <kbd>Alt</kbd> + <kbd>↑</kbd> / <kbd>↓</kbd> | A tenth of a step. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Goes to `min` or `max`, when they are set. |
| <kbd>Enter</kbd> | Brings the typed text into range. |

The input is a `spinbutton`. The + and − buttons are not tab stops, since the arrow keys do the same; screen readers can still press them. Their names are `incrementLabel` and `decrementLabel`; a button with words in it is named by those words.

## Styling

| Part | Element | States |
|---|---|---|
| `number-input-root` | `<div>` | `data-disabled`, `data-invalid`, `data-focus` |
| `number-input-label` | `<label>` | `data-disabled`, `data-invalid`, `data-required`, `data-focus` |
| `number-input-control` | `<div>`, around the input and buttons | `data-disabled`, `data-invalid`, `data-focus` |
| `number-input-input` | `<input>` | `data-disabled`, `data-invalid` |
| `number-input-increment-trigger` | `<button>` | `data-disabled` |
| `number-input-decrement-trigger` | `<button>` | `data-disabled` |

## API

<!--@include: ../.generated/number-input.md-->
