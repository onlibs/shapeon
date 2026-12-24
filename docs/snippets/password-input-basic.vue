<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { PasswordInput } from '@shapeon/vue/password-input'
</script>

<template>
  <Field label="New password" description="At least 8 characters.">
    <PasswordInput name="password" autocomplete="new-password" :minlength="8" required />
  </Field>
</template>
