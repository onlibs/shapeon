// The live mark of the home page. Each effect draws in a box of any size; HeroEffect.vue picks one,
// runs its frames while it is on screen, and tells it where the pointer is, in the box's pixels.

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Where an effect draws: the whole home page, the place of the mark, and where words are. */
export interface Stage {
  width: number
  height: number
  /** The hero, the whole width of the page. */
  hero: Box
  /** The hero's image column: the mark sits here. */
  mark: Box
  /** The place at the end of the page where the story ends with the word Shapeon. */
  word: Box
  /** The hero's words: the effect fades over them, so they stay easy to read. */
  calm: Box[]
}

export interface HeroEffect {
  /** The page got a new size, or its parts moved. */
  resize(stage: Stage): void
  /** The pointer is here, in the stage's pixels: it may be outside it. */
  move(x: number, y: number): void
  /** The pointer left the page. */
  leave(): void
  /**
   * How far down the page the reader is, from 0 at the top to 1 when the word's place is all in
   * view, and the top of the window in the stage's pixels.
   */
  scroll(progress: number, top: number): void
  /** One frame. Without motion it draws where things end up. */
  frame(): void
  /** Lets go of what it holds, such as a WebGL context. */
  destroy(): void
}

export interface EffectOptions extends Stage {
  /** Reduce Motion is on: nothing moves by itself, the pointer moves nothing. */
  still: boolean
  /** The effect cannot go on (its WebGL context was lost): another takes its place. */
  lost(): void
}

export type StartEffect = (canvas: HTMLCanvasElement, options: EffectOptions) => HeroEffect | null

/** Each theme's effect, picked once a page load: moving between pages keeps it. */
export const pick: { light: string | null; dark: string | null } = { light: null, dark: null }

/** The two shapes of the mark, in its own units: about 149 wide and 142 high, around (68.5, 25). */
export const DARK =
  'M0 23.607A38.197 38.197 0 0 1 21.115 -10.557L78.885 -39.443A14.59 14.59 0 0 1 100 -26.393L100 2.786A38.197 38.197 0 0 1 78.885 36.95L21.115 65.836A14.59 14.59 0 0 1 0 52.786Z'
export const LIGHT =
  'M38.197 47.214A38.197 38.197 0 0 1 59.311 13.05L117.082 -15.836A14.59 14.59 0 0 1 138.197 -2.786L138.197 26.393A38.197 38.197 0 0 1 117.082 60.557L59.311 89.443A14.59 14.59 0 0 1 38.197 76.393Z'

/** Where the mark sits, filling most of its box: its scale and the stage point of its origin. */
export function markIn(box: Box, fill = 0.86) {
  const scale = Math.min((box.width * fill) / 149, (box.height * fill) / 142)
  return {
    scale,
    x: box.x + box.width / 2 - 68.5 * scale,
    y: box.y + box.height / 2 - 25 * scale,
  }
}

/** How much of an effect shows at a point: faint over the words, whole a little away from them. */
export function calmness(x: number, y: number, calm: Box[]) {
  let most = 1
  for (const box of calm) {
    const dx = Math.max(box.x - x, 0, x - (box.x + box.width))
    const dy = Math.max(box.y - y, 0, y - (box.y + box.height))
    most = Math.min(most, 0.14 + 0.86 * Math.min(1, Math.hypot(dx, dy) / 90))
  }
  return most
}

/** The pixel ratio of a canvas this large: sharp, but never more than 8 million pixels. */
export function ratioFor(width: number, height: number) {
  const most = Math.sqrt(8_000_000 / Math.max(1, width * height))
  return Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2, most))
}

/** `rgb(n, n, n)` for each grey, made once: no new string for each tile in each frame. */
export const GREY = Array.from({ length: 256 }, (_, n) => `rgb(${n},${n},${n})`)

/** A 2D context for the stage, sharp on any screen, cleared. */
export function context2d(canvas: HTMLCanvasElement, width: number, height: number) {
  const ratio = ratioFor(width, height)
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  return ctx
}

/**
 * Fades out the bottom of what is drawn, so that nothing ends in a hard line where the stage ends,
 * even a tile pushed or pulled past it.
 */
export function softBottom(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  edge = 90,
) {
  const fade = ctx.createLinearGradient(0, height - edge, 0, height)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.save()
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  ctx.fillRect(0, height - edge, width, edge)
  ctx.restore()
}

/** How far a point is inside the box, faded over `edge` pixels: soft edges for a field of tiles. */
export function inside(x: number, y: number, width: number, height: number, edge: number) {
  const d = Math.min(x, y, width - x, height - y)
  return Math.max(0, Math.min(1, d / edge))
}

/** The page's background colour, for the gap that the light shape cuts into the dark one. */
export function pageColor() {
  return (
    getComputedStyle(document.documentElement).getPropertyValue('--vp-c-bg').trim() || '#ffffff'
  )
}

