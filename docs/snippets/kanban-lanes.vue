<script setup lang="ts">
import { Kanban, type KanbanColumnValue } from '@shapeon/vue/kanban'
import { computed, ref } from 'vue'

const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 3 },
  { value: 'done', label: 'Done' },
]
const teams = [
  { value: 'design', label: 'Design' },
  { value: 'build', label: 'Build' },
]
const work = [
  { value: 'logo', label: 'Draw the logo', column: 'todo', lane: 'design' },
  { value: 'menu', label: 'Lay out the menu', column: 'doing', lane: 'design' },
  { value: 'login', label: 'Sign-in page', column: 'todo', lane: 'build' },
  { value: 'search', label: 'Search', column: 'doing', lane: 'build' },
  { value: 'deploy', label: 'Deploy', column: 'done', lane: 'build' },
]
const board = ref<KanbanColumnValue[]>()
const done = computed(() =>
  board.value
    ?.filter((part) => part.column === 'done')
    .reduce((count, part) => count + part.cards.length, 0),
)
</script>

<template>
  <Kanban v-model="board" label="Release" :columns="stages" :cards="work" :lanes="teams" />
  <p>{{ done === undefined ? 'Not moved yet' : `${done} done` }}</p>
</template>
