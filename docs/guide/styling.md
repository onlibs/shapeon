---
description: Style Shapeon parts with data attributes, classes or Tailwind. The attributes, the states, and the CSS variables for popups.
---

# Styling

Shapeon ships no styles. Every part tells your CSS what it is and what state it is in, the same way in every adapter, so one stylesheet works for React and for Vue alike.

::: tip A ready look
For finished styles with no work, import the [kit](./kit). This page is for styling the parts yourself, over the kit or without it.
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

::: code-group

```tsx [React]
<SelectTrigger className="rounded-lg border px-3 py-1.5 data-[state=open]:ring-2" />
<SelectItem item={city} className="rounded px-2 data-[highlighted]:bg-indigo-50" />
```

```vue [Vue]
<SelectTrigger class="rounded-lg border px-3 py-1.5 data-[state=open]:ring-2" />
<SelectItem :item="city" class="rounded px-2 data-[highlighted]:bg-indigo-50" />
```

:::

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

## The styles Shapeon sets

Shapeon draws no looks. A few parts get an inline style only because they would not work without it:

| Part | Style | Why |
|---|---|---|
| Popups: `*-positioner` | the position from Floating UI, `--shapeon-anchor-width`, `--shapeon-available-height` | the list stays next to its trigger |
| Checkbox, Switch, RadioGroup items: the `<label>` | `position: relative` | the hidden input lies over the label, so the browser's "fill this in" bubble points at it |
| Their hidden input | over the label, unseen | a click anywhere on the label counts |
| Select, MultiSelect: the hidden `<select>` | `align-self: end` | the "fill this in" bubble hangs below it, not over the trigger |
| `toaster` | `position: fixed`, at the edge of `placement`, in a column, `pointer-events: none` | toasts stay on screen, the newest at the edge, and the page under the empty region still works |
| `toast-root` | `pointer-events: auto`, `--shapeon-toast-index`, `--shapeon-toast-duration` | a toast takes clicks; the variables are for your motion |
| Select, MultiSelect: their status | out of sight | words for screen readers only |
| Progress: the root | `--shapeon-progress` | the length of the bar, for your CSS |
| Textarea with `autoResize` | its `height` as you type, and `overflow-y` | it grows with the text; turn `autoResize` off to set the height yourself |

Your `style` wins over these: Shapeon puts yours over its own, property by property, and keeps the rest; a property you leave `undefined` keeps Shapeon's. On a positioner that includes the place of the popup: change it there only to put the popup somewhere else on purpose. A class cannot beat an inline style, so use `style` for these few properties, or the variables they read: the toaster is above everything through `--shapeon-toaster-z-index`.

::: code-group

```tsx [React]
// Your own position for a checkbox, on a label that is already positioned.
<Checkbox style={{ position: 'absolute', top: 8 }}>Remember me</Checkbox>
```

```vue [Vue]
<!-- Your own position for a checkbox, on a label that is already positioned. -->
<Checkbox :style="{ position: 'absolute', top: '8px' }">Remember me</Checkbox>
```

:::

## Signs and icons

Every sign that a component draws is a part with a default: `‹` and `›` of a calendar and of the pages, `…`, `+` and `−`, `×` of a toast, `–` between two dates. In parts, give the part your icon as its children. In the simple forms, give it under the part's name: a prop in React, a slot in Vue. The buttons keep their names for screen readers from the [texts](/guide/texts), so an icon needs no words.

::: code-group

```tsx [React]
<NumberInput label="Count" increment={<Plus />} decrement={<Minus />} />
<Pagination pageCount={20} previous={<ChevronLeft />} next={<ChevronRight />} />
<Toaster close={<Cross />} />
```

```vue [Vue]
<NumberInput label="Count">
  <template #increment><Plus /></template>
  <template #decrement><Minus /></template>
</NumberInput>
<Pagination :page-count="20">
  <template #previous><ChevronLeft /></template>
  <template #next><ChevronRight /></template>
</Pagination>
<Toaster>
  <template #close><Cross /></template>
</Toaster>
```

:::

| Component | React prop, Vue slot |
|---|---|
| DatePicker, DateRangePicker | `prevTrigger`, `nextTrigger` (`#prev-trigger`, `#next-trigger`); DateRangePicker: `separator` |
| NumberInput | `increment`, `decrement` |
| Pagination | `previous`, `next`, `ellipsis` |
| Toaster | `close` |
| Checkbox | `indicator` |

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
