<script setup lang="ts">
import { Kanban, type KanbanColumnValue } from '@shapeon/vue/kanban'
import { computed, ref } from 'vue'

const stages = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]
const tickets = Array.from({ length: 500 }, (_, at) => ({
  value: `t${at + 1}`,
  label: `Ticket ${at + 1}`,
  column: 'backlog',
}))
const board = ref<KanbanColumnValue[]>()
const doing = computed(
  () => board.value?.find((part) => part.column === 'doing')?.cards.length ?? 0,
)
</script>

<template>
  <Kanban v-model="board" label="Support" :columns="stages" :cards="tickets" virtual />
  <p>{{ doing }} in progress</p>
</template>
