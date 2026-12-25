<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { ToggleGroup, ToggleGroupItem, ToggleGroupRoot } from '@shapeon/vue/toggle-group'
import { ref } from 'vue'

const alignments = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
  { value: 'justify', label: 'Justify', disabled: true },
]
const formats = [
  { value: 'bold', label: 'Bold' },
  { value: 'italic', label: 'Italic' },
  { value: 'underline', label: 'Underline' },
]
const views = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
]
const sizes = [
  { value: 1, label: 'Small' },
  { value: 2, label: 'Large' },
]
const align = ref<string | null>('center')
const format = ref<string[]>(['bold'])
</script>

<template>
  <section aria-label="Toggles">
    <h2>ToggleGroup</h2>
    <ToggleGroup v-model="align" aria-label="Alignment" :items="alignments" />
    <ToggleGroup v-model="format" aria-label="Format" :items="formats" multiple />
    <ToggleGroup aria-label="View" :items="views" default-value="list" :deselectable="false" />
    <ToggleGroup aria-label="Locked" :items="views" default-value="grid" disabled />
    <ToggleGroupRoot aria-label="Size" :items="sizes" orientation="vertical">
      <ToggleGroupItem v-for="size in sizes" :key="size.value" :item="size">
        {{ size.label }} size
      </ToggleGroupItem>
    </ToggleGroupRoot>
    <div class="row">
      <Button @click="align = 'right'">Align right</Button>
      <Button @click="format = []">Plain</Button>
    </div>
    <output data-testid="toggles-state">{{ JSON.stringify({ align, format }) }}</output>
  </section>
</template>
