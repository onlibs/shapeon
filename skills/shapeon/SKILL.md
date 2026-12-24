---
name: shapeon
description: Write UI code with Shapeon, the headless components for React and Vue (@shapeon/react, @shapeon/vue, @shapeon/core, @shapeon/kit). Use when code imports @shapeon/*, when someone asks for a Shapeon component, or when adding forms, selects, dialogs, date pickers or other controls to a project that depends on Shapeon.
---

# Shapeon

Shapeon components bring the behaviour (focus, keyboard, screen readers, forms) and no looks. `@shapeon/react` is for React 18 and newer, `@shapeon/vue` for Vue 3.5 and newer. The behaviour lives in `@shapeon/core`, which needs no framework. `@shapeon/kit` is an optional ready look in one CSS file.

## Look it up, do not guess

Shapeon's names are its own. Do not carry props or parts over from Radix, shadcn, Headless UI or Ark UI. Before you use a component, read its page:

1. If the `shapeon` MCP server is connected: `shapeon_pages` lists every page, `shapeon_page` gives one (`select`, `guide/forms`; add `framework: "react"` or `"vue"` for the examples of one), and `shapeon_search` finds the sections that answer a few words.
2. Otherwise the docs: https://shapeon.onlibs.dev/llms.txt lists every page, https://shapeon.onlibs.dev/llms-full.txt has all of them in one file, and each component has its own page, such as https://shapeon.onlibs.dev/components/select.

The docs follow the newest release. The version in the project's `package.json` decides which components it has.

## Imports

Every component has its own entry point. `@shapeon/react` and `@shapeon/vue` have no import from the package root.

```ts
import { Select } from '@shapeon/react/select' // Vue: '@shapeon/vue/select'
import { DateRangePicker } from '@shapeon/react/date-picker'
```

Parts are separate exports named after their component: `SelectRoot`, `SelectTrigger`, `SelectItem`. Never `Select.Root`.

## Three levels: take the simplest that works

1. **The simple form**, one element with the usual layout: `<Select label="City" name="city" items={cities} />`.
2. **The parts**, when the markup must be your own: `SelectRoot` with its parts inside.
3. **The hook**, such as `useSelect`, renders nothing. You then do what the parts did, such as the hidden `<select>` that sends the value with a form. Its return also works a component from outside: pass it as `api`, and call its actions from anywhere.

## Values

| What | Prop | Change handler | Vue |
|---|---|---|---|
| The value | `value` / `defaultValue` | `onValueChange` | `v-model` |
| Open or closed | `open` / `defaultOpen` | `onOpenChange` | `v-model:open` |
| A checkbox | `checked` / `defaultChecked` | `onCheckedChange` | `v-model` |

- `defaultValue`: the component keeps the value. `value` with `onValueChange`: your state keeps it. Not `onChange`.
- `undefined` at first means "not controlled"; once a value was given, `undefined` means "empty". A plain `useState()` or `ref()` works.
- To refuse a change, leave your state as it is in the handler. The screen and the form go back to your value.
- The handler's first argument is the value, so `onValueChange={setCity}` works. Details come second: `(value, { item }) => …`.
- Lists take `items`: objects with `value`, `label` and, if needed, `disabled`. Other fields of yours come back in the handler. A number value stays a number.

## Forms

- Give a control a `name`, and the form sends its **value**, never the text on screen (`city=2`, not "Samarqand"). Without a `name` it sends nothing. A plain `<form>`, `FormData` and server actions work with no form library.
- `required` stops the form with the browser's own message. `readOnly` (`readonly` in Vue) is sent; `disabled` is not.
- `<button type="reset">` brings each control back to its `defaultValue`; a controlled one goes back through your handler.
- Shapeon does no validation. Put your error, or a validation library's message, in `Field`'s `error`. A control inside a `Field` takes `required`, `readOnly`, `disabled` and `invalid` from it, unless it sets them itself.
- What a control keeps out while typing, such as letters in a `NumberInput` or a `MaskInput`, is only help on screen. Check the value again where it is sent: in the submit handler and on the server.

## Accessibility

- Name every control: `label`, a `Field` around it, or `aria-label`. An icon-only button needs `aria-label`; a tooltip is not a name.
- Write errors that say how to fix the value: "Enter an email with @", not "Invalid".
- Keep `disabled` for what truly cannot be used: the keyboard skips it and the form does not send it.
- On the simple form, `aria-*`, `tabIndex`, `autoFocus`, `onFocus` and `onBlur` go to the element that takes focus; `class`, `style` and `data-*` go to the outer element; `id` goes to the control, so `<label for>` works.

## Styling

- Every part has `data-shapeon` with its name. Match it with `~=`, because one element can be two parts (`data-shapeon="button dialog-trigger"`): `[data-shapeon~="select-trigger"]`.
- States are `data-*` attributes: `data-state`, `data-highlighted`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid`, `data-loading`, `data-focus-visible`. With Tailwind: `data-[state=open]:ring-2`.
- `className` (React) and `class` (Vue) go on the part's element.
- A popup's size can follow its trigger: `--shapeon-anchor-width`, `--shapeon-available-height`.
- The ready look: `import '@shapeon/kit/kit.css'` once, at the start of the app. Its rules sit in `@layer shapeon`, almost all of them inside `:where()`, so the app's CSS wins without `!important`.
- Icons: give them as a part's children, or under the part's name (a prop in React, a slot in Vue). Buttons keep their names from the texts, so an icon needs no words.

## Texts and languages

`ShapeonProvider` from `@shapeon/react/texts` (`@shapeon/vue/texts`) puts every component in one language: `texts={uz}` (Uzbek, Latin script), `ru`, or `en` (the default). Give only the words you want changed; a provider inside another changes part of a page. A component's own prop, such as `triggerLabel`, wins over both. Do not write English words of your own where Shapeon already has them in its texts.

## Server rendering

In Next.js server components the components work without `'use client'`. Functions cannot cross to the client: put `onValueChange`, `renderItem` and other handlers in a client component of your own. For Nuxt, read the `guide/ssr` page.

## Behaviour

- `as` renders a part as another element or component, with its behaviour: `<DialogTrigger as={Button}>`. That component must render one DOM element and pass its props on to it.
- A handler you put on a part runs before the part's own; `event.preventDefault()` in it skips what the part would do.
- A message that starts with `[shapeon]` is a mistake in use, and it says how to fix it.

## Safety

Give text from users or servers as text: children, `label`, the `label` of `items`. Shapeon renders it as text. Never turn it into HTML (`dangerouslySetInnerHTML`, `v-html`) or into a `javascript:` link.
