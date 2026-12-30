<script setup lang="ts">
// One behaviour, any look: the same components twice, the kit on the left and a look of one's own
// on the right, with a line between them that moves with the pointer or the arrow keys. The
// controls change only the right side, so every change is seen next to the kit, and its CSS is
// written below. Both sides work; the right one is clipped, and so is where it takes clicks.
import { Button } from '@shapeon/vue/button'
import { Progress } from '@shapeon/vue/progress'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { Slider } from '@shapeon/vue/slider'
import { Switch } from '@shapeon/vue/switch'
import { Tag } from '@shapeon/vue/tag'
import { ToggleGroup } from '@shapeon/vue/toggle-group'
import { computed, ref } from 'vue'
import { KIT_THEMES } from '../kit'

type Shadow = 'soft' | 'hard' | 'none'
type Mode = 'light' | 'dark'
type Font = 'sans' | 'mono' | 'serif'

// The look on the right at first: square, hard shadows, monospace, violet.
const theme = ref('violet')
const radius = ref([0])
const shadow = ref<Shadow>('hard')
const mode = ref<Mode>('light')
const font = ref<Font>('mono')

const fonts: Record<Font, string> = {
  sans: 'system-ui, sans-serif',
  mono: "ui-monospace, 'SF Mono', Menlo, monospace",
  serif: "ui-serif, Georgia, 'Times New Roman', serif",
}
const px = computed(() => radius.value[0] ?? 0)
const hard = (size: number) => `${size}px ${size}px 0 var(--shapeon-color-fg)`

/** The variables of the right side, from the controls. */
const tokens = computed(() => {
  const set: Record<string, string> = {
    '--shapeon-radius-sm': `${Math.round(px.value * 0.6)}px`,
    '--shapeon-radius-md': `${px.value}px`,
    '--shapeon-radius-lg': `${Math.round(px.value * 1.5)}px`,
    '--shapeon-radius-control': `${px.value}px`,
    '--shapeon-radius-button': `${px.value}px`,
    '--shapeon-radius-tag': `${Math.round(px.value * 0.6)}px`,
    '--shapeon-font': fonts[font.value],
  }
  if (shadow.value === 'hard') {
    set['--shapeon-shadow-sm'] = hard(2)
    set['--shapeon-shadow-md'] = hard(3)
    set['--shapeon-shadow-lg'] = hard(6)
    set['--shapeon-color-border'] = 'var(--shapeon-color-fg)'
    set['--shapeon-input-border'] = 'var(--shapeon-color-fg)'
  } else if (shadow.value === 'none') {
    set['--shapeon-shadow-sm'] = 'none'
    set['--shapeon-shadow-md'] = 'none'
    set['--shapeon-shadow-lg'] = 'none'
  }
  return set
})
// The whole look of the right side is in these: the CSS gives what is on screen, nothing less.
const css = computed(() => {
  const lines = Object.entries(tokens.value).map(([name, value]) => `  ${name}: ${value};`)
  return `<html data-shapeon-theme="${theme.value || 'mono'}" data-shapeon-mode="${mode.value}">\n\n:root {\n${lines.join('\n')}\n}`
})

const split = ref(50)
const box = ref<HTMLElement>()
const drag = (event: PointerEvent) => {
  const rect = box.value?.getBoundingClientRect()
  if (!rect) return
  split.value = Math.min(95, Math.max(5, ((event.clientX - rect.left) / rect.width) * 100))
}
const start = (event: PointerEvent) => {
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  drag(event)
}
const move = (event: PointerEvent) => {
  if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) drag(event)
}
const key = (event: KeyboardEvent) => {
  const to: Record<string, number> = {
    ArrowLeft: split.value - 5,
    ArrowDown: split.value - 5,
    ArrowRight: split.value + 5,
    ArrowUp: split.value + 5,
    PageDown: split.value - 20,
    PageUp: split.value + 20,
    Home: 5,
    End: 95,
  }
  const next = to[event.key]
  if (next === undefined) return
  event.preventDefault()
  split.value = Math.min(95, Math.max(5, next))
}
/** A side that takes the keyboard's focus opens wide: what has focus is never clipped away. */
const reveal = (look: 'kit' | 'own') => {
  split.value = look === 'own' ? 5 : 95
}

const plans = [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
  { value: 'team', label: 'Team' },
]
const looks = ['kit', 'own'] as const
</script>

