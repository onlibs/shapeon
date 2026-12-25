<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Timer } from '@shapeon/vue/timer'
import { ref } from 'vue'

const waiting = ref(true)
</script>

<template>
  <p v-if="waiting">
    Send the code again in
    <Timer countdown :start-ms="30000" auto-start @complete="waiting = false" />
  </p>
  <Button v-else @click="waiting = true">Send the code again</Button>
</template>
