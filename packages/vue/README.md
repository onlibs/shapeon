# @shapeon/vue

[Shapeon](https://shapeon.onlibs.dev) for Vue: headless, accessible UI components. They bring the behaviour, keyboard and screen reader support; the look is yours. Texts come in English, Uzbek and Russian, or in your own words.

```sh
npm install @shapeon/vue
```

```vue
<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
</script>

<template>
  <Button>Save</Button>
</template>
```

Each component is its own import, so an app ships only the ones it uses. The docs have every component, with examples: https://shapeon.onlibs.dev

Shapeon is in 0.x: the API may change in a minor version until 1.0. [Releases](https://shapeon.onlibs.dev/releases) say how to update.

MIT license.
