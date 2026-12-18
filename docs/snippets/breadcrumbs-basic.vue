<script setup lang="ts">
import { Breadcrumbs } from '@shapeon/vue/breadcrumbs'

const path = [
  { label: 'Home', href: '/' },
  { label: 'Phones', href: '?section=phones' },
  { label: 'Accessories' },
  { label: 'Cases' },
]
</script>

<template>
  <Breadcrumbs :items="path" />
</template>
