<script setup lang="ts">
// An assistant writes Shapeon: a request is typed, the answer's code comes line by line, and the
// component it wrote appears, live. It plays once when it comes into view, and again on a click;
// for readers who ask for less motion, everything is there at once.
import { DatePicker } from '@shapeon/vue/date-picker'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const ask = 'Add a delivery date picker, in Uzbek, that sends an ISO date.'
const answer = `import { DatePicker } from '@shapeon/vue/date-picker'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'

<ShapeonProvider :texts="uz">
  <DatePicker label="Yetkazish kuni" name="day" />
</ShapeonProvider>`

const typed = ref('')
const written = ref('')
const shown = ref(false)
const box = ref<HTMLElement>()
let timers: ReturnType<typeof setTimeout>[] = []
let watcher: IntersectionObserver | undefined

const stop = () => {
  for (const timer of timers) clearTimeout(timer)
  timers = []
}
const play = () => {
  stop()
  typed.value = ''
  written.value = ''
  shown.value = false
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    typed.value = ask
    written.value = answer
    shown.value = true
    return
  }
  ask.split('').forEach((_, at) => {
    timers.push(setTimeout(() => (typed.value = ask.slice(0, at + 1)), 30 * at))
  })
  const lines = answer.split('\n')
  const start = 30 * ask.length + 500
  lines.forEach((_, at) => {
    timers.push(
      setTimeout(() => (written.value = lines.slice(0, at + 1).join('\n')), start + 220 * at),
    )
  })
  timers.push(setTimeout(() => (shown.value = true), start + 220 * lines.length + 300))
}
onMounted(() => {
  watcher = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      play()
      watcher?.disconnect()
    },
    { threshold: 0.4 },
  )
  if (box.value) watcher.observe(box.value)
})
onBeforeUnmount(() => {
  stop()
  watcher?.disconnect()
})
</script>

<template>
  <div ref="box" class="ai">
    <div class="chat">
      <div class="bar" aria-hidden="true"><i /><i /><i /><span>An example · your assistant with the Shapeon MCP</span></div>
      <div class="me">
        <p>{{ typed }}<span v-if="typed.length < ask.length" class="caret" aria-hidden="true" /></p>
      </div>
      <div v-if="written" class="bot">
        <pre><code>{{ written }}</code></pre>
      </div>
      <div v-if="shown" class="result">
        <ShapeonProvider :texts="uz">
          <DatePicker label="Yetkazish kuni" name="day" default-value="2026-12-31" />
        </ShapeonProvider>
      </div>
      <button type="button" class="again" @click="play">Play again</button>
    </div>
    <ul class="why">
      <li><strong>llms.txt</strong> every page in one file, for any assistant</li>
      <li><strong>MCP server</strong> components, props and tokens on request</li>
      <li><strong>One API</strong> what it writes for React works the same in Vue</li>
    </ul>
  </div>
</template>

<style scoped>
.ai {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 40px;
  align-items: center;
}
.chat {
  position: relative;
  display: grid;
  gap: 14px;
  min-block-size: 440px;
  align-content: start;
  padding: 0 22px 22px;
  border: 1px solid var(--shapeon-color-border);
  border-radius: 20px;
  background: var(--shapeon-color-surface);
  box-shadow: 0 30px 70px -30px rgb(0 0 0 / 0.4);
}
.bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-inline: -22px;
  padding: 12px 16px;
  border-block-end: 1px solid var(--shapeon-color-border);
}
.bar i {
  inline-size: 10px;
  block-size: 10px;
  border-radius: 50%;
  background: var(--shapeon-color-border-strong);
}
.bar span {
  margin-inline-start: 8px;
  color: var(--shapeon-color-fg-muted);
  font-size: 12px;
}
.me {
  justify-self: end;
  max-inline-size: 80%;
  margin-block-start: 8px;
  padding: 10px 14px;
  border-radius: 16px 16px 4px 16px;
  background: var(--shapeon-color-accent);
  color: var(--shapeon-color-accent-fg);
}
.me p {
  margin: 0;
  min-block-size: 1.5em;
}
.caret {
  display: inline-block;
  inline-size: 2px;
  block-size: 1em;
  margin-inline-start: 2px;
  vertical-align: -2px;
  background: currentColor;
  animation: blink 1s steps(1) infinite;
}
.bot pre {
  margin: 0;
  padding: 14px 16px;
  border-radius: 4px 16px 16px 16px;
  background: #0f0f12;
  color: #e4e4e7;
  font-size: 12.5px;
  line-height: 1.7;
  overflow-x: auto;
}
.result {
  max-inline-size: 320px;
  padding: 16px;
  border: 1px dashed var(--shapeon-color-border-strong);
  border-radius: 14px;
  animation: rise 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.again {
  position: absolute;
  inset-block-end: 14px;
  inset-inline-end: 16px;
  padding: 4px 10px;
  border: 1px solid var(--shapeon-color-border);
  border-radius: 999px;
  background: transparent;
  color: var(--shapeon-color-fg-muted);
  font-size: 12px;
  cursor: pointer;
}
.why {
  display: grid;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.why li {
  display: grid;
  gap: 2px;
  color: var(--vp-c-text-2);
}
.why strong {
  color: var(--vp-c-text-1);
  font-size: 18px;
}
@keyframes blink {
  50% {
    opacity: 0;
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}
/* Reduced motion: the chat is all there at once (play()), and nothing blinks or rises. */
@media (prefers-reduced-motion: reduce) {
  .caret,
  .result {
    animation: none;
  }
}
@media (max-width: 860px) {
  .ai {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
