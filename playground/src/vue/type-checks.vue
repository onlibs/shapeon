<!-- Never rendered: `pnpm typecheck` proves that templates infer the types of the items. -->
<script setup lang="ts">
import { Combobox } from '@shapeon/vue/combobox'
import { Menu, MenuRadioGroup } from '@shapeon/vue/menu'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { Select } from '@shapeon/vue/select'
import { Tabs } from '@shapeon/vue/tabs'

const items = [{ value: 1, label: 'One', extra: true }]
const isNumber = (_: number | null) => {}
const isOpen = (_: number) => {}
const isBoolean = (value: boolean) => String(value)
const isString = (_: string | null) => {}
</script>

<template>
  <Select :items="items" :model-value="1" @update:model-value="(value, details) => { isNumber(value); details.item?.extra }">
    <template #item="{ item }">{{ isBoolean(item.extra) }}</template>
  </Select>
  <RadioGroup :items="items" @update:model-value="(value, details) => { isNumber(value); details.item?.extra }">
    <template #item="{ item }">{{ isBoolean(item.extra) }}</template>
  </RadioGroup>
  <!-- @vue-expect-error The value must be one of the items' values. -->
  <RadioGroup :items="items" model-value="one" />
  <Menu :items="items" @select="(value, { item }) => { isNumber(value); isBoolean(item.extra) }">
    <template #item="{ item }">{{ isBoolean(item.extra) }}</template>
  </Menu>
  <MenuRadioGroup :model-value="1" @update:model-value="(value) => isNumber(value)" />
  <Tabs :items="items" :model-value="null" @update:model-value="(value) => isOpen(value)">
    <template #content="{ item }">{{ isBoolean(item.extra) }}</template>
  </Tabs>
  <!-- @vue-expect-error The value must be one of the items' values. -->
  <Tabs :items="items" model-value="one" />
  <!-- @vue-expect-error The value is a number. -->
  <Select :items="items" @update:model-value="(value) => isString(value)" />
  <!-- @vue-expect-error The value must be one of the items' values. -->
  <Select :items="items" model-value="one" />
  <Combobox :items="items" :filter="(item, search) => item.extra && search !== ''" @update:model-value="(value, details) => { isNumber(value); details.item?.extra }">
    <template #item="{ item }">{{ isBoolean(item.extra) }}</template>
  </Combobox>
  <!-- @vue-expect-error The value must be one of the items' values. -->
  <Combobox :items="items" model-value="one" />
</template>
