<script setup lang="ts">
import { DataTable, type DataTableColumn } from '@shapeon/vue/data-table'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]
// A value here, not only in the template: the linter would make the import a type.
const rows = orders
</script>

<template>
  <DataTable :rows="rows" :columns="columns" label="Orders" searchable :default-query="{ pageSize: 5 }">
    <template #cell-total="{ value }">{{ value }} USD</template>
  </DataTable>
</template>
