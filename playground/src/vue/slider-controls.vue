<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import {
  Slider,
  SliderControl,
  SliderLabel,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SliderValueText,
} from '@shapeon/vue/slider'
import { ref } from 'vue'

const uzs = { style: 'currency', currency: 'UZS', maximumFractionDigits: 0 } as const
const sent = ref('')
const volume = ref(30)
const ended = ref<number | number[] | null>(null)

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
</script>

<template>
  <section aria-label="Sliders">
    <h2>Slider</h2>
    <form @submit.prevent="submit">
      <Field label="Volume" description="From 0 to 100.">
        <Slider v-model="volume" name="volume" show-value />
      </Field>
      <Field label="Price">
        <Slider
          name="price"
          :default-value="[100000, 400000]"
          :max="500000"
          :step="10000"
          :large-step="100000"
          :format-options="uzs"
          :marks="[0, 250000, 500000]"
          show-value
          @value-change-end="(value) => (ended = value)"
        />
      </Field>
      <Slider aria-label="Locked" name="locked" :default-value="7" :max="10" readonly />
      <Slider aria-label="Off" name="off" :default-value="2" :max="10" disabled />
      <SliderRoot name="parts" :default-value="0.4" :max="1" :step="0.1" orientation="vertical">
        <SliderLabel>Parts</SliderLabel>
        <SliderControl>
          <SliderTrack>
            <SliderRange />
          </SliderTrack>
          <SliderThumb :index="0" />
        </SliderControl>
        <SliderValueText />
      </SliderRoot>
      <div class="row">
        <Button type="submit">Send</Button>
        <Button @click="volume = 80">Loud</Button>
      </div>
    </form>
    <output data-testid="sliders">{{ sent }}</output>
    <output data-testid="sliders-state">{{ JSON.stringify({ volume, ended }) }}</output>
  </section>
</template>
