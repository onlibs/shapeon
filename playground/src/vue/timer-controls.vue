<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Timer, TimerArea, TimerItem, TimerRoot } from '@shapeon/vue/timer'
import { ref } from 'vue'

const done = ref(0)
const ticks = ref<number[]>([])
const start = ref(3000)
</script>

<template>
  <section aria-label="Timers">
    <h2>Timer</h2>
    <div data-testid="countdown">
      <Timer
        countdown
        :start-ms="start"
        controls
        @tick="(value: number) => ticks.push(value)"
        @complete="done++"
      />
    </div>
    <div data-testid="stopwatch">
      <Timer controls />
    </div>
    <div data-testid="long">
      <Timer countdown :start-ms="93784000" />
    </div>
    <div data-testid="broken">
      <Timer countdown :start-ms="-5" :interval="0" />
    </div>
    <TimerRoot :start-ms="65000" data-testid="parts">
      <TimerArea>
        <TimerItem unit="minutes" /> min <TimerItem unit="seconds" /> s
      </TimerArea>
    </TimerRoot>
    <div class="row">
      <Button @click="start = 10000">Ten seconds</Button>
    </div>
    <output data-testid="timers-state">{{ JSON.stringify({ done, ticks, start }) }}</output>
  </section>
</template>
