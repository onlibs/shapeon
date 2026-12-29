---
description: A time that runs, a countdown such as "send the code again in 0:30" or a stopwatch, with buttons to start, pause, resume and reset it. Completes as it shows its end, and names the time in the language of the texts.
---

<script setup>
import { Timer } from '@shapeon/vue/timer'
import { timer } from '../configurators/timer'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Timer

A time that runs: a countdown, or a stopwatch.

<Demo name="timer-basic" />

::: code-group

<<< @/snippets/timer-basic.tsx [React]

<<< @/snippets/timer-basic.vue [Vue]

:::

## When to use

Use `Timer` for a time the user waits for or measures: when a code can be sent again, how long a test has left, a stopwatch. To show how much of a task is done, use [Progress](./progress).

## Examples

### Try the options

Choose up or down, the time at first, and how it runs, and copy the code: only what differs from the defaults is written. A countdown counts from the time at first to 0: from 0 it is done at once.

<Configurator :schema="timer" v-slot="{ props }">
  <FreshPreview :of="Timer" v-bind="props" />
</Configurator>

### A countdown

`countdown` counts down from `startMs` to `targetMs` (0 by default), in milliseconds. `onComplete` (React) or `complete` (Vue) comes as the timer shows its end, not a tick later.

### A stopwatch

Without `countdown` the time counts up from `startMs`; with `targetMs` it stops and completes there, without it it runs on.

### Starting it

`autoStart` runs it at once. Otherwise `start()` from the hook, or a start button, runs it. A new `startMs` resets the timer to it, and runs it only if it was running or `autoStart` is on.

### Buttons

`controls` adds buttons to start, pause, resume and reset it, named from the texts; each shows only while it would do something. Reset stops the timer at its start, also after a countdown has ended; Start at the end starts over. With the parts, `TimerActionTrigger` takes an `action`: `start`, `pause`, `resume`, `reset` or `restart`.

### Ticks

`interval` sets how often the time moves on: 1000 milliseconds by default; a new one counts from the next start. `onTick` (React) or `tick` (Vue) comes at each step with the time in milliseconds and in its parts.

### The parts it shows

Minutes and seconds, and hours and days when the timer can reach them: `01:02:03:04`. With the parts, `TimerItem` shows one `unit` and `TimerSeparator` the colon between two.

### A hidden tab

Browsers stop the frames of a tab that is not shown: the time stands still there and catches up when the tab is shown again, in one step with one `onTick`, and a countdown that ended meanwhile completes then. A deadline that counts, such as the end of a test, belongs to the server too.

### Limits

A time below zero, or that is not a number, is not taken; an interval that is not above zero is 1000. A countdown or a stopwatch with nothing to count shows its end and completes as soon as it runs.

## Accessibility

The time is one `timer` element. Screen readers do not read it out at each tick; they read it when they reach it, in the words of the texts: "2 minutes 5 seconds", "1 soat 1 daqiqa 1 soniya", "2 минуты 2 секунды". The colons are hidden from them. The buttons are plain buttons with their names.

## Styling

| Part | Element | States |
|---|---|---|
| `timer-root` | `<div>` | |
| `timer-area` | `<div>` | |
| `timer-item` | `<span>` | `data-type`: `days`, `hours`, `minutes`, `seconds` |
| `timer-separator` | `<span>` | |
| `timer-control` | `<div>` | |
| `timer-action-trigger` | `<button>` | `data-action`, `hidden` while it would do nothing |

The kit writes the digits with `font-variant-numeric: tabular-nums`, so the time keeps its width as it changes.

## API

<!--@include: ../.generated/timer.md-->
