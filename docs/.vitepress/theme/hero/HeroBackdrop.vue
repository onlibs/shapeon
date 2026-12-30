<script setup lang="ts">
// The live background of the home page, under all of it, and the story it tells down the page.
// The light theme has the tiles on springs (E), the mark made of tiles (F) or the liquid (J); the
// dark one has the mark in points of light (P) or the aurora of the mark (A). Each theme shows a new
// one each time the site is opened, never the same twice in a row; `?hero=` and its name in the
// address shows that one. Scrolling down, each ends in its own way in the word Shapeon, in its place
// at the end of the page (HeroFinale). The mark sits in the hero's image column, and the effect
// fades over the hero's words; the dark ones fade behind the sections of the page too.
//
// Only the picked effect is loaded. It runs while the page shows it and someone is there: it rests
// a few seconds after the pointer and the page last moved. With Reduce Motion it stands still. An
// effect that cannot run (no WebGL, its context lost, its file not loaded) gives way to the tiles,
// or in the dark theme to the points of light.
import { useData } from 'vitepress'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { type Box, type HeroEffect, pick, type Stage, type StartEffect } from './effect'

const effects: Record<string, () => Promise<{ start: StartEffect }>> = {
  springs: () => import('./springs'),
  mark: () => import('./mark'),
  ferro: () => import('./ferro'),
  particles: () => import('./particles'),
  aurora: () => import('./aurora'),
}
/** Each theme's effects, the one that takes the place of one that cannot run, and its memory. */
const themes = {
  light: { names: ['springs', 'mark', 'ferro'], fallback: 'springs', key: 'shapeon-hero' },
  dark: { names: ['particles', 'aurora'], fallback: 'particles', key: 'shapeon-hero-dark' },
} as const
const theme = () => themes[isDark.value ? 'dark' : 'light']
/** How long it goes on after the last movement of the pointer or the page. */
const REST = 6000

const { isDark } = useData()
const layer = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
/** A new canvas for each start: a canvas that had WebGL, even lost, cannot be used again. */
const run = ref(0)
const height = ref(0)

let effect: HeroEffect | null = null
let raf = 0
let seen = true
let lastMove = 0
let client: { x: number; y: number } | null = null
let motion: MediaQueryList | null = null
let watcher: ResizeObserver | null = null
let shown: IntersectionObserver | null = null
let relayoutTimer = 0

/** The theme's effect: the one the address asks for, else a new one, not the last shown. */
function themePick() {
  const mode = isDark.value ? 'dark' : 'light'
  const { names, fallback, key } = themes[mode]
  const asked = new URLSearchParams(window.location.search).get('hero')
  if (asked && (names as readonly string[]).includes(asked)) {
    pick[mode] = asked
    return asked
  }
  const kept = pick[mode]
  if (kept) return kept
  let last: string | null = null
  try {
    last = localStorage.getItem(key)
  } catch {
    // Storage may be off: then any of them.
  }
  const choices = names.filter((name) => name !== last)
  const chosen = choices[Math.floor(Math.random() * choices.length)] ?? fallback
  pick[mode] = chosen
  try {
    localStorage.setItem(key, chosen)
  } catch {
    // Not kept: the next visit may show the same one.
  }
  return chosen
}

function home() {
  return layer.value?.parentElement ?? null
}

/** The whole home page, from the top of the window under the bar down to the footer. */
function measure() {
  const page = home()
  if (!page) return
  const nav =
    Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height'),
    ) || 64
  const below = Number.parseFloat(getComputedStyle(page).marginBottom) || 0
  height.value = page.offsetHeight + nav + below
}

function stage(): Stage | null {
  const el = layer.value
  const page = home()
  if (!el || !page) return null
  const base = el.getBoundingClientRect()
  const box = (rect: DOMRect, pad = 0): Box => ({
    x: rect.left - base.left - pad,
    y: rect.top - base.top - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  })
  const find = (selector: string) => page.querySelector(selector)?.getBoundingClientRect()
  const hero = find('.VPHero')
  const anchor = find('.hero-anchor')
  const words = find('.VPHero .main')
  const finale = find('.hero-finale')
  const heroBox = hero ? box(hero) : { x: 0, y: 0, width: base.width, height: 640 }
  return {
    width: base.width,
    height: base.height,
    hero: { ...heroBox, x: 0, width: base.width },
    mark: anchor
      ? box(anchor)
      : { x: base.width * 0.55, y: 96, width: base.width * 0.4, height: 400 },
    word: finale ? box(finale) : { x: 0, y: base.height - 360, width: base.width, height: 280 },
    // The dark effects step back behind the sections of the page too.
    calm: [
      ...(words ? [box(words, 16)] : []),
      ...(isDark.value
        ? [...page.querySelectorAll('.showcase > section')].map((section) =>
            box(section.getBoundingClientRect(), 24),
          )
        : []),
    ],
  }
}

