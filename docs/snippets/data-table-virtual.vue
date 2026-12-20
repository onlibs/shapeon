<script setup lang="ts">
import { DataTable, type DataTableColumn } from '@shapeon/vue/data-table'
import { manyOrders, type Order } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]
const rows = manyOrders()
</script>

<template>
  <DataTable :rows="rows" :columns="columns" label="Ten thousand orders" searchable virtual />
</template>
