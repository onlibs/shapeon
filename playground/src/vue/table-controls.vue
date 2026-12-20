<script setup lang="ts">
// A data table: the same DOM as in React.

import type { DataTableQuery } from '@shapeon/vue/data-table'
import { DataTable, type DataTableColumn } from '@shapeon/vue/data-table'
import { ref, shallowRef, watch } from 'vue'
import { manyOrders, orders, ordersFrom } from '../data'

type Order = (typeof orders)[number]

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]
const city = ref('')
const picked = ref<string[]>([])
const query = ref<Partial<DataTableQuery>>({ pageSize: 5 })
const page = shallowRef<{ rows: Order[]; total: number }>({ rows: [], total: 0 })
const loading = ref(true)
const asked = ref(0)
watch(
  query,
  (now, _, onCleanup) => {
    const asking = new AbortController()
    onCleanup(() => asking.abort())
    loading.value = true
    ordersFrom(now, asking.signal).then(
      (next) => {
        // Answers only: a query that changed before its answer is dropped.
        asked.value++
        page.value = next
        loading.value = false
      },
      () => {},
    )
  },
  { immediate: true },
)
// A value here, not only in the template: the linter would make the import a type.
const rows = orders
const many = manyOrders()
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
    <DataTable
      v-model:query="query"
      :rows="page.rows"
      :columns="columns"
      label="Server orders"
      searchable
      search-label="Search the server"
      :server="{ total: page.total }"
      :loading="loading"
    />
    <p>Answers from the server: {{ asked }}</p>
    <DataTable
      :rows="many"
      :columns="columns"
      label="Many orders"
      searchable
      search-label="Search many orders"
      selectable
      virtual
    />
  </section>
</template>
