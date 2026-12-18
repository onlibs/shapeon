<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Toaster, toaster } from '@shapeon/vue/toast'

const save = () => new Promise((done) => setTimeout(done, 1500))

function problem() {
  toaster.error({
    title: 'Not sent',
    description: 'No connection.',
    action: { label: 'Retry', onClick: () => toaster.info('Sending again') },
  })
}
</script>

<template>
  <div class="row">
    <Button @click="toaster.success('Saved')">Success</Button>
    <Button @click="problem">Error with an action</Button>
    <Button
      @click="toaster.promise(save(), { loading: 'Saving…', success: 'Saved', error: 'Not saved' })"
    >
      Work that takes time
    </Button>
    <!-- Once on the page; the toasts show here. -->
    <Toaster />
  </div>
</template>
