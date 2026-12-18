---
description: Style Shapeon parts with data attributes, classes or Tailwind. The attributes, the states, and the CSS variables for popups.
---

# Styling

Shapeon ships no styles. Every part tells your CSS what it is and what state it is in, the same way in every adapter, so one stylesheet works for React and for Vue alike.

::: tip A ready-made look is coming
A default kit with finished styles is planned once all the components are done. See the [roadmap](/roadmap).
:::

## Parts: `data-shapeon`

Every element that Shapeon renders has `data-shapeon` with the name of its part:

```html
<div data-shapeon="select-root">
  <button data-shapeon="select-trigger" data-state="open">Toshkent</button>
</div>
```

One element can be two parts at once, such as a button that opens a dialog: `data-shapeon="button dialog-trigger"`. So match a part with `~=`, which finds one word in the list:

```css
[data-shapeon~="button"] {
  border-radius: 8px;
}
```

The names are on each component page, under **API**: the part `SelectTrigger` is `select-trigger`.

## States

States are `data-*` attributes. Most are present or absent, with no value:

| Attribute | Meaning |
|---|---|
| `data-state` | `open` / `closed`, `checked` / `unchecked` / `indeterminate`, and others named on each page |
| `data-highlighted` | the item that the keyboard or the mouse is on |
| `data-disabled` | cannot be used |
| `data-readonly` | read-only |
| `data-required` | required (also on a field's label, for a `*`) |
| `data-invalid` | the value is wrong |
| `data-loading` | a button's work is running |
| `data-focus-visible` | focused from the keyboard, on parts whose focus is on a hidden input |

```css
[data-shapeon~="select-item"][data-highlighted] {
  background: #e6edff;
}
[data-shapeon~="input"][data-invalid] {
  border-color: #b42318;
}
```

## Classes and Tailwind

`className` (React) and `class` (Vue) go on the part's element, so any CSS tool works. With Tailwind, the `data-*` variants read the states:

```tsx
<SelectTrigger className="rounded-lg border px-3 py-1.5 data-[state=open]:ring-2" />
<SelectItem item={city} className="rounded px-2 data-[highlighted]:bg-indigo-50" />
```

## Popups

Lists, menus and tooltips open in a layer over the page, in `<body>`. Their size can follow the element that opened them through two CSS variables:

| Variable | Value |
|---|---|
| `--shapeon-anchor-width` | the width of the trigger |
| `--shapeon-available-height` | the room between the trigger and the edge of the screen |

```css
[data-shapeon~="select-content"] {
  min-width: var(--shapeon-anchor-width);
  max-height: min(260px, var(--shapeon-available-height));
  overflow: auto;
}
```

Shapeon sets no inline width on a popup, so your CSS decides it without `!important`.

## Motion

Closing popups keep `data-state="closed"` until their CSS animation ends, so you can animate them out:

```css
[data-shapeon~="dialog-content"][data-state="closed"] {
  animation: fade-out 150ms forwards;
}
@media (prefers-reduced-motion: reduce) {
  [data-shapeon] {
    animation: none;
  }
}
```
