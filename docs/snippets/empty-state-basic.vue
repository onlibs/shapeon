<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { EmptyState } from '@shapeon/vue/empty-state'
</script>

<template>
  <EmptyState description="Orders show here once a customer buys.">
    <Button>Add an order</Button>
  </EmptyState>
</template>