<template>
  <div class="looks">
    <div class="controls" aria-label="Your look" role="group">
      <div class="control">
        <span>Colour</span>
        <div class="dots" role="group" aria-label="Colour">
          <button
            v-for="item in KIT_THEMES"
            :key="item.value"
            type="button"
            class="dot"
            :data-shapeon-theme="item.value || 'mono'"
            :aria-pressed="theme === item.value"
            :aria-label="item.label"
            :title="item.label"
            @click="theme = item.value"
          />
        </div>
      </div>
      <div class="control">
        <span>Corners · {{ px }}px</span>
        <Slider v-model="radius" aria-label="Corners" :min="0" :max="20" />
      </div>
      <div class="control">
        <span>Shadow</span>
        <ToggleGroup
          aria-label="Shadow"
          :items="[
            { value: 'soft', label: 'Soft' },
            { value: 'hard', label: 'Hard' },
            { value: 'none', label: 'None' },
          ]"
          :model-value="shadow"
          @update:model-value="(next: string | null) => next && (shadow = next as Shadow)"
        />
      </div>
      <div class="control">
        <span>Mode</span>
        <ToggleGroup
          aria-label="Mode"
          :items="[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]"
          :model-value="mode"
          @update:model-value="(next: string | null) => next && (mode = next as Mode)"
        />
      </div>
      <div class="control">
        <span>Type</span>
        <ToggleGroup
          aria-label="Type"
          :items="[
            { value: 'sans', label: 'Sans' },
            { value: 'mono', label: 'Mono' },
            { value: 'serif', label: 'Serif' },
          ]"
          :model-value="font"
          @update:model-value="(next: string | null) => next && (font = next as Font)"
        />
      </div>
    </div>

    <div class="stage">
      <div ref="box" class="compare" :style="{ '--split': `${split}%` }">
        <div
          v-for="look in looks"
          :key="look"
          class="side"
          role="group"
          :aria-label="look === 'kit' ? 'The kit' : 'Yours'"
          :data-look="look"
          :data-shapeon-theme="look === 'own' ? theme || 'mono' : undefined"
          :data-shapeon-mode="look === 'own' ? mode : undefined"
          :style="look === 'own' ? tokens : undefined"
          @focusin="reveal(look)"
        >
          <span class="name" aria-hidden="true">{{ look === 'kit' ? 'The kit' : 'Yours' }}</span>
          <div class="panel">
            <div class="line">
              <strong>Plan</strong>
              <Tag type="accent">Save 20%</Tag>
            </div>
            <RadioGroup :items="plans" default-value="pro" orientation="horizontal" aria-label="Plan" />
            <Slider aria-label="Seats" :default-value="[8]" :max="20" show-value />
            <Switch :default-checked="true">Yearly billing</Switch>
            <Progress aria-label="Used" :value="62" />
            <div class="line end">
              <Button>Later</Button>
              <Button data-variant="primary">Upgrade</Button>
            </div>
          </div>
        </div>
        <div
          class="handle"
          role="slider"
          tabindex="0"
          aria-label="The kit or yours"
          aria-valuemin="5"
          aria-valuemax="95"
          :aria-valuenow="Math.round(split)"
          :aria-valuetext="`${Math.round(split)}% the kit, ${100 - Math.round(split)}% yours`"
          @pointerdown="start"
          @pointermove="move"
          @keydown="key"
        >
          <span aria-hidden="true">
            <!-- Two chevrons, outwards: the line moves either way. -->
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </div>
      </div>
      <pre class="css"><code>{{ css }}</code></pre>
    </div>
  </div>
</template>

<style scoped>
.looks {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 32px;
  align-items: start;
}
.controls {
  position: sticky;
  top: 80px;
  display: grid;
  gap: 20px;
}
.control {
  display: grid;
  gap: 8px;
}
.control > span {
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 600;
}
.dots {
  display: flex;
  gap: 8px;
}
.dot {
  inline-size: 24px;
  block-size: 24px;
  border: 0;
  border-radius: 50%;
  background: var(--shapeon-color-accent);
  box-shadow: 0 0 0 1px var(--shapeon-color-border);
}
.dot[aria-pressed='true'] {
  box-shadow:
    0 0 0 2px var(--vp-c-bg),
    0 0 0 4px var(--shapeon-color-accent);
}
.stage {
  display: grid;
  gap: 16px;
}
.compare {
  position: relative;
  display: grid;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 30px 80px -30px rgb(0 0 0 / 0.4);
}
.side {
  grid-area: 1 / 1;
  display: grid;
  place-items: center;
  padding: 52px 24px 40px;
}
.side[data-look='kit'] {
  background: var(--shapeon-color-muted);
}
/* Yours: only the kit's variables change, and the ground takes a tint of your colour. */
.side[data-look='own'] {
  clip-path: inset(0 0 0 var(--split));
  background: color-mix(in oklab, var(--shapeon-color-accent) 22%, var(--shapeon-color-bg));
  color-scheme: light;
}
.side[data-look='own'][data-shapeon-mode='dark'] {
  color-scheme: dark;
}
.name {
  position: absolute;
  top: 14px;
  padding: 2px 10px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--shapeon-color-fg) 8%, transparent);
  color: var(--shapeon-color-fg);
  font-size: 12px;
  font-weight: 600;
}
.side[data-look='kit'] .name {
  inset-inline-start: 16px;
}
.side[data-look='own'] .name {
  inset-inline-end: 16px;
  font-family: var(--shapeon-font);
}
.panel {
  display: grid;
  gap: 18px;
  inline-size: min(360px, 100%);
  padding: 22px;
  border: 1px solid var(--shapeon-color-border);
  border-radius: var(--shapeon-radius-lg);
  background: var(--shapeon-color-surface);
  color: var(--shapeon-color-fg);
  font-family: var(--shapeon-font);
  box-shadow: var(--shapeon-shadow-lg);
  transition:
    border-radius 0.2s,
    box-shadow 0.2s;
}
.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.line.end {
  justify-content: flex-end;
}
.handle {
  position: absolute;
  inset-block: 0;
  inset-inline-start: var(--split);
  inline-size: 2px;
  translate: -1px 0;
  background: var(--vp-c-text-1);
  cursor: ew-resize;
  touch-action: none;
}
/* A wider place to take the line than the line itself. */
.handle::before {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline: -12px;
}
.handle span {
  position: absolute;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  display: grid;
  place-items: center;
  inline-size: 36px;
  block-size: 36px;
  border: 2px solid var(--vp-c-text-1);
  border-radius: 50%;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.25);
  transition: scale 0.15s;
}
.handle:hover span,
.handle:active span {
  scale: 1.08;
}
.handle:focus-visible span {
  outline: 3px solid var(--shapeon-color-focus);
  outline-offset: 2px;
}
.css {
  margin: 0;
  padding: 16px 18px;
  border-radius: 16px;
  background: #0f0f12;
  color: #e4e4e7;
  font-size: 12.5px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}
@media (max-width: 900px) {
  .looks {
    grid-template-columns: minmax(0, 1fr);
  }
  .controls {
    position: static;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }
}
</style>
