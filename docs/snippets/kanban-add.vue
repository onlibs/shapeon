<script setup lang="ts">
import { Kanban, type KanbanNewCard } from '@shapeon/vue/kanban'
import { ref } from 'vue'

const stages = [
  { value: 'ideas', label: 'Ideas' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]
const cards = ref([
  { value: 'c1', label: 'Write the intro', column: 'ideas' },
  { value: 'c2', label: 'Pick the photos', column: 'doing' },
])
// The app makes the card, with a value of its own: here the next number, never used before.
let last = 2
const add = ({ text, column }: KanbanNewCard) => {
  last += 1
  cards.value = [...cards.value, { value: `c${last}`, label: text, column: String(column) }]
}
</script>

<template>
  <Kanban label="Ideas" :columns="stages" :cards="cards" @add="add" />
</template>
