<script setup lang="ts">
import { CascadeSelect } from '@shapeon/vue/cascade-select'
import { Field } from '@shapeon/vue/field'
import { ref } from 'vue'
import { addresses } from './data'

const address = ref<string[] | null>(['tashkent', 'chilanzar', 'ch-1'])
</script>

<template>
  <div>
    <Field label="Address">
      <CascadeSelect v-model="address" name="address" :items="addresses" searchable clearable />
    </Field>
    <output>value: {{ JSON.stringify(address) }}</output>
  </div>
</template>
