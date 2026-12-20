---
description: A grey shape in the place of content that is still loading. Screen readers skip it. Only a look, drawn by the kit.
---

# Skeleton

A grey shape in the place of content that is still loading.

<Demo name="skeleton-basic" />

::: code-group

<<< @/snippets/skeleton-basic.tsx [React]

<<< @/snippets/skeleton-basic.vue [Vue]

:::

## When to use

Use `Skeleton` where the shape of the content is known before it comes: a line of text, a picture, a row. The page then does not jump when the content arrives. For a wait with no known shape, use a spinner or [Progress](./progress).

## Examples

### Size and shape

A skeleton takes its size from your CSS or `style`, such as `inline-size: 60%` for a line, or a square with `border-radius: 50%` for an avatar.

## Accessibility

A skeleton has `aria-hidden="true"`: screen readers skip it. Tell them that the region is loading with `aria-busy="true"` on it, and take it off when the content is there.

## Styling

| Part | Element | States |
|---|---|---|
| `skeleton` | `<span>` | |

## API

<!--@include: ../.generated/skeleton.md-->
