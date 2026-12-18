<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import { Select } from '@shapeon/vue/select'
import { ref } from 'vue'
import { cities } from './data'

const city = ref<number | null>(null)
const sent = ref('')

function send(event: Event) {
  const form = event.currentTarget as HTMLFormElement
  sent.value = new URLSearchParams(new FormData(form) as never).toString()
}
</script>

<template>
  <form @submit.prevent="send">
    <Field label="Name" description="As on your passport.">
      <Input name="name" required />
    </Field>
    <Select v-model="city" label="City" name="city" placeholder="Choose a city" :items="cities" />
    <Button type="submit">Send</Button>
    <output>{{ sent }}</output>
  </form>
</template>
