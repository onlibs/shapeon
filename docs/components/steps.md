---
description: The steps of a longer task, such as a checkout. Says to screen readers which step is open and which are done, keeps what was typed in every step, and names its buttons in the language of the texts.
---

<script setup>
import { Steps } from '@shapeon/vue/steps'
import { checkout } from '../configurators/items'
import { steps } from '../configurators/steps'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Steps

The steps of a longer task: where you are, what is done, what is ahead.

<Demo name="steps-basic" />

::: code-group

<<< @/snippets/steps-basic.tsx [React]

<<< @/snippets/steps-basic.vue [Vue]

:::

## When to use

Use `Steps` for a task that is easier in parts done one after another: a checkout, signing up, a long form. For views that people switch between freely, use [Tabs](./tabs); for the place of a page in the site, [Breadcrumbs](./breadcrumbs).

## Examples

### Try the options

Choose the step at first, the order, the buttons and the direction, and copy the code: only what differs from the defaults is written.

<Configurator :schema="steps" v-slot="{ props }">
  <FreshPreview :of="Steps" aria-label="Checkout" completed="Thank you: the order is placed." :items="checkout" v-bind="props" />
</Configurator>

### The simple form

`items` are the steps, in order: `label`, an optional `description`, and the `content` that shows while the step is open (in Vue the `content` slot gets `item` and `index`). Back and next buttons come under them; `actions={false}` leaves them out, for your own. `completed` shows once every step is done. `aria-label` names the list; without it, it is "Steps" in the language of the texts.

### Its step from the app

`step` and `onStepChange` (`v-model` in Vue) control the open step, from 0; `defaultStep` sets it at first. The number of steps means that every one is done. A step below 0 opens the first one, one past the end means every step is done, a fraction is rounded down and anything that is not a number opens the first, so a value from a URL cannot break it. When `items` get fewer than the open step, every step is done, and `onStepChange` says so.

Check a step before going on in your own handler: give the buttons out with `actions={false}`, and call `setStep` or `goToNext` from `useSteps` (or set `step`) when the step is valid.

### In order, or not

By default the steps are done in order: those ahead open only with the next button, and those done can always be opened again. `linear={false}` lets every step open from the list. `orientation="vertical"` puts the steps in a column.

### The fields of every step

Every content stays on the page, hidden while another step is open. The fields of a form keep what was typed in them, and a form around the steps sends them all.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Through the steps that can be opened, then the content and the buttons. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Opens the step, or presses back or next. |

The steps are an ordered list. The open one has `aria-current="step"`; a step that is done says so after its label ("completed", `uz`: "bajarilgan", `ru`: "выполнен"); a step that cannot be opened yet is a disabled button. Back at the first step and next once every step is done say that they do nothing (`aria-disabled`) and keep the focus, instead of losing it. Each content is a group named by the trigger of its step: in your own markup, keep a `StepsTrigger` for every `StepsContent`.

## Styling

| Part | Element | States |
|---|---|---|
| `steps-root` | `<div>` | `data-orientation`, `data-complete` |
| `steps-list` | `<ol>` | `data-orientation` |
| `steps-item` | `<li>` | `data-state="complete"` / `"current"` / `"upcoming"` |
| `steps-trigger` | `<button>` | `data-state`, `disabled` |
| `steps-indicator` | `<span>`, the number | `data-state` |
| `steps-label`, `steps-description` | `<span>` | |
| `steps-content` | `<div>` | `data-state`, `hidden` |
| `steps-completed` | `<div>` | `hidden` |
| `steps-next`, `steps-prev` | `<button>` | `aria-disabled`, `data-disabled` |

## API

<!--@include: ../.generated/steps.md-->
