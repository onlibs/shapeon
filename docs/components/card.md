---
description: A box that groups one thing on the page, with a title, a description and actions. Only a look, drawn by the kit.
since: 0.2.2
---

# Card

A box that groups one thing on the page: an order, a setting, a person.

<Demo name="card-basic" />

::: code-group

<<< @/snippets/card-basic.tsx [React]

<<< @/snippets/card-basic.vue [Vue]

:::

## When to use

Use `Card` to set one thing apart from the rest of the page. It has no behaviour: it is only a look. The [kit](/guide/kit) draws it; without the kit it is a plain element with names for your CSS.

## Examples

### With the parts

The parts put the title, the description and the footer where you want. The title can be a heading of the right level, and the card a `section` or an `article`:

::: code-group

```tsx [React]
<CardRoot as="article">
  <CardHeader>
    <CardTitle as="h2">Order 1024</CardTitle>
    <CardDescription>Placed on 18.12.2026.</CardDescription>
  </CardHeader>
  <p>Delivery to Tashkent by courier.</p>
  <CardFooter>
    <Button>Open</Button>
  </CardFooter>
</CardRoot>
```

```vue [Vue]
<CardRoot as="article">
  <CardHeader>
    <CardTitle as="h2">Order 1024</CardTitle>
    <CardDescription>Placed on 18.12.2026.</CardDescription>
  </CardHeader>
  <p>Delivery to Tashkent by courier.</p>
  <CardFooter>
    <Button>Open</Button>
  </CardFooter>
</CardRoot>
```

:::

## Accessibility

A card is a `<div>`. Give it `as="section"` with a heading inside, or `as="article"` for a piece that stands on its own, when that is what it is on the page. The title is a `<div>` until you give it `as="h2"` or another level.

## Styling

| Part | Element | States |
|---|---|---|
| `card` | `<div>` | |
| `card-header` | `<div>` | |
| `card-title` | `<div>` | |
| `card-description` | `<div>` | |
| `card-footer` | `<div>` | |

## API

<!--@include: ../.generated/card.md-->
