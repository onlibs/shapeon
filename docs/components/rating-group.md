---
description: A rating with stars, chosen with the pointer or the arrow keys, in halves if you like. Works in a Field and in a form, asks for a rating when required, and names its stars in the language of the texts.
---

<script setup>
import { RatingGroup } from '@shapeon/vue/rating-group'
import { ratingGroup } from '../configurators/rating-group'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# RatingGroup

A rating with stars, chosen with the pointer or the arrow keys.

<Demo name="rating-group-basic" />

::: code-group

<<< @/snippets/rating-group-basic.tsx [React]

<<< @/snippets/rating-group-basic.vue [Vue]

:::

## When to use

Use `RatingGroup` for a score on a short scale: a review of a product, of a courier, of a call. For a choice between named options, use [RadioGroup](./radio-group); for a number on a long scale, [Slider](./slider).

## Examples

### Try the options

Choose how many stars, a rating at first, halves and the look of a star, and copy the code: only what differs from the defaults is written.

<Configurator :schema="ratingGroup" v-slot="{ props, style }">
  <FreshPreview :of="RatingGroup" label="Your rating" v-bind="props" :style="style" />
</Configurator>

### The rating

`value` (React) or `v-model` (Vue) is a number from 1 to `count`, or `null` for none. The change handler gets `null` when the rating is gone: the arrow keys went below the first star, or the form was reset. A value outside the stars comes down to the last one; one that is not a number is none.

### Stars and halves

`count` sets how many stars there are: 5 by default, a whole number from 1 to 100. With `allowHalf` the first half of a star chooses half of it, and the arrow keys move by halves; a value such as 3.3 snaps to 3.5. Without it, it snaps to a whole star.

### What the pointer shows

While the pointer is over the stars they show the rating a click would choose. `hoveredValue` from the hook tells it, for words such as "Good" next to the stars.

### In a form

With `name`, the form sends the rating under it: `rating=3.5`. With no rating it sends nothing, as a radio group with none chosen. `required` stops the form while there is no rating, and the browser asks for one in its own words. `disabled` sends nothing; `readOnly` (`readonly` in Vue) shows the rating and sends it, but it cannot change.

### Your own markup

The parts are `RatingGroupRoot`, `RatingGroupLabel`, `RatingGroupControl` and `RatingGroupItem`; `useRatingGroup` gives their attributes for your own elements. `RatingGroupControl` holds the input the form sends: keep it around the stars.

## Accessibility

| Key | Does |
|---|---|
| <kbd>→</kbd>, <kbd>↓</kbd> | Raises the rating by a star, or a half with `allowHalf`. |
| <kbd>←</kbd>, <kbd>↑</kbd> | Lowers it; below the first star there is none. |
| <kbd>Home</kbd>, <kbd>End</kbd> | One star, or every star. |
| <kbd>Space</kbd> | Chooses the focused star when there is no rating yet. |

The stars are a `radiogroup` of `radio` elements, and only the star of the rating takes the focus with <kbd>Tab</kbd>. Each star is named for screen readers from the texts: "3 stars", "3,5 yulduz", "2 звезды". In a `Field` the label names the group, a click on it moves the focus to the stars, and the hint and the error describe it. Outside a `Field`, give `label` or `aria-label`.

## Styling

| Part | Element | States |
|---|---|---|
| `rating-group-root` | `<div>` | `data-disabled`, `data-readonly`, `data-invalid` |
| `rating-group-label` | `<label>` | `data-disabled`, `data-readonly`, `data-invalid` |
| `rating-group-control` | `<div>` | `data-disabled`, `data-readonly`, `data-invalid` |
| `rating-group-item` | `<span>` | `data-highlighted`, `data-half`, `data-checked`, `data-disabled`, `data-readonly` |
| `rating-group-input` | `<input>` | |

An empty `rating-group-item` is drawn by the kit; put your own icon in it and draw it with `data-highlighted`, and `data-half` for a half. The kit draws an empty star as an outline, as visible as the border of a field, and a filled one solid. Change them with `--shapeon-rating-size`, `--shapeon-rating-fill`, `--shapeon-rating-empty` and the shape with `--shapeon-icon-star` and `--shapeon-icon-star-outline`.

## API

<!--@include: ../.generated/rating-group.md-->
