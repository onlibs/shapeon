<script setup lang="ts">
import { Kanban, type KanbanColumnValue } from '@shapeon/vue/kanban'
import { ref } from 'vue'

const stages = [
  { value: 'new', label: 'New' },
  { value: 'week', label: 'This week' },
  { value: 'later', label: 'Later' },
]
const issues = [
  { value: 'i1', label: 'Login fails on Safari', column: 'new' },
  { value: 'i2', label: 'Export cuts long names', column: 'new' },
  { value: 'i3', label: 'Typo on the price page', column: 'new' },
  { value: 'i4', label: 'Slow search with filters', column: 'new' },
  { value: 'i5', label: 'Dark mode in emails', column: 'later' },
]
const board = ref<KanbanColumnValue[]>()
const selected = ref<string[]>([])
</script>

<template>
  <Kanban
    v-model="board"
    v-model:selected="selected"
    label="Triage"
    :columns="stages"
    :cards="issues"
    multiple
  />
  <p>{{ selected.length }} selected</p>
</template>
