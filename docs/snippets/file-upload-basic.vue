<script setup lang="ts">
import { FileUpload } from '@shapeon/vue/file-upload'
import { ref } from 'vue'

const files = ref<File[]>([])
</script>

<template>
  <div>
    <FileUpload
      v-model="files"
      label="Documents"
      name="documents"
      :accept="['.pdf', '.txt', '.docx']"
      :max-files="3"
      :max-file-size="5_000_000"
    />
    <output>value: {{ JSON.stringify(files.map((file) => file.name)) }}</output>
  </div>
</template>
