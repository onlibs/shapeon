<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import {
  PasswordInput,
  PasswordInputInput,
  PasswordInputRoot,
  PasswordInputToggle,
} from '@shapeon/vue/password-input'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
import { ref } from 'vue'

const sent = ref('')
const code = ref('')
const shown = ref(false)
function send(event: Event) {
  sent.value = String(new FormData(event.currentTarget as HTMLFormElement).get('password') ?? '')
}
</script>

<template>
  <section aria-label="Passwords">
    <h2>PasswordInput</h2>
    <form aria-label="Sign in" @submit.prevent="send">
      <Field label="Password" description="At least 8 characters.">
        <PasswordInput name="password" default-value="secret-1" />
      </Field>
      <PasswordInput
        v-model="code"
        v-model:visible="shown"
        aria-label="Code"
        autocomplete="new-password"
      />
      <button type="submit">Sign in</button>
      <button type="reset">Reset sign in</button>
    </form>
    <PasswordInputRoot disabled>
      <PasswordInputInput aria-label="Locked" />
      <PasswordInputToggle />
    </PasswordInputRoot>
    <ShapeonProvider :texts="uz">
      <PasswordInput aria-label="Parol" />
    </ShapeonProvider>
    <output data-testid="password-sent">{{ sent }}</output>
    <output data-testid="code">{{ `${code}|${shown}` }}</output>
  </section>
</template>
