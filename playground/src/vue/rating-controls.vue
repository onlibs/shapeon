<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import {
  RatingGroup,
  RatingGroupControl,
  RatingGroupItem,
  RatingGroupLabel,
  RatingGroupRoot,
} from '@shapeon/vue/rating-group'
import { ref } from 'vue'

const sent = ref('')
const service = ref<number | null>(null)

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
</script>

<template>
  <section aria-label="Ratings">
    <h2>RatingGroup</h2>
    <form @submit.prevent="submit">
      <Field label="Service" description="From 1 to 5." required>
        <RatingGroup v-model="service" name="service" />
      </Field>
      <RatingGroup label="Food" name="food" :default-value="3.5" allow-half />
      <RatingGroup aria-label="Average" name="average" :default-value="4" readonly />
      <RatingGroup aria-label="Off" name="off" :default-value="2" disabled />
      <RatingGroupRoot name="parts" :count="3" :default-value="1">
        <RatingGroupLabel>Parts</RatingGroupLabel>
        <RatingGroupControl>
          <RatingGroupItem v-for="index in 3" :key="index" :index="index" />
        </RatingGroupControl>
      </RatingGroupRoot>
      <div class="row">
        <Button type="submit">Send</Button>
        <Button @click="service = 5">Five</Button>
        <Button @click="service = null">Clear</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <output data-testid="ratings">{{ sent }}</output>
    <output data-testid="ratings-state">{{ JSON.stringify({ service }) }}</output>
  </section>
</template>
