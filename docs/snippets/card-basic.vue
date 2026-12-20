<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Card } from '@shapeon/vue/card'
</script>

<template>
  <Card title="Order 1024" description="Placed on 18.12.2026, three items.">
    Delivery to Tashkent by courier.
    <template #footer><Button>Open</Button></template>
  </Card>
</template>
