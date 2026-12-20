<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Checkbox } from '@shapeon/vue/checkbox'
import { Progress } from '@shapeon/vue/progress'
import { Select } from '@shapeon/vue/select'
import { Switch } from '@shapeon/vue/switch'
import { Tag } from '@shapeon/vue/tag'
import { cities } from './data'
</script>

<template>
  <div class="stack">
    <div class="row">
      <Button data-variant="primary">Save</Button>
      <Button>Cancel</Button>
      <Button data-variant="ghost">More</Button>
      <Button data-variant="danger">Delete</Button>
      <Tag type="accent">New</Tag>
      <Tag type="success">Paid</Tag>
    </div>
    <div class="row">
      <Select label="City" :items="cities" :default-value="1" />
      <Checkbox :default-checked="true">Remember me</Checkbox>
      <Switch :default-checked="true">Notifications</Switch>
    </div>
    <Progress label="Uploading" :value="64" />
  </div>
</template>
