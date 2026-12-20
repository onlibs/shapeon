<script setup lang="ts">
import { Tag } from '@shapeon/vue/tag'
</script>

<template>
  <div class="row">
    <Tag>Draft</Tag>
    <Tag type="accent">New</Tag>
    <Tag type="info">Packed</Tag>
    <Tag type="success">Paid</Tag>
    <Tag type="warning">Late</Tag>
    <Tag type="error">Cancelled</Tag>
  </div>
</template>
