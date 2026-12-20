<script setup lang="ts">
import { DataTable, type DataTableColumn, type DataTableQuery } from '@shapeon/vue/data-table'
import { ref, shallowRef, watch } from 'vue'
import { type Order, ordersFrom } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]
const query = ref<Partial<DataTableQuery>>({ pageSize: 5 })
const page = shallowRef<{ rows: Order[]; total: number }>({ rows: [], total: 0 })
const loading = ref(true)
// Each new query asks again; the answer to the one before is not waited for.
watch(
  query,
  (now, _, onCleanup) => {
    const asking = new AbortController()
    onCleanup(() => asking.abort())
    loading.value = true
    ordersFrom(now, asking.signal).then(
      (next) => {
        page.value = next
        loading.value = false
      },
      () => {},
    )
  },
  { immediate: true },
)
</script>

<template>
  <DataTable
    v-model:query="query"
    :rows="page.rows"
    :columns="columns"
    label="Orders on a server"
    searchable
    :server="{ total: page.total }"
    :loading="loading"
  />
</template>
