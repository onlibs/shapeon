<!-- Never rendered: `pnpm typecheck` proves that templates infer the types of the items. -->
<script setup lang="ts">
import { Menu, MenuRadioGroup } from '@shapeon/vue/menu'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { Select } from '@shapeon/vue/select'

const items = [{ value: 1, label: 'One', extra: true }]
const isNumber = (_: number | null) => {}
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
  <!-- @vue-expect-error The value is a number. -->
  <Select :items="items" @update:model-value="(value) => isString(value)" />
  <!-- @vue-expect-error The value must be one of the items' values. -->
  <Select :items="items" model-value="one" />
</template>
