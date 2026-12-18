---
description: Install Shapeon for your framework, import one component, and build a first form.
---

# Getting started

Shapeon gives you components that behave right (focus, keyboard, screen readers, forms) and leaves the looks to you. This page takes you from install to a working form.

## Install

::: warning Not on npm yet
The packages are not published. Until they are, try Shapeon in its repository: `pnpm install`, then `pnpm dev` opens the playground.
:::

Once published, install the package for your framework:

::: code-group

```sh [React]
pnpm add @shapeon/react
```

```sh [Vue]
pnpm add @shapeon/vue
```

:::

React 18 and newer, and Vue 3.5 and newer, are supported. The behaviour lives in `@shapeon/core`, which needs no framework: adapters for others can follow on it (see the [roadmap](/roadmap)).

Pick your framework in the bar at the top: the code tabs and the API tables follow it.

## Import a component

Every component has its own entry point. Import from `@shapeon/react/<name>` or `@shapeon/vue/<name>`: only what you import ends up in your bundle.

::: code-group

```tsx [React]
import { Select } from '@shapeon/react/select'
```

```ts [Vue]
import { Select } from '@shapeon/vue/select'
```

:::

## A first form

A field with a label and a hint, a select, and a submit button. Press **Send** to see what the form sends.

<Demo name="first-form" />

::: code-group

<<< @/snippets/first-form.tsx [React]

<<< @/snippets/first-form.vue [Vue]

:::

Three things happen without any extra code:

- The label names the input, and screen readers read the hint with it.
- The select sends its value (`city=2`), not its label, under its `name`.
- `required` stops the form while the name is empty, with the browser's own message.

## Add your styles

The components come without styles. Each part has a `data-shapeon` attribute, and its state is in `data-*` attributes:

```css
[data-shapeon~="select-trigger"] {
  padding: 6px 12px;
  border: 1px solid #8a8f98;
  border-radius: 8px;
}
[data-shapeon~="select-item"][data-highlighted] {
  background: #e6edff;
}
```

`className` (React) and `class` (Vue) work too, so Tailwind and CSS modules need nothing special. More in [Styling](./styling).

## Next steps

- [Core concepts](./concepts): the three ways to use a component, and how values work.
- [Forms](./forms): names, reset, validation, and what is sent.
- [Components](/components/): every component, with live examples.
