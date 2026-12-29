---
description: The ready look for Shapeon, @shapeon/kit. One CSS file for any framework, with light and dark modes, colour themes, your own accent, and how to make a kit of your own.
---

<script setup>
import { theme } from '../configurators/theme'
import ThemePreview from '../configurators/ThemePreview.vue'
</script>

# The kit

Shapeon's components come with no look. The kit, `@shapeon/kit`, is a ready one: one CSS file that draws every component in React, Vue or plain HTML. It is neutral, black on white and white on black, with colour themes. Every example on this site wears it.

<KitThemes />

<Demo name="kit-basic" />

::: code-group

<<< @/snippets/kit-basic.tsx [React]

<<< @/snippets/kit-basic.vue [Vue]

:::

## Start

```sh
npm install @shapeon/kit
```

Import it once, at the start of the app:

```js
import '@shapeon/kit/kit.css'
```

The components draw themselves from then on: there is nothing to add to them.

## Make it yours

The look is made of tokens, CSS variables such as `--shapeon-radius-md`. Choose a theme and a mode, change the tokens, and copy what to add: the attributes go on `<html>`, the CSS anywhere after the kit. Only what differs from the kit is written.

<Configurator :schema="theme">
  <ThemePreview />
</Configurator>

A token set on any element instead of `:root` changes only what is inside it, as the example above does.

## Dark mode

The kit follows the `color-scheme` of the page, so dark mode works where the app already has it. Without one, set it on `<html>`, or on any element for a part of the page:

```html
<html data-shapeon-mode="system">
```

`light` and `dark` fix the mode; `system` follows the device.

## Colour themes

Without a theme, the accent is black in light mode and white in dark. A theme changes it: `blue`, `green`, `violet`, `orange` or `rose`, with `data-shapeon-theme` on `<html>` or on any element. `mono` brings black and white back inside another theme.

```html
<html data-shapeon-theme="blue">
```

White text on every theme's accent, and accent text on the page, keep a contrast of 4.5:1 or more in both modes: a test checks every pair.

## Your own colour

The accent is three variables: the colour, the text on it, and text in that colour. Give each a light and a dark value with `light-dark()`:

```css
:root {
  --shapeon-accent: light-dark(#0f766e, #14b8a6);
  --shapeon-accent-fg: light-dark(#fff, #042f2e);
  --shapeon-accent-text: light-dark(#0f766e, #5eead4);
}
```

Hover, the soft background of the current page and the focus ring are made from it. Every other token can change the same way, such as `--shapeon-radius-md` or `--shapeon-color-border`; `tokens.css` lists them all.

## Buttons

A button takes its kind and size as attributes: `data-variant="primary"`, `"ghost"` or `"danger"`, and `data-size="sm"` or `"lg"`. Without them it is the plain, outlined button.

```html
<Button data-variant="primary">Save</Button>
```

A [DataTable](/components/data-table) takes `data-size="sm"` too, for rows close together.

## Your CSS wins

Every rule of the kit is in the cascade layer `shapeon` and inside `:where()`. Any class of yours wins over it, with no `!important`.

A CSS reset outside a layer wins too, which is not what you want: `button { padding: 0 }` would take the padding of every kit button. Put the reset in a layer before the kit:

```css
@layer reset, shapeon;
@import 'modern-normalize' layer(reset);
@import '@shapeon/kit/kit.css';
```

### Tailwind

Tailwind 4 puts everything in layers too. Name the order once, before both imports, so its utilities win over the kit and its reset does not:

```css
@layer theme, base, shapeon, components, utilities;
@import 'tailwindcss';
@import '@shapeon/kit/kit.css';
```

Tailwind's colours can read the kit's, so `bg-accent` is the kit's accent in every theme and mode:

```css
@theme inline {
  --color-accent: var(--shapeon-color-accent);
  --color-surface: var(--shapeon-color-surface);
  --color-muted: var(--shapeon-color-fg-muted);
}
```

## A kit of your own

A kit is CSS on the names that every part carries: `data-shapeon` and the states, as the [styling guide](./styling) lists them. Make one over this kit, with your tokens and the few rules that should look different, or from its tokens alone. [Build your own kit](./own-kit) shows both, step by step, up to a private package that the apps of a company import in place of `kit.css`.
