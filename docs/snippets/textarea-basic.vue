<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { Textarea } from '@shapeon/vue/textarea'
import { ref } from 'vue'

const note = ref('')
</script>

<template>
  <Field label="Note" :description="`${note.length} of 200 characters`">
    <Textarea v-model="note" name="note" rows="2" maxlength="200" auto-resize />
  </Field>
</template>
