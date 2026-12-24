<script setup lang="ts">
import { Checkbox } from '@shapeon/vue/checkbox'
import { Popover, PopoverClose } from '@shapeon/vue/popover'
</script>

<template>
  <Popover trigger="Filters" title="Filters" description="Show only these orders.">
    <Checkbox default-checked>Paid</Checkbox>
    <Checkbox>Shipped</Checkbox>
    <PopoverClose>Apply</PopoverClose>
  </Popover>
</template>
