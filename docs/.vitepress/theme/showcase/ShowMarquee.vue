<script setup lang="ts">
// Small pieces float by in two rows, the other way in each; a pointer on them stops them, and
// they stay still for readers who ask for less motion. The second copy of a row only closes the
// loop: it is hidden from screen readers and from the keyboard.

import type { PieceName } from './pieces'
import ShowPiece from './ShowPiece.vue'

const rows: PieceName[][] = [
  ['switch', 'rating', 'tags', 'slider', 'avatars', 'checkbox', 'buttons', 'radio'],
  ['pagination', 'pin', 'progress', 'toggle', 'timer', 'danger', 'number'],
]
const copies = [0, 1] as const
</script>

<template>
  <div class="marquee">
    <div v-for="(row, at) in rows" :key="at" class="track" :data-row="at">
      <div v-for="copy in copies" :key="copy" class="lane" :aria-hidden="copy === 1 || undefined" :inert="copy === 1 || undefined">
        <ShowPiece v-for="name in row" :key="name" :name="name" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.marquee {
  display: grid;
  gap: 16px;
  /* Out to the edges of the screen, and faded there: no hard edge. The padding keeps the
     pieces' shadows and lower borders inside what is shown. */
  margin-inline: calc(50% - 50vw);
  padding-block: 16px 28px;
  mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  overflow: hidden;
}
.track {
  display: flex;
  inline-size: max-content;
  animation: slide 60s linear infinite;
}
.track[data-row='1'] {
  animation-direction: reverse;
  animation-duration: 70s;
}
.track:hover,
.track:focus-within {
  animation-play-state: paused;
}
.lane {
  display: flex;
  gap: 16px;
  padding-inline-end: 16px;
}
@keyframes slide {
  to {
    transform: translateX(-50%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .track {
    animation: none;
  }
}
</style>
