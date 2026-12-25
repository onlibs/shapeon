// H, for the dark theme, with the story S: a wall of pins down the whole page. Under the pointer
// they rise with their sides and shadows, turn towards it and light up, then spring back down. A
// wave goes down the wall with the scroll, and at the end of the page the word rises out of it.
import {
  calmness,
  context2d,
  DARK,
  drawBand,
  GREY,
  type HeroEffect,
  inside,
  type Stage,
  type StartEffect,
  softBottom,
  wordMask,
} from './effect'

interface Pin {
  x: number
  y: number
  h: number
  v: number
  /** In the letters of the word: it rises at the end of the page. */
  word: boolean
}

export const start: StartEffect = (canvas, options) => {
  if (!canvas.getContext('2d')) return null
  const pin = new Path2D(DARK)
  const gap = 44
  const reach = 120
  let width = options.width
  let height = options.height
  let calm = options.calm
  let wordBox = options.word
  let progress = 0
  let shown = 0
  let top = 0
  let lastTop = 0
  let moving = 0
  let pointer: { x: number; y: number } | null = null
  let pins: Pin[] = []
  let time = 0
  const layout = () => {
    pins = []
    const inWord = wordMask(wordBox)
    // Smaller pins where the word is, so its letters read.
    for (let y = gap / 2; y < height + gap; y += gap * 0.8) {
      const fine = y > wordBox.y - gap && y < wordBox.y + wordBox.height + gap
      const step = fine ? gap / 2 : gap
      for (let x = step / 2; x < width; x += step) {
        pins.push({ x, y, h: 0, v: 0, word: inWord(x, y) })
      }
      if (fine) {
        for (let x = step / 2; x < width; x += step) {
          const yy = y + (gap * 0.8) / 2
          pins.push({ x, y: yy, h: 0, v: 0, word: inWord(x, yy) })
        }
      }
    }
  }
  layout()
  const goal = (p: Pin) => {
    if (!pointer) return 0
    const dx = p.x - pointer.x
    const dy = p.y - pointer.y
    return Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach))
  }
  const shape = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    size: number,
  ) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(size, size)
    ctx.translate(-50, -13)
    ctx.fill(pin)
    ctx.restore()
  }
  const effect: HeroEffect = {
    resize(stage: Stage) {
      width = stage.width
      height = stage.height
      calm = stage.calm
      wordBox = stage.word
      layout()
    },
    scroll(next, at) {
      progress = next
      top = at
    },
    move(x, y) {
      if (!options.still) pointer = { x, y }
    },
    leave() {
      pointer = null
    },
    frame() {
      if (!options.still) {
        time += 1
        shown += (progress - shown) * 0.1
        if (top !== lastTop) {
          moving = 1
          lastTop = top
        }
        moving *= 0.94
        const rise = Math.max(0, Math.min(1, (shown - 0.72) / 0.28))
        const band = top + window.innerHeight / 2
        for (const p of pins) {
          const idle = 0.05 * (0.5 + 0.5 * Math.sin(time * 0.025 + p.x * 0.018 - p.y * 0.012))
          // The wave that goes down with the scroll, across the middle of the window.
          const wave = 0.35 * moving * Math.exp(-(((p.y - band) / 60) ** 2))
          p.v += (Math.max(goal(p), idle, wave, p.word ? rise : 0) - p.h) * 0.12
          p.v *= 0.8
          p.h += p.v
        }
      } else {
        // Without motion: the word stands risen, the rest of the wall flat.
        for (const p of pins) p.h = p.word ? 1 : 0
      }
      const ctx = context2d(canvas, width, height)
      if (!ctx) return
      const big = (gap / 100) * 0.62
      const most = 44
      // A still frame is drawn once, for the whole page; a moving one, around the window.
      const [from, to] = options.still ? drawBand(null) : drawBand(top)
      // Back rows first: a pin in front covers the one behind it.
      for (const p of pins) {
        if (p.y < from || p.y > to) continue
        const h = Math.max(0, p.h)
        const fine = p.y > wordBox.y - gap && p.y < wordBox.y + wordBox.height + gap
        const lift = h * (fine ? most / 2 : most)
        const angle = pointer ? Math.atan2(pointer.y - p.y, pointer.x - p.x) * h * 0.35 : 0
        const size = fine ? big / 2 : big
        const fade = inside(p.x, p.y, width, height, 80) * calmness(p.x, p.y, calm)
        if (fade < 0.02) continue
        // Above the idle breathing (about 2 px): only a pin that really rises gets a side.
        if (lift > 4) {
          ctx.globalAlpha = Math.min(0.55, h * 0.7) * fade
          ctx.fillStyle = '#000000'
          shape(ctx, p.x + lift * 0.45, p.y + lift * 0.3, angle, size * 1.05)
          ctx.globalAlpha = fade
          // The side: the pin drawn again and again, from its foot up to its head.
          const steps = Math.min(16, Math.ceil(lift / 2.5))
          for (let k = 0; k < steps; k++) {
            const o = k / steps
            const tone = Math.round(28 + 34 * o)
            ctx.fillStyle = GREY[tone] ?? '#222'
            shape(ctx, p.x - lift * 0.28 * o, p.y - lift * o, angle, size)
          }
        }
        ctx.globalAlpha = fade
        const top = Math.round(46 + 203 * Math.min(1, h * 1.15))
        ctx.fillStyle = GREY[top] ?? '#eee'
        shape(ctx, p.x - lift * 0.28, p.y - lift, angle, size)
      }
      ctx.globalAlpha = 1
      softBottom(ctx, width, height)
    },
    destroy() {
      pins = []
    },
  }
  return effect
}
