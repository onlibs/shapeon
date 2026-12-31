<script setup lang="ts">
import { Kanban, type KanbanColumnValue } from '@shapeon/vue/kanban'
import { ref } from 'vue'

const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]
const work = [
  { value: 'call', label: 'Call the bank', column: 'todo' },
  { value: 'report', label: 'Write the report', column: 'todo' },
  { value: 'meet', label: 'Team meeting', column: 'doing' },
  { value: 'mail', label: 'Answer the mail', column: 'done' },
]
const board = ref<KanbanColumnValue[]>()
</script>

<template>
  <Kanban v-model="board" label="Sprint" :columns="stages" :cards="work" />
  <p>{{ board ? `${board[0]?.cards.length ?? 0} to do` : 'Not moved yet' }}</p>
</template>
