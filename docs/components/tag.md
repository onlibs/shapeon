---
description: A short label next to something, such as a status or a category, in one of six colours. Only a look, drawn by the kit.
---

# Tag

A short label next to something: a status, a category.

<Demo name="tag-basic" />

::: code-group

<<< @/snippets/tag-basic.tsx [React]

<<< @/snippets/tag-basic.vue [Vue]

:::

## When to use

Use `Tag` for a word or two that describe something next to them. It has no behaviour: it is only a look. To take tags out or add them while typing, a tags input will come after 1.0.

## Examples

### Colours

`type` is `accent`, `info`, `success`, `warning` or `error`, and your CSS sees it as `data-type`. Without it, the tag is grey.

## Accessibility

A colour means nothing to a screen reader, and some people do not see it: let the word say it too, such as "Paid" or "Late", not only green or red.

## Styling

| Part | Element | States |
|---|---|---|
| `tag` | `<span>` | `data-type` |

## API

<!--@include: ../.generated/tag.md-->
