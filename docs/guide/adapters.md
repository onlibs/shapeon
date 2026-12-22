---
description: Write an adapter of Shapeon for a framework of your own, on the functions of @shapeon/core, and prove it with the same browser tests as React and Vue.
---

# Write an adapter

`@shapeon/react` and `@shapeon/vue` are adapters: they hold the state of a component in their framework and put the attributes that `@shapeon/core` gives on their elements. The core has no framework, so an adapter for another one (Svelte, Solid, Angular, plain JavaScript in a page from a server) needs the same few functions, and nothing else of React or Vue.

These functions are the **adapter contract**. They are public API and follow the same [versioning](https://github.com/onlibs/shapeon/blob/main/VERSIONING.md) as the components: from 1.0, an adapter that works keeps working until the next major version.

## What a component gives an adapter

For each component, `@shapeon/core` exports a set of the same shape. Select:

| Export | What it is |
|---|---|
| `selectOptionKeys` | Every option of the component, as keys: an adapter splits its props into the component's options and the attributes for the element. |
| `selectMachine` | The state machine (Zag.js), for the adapter's runner of machines. |
| `selectMachineProps(id, options, …)` | The options in the shape the machine takes, with the handlers the adapter calls back. |
| `connectSelect(service, normalize, …)` | The API of one render: the state (`open`, `value`, `item`…), the actions (`setValue`, `clear`, `focus`…) and a `get…Props()` for every part. |

A part's attributes carry the ARIA roles and states, the event handlers, the ids that tie parts together and `data-shapeon="select-trigger"`, by which the [kit](./kit) and your CSS find it.

Components with no machine of their own (Avatar, Breadcrumbs, Pagination, Progress, NumberInput, MaskInput, DataTable, Field, CheckboxGroup, Toast) export the option keys and a `connect…` function that takes the state the adapter keeps. Each `connect…` function says in its types what it needs.

## The pieces around them

| Export | What it is for |
|---|---|
| `Normalize` | How the framework names attributes and events (`onClick` or `onclick`, `htmlFor` or `for`, `style` as an object or a string). Zag's `normalizeProps` of your framework is one. |
| `en`, `uz`, `ru`, `withTexts` | The words of every component. The adapter passes the group of the component (`texts.select`) to `connect…`; see [texts and languages](./texts). |
| `FieldControl` | What a [Field](/components/field) tells the control inside it: the ids of its label and description, `invalid`, `required`, `disabled`. |
| `positionerStyle`, `placed` | The place of a popup and whether it has one yet, for a list that should not flash at the corner of the page. |
| `createMoreLoader` | Asks the app for the next page of a long list, once per page, and ends a request that is no longer needed. |

## A component in plain JavaScript

The whole adapter of a Switch, with Zag's runner for plain DOM:

```ts
import { connectSwitch, switchMachine, switchMachineProps } from '@shapeon/core'
import { normalizeProps, spreadProps, VanillaMachine } from '@zag-js/vanilla'

export function mountSwitch(root: HTMLElement, options: { label: string; name?: string }) {
  root.innerHTML = '<label><input /><span data-control><span data-thumb></span></span><span data-label></span></label>'
  const machine = new VanillaMachine(
    switchMachine,
    switchMachineProps('switch-1', { name: options.name }, (checked) => console.log(checked), undefined),
  )
  const api = () => connectSwitch(machine.service, normalizeProps, undefined)
  const render = () => {
    const now = api()
    spreadProps(root.querySelector('label')!, now.getRootProps())
    spreadProps(root.querySelector('input')!, now.getInputProps())
    spreadProps(root.querySelector('[data-control]')!, now.getControlProps())
    spreadProps(root.querySelector('[data-thumb]')!, now.getThumbProps())
    spreadProps(root.querySelector('[data-label]')!, now.getLabelProps())
  }
  root.querySelector('[data-label]')!.textContent = options.label
  machine.subscribe(render)
  machine.start()
  render()
  return () => machine.stop()
}
```

An adapter for a framework does the same with the framework's own tools: its runner of Zag machines (`@zag-js/react`, `@zag-js/vue`, `@zag-js/svelte`, `@zag-js/solid`), its `normalizeProps`, and its way to render the parts. The React and Vue adapters in this repository are the full examples: `packages/react/src` and `packages/vue/src`, one file per component.

## Prove it with the same tests

The browser tests of Shapeon do not know React or Vue. Each test opens a page and finds the components by their roles and labels, as a user would; the page of each adapter (`playground/react.html`, `playground/vue.html`) shows the same sections, with the same labels, and every test runs on each page in Chromium, Firefox and WebKit.

An adapter of your own proves itself the same way:

1. Make its page, `playground/<name>.html`, with the sections of the other two: the same components, labels and test ids (`playground/src/react/app.tsx` is the reference).
2. Run the tests on it: `SHAPEON_ADAPTERS=<name> pnpm --filter playground exec playwright test`, or with React and Vue beside it: `SHAPEON_ADAPTERS=react,vue,<name>`.

What passes for React and Vue passes for yours: the keyboard, focus, forms, popups, texts, dates and numbers, in three browsers. One test compares the DOM of React and Vue with each other, state by state (`parity.spec.ts`); it runs for those two only.
