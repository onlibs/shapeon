<script setup lang="ts">
import { useSelect } from '@shapeon/vue/select'
import { cities } from './data'

const select = useSelect({ items: cities, name: 'city' })
</script>

<template>
  <div v-bind="select.getRootProps()">
    <label v-bind="select.getLabelProps()">City</label>
    <button v-bind="select.getTriggerProps()">{{ select.item?.label ?? 'Choose a city' }}</button>
    <div v-if="select.open" v-bind="select.getPositionerProps()">
      <div v-bind="select.getContentProps()">
        <div v-for="city in cities" :key="city.value" v-bind="select.getItemProps(city)">
          {{ city.label }}
        </div>
      </div>
    </div>
    <select v-bind="select.getHiddenSelectProps()">
      <option v-for="option in select.hiddenOptions" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </div>
</template>
