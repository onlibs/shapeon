<script setup lang="ts">
import { Alert, AlertDescription, AlertRoot, AlertTitle } from '@shapeon/vue/alert'
import { Button } from '@shapeon/vue/button'
import { Dialog } from '@shapeon/vue/dialog'
import { Input } from '@shapeon/vue/input'
import {
  createToaster,
  ToastClose,
  Toaster,
  ToastRoot,
  ToastTitle,
  toaster,
  useToaster,
} from '@shapeon/vue/toast'
import { h, ref } from 'vue'
import { slowWork } from '../data'

const chat = createToaster()
const byHand = createToaster()
const work = slowWork()
const hook = useToaster({
  toaster: byHand,
  label: 'By hand',
  placement: 'top-start',
  hotkey: false,
})

const retries = ref(0)
const closed = ref(0)
const alert = ref(false)

const problem = () =>
  toaster.error({
    title: 'Not stored',
    description: 'No connection',
    duration: 0,
    action: { label: 'Retry', onClick: () => retries.value++ },
  })
// With braces: Vue would report the error of a promise that a handler returns.
const doWork = () => {
  toaster.promise(work(), {
    loading: 'Working',
    success: (times) => ({ title: `Worked ${times} time`, duration: 0 }),
    error: (error) => ({ title: 'Broken', description: (error as Error).message, duration: 0 }),
  })
}
const showShort = () =>
  toaster.show({
    id: 'short',
    title: () => h('b', 'Short'),
    duration: 700,
    closable: false,
    onClose: () => closed.value++,
  })
const talk = () => {
  for (const title of ['One', 'Two', 'Three']) chat.show(title)
}
</script>

<template>
  <section aria-label="Messages">
    <h2>Toast, Alert</h2>
    <div class="row">
      <Button @click="toaster.success('Stored')">Toast ok</Button>
      <Button @click="problem">Toast problem</Button>
      <Button @click="doWork">Toast work</Button>
      <Button @click="showShort">Toast short</Button>
      <Button @click="talk">Toast chat</Button>
      <Button @click="byHand.show({ title: 'Made by hand', duration: 0 })">Toast hook</Button>
      <Button @click="toaster.dismiss()">Toast none</Button>
      <Dialog trigger="Toast dialog" title="A window under toasts">
        <Input aria-label="Text under toasts" />
        <Button @click="problem">Toast inside</Button>
      </Dialog>
      <Button @click="alert = !alert">Toggle alert</Button>
    </div>
    <Input aria-label="Text next to toasts" />
    <Alert
      v-if="alert"
      type="error"
      title="No place left"
      description="Remove something."
      class="box"
    >
      <Button @click="alert = false">Hide it</Button>
    </Alert>
    <AlertRoot type="info" role="note">
      <AlertTitle as="h3">Good to know</AlertTitle>
      <AlertDescription>This text is always here.</AlertDescription>
    </AlertRoot>
    <output data-testid="toasts">{{ retries }} {{ closed }}</output>
    <Toaster />
    <Toaster
      v-slot="{ toast }"
      :toaster="chat"
      label="Chat"
      hotkey="Alt+C"
      placement="top"
      :max="2"
      :duration="600"
      class="chat"
    >
      <ToastRoot class="message">
        <i>New:</i> <ToastTitle as="b" />
        <ToastClose :as="Button">Read</ToastClose>
        <span>{{ toast.id }}</span>
      </ToastRoot>
    </Toaster>
    <div v-bind="hook.getRegionProps()">
      <div v-for="toast in hook.toasts" :key="toast.id" v-bind="hook.getToastProps(toast)">
        <span v-bind="hook.getTitleProps()">{{ toast.title }}</span>
        <button v-bind="hook.getCloseProps(toast)">×</button>
      </div>
    </div>
  </section>
</template>
