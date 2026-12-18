<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import { computed, ref } from 'vue'

const email = ref('')
const touched = ref(false)
const error = computed(() =>
  touched.value && !email.value.includes('@') ? 'Enter an email with @' : undefined,
)
</script>

<template>
  <Field label="Email" description="We never share it." :error="error" required>
    <Input v-model="email" type="email" name="email" @blur="touched = true" />
  </Field>
</template>
