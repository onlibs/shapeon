<script setup lang="ts">
// What the theme configurator draws: a small form of the kit's components, on the page's own
// background and text colour, so a mode and a theme show in full.
import { Alert } from '@shapeon/vue/alert'
import { Button } from '@shapeon/vue/button'
import { Checkbox } from '@shapeon/vue/checkbox'
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import { Progress } from '@shapeon/vue/progress'
import { Select } from '@shapeon/vue/select'
import { Switch } from '@shapeon/vue/switch'
import { Tag } from '@shapeon/vue/tag'

const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
  { value: 3, label: 'Buxoro' },
]
</script>

<template>
  <div class="theme-preview">
    <div class="head">
      <strong>New order</strong>
      <Tag type="accent">Draft</Tag>
    </div>
    <Field label="Name"><Input default-value="Ali Valiyev" /></Field>
    <Select label="City" :items="cities" :default-value="2" />
    <div class="row">
      <Checkbox default-checked>Gift wrap</Checkbox>
      <Switch default-checked>Notify me</Switch>
    </div>
    <Progress label="Filled" :value="60" />
    <Alert type="info" title="Delivery" description="Tomorrow, from 10 to 14." />
    <div class="row">
      <Button data-variant="primary">Place the order</Button>
      <Button>Save</Button>
      <Button data-variant="ghost">Cancel</Button>
    </div>
  </div>
</template>

<style scoped>
.theme-preview {
  display: grid;
  gap: calc(var(--shapeon-space) * 4);
  max-inline-size: 420px;
  padding: calc(var(--shapeon-space) * 5);
  border: 1px solid var(--shapeon-color-border);
  border-radius: var(--shapeon-radius-lg);
  background: var(--shapeon-color-surface);
  color: var(--shapeon-color-fg);
  font-family: var(--shapeon-font);
  font-size: var(--shapeon-text-md);
}
.head,
.row {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--shapeon-space) * 3);
  align-items: center;
}
.head {
  justify-content: space-between;
}
</style>
