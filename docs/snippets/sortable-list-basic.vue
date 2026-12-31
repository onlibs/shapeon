<script setup lang="ts">
import { SortableList } from '@shapeon/vue/sortable-list'
import { ref } from 'vue'

const tasks = [
  { value: 'call', label: 'Call the bank' },
  { value: 'report', label: 'Write the report' },
  { value: 'meet', label: 'Team meeting' },
]
const order = ref(['call', 'report', 'meet'])
</script>

<template>
  <SortableList v-model="order" label="Today" :items="tasks" />
  <p>{{ order.join(', ') }}</p>
</template>
