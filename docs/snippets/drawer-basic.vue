<script setup lang="ts">
import { Drawer, DrawerClose } from '@shapeon/vue/drawer'
</script>

<template>
  <Drawer trigger="Order 1024" title="Order 1024" description="Paid, not shipped yet.">
    <p>Two items, to be delivered in Tashkent.</p>
    <DrawerClose>Close</DrawerClose>
  </Drawer>
</template>
