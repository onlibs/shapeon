<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Progress } from '@shapeon/vue/progress'
import { ref } from 'vue'

const sent = ref(1)
</script>

<template>
  <div class="stack">
    <Progress label="Upload" :value="sent" :max="4" value-text="{value} of {max} files" />
    <Progress aria-label="Loading" />
    <div class="row">
      <Button @click="sent = Math.min(sent + 1, 4)">Send a file</Button>
      <Button @click="sent = 0">Start again</Button>
    </div>
  </div>
</template>
