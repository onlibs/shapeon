---
description: Shapeon in Next.js server components and in Nuxt - what renders on the server, and where a client component is needed.
---

# Server rendering

Shapeon renders on the server: the labels, values and text are in the HTML that the server sends, so search engines and slow phones see the page before any JavaScript runs. Hydration gives no warnings. The repository tests this on every change with a built Next.js app and a built Nuxt app.

## Next.js (App Router)

Every component can be used in a server component, without `'use client'` in your file:

```tsx
// app/page.tsx: a server component
import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'
import { Select } from '@shapeon/react/select'

const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
]

export default function Page() {
  return (
    <form action="/order">
      <Field label="Email">
        <Input name="email" type="email" />
      </Field>
      <Select label="City" name="city" items={cities} defaultValue={2} />
    </form>
  )
}
```

The parts are client components inside, so they work after hydration. What cannot cross from the server to the client is a **function**: `onValueChange`, `renderItem` and other handlers. Put the code that needs them in your own client component:

```tsx
'use client'
import { Select } from '@shapeon/react/select'
import { useState } from 'react'

export function CityPicker({ cities }: { cities: { value: number; label: string }[] }) {
  const [city, setCity] = useState<number | null>(null)
  return <Select label="City" items={cities} value={city} onValueChange={setCity} />
}
```

Parts are separate exports (`SelectTrigger`, not `Select.Trigger`) for the same reason: dotted names do not work across the server boundary.

## Nuxt

Import the components as in any Vue app. They render on the server, and `useId` keeps the ids the same in the server's HTML and in the browser.

```vue
<script setup lang="ts">
import { Select } from '@shapeon/vue/select'

const city = ref<number | null>(2)
const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
]
</script>

<template>
  <Select v-model="city" label="City" name="city" :items="cities" />
</template>
```

## What waits for the browser

- Popups (lists, menus, dialogs) are on the page only while open, so a closed one is not in the server's HTML.
- `Tabs` render only the open panel. Give `keepMounted` when the text of every panel must be in the HTML.
