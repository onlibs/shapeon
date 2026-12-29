<script setup lang="ts">
// What the Skeleton configurator draws: a card while it loads, made of skeletons.
import { Skeleton, type SkeletonAnimation } from '@shapeon/vue/skeleton'

defineProps<{ animation?: SkeletonAnimation }>()
</script>

<template>
  <div class="card">
    <Skeleton :animation="animation" class="picture" />
    <div class="who">
      <Skeleton :animation="animation" class="avatar" />
      <div class="lines">
        <Skeleton :animation="animation" style="inline-size: 55%" />
        <Skeleton :animation="animation" style="inline-size: 35%" />
      </div>
    </div>
    <div class="lines">
      <Skeleton :animation="animation" />
      <Skeleton :animation="animation" style="inline-size: 90%" />
      <Skeleton :animation="animation" style="inline-size: 70%" />
    </div>
  </div>
</template>

<style scoped>
.card {
  display: grid;
  gap: 14px;
  max-inline-size: 360px;
  padding: 16px;
  border: 1px solid var(--shapeon-color-border);
  border-radius: var(--shapeon-radius-lg);
  background: var(--shapeon-color-surface);
}
.picture {
  block-size: 140px;
  border-radius: var(--shapeon-radius-md);
}
.who {
  display: flex;
  gap: 12px;
  align-items: center;
}
.avatar {
  flex: none;
  inline-size: 40px;
  block-size: 40px;
  border-radius: 50%;
}
.lines {
  display: grid;
  flex: 1;
  gap: 8px;
}
</style>
