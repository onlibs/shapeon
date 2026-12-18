<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { ref } from 'vue'

const saving = ref(false)

function save() {
  saving.value = true
  setTimeout(() => (saving.value = false), 1500)
}
</script>

<template>
  <div class="row">
    <Button :loading="saving" @click="save">{{ saving ? 'Saving…' : 'Save' }}</Button>
    <Button disabled>Delete</Button>
    <Button as="a" href="#links">A link</Button>
  </div>
</template>