export interface Spring {
  hx: number
  hy: number
  ox: number
  oy: number
  vx: number
  vy: number
  a: number
}

/**
 * Pushes a tile away from the pointer and drags it along with the pointer's movement; a spring
 * brings it home. Its lean follows how it moves.
 */
export function push(
  tile: Spring,
  pointer: { x: number; y: number } | null,
  velocity: { x: number; y: number },
  reach: number,
  strength: number,
) {
  let ax = -0.055 * tile.ox
  let ay = -0.055 * tile.oy
  if (pointer) {
    const dx = tile.hx + tile.ox - pointer.x
    const dy = tile.hy + tile.oy - pointer.y
    const d = Math.hypot(dx, dy) || 1
    if (d < reach) {
      const f = 1 - d / reach
      ax += (dx / d) * f * f * strength + velocity.x * f * 0.32
      ay += (dy / d) * f * f * strength + velocity.y * f * 0.32
    }
  }
  tile.vx = (tile.vx + ax) * 0.84
  tile.vy = (tile.vy + ay) * 0.84
  tile.ox += tile.vx
  tile.oy += tile.vy
  const lean = Math.max(-1.2, Math.min(1.2, tile.vx * 0.05 - tile.vy * 0.03 + tile.ox * 0.012))
  tile.a += (lean - tile.a) * 0.2
}

/** The pointer and how fast it moves, smoothed; the velocity fades when it rests. */
export function pointerTracker() {
  const state = {
    at: null as { x: number; y: number } | null,
    velocity: { x: 0, y: 0 },
    move(x: number, y: number) {
      if (state.at) {
        state.velocity.x = state.velocity.x * 0.5 + (x - state.at.x) * 0.5
        state.velocity.y = state.velocity.y * 0.5 + (y - state.at.y) * 0.5
      }
      state.at = { x, y }
    },
    leave() {
      state.at = null
    },
    rest() {
      state.velocity.x *= 0.88
      state.velocity.y *= 0.88
    },
  }
  return state
}

/** Whether a stage point is inside the letters of the word Shapeon, drawn to fill its box. */
export function wordMask(box: Box): (x: number, y: number) => boolean {
  const width = Math.max(1, Math.round(box.width))
  const height = Math.max(1, Math.round(box.height))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => false
  const size = Math.min(height * 0.82, width / 4.1)
  ctx.fillStyle = '#000'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 ${size}px Inter, ui-sans-serif, system-ui, sans-serif`
  ctx.fillText('Shapeon', width / 2, height / 2)
  const data = ctx.getImageData(0, 0, width, height).data
  return (x, y) => {
    const lx = Math.round(x - box.x)
    const ly = Math.round(y - box.y)
    if (lx < 0 || ly < 0 || lx >= width || ly >= height) return false
    return (data[(ly * width + lx) * 4 + 3] ?? 0) > 128
  }
}

/** The places of the word, in its box, a tile every `gap` pixels: where the story ends. */
export function wordSpots(box: Box, gap: number): [number, number][] {
  const inWord = wordMask(box)
  const spots: [number, number][] = []
  for (let y = box.y + gap / 2; y < box.y + box.height; y += gap) {
    for (let x = box.x + gap / 2; x < box.x + box.width; x += gap)
      if (inWord(x, y)) spots.push([x, y])
  }
  return spots
}

/** A tile's own part of the story: it leaves at `delay` and lands `span` later, from 0 to 1. */
export function stretch(progress: number, delay: number, span: number) {
  return Math.max(0, Math.min(1, (progress - delay) / span))
}

/**
 * Targets and homes in pairs, in the same order across: as many pairs as the longer list, so no
 * home is left out and no target stays empty; the shorter list repeats. The third value says the
 * home is the same as the pair before's: a tile from it should not show until it leaves home, or
 * two tiles stand on one place.
 */
export function pair<T, U>(targets: T[], homes: U[]): [T, U, boolean][] {
  if (targets.length === 0 || homes.length === 0) return []
  const n = Math.max(targets.length, homes.length)
  return Array.from({ length: n }, (_, i) => {
    const home = Math.floor((i * homes.length) / n)
    const before = Math.floor(((i - 1) * homes.length) / n)
    return [
      targets[Math.floor((i * targets.length) / n)] as T,
      homes[home] as U,
      i > 0 && home === before,
    ]
  })
}

/**
 * The stretch of the stage, from top to bottom, that a moving frame draws: the window, with half a
 * window more above and below, so that a quick scroll shows no gap before the next frame. Before
 * the window's place is known (`at` null), all of it.
 */
export function drawBand(at: number | null): [number, number] {
  if (at === null) return [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY]
  const height = window.innerHeight
  return [at - height / 2 - 60, at + height * 1.5 + 60]
}
