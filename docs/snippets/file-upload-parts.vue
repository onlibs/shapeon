<script setup lang="ts">
import {
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDeleteTrigger,
  FileUploadItemGroup,
  FileUploadItemName,
  FileUploadItemPreviewImage,
  FileUploadLabel,
  FileUploadRejected,
  FileUploadRoot,
  FileUploadTrigger,
} from '@shapeon/vue/file-upload'
import { ref } from 'vue'

const photos = ref<File[]>([])
const keyOf = (file: File) => `${file.name}:${file.size}:${file.lastModified}`
</script>

<template>
  <FileUploadRoot v-model="photos" name="photos" accept="image/*" :max-files="4">
    <FileUploadLabel>Photos</FileUploadLabel>
    <FileUploadDropzone>
      Drop photos here, or <FileUploadTrigger>choose them</FileUploadTrigger>
    </FileUploadDropzone>
    <FileUploadItemGroup class="photos">
      <FileUploadItem v-for="photo in photos" :key="keyOf(photo)" :file="photo">
        <FileUploadItemPreviewImage />
        <FileUploadItemName />
        <FileUploadItemDeleteTrigger>Remove</FileUploadItemDeleteTrigger>
      </FileUploadItem>
    </FileUploadItemGroup>
    <FileUploadRejected />
  </FileUploadRoot>
</template>
