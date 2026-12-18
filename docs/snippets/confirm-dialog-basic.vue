<script setup lang="ts">
import { ConfirmDialog } from '@shapeon/vue/confirm-dialog'
import { ref } from 'vue'

const deleted = ref(false)
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function remove() {
  await wait(1000) // the request to your server
  deleted.value = true
}
</script>

<template>
  <div class="row">
    <ConfirmDialog
      trigger="Delete the file"
      title="Delete report.pdf?"
      description="It cannot be brought back."
      confirm-label="Delete"
      :on-confirm="remove"
    />
    <output>{{ deleted ? 'deleted' : '' }}</output>
  </div>
</template>
