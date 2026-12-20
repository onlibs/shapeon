<script setup lang="ts">
import { DataTable, type DataTableColumn, useDataTable } from '@shapeon/vue/data-table'
import { Select } from '@shapeon/vue/select'
import { computed } from 'vue'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer' },
  { key: 'city', label: 'City' },
  { key: 'total', label: 'Total', align: 'end' },
]
const cities = [...new Set(orders.map((order) => order.city))].map((city) => ({
  value: city,
  label: city,
}))
const table = useDataTable({ rows: orders, columns, label: 'Orders by city' })
const city = computed({
  get: () => (table.value.query.filters.city as string | undefined) ?? null,
  set: (value) => table.value.setFilter('city', value),
})
</script>

<template>
  <div class="stack">
    <Select v-model="city" label="City" placeholder="Every city" :items="cities" />
    <DataTable :api="table" />
  </div>
</template>
