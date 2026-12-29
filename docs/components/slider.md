---
description: A number, or a range of numbers, chosen by dragging a thumb or with the keys. Works in a Field and in a form, writes numbers in the language of the texts, and draws on the server where its thumbs belong.
---

<script setup>
import { Slider } from '@shapeon/vue/slider'
import { slider } from '../configurators/slider'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# Slider

A number, or a range of two, chosen by dragging a thumb along a track or with the keys.

<Demo name="slider-basic" />

::: code-group

<<< @/snippets/slider-basic.tsx [React]

<<< @/snippets/slider-basic.vue [Vue]

:::

## When to use

Use `Slider` when the exact number matters less than where it stands between two ends: a price range in a filter, a volume, a radius on a map. When people know the number they want, use [NumberInput](./number-input), which they can type into.

## Examples

### Try the options

Choose one number or a range, the step, the marks and the thumb, and copy the code: only what differs from the defaults is written.

<Configurator :schema="slider" v-slot="{ props, style }">
  <FreshPreview :of="Slider" aria-label="Volume" style="inline-size: min(100%, 18rem)" v-bind="props" :style="style" />
</Configurator>

### One number or a range

`value` (React) or `v-model` (Vue) is a number for one thumb and a list for several: `[100, 400]` draws two thumbs, and the change handler gets back the shape it was given. Without a value the thumb stands at `min`.

### Limits and steps

`min` and `max` default to 0 and 100, `step` to 1. <kbd>Page Up</kbd> and <kbd>Page Down</kbd> move by `largeStep`. With two thumbs, `minStepsBetweenThumbs` keeps that many steps between them.

### Numbers in their language

The value that screen readers hear, the value text and the marks are written in the language of the texts (`uz`: `1 000 so‘m`), with `formatOptions` as in `Intl.NumberFormat`: `{ style: 'currency', currency: 'UZS' }`, `{ style: 'percent' }`. The form gets the plain number.

### When the change is done

`onValueChange` (React) or `update:modelValue` (Vue) comes at each step of a drag. `onValueChangeEnd` (React) or `valueChangeEnd` (Vue) comes once, when the drag or the key press ends: the moment for a request to a server.

### Marks and the value

`marks` draws marks on the track with their numbers, and `showValue` writes the value next to it. With the parts, `SliderMarker` and `SliderValueText` take your own content.

### In a form

With `name`, the form sends each thumb's number under it: `price=100&price=400`. `disabled` sends nothing; `readOnly` (`readonly` in Vue) shows the value and sends it, but the thumbs do not move.

### Your own markup

The parts are `SliderRoot`, `SliderLabel`, `SliderControl`, `SliderTrack`, `SliderRange`, `SliderThumb`, `SliderValueText`, `SliderMarkerGroup` and `SliderMarker`; `useSlider` gives their attributes for your own elements.

## Accessibility

| Key | Does |
|---|---|
| <kbd>←</kbd>, <kbd>→</kbd>, <kbd>↓</kbd>, <kbd>↑</kbd> | Moves the focused thumb by one step. |
| <kbd>Page Down</kbd>, <kbd>Page Up</kbd> | Moves it by `largeStep`. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Moves it to its lowest or highest value. |

Each thumb is a `slider` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and the written value in `aria-valuetext`. In a `Field` the label names it, and the hint and the error describe it. The two thumbs of a range add their own names after the label: "Price, Minimum" and "Price, Maximum", from the texts, or `thumbLabels`. Outside a `Field`, give `aria-label`.

## Styling

| Part | Element | States |
|---|---|---|
| `slider-root` | `<div>` | `data-orientation`, `data-disabled`, `data-readonly`, `data-invalid`, `data-dragging` |
| `slider-label` | `<label>` | |
| `slider-control` | `<div>` | `data-orientation` |
| `slider-track` | `<div>` | `data-orientation` |
| `slider-range` | `<div>` | `data-orientation` |
| `slider-thumb` | `<div>` | `data-index`, `data-focus`, `data-dragging` |
| `slider-value-text` | `<span>` | |
| `slider-marker-group` | `<div>` | |
| `slider-marker` | `<span>` | `data-state="under-value"` / `"over-value"` / `"at-value"` |

A thumb's centre stands on its value: leave half a thumb of room at each end of the control, as the kit does with `--shapeon-slider-thumb`.

The marks stand out of the flow, each where its value is. Beside an upright slider the kit keeps room for four digits; for longer marks, such as prices, give `slider-marker-group` a wider `min-inline-size`.

## API

<!--@include: ../.generated/slider.md-->
