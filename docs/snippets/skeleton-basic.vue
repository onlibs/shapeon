<script setup lang="ts">
import { Skeleton } from '@shapeon/vue/skeleton'
</script>

<template>
  <div aria-busy="true" class="row">
    <Skeleton style="inline-size: 2.5rem; block-size: 2.5rem; border-radius: 50%" />
    <div style="display: grid; gap: 8px; flex: 1">
      <Skeleton style="inline-size: 40%" />
      <Skeleton style="inline-size: 80%" />
    </div>
  </div>
</template>
