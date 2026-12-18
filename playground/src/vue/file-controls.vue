<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import { FileUpload } from '@shapeon/vue/file-upload'
import { ref } from 'vue'

const sent = ref('')
const photo = ref<File[]>([])
const notes = ref<File[]>([])
const names = (files: readonly File[]) => files.map((file) => file.name)

function submit(event: Event) {
  sent.value = JSON.stringify(
    [...new FormData(event.currentTarget as HTMLFormElement)].map(([key, value]) => [
      key,
      value instanceof File ? `${value.name}:${value.size}` : value,
    ]),
  )
}
// The app takes no file named "secret".
function noSecrets(files: File[]) {
  if (!files.some((file) => file.name.startsWith('secret'))) notes.value = files
}
</script>

<template>
  <section aria-label="Files">
    <h2>FileUpload</h2>
    <form @submit.prevent="submit">
      <Field label="Photo" description="An image, up to 1 MB.">
        <FileUpload v-model="photo" name="photo" accept="image/*" :max-file-size="1000000" required />
      </Field>
      <FileUpload label="Documents" name="docs" :accept="['.pdf', '.txt']" :max-files="3" />
      <FileUpload
        label="Notes"
        name="notes"
        :max-files="2"
        :max-file-size="100"
        :model-value="notes"
        @update:model-value="noSecrets"
      />
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <output data-testid="files">{{ sent }}</output>
    <output data-testid="files-state">{{ JSON.stringify({ photo: names(photo), notes: names(notes) }) }}</output>
  </section>
</template>
