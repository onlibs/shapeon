<script setup lang="ts">
import { CascadeSelect } from '@shapeon/vue/cascade-select'
import { Field } from '@shapeon/vue/field'
import { ref } from 'vue'
import { lazyRegions, loadDistricts } from './data'

const place = ref<string[] | null>(null)
</script>

<template>
  <div>
    <Field label="Delivery">
      <CascadeSelect
        v-model="place"
        name="delivery"
        :items="lazyRegions"
        :load-children="loadDistricts"
      />
    </Field>
    <output>value: {{ JSON.stringify(place) }}</output>
  </div>
</template>
