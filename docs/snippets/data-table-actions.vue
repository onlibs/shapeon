<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { DataTable, type DataTableColumn, useDataTable } from '@shapeon/vue/data-table'
import { computed, ref } from 'vue'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City' },
  { key: 'total', label: 'Total', align: 'end' },
]
const shipped = ref<string[]>([])
const table = useDataTable({
  rows: orders,
  columns,
  label: 'Orders with actions',
  selectable: true,
  defaultQuery: { pageSize: 5 },
})
const picked = computed(() => table.value.selectedRows)
const ship = () => {
  shipped.value = picked.value.map((order) => order.customer)
  table.value.clearSelection()
}
</script>

<template>
  <div class="stack">
    <div class="row" role="toolbar" aria-label="Selected orders">
      <span>{{ picked.length }} selected</span>
      <Button data-variant="primary" :disabled="picked.length === 0" @click="ship">Ship</Button>
      <Button :disabled="picked.length === 0" @click="table.clearSelection()">Clear</Button>
    </div>
    <DataTable :api="table" />
    <p v-if="shipped.length > 0">Shipped: {{ shipped.join(', ') }}</p>
  </div>
</template>
