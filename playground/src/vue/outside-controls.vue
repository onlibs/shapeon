<script setup lang="ts">
import { Dialog, useDialog } from '@shapeon/vue/dialog'
import { Field } from '@shapeon/vue/field'
import { Select, useSelect } from '@shapeon/vue/select'
import { Tabs, useTabs } from '@shapeon/vue/tabs'
import Delivery from './outside-delivery.vue'

const cities = [
  { value: 'tashkent', label: 'Tashkent' },
  { value: 'samarkand', label: 'Samarkand' },
]
const panels = [
  { value: 'one', label: 'One', content: 'Panel one' },
  { value: 'two', label: 'Two', content: 'Panel two' },
]
const dialog = useDialog()
const city = useSelect({ items: cities, name: 'outside-city' })
const tabs = useTabs({ defaultValue: 'one' })
</script>

<template>
  <section aria-label="Outside">
    <h2>From outside</h2>
    <button type="button" @click="dialog.setOpen(true)">Open the dialog</button>
    <Dialog :api="dialog" title="Opened from outside">The page opened it.</Dialog>
    <Select :api="city" label="City" />
    <button type="button" @click="city.setValue('samarkand')">Samarkand</button>
    <Tabs :api="tabs" :items="panels" />
    <button type="button" @click="tabs.setValue('two')">Second tab</button>
    <Field label="Delivery day">
      <Delivery />
    </Field>
    <output data-testid="outside-state">{{
      JSON.stringify({ dialog: dialog.open, city: city.value, tab: tabs.value })
    }}</output>
  </section>
</template>
