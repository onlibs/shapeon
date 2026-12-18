<script setup lang="ts">
import { Dialog, DialogClose } from '@shapeon/vue/dialog'
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
</script>

<template>
  <Dialog trigger="Edit profile" title="Profile" description="Your name as others see it.">
    <Field label="Name">
      <Input name="name" default-value="Ali" />
    </Field>
    <DialogClose>Save</DialogClose>
  </Dialog>
</template>
