<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Menu } from '@shapeon/vue/menu'
import { ref } from 'vue'

const actions = [
  { value: 'rename', label: 'Rename' },
  { value: 'copy', label: 'Make a copy' },
  { value: 'move', label: 'Move', disabled: true },
  { value: 'delete', label: 'Delete' },
]
const last = ref('')
</script>

<template>
  <div class="row">
    <Menu :as="Button" :items="actions" @select="(value: string | number) => (last = String(value))">
      Actions
    </Menu>
    <output>{{ last }}</output>
  </div>
</template>
