---
description: Take files dropped on a zone or picked with the browser's file picker. Limits by kind, number and size with a reason for each refused file, and the files go with the form.
---

<script setup>
import { FileUpload } from '@shapeon/vue/file-upload'
import { fileUpload } from '../configurators/file-upload'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# FileUpload

Take files: dropped on a zone, or picked with the browser's file picker.

<Demo name="file-upload-basic" />

::: code-group

<<< @/snippets/file-upload-basic.tsx [React]

<<< @/snippets/file-upload-basic.vue [Vue]

:::

## When to use

Use `FileUpload` for documents and pictures that a form sends: a passport scan, an invoice, photos of a product. It only takes the files; sending them to a server is up to your form or your code.

## Examples

### Try the options

Choose which files it takes, how many and how big, and the state, and copy the code: only what differs from the defaults is written.

<Configurator :schema="fileUpload" v-slot="{ props }">
  <FreshPreview :of="FileUpload" label="Documents" v-bind="props" />
</Configurator>

### The value

The value is the list of taken files (`File[]`). The change handler gets, as its second argument, `rejected`: the files that were not taken, each with its reasons.

::: code-group

```tsx [React]
onValueChange={(files, { rejected }) => {
  setFiles(files)
  for (const { file, problems } of rejected) console.log(file.name, problems)
}}
```

```vue [Vue]
<script setup lang="ts">
import type { FileRejection } from '@shapeon/vue/file-upload'

function report(_files: File[], { rejected }: { rejected: FileRejection[] }) {
  for (const { file, problems } of rejected) console.log(file.name, problems)
}
</script>

<template>
  <FileUpload v-model="files" @update:model-value="report" />
</template>
```

:::

### Limits

| Option | Takes |
|---|---|
| `accept` | Kinds of file: a MIME type (`image/*`, `application/pdf`) or an extension (`.pdf`), one or a list. The picker shows only them. |
| `maxFiles` | How many files, default 1. With more than one, several can be picked at once. |
| `maxFileSize`, `minFileSize` | The size of each file, in bytes. |

A file outside the limits is not taken, and the others are. The simple form lists each refused file with its reason, such as `big.png: Larger than 5 MB.` The reasons are:

| Problem | Text |
|---|---|
| `FILE_INVALID_TYPE` | This kind of file is not taken. |
| `FILE_TOO_LARGE` | Larger than 5 MB. |
| `FILE_TOO_SMALL` | Smaller than 1 kB. |
| `TOO_MANY_FILES` | Only one file. / No more than 3 files. |
| `FILE_EXISTS` | Already added. |

In Uzbek or Russian, or in your own words, give them once with [`ShapeonProvider`](/guide/texts). To show the reasons your own way, read `rejected` from the change handler or the hook.

### Your own list

With the parts, the list of files is yours: here, photos with a picture of each. The picture's address is freed when the file is removed, or when the element goes.

<Demo name="file-upload-parts" />

::: code-group

<<< @/snippets/file-upload-parts.tsx [React]

<<< @/snippets/file-upload-parts.vue [Vue]

:::

`FileUploadItemGroup` without children shows each file with its name, its size and a button to remove it.

### In a form

Give `name`, and the form sends the files through a hidden `<input type="file">`, as a plain form or `FormData` sends any file input. `required` is the browser's own: the form stops until a file is taken. `form` connects it to a form elsewhere on the page. A form reset returns to `defaultValue`, or to the first value of a controlled upload. If your change handler refuses a change, the input keeps the files of the value, not the ones just picked, so the form never sends others. Inside a `Field`, leave out `label`: a click on the field's label opens the picker.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves to the Choose button, then to each Remove button. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | On the Choose button, opens the browser's file picker. |

The drop zone takes drops and mouse clicks, but is not a button itself: the Choose button inside it is the way for the keyboard and for screen readers, since a button inside a button is announced badly. Each Remove button is named with its file (`Remove photo.png`). The list of refused files is a live region: screen readers hear the reasons after each pick, also for the same file twice. A file dropped on the list of files, or anywhere else in the component, is taken as on the zone; one dropped outside the component does not make the browser open it.

## Styling

| Part | Element | States |
|---|---|---|
| `file-upload-root` | `<div>` | `data-dragging`, `data-disabled`, `data-readonly` |
| `file-upload-label` | `<label>` | `data-disabled`, `data-invalid`, `data-required` |
| `file-upload-dropzone` | `<div>` | `data-dragging`, `data-disabled`, `data-readonly`, `data-invalid` |
| `file-upload-trigger` | `<button>` | `data-disabled`, `data-readonly`, `data-invalid` |
| `file-upload-hidden-input` | `<input type="file">`, hidden | |
| `file-upload-item-group` | `<ul>` | `data-disabled` |
| `file-upload-item` | `<li>` | `data-disabled` |
| `file-upload-item-name`, `file-upload-item-size-text` | `<span>` | `data-disabled` |
| `file-upload-item-preview-image` | `<img>`, named with the file's name | `data-disabled` |
| `file-upload-item-delete-trigger` | `<button>` | `data-disabled`, `data-readonly` |
| `file-upload-clear-trigger` | `<button>` | `data-disabled`, `data-readonly`; `hidden` while there are no files |
| `file-upload-rejected` | `<div role="status">`, with a `<ul>` of the reasons | |

## API

<!--@include: ../.generated/file-upload.md-->
