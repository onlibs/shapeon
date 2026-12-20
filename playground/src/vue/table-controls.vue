<script setup lang="ts">
// A data table: the same DOM as in React.
import { DataTable, type DataTableColumn } from '@shapeon/vue/data-table'
import { ref } from 'vue'
import { orders } from '../data'

type Order = (typeof orders)[number]

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]
const city = ref('')
const picked = ref<string[]>([])
// A value here, not only in the template: the linter would make the import a type.
const rows = orders
</script>

<template>
  <section aria-label="Tables">
    <h2>DataTable</h2>
    <label>
      City filter
      <input v-model="city" />
    </label>
    <DataTable
      :rows="rows"
      :columns="columns"
      label="Orders"
      searchable
      :default-query="{ pageSize: 5 }"
    />
    <DataTable
      :rows="rows"
      :columns="columns"
      label="Filtered orders"
      :default-query="{ pageSize: 50 }"
      :query="city ? { pageSize: 50, filters: { city } } : undefined"
    />
    <form aria-label="Picked orders form">
      <DataTable
        v-model:selected="picked"
        :rows="rows"
        :columns="columns"
        label="Picked orders"
        selectable
        name="orders"
        :default-query="{ pageSize: 5 }"
      />
      <p>Picked: {{ picked.join(', ') || 'none' }}</p>
    </form>
  </section>
</template>