/** How far down the reader is: 1 when the word's place is all in view. */
function story() {
  const el = layer.value
  const page = home()
  if (!el || !page || !effect) return
  const top = el.getBoundingClientRect().top + window.scrollY
  const finale = page.querySelector('.hero-finale')?.getBoundingClientRect()
  const end = finale ? finale.bottom + window.scrollY - window.innerHeight : top + el.offsetHeight
  const progress = Math.max(0, Math.min(1, window.scrollY / Math.max(1, end)))
  effect.scroll(progress, window.scrollY - top)
}

function stop() {
  cancelAnimationFrame(raf)
  raf = 0
  effect?.destroy()
  effect = null
}

function still() {
  return motion?.matches ?? false
}

function loop() {
  cancelAnimationFrame(raf)
  raf = 0
  if (!effect) return
  effect.frame()
  const awake = performance.now() - lastMove < REST
  if (!still() && seen && awake && !document.hidden) raf = requestAnimationFrame(loop)
}

function wake() {
  lastMove = performance.now()
  if (!raf) loop()
}

async function begin(name: string) {
  const ticket = ++run.value
  stop()
  let module: { start: StartEffect }
  try {
    const load = effects[name]
    if (!load) throw new Error(name)
    module = await load()
  } catch {
    if (name !== theme().fallback && ticket === run.value) begin(theme().fallback)
    return
  }
  measure()
  await nextTick()
  // The canvas of this start is on the page after the next frame.
  await new Promise((done) => requestAnimationFrame(done))
  const place = stage()
  if (ticket !== run.value || !canvas.value || !place) return
  try {
    effect = module.start(canvas.value, {
      ...place,
      still: still(),
      lost: () => {
        if (ticket === run.value) begin(theme().fallback)
      },
    })
  } catch {
    effect = null
  }
  if (!effect) {
    if (name !== theme().fallback) begin(theme().fallback)
    return
  }
  story()
  wake()
}

function restart() {
  begin(themePick())
}

async function relayout() {
  measure()
  await nextTick()
  const place = stage()
  if (!effect || !place || place.width <= 0 || place.height <= 0) return
  effect.resize(place)
  story()
  wake()
}

function point(event: PointerEvent) {
  client = { x: event.clientX, y: event.clientY }
  follow()
}

/** The pointer in the stage's pixels: again after a scroll, which moves the page under it. */
function follow() {
  if (!effect || !layer.value || !client) return
  const rect = layer.value.getBoundingClientRect()
  effect.move(client.x - rect.left, client.y - rect.top)
  if (still()) loop()
  else wake()
}

function scrolled() {
  story()
  follow()
  if (still()) loop()
  else wake()
}

function leave(event: PointerEvent) {
  if (event.relatedTarget === null) {
    client = null
    effect?.leave()
  }
}

function visibility() {
  if (!document.hidden) wake()
}

onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', restart)
  window.addEventListener('pointermove', point, { passive: true })
  window.addEventListener('scroll', scrolled, { passive: true })
  document.addEventListener('pointerout', leave)
  document.addEventListener('visibilitychange', visibility)
  const page = home()
  // Not on every pixel of a resize: the liquid works its fields out again each time.
  watcher = new ResizeObserver(() => {
    clearTimeout(relayoutTimer)
    relayoutTimer = window.setTimeout(relayout, 150)
  })
  if (page) watcher.observe(page)
  shown = new IntersectionObserver(([entry]) => {
    seen = entry?.isIntersecting ?? true
    if (seen) wake()
  })
  if (layer.value) shown.observe(layer.value)
  restart()
})

watch(isDark, restart)

onBeforeUnmount(() => {
  run.value++
  stop()
  clearTimeout(relayoutTimer)
  motion?.removeEventListener('change', restart)
  window.removeEventListener('pointermove', point)
  window.removeEventListener('scroll', scrolled)
  document.removeEventListener('pointerout', leave)
  document.removeEventListener('visibilitychange', visibility)
  watcher?.disconnect()
  shown?.disconnect()
})
</script>

<template>
  <div ref="layer" class="hero-backdrop" :style="{ height: `${height}px` }" aria-hidden="true">
    <canvas v-if="run" :key="run" ref="canvas" class="hero-backdrop-canvas" />
  </div>
</template>

<style scoped>
.hero-backdrop {
  position: absolute;
  top: calc(var(--vp-nav-height) * -1);
  right: 0;
  left: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}
.hero-backdrop-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
