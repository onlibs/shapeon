---
description: Make your own kit for Shapeon, step by step. Tokens, one component from scratch, dark mode and themes, in React, Vue and Tailwind, published privately.
---

# Build your own kit

A kit is CSS that gives every Shapeon component a look. [The kit](./kit) of Shapeon is one. A company can have its own, with its colours, shapes and sizes, and every app of the company imports it, in React and in Vue alike. This page makes one, step by step: `@acme/kit`.

## Over the kit, or from the tokens

There are two ways, and the first is enough for most:

| | Over the kit | From the tokens |
|---|---|---|
| You import | `@shapeon/kit/kit.css` | `@shapeon/kit/tokens.css`, and `themes.css` for the themes |
| You write | the tokens you change, and the rules that should look different | a rule for every part of every component you use |
| A new version of Shapeon | its new parts come with the kit | a new part has no look until you write one |
| When | the shapes of the kit suit you; the colours and some details do not | the look is all your own |

Start over the kit. Every component works from the first day, and you change only what you see is wrong.

## The package

A kit is a package with CSS files and no code:

```
acme-kit/
  package.json
  kit.css         the file that apps import
  tokens.css      colours, sizes, radius
  components.css  the rules that differ from the Shapeon kit
```

```json
{
  "name": "@acme/kit",
  "version": "1.0.0",
  "type": "module",
  "files": ["*.css"],
  "sideEffects": ["*.css"],
  "exports": {
    "./kit.css": "./kit.css",
    "./package.json": "./package.json"
  },
  "peerDependencies": {
    "@shapeon/kit": "^0.3.0"
  }
}
```

`sideEffects` keeps the bundler from dropping an import with no names in it. The Shapeon kit is a peer: the app installs it next to `@shapeon/react` or `@shapeon/vue`, in the same version, so the parts and their looks match.

`kit.css` puts the three together, in this order:

```css
@import '@shapeon/kit/kit.css';
@import './tokens.css';
@import './components.css';
```

