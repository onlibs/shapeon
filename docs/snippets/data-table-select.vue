<script setup lang="ts">
import { DataTable, type DataTableColumn } from '@shapeon/vue/data-table'
import { ref } from 'vue'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City' },
  { key: 'total', label: 'Total', align: 'end' },
]
const picked = ref<string[]>([])
// A value here, not only in the template: the linter would make the import a type.
const rows = orders
</script>

<template>
  <form class="stack">
    <DataTable
      v-model:selected="picked"
      :rows="rows"
      :columns="columns"
      label="Orders to ship"
      selectable
      name="orders"
      :default-query="{ pageSize: 5 }"
    />
    <p>{{ picked.length }} selected</p>
  </form>
</template>
