<script setup lang="ts">
import { Pagination } from '@shapeon/vue/pagination'
import { ref } from 'vue'

const page = ref(1)
</script>

<template>
  <div>
    <Pagination v-model:page="page" :page-count="20" />
    <output>page: {{ page }}</output>
  </div>
</template>