The bundler of the app (Vite, webpack, Next.js and others) puts every `@import` in place. For a page with no bundler, build one file, as the Shapeon kit does: its [`build.mjs`](https://github.com/onlibs/shapeon/blob/main/packages/kit/scripts/build.mjs) does it in twenty lines.

## The rules of the game

Write every rule the way the Shapeon kit does:

- **In the layer `shapeon`.** Put `@layer shapeon { … }` around everything. The CSS of the app, outside the layer or in a later one, then wins over the kit whatever its selectors, and Tailwind's order of layers works as it does with the Shapeon kit.
- **Inside `:where()`, states included.** `:where()` adds nothing to the specificity, so in the layer the later rule wins: yours beat the kit's by coming after them. With every selector at zero, order decides inside your file too: write a state after the part.

```css
@layer shapeon {
  :where([data-shapeon~="button"]) {
    font-weight: var(--shapeon-weight-strong);
  }
}
```

Match parts with `~=`, as the [styling guide](./styling) shows: one element can be two parts at once.

A few rules of the kit put a state outside `:where()`, such as `:where([data-shapeon~="data-table-cell"])[data-align="end"]`. To change one of them, write the same selector: a rule of yours at zero would lose to it. The rules are in the kit's [`components.css`](https://github.com/onlibs/shapeon/blob/main/packages/kit/src/components.css), one section for each component.

## Tokens

Components read tokens, never a colour of their own, so most of a kit is in `tokens.css`:

```css
@layer shapeon {
  :where(:root) {
    --shapeon-font: 'Inter', system-ui, sans-serif;

    --shapeon-accent: light-dark(#0f766e, #14b8a6);
    --shapeon-accent-fg: light-dark(#fff, #042f2e);
    --shapeon-accent-text: light-dark(#0f766e, #5eead4);

    --shapeon-radius-sm: 0.125rem;
    --shapeon-radius-md: 0.25rem;
    --shapeon-radius-lg: 0.375rem;
    --shapeon-control-md: 2.5rem;
  }
}
```

| Tokens | What |
|---|---|
| `--shapeon-accent`, `-accent-fg`, `-accent-text` | the one colour of the kit: buttons, selected items, the focus ring. The colour, text on it, text in it. |
| `--shapeon-color-*` | the page (`bg`), cards and fields (`surface`), soft grey (`muted`), text (`fg`, `fg-muted`, `fg-subtle`), borders, the overlay, and `danger`, `success`, `warning`, `info` with their `-text` |
| `--shapeon-text-*`, `--shapeon-weight-*`, `--shapeon-font` | sizes from `xs` to `xl`, two weights, the font |
| `--shapeon-space` | the step of every gap and padding: `0.25rem` |
| `--shapeon-control-sm`, `-md`, `-lg`, `--shapeon-control-padding` | the height of buttons and fields, and their padding |
| `--shapeon-radius-sm`, `-md`, `-lg` | corners |
| `--shapeon-shadow-sm`, `-md`, `-lg`, `--shapeon-duration` | shadows and the time of a transition |

The kit's [`tokens.css`](https://github.com/onlibs/shapeon/blob/main/packages/kit/src/tokens.css) lists them all with their values. The [theme builder](/theme) writes this file for you, with the tokens that differ from the kit: build the look by eye, and choose **tokens.css of a kit** under its CSS.

A few tokens are made from others, such as the soft accent of a selected row or the corners of a button. The kit declares them again wherever a theme or a mode is set, so a part of the page with its own theme gets its own. To change one of them, use the same selector, or a part with a theme keeps the kit's value:

```css
@layer shapeon {
  :where(:root, [data-shapeon-theme], [data-shapeon-mode]) {
    --shapeon-radius-button: 999px;
    --shapeon-input-bg: var(--shapeon-color-muted);
  }
}
```

The tokens made this way: `--shapeon-color-hover`, `--shapeon-color-accent-soft`, `--shapeon-color-focus`, `--shapeon-radius-control`, `--shapeon-radius-button`, `--shapeon-radius-tag`, `--shapeon-input-bg` and `--shapeon-input-border`.

## One component from the start

A kit from the tokens writes every component like this. Here is the Switch, whole. Its parts are on [its page](/components/switch), under **API**: `switch-root`, `switch-control`, `switch-thumb` and `switch-label`. Its states are `data-state` (`checked` or `unchecked`), `data-disabled`, and `data-focus-visible` on the control, because the focus is on a hidden input.

```css
@layer shapeon {
  :where([data-shapeon~="switch-root"]) {
    display: inline-flex;
    align-items: center;
    gap: calc(var(--shapeon-space) * 2.5);
    color: var(--shapeon-color-fg);
    cursor: pointer;
  }
  :where([data-shapeon~="switch-root"][data-disabled]) {
    opacity: 0.5;
    cursor: not-allowed;
  }
  :where([data-shapeon~="switch-control"]) {
    display: inline-flex;
    inline-size: 2.25rem;
    block-size: 1.25rem;
    padding: 2px;
    border-radius: 999px;
    background-color: var(--shapeon-color-border-strong);
    transition: background-color var(--shapeon-duration);
  }
  :where([data-shapeon~="switch-control"][data-state="checked"]) {
    background-color: var(--shapeon-color-accent);
  }
  :where([data-shapeon~="switch-control"][data-focus-visible]) {
    outline: 2px solid var(--shapeon-color-focus);
    outline-offset: 2px;
  }
  :where([data-shapeon~="switch-thumb"]) {
    inline-size: 1rem;
    block-size: 1rem;
    border-radius: 50%;
    background-color: #fff;
    transition: margin-inline-start var(--shapeon-duration);
  }
  :where([data-shapeon~="switch-thumb"][data-state="checked"]) {
    margin-inline-start: 1rem;
    background-color: var(--shapeon-color-accent-fg);
  }

  @media (prefers-reduced-motion: reduce) {
    :where([data-shapeon]) {
      transition: none;
    }
  }
  /* High contrast mode draws no backgrounds: a border and a system colour show the state. */
  @media (forced-colors: active) {
    :where([data-shapeon~="switch-control"]) {
      border: 1px solid CanvasText;
    }
    :where([data-shapeon~="switch-control"][data-state="checked"]) {
      background-color: Highlight;
    }
  }
}
```

The states of every component are in the styling guide, under [States](./styling#states). A popup reads two more variables, the width of its trigger and the room left on the screen: [Popups](./styling#popups).

## Dark mode and themes

Write every colour with two values, `light-dark(light, dark)`. The browser picks one from the `color-scheme` of the element, so the kit follows the app's dark mode, and `data-shapeon-mode` works as it does with the Shapeon kit.

A theme of your own sets the accent for a part of the page, or for all of it:

```css
@layer shapeon {
  [data-shapeon-theme="acme-sea"] {
    --shapeon-accent: #0369a1;
    --shapeon-accent-fg: #fff;
    --shapeon-accent-text: light-dark(#075985, #7dd3fc);
  }
}
```

```html
<html data-shapeon-theme="acme-sea">
```

A theme is not inside `:where()`, unlike the rest: it must beat the tokens of `:root`. The CSS of the app still wins over it, being outside the layer.

## Using it

The app imports one file, once, at the start:

```js
import '@acme/kit/kit.css'
```

The same line works in React and in Vue. With Tailwind 4, name the order of the layers before both imports, as with the Shapeon kit: your kit is in the layer `shapeon` too.

```css
@layer theme, base, shapeon, components, utilities;
@import 'tailwindcss';
@import '@acme/kit/kit.css';
```

## Publishing it privately

A company kit is rarely public. Three ways, from the simplest:

- **In the same repository** as the apps, as a workspace package. The apps depend on `"@acme/kit": "workspace:*"`, and a change reaches them at once.
- **From git.** An app depends on a tag of the kit's repository: `"@acme/kit": "github:acme/kit#v1.2.0"`. No registry is needed; installing needs access to the repository.
- **On a private registry**, such as GitHub Packages or the company's own. Point the scope at it in `.npmrc`, in the kit and in every app:

  ```ini
  @acme:registry=https://npm.pkg.github.com
  ```

## Keeping up with Shapeon

Your kit is written for one version of Shapeon, and before 1.0 a minor version may rename a part or add one. With each new version:

1. Read the [releases](/releases): what changed in the version, and how to update.
2. Change the range in `peerDependencies`, such as `^0.4.0`, and release your kit.
3. Open your preview page in light and dark mode, and in every theme you have.

A kit over the Shapeon kit gets new parts with no work. A kit from the tokens gets them unstyled until you write their rules.

## A preview page

One page with every component you use, in every state, shows a kit faster than the apps do: open it after every change. The Shapeon kit has [one](https://github.com/onlibs/shapeon/blob/main/playground/src/kit/app.vue); copy it and import your kit in place of ours.

The page can also list the parts that your CSS has no rule for:

```js
// In the browser console of the preview page.
const css = [...document.styleSheets]
  .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
  .join('\n')
const parts = new Set(
  [...document.querySelectorAll('[data-shapeon]')].flatMap((el) => el.dataset.shapeon.split(' ')),
)
console.log([...parts].filter((part) => !css.includes(`"${part}"`)))
```

Some parts need no rule, such as a label that looks like text: the list is for reading, not a test.

## A contrast test

Every pair of text and background colours should keep a contrast of 4.5:1 or more (WCAG AA), and the border of a field 3:1, in both modes and every theme. The Shapeon kit checks each pair in a test, [`contrast.test.ts`](https://github.com/onlibs/shapeon/blob/main/packages/kit/src/contrast.test.ts): copy it, read your `tokens.css` over the kit's (`{ ...base, ...yours }`) and your themes, and run it with your other tests. It needs only Vitest.

The pairs it checks, to keep in mind when you choose a colour:

| Text | On |
|---|---|
| `fg`, `fg-muted`, `fg-subtle` | `bg`, `surface` |
| `fg`, `fg-muted` | `muted` |
| `accent-fg` | `accent` |
| `accent-text` | `bg`, `surface`, the soft accent, and an accent tag |
| `danger-text`, `success-text`, `warning-text`, `info-text` | `surface`, the tinted background of an alert, and that of a tag |
| `fg` | the grey background of a tag |
| `border-strong` (3:1) | `bg`, `surface` |
