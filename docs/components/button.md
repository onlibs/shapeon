---
description: A button that keeps focus while its work runs and cannot be pressed twice. Renders a button of type button, or a link with as.
since: 0.2.0
---

<script setup>
import { Button } from '@shapeon/vue/button'
import { button } from '../configurators/button'
</script>

# Button

A button that cannot be pressed twice while its work runs.

<Demo name="button-basic" />

::: code-group

<<< @/snippets/button-basic.tsx [React]

<<< @/snippets/button-basic.vue [Vue]

:::

## When to use

Use `Button` for an action: save, send, open. For going to another page, use a link; when it must look like a button, render the button as the link with `as` (see [Links](#links)).

## Examples

### Kind, size and shape

The kit draws a button's kind and size from attributes, `data-variant` and `data-size`, and its shape from CSS variables. Choose them here, and copy the code: only what differs from the defaults is written.

<Configurator :schema="button" v-slot="{ props, attrs, style }">
  <Button v-bind="{ ...props, ...attrs }" :style="style">Save</Button>
</Configurator>

### Loading

While `loading` is on, the button ignores clicks, so a second click cannot send a form twice. It keeps focus and is announced as busy. `disabled` would drop focus to the top of the page instead.

::: code-group

```tsx [React]
<Button type="submit" loading={saving}>Save</Button>
```

```vue [Vue]
<Button type="submit" :loading="saving">Save</Button>
```

:::

### Inside a form

`Button` renders `type="button"`, so it does not send a form by accident. Give `type="submit"` to the one that sends it, and `type="reset"` for one that resets it.

### Links

`as` renders the button as another element, such as your router's link. A link has no `disabled`, so `disabled` and `loading` mark it with `aria-disabled` and stop its clicks.

::: code-group

```tsx [React]
import { Button } from '@shapeon/react/button'
import Link from 'next/link'

<Button as={Link} href="/docs">Docs</Button>
```

```vue [Vue]
<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { RouterLink } from 'vue-router'
</script>

<template>
  <Button :as="RouterLink" to="/docs">Docs</Button>
</template>
```

:::

## Accessibility

| Key | Does |
|---|---|
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Presses the button. |

A loading button has `aria-busy="true"` and `aria-disabled="true"`, and keeps focus. An icon-only button needs `aria-label`.

## Styling

| Part | Element | States |
|---|---|---|
| `button` | `<button>` | `data-loading`, `data-disabled` |

## API

<!--@include: ../.generated/button.md-->
