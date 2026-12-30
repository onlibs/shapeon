<script setup lang="ts">
// One small piece for the moving showcases: a component or two in a card, nothing that opens a
// popup, so a piece works also on a moving or tilted plane.
import { Avatar } from '@shapeon/vue/avatar'
import { Button } from '@shapeon/vue/button'
import { Checkbox } from '@shapeon/vue/checkbox'
import { NumberInput } from '@shapeon/vue/number-input'
import { Pagination } from '@shapeon/vue/pagination'
import { PinInput } from '@shapeon/vue/pin-input'
import { Progress } from '@shapeon/vue/progress'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { RatingGroup } from '@shapeon/vue/rating-group'
import { Slider } from '@shapeon/vue/slider'
import { Switch } from '@shapeon/vue/switch'
import { Tag } from '@shapeon/vue/tag'
import { Timer } from '@shapeon/vue/timer'
import { ToggleGroup } from '@shapeon/vue/toggle-group'
import type { PieceName } from './pieces'

const { name } = defineProps<{ name: PieceName }>()
const views = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
  { value: 'map', label: 'Map' },
]
const sizes = [
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
]
</script>

<template>
  <div class="piece" :class="{ wide: name === 'slider' || name === 'progress' }">
    <Switch v-if="name === 'switch'" :default-checked="true">Dark mode</Switch>
    <RatingGroup v-else-if="name === 'rating'" aria-label="Rating" :default-value="4" />
    <template v-else-if="name === 'tags'">
      <Tag type="success">Delivered</Tag>
      <Tag type="warning">On the way</Tag>
      <Tag type="accent">New</Tag>
    </template>
    <Slider v-else-if="name === 'slider'" aria-label="Volume" :default-value="[60]" />
    <template v-else-if="name === 'avatars'">
      <Avatar name="Dilnoza Karimova" />
      <Avatar name="Jasur Tursunov" />
      <Avatar name="Malika Usmonova" />
    </template>
    <Checkbox v-else-if="name === 'checkbox'" :default-checked="true">Remember me</Checkbox>
    <template v-else-if="name === 'buttons'">
      <Button data-variant="primary">Save</Button>
      <Button>Cancel</Button>
    </template>
    <Pagination v-else-if="name === 'pagination'" :page-count="9" :default-page="4" />
    <PinInput v-else-if="name === 'pin'" aria-label="Code" :count="4" :default-value="'2026'" />
    <Progress v-else-if="name === 'progress'" aria-label="Upload" :value="68" />
    <ToggleGroup v-else-if="name === 'toggle'" aria-label="View" :items="views" default-value="grid" />
    <Timer v-else-if="name === 'timer'" auto-start />
    <template v-else-if="name === 'danger'">
      <Button data-variant="danger" data-size="sm">Delete</Button>
      <Button data-variant="ghost" data-size="sm">Undo</Button>
    </template>
    <RadioGroup v-else-if="name === 'radio'" aria-label="Size" :items="sizes" default-value="m" orientation="horizontal" />
    <NumberInput v-else-if="name === 'number'" aria-label="Quantity" :default-value="2" :min="1" />
  </div>
</template>

<style scoped>
.piece {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 18px;
  border: 1px solid var(--shapeon-color-border);
  border-radius: 14px;
  background: var(--shapeon-color-surface);
  box-shadow: var(--shapeon-shadow-md);
  white-space: nowrap;
}
.piece.wide {
  inline-size: 240px;
}
.piece.wide > * {
  flex: 1;
}
</style>
