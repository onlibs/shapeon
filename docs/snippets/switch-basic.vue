<script setup lang="ts">
import { Switch } from '@shapeon/vue/switch'
import { ref } from 'vue'

const on = ref(true)
</script>

<template>
  <div>
    <Switch v-model="on" name="alerts">Email me about new orders</Switch>
    <output>{{ on ? 'on' : 'off' }}</output>
  </div>
</template>
