// A, an aurora of the mark for the dark theme. Behind, curtains of light wave slowly, cool and
// faint, and sparks drift up through them. In front, the two shapes of the mark are glass: lit
// from inside, with a bright rim, and a highlight that follows the pointer. Down the page the
// shapes go along with the reader, apart, behind the sections; at the end they meet behind the
// word, and its letters fill with the curtains' light.
import {
  calmness,
  context2d,
  DARK,
  drawBand,
  type HeroEffect,
  inside,
  LIGHT,
  markIn,
  type Stage,
  type StartEffect,
  softBottom,
} from './effect'

interface Glass {
  path: Path2D
  x: number
  y: number
  scale: number
  angle: number
  vx: number
  vy: number
  /** The front shape is brighter. */
  tone: number
}

interface Spark {
  x: number
  y: number
  speed: number
  phase: number
}

/** The colours of the curtains: cool, faint, near the greys of the site. */
const CURTAINS = [
  [140, 200, 255],
  [170, 150, 255],
  [120, 230, 210],
] as const

export const start: StartEffect = (canvas, options) => {
  if (!canvas.getContext('2d')) return null
  let stage: Stage = options
  let progress = 0
  let shown = 0
  let top = 0
  let pointer: { x: number; y: number } | null = null
  let time = 0
  let sparks: Spark[] = []
  const home = () => markIn(stage.mark, 0.8)
  const glasses: Glass[] = [
    { path: new Path2D(DARK), tone: 0.6, x: 0, y: 0, scale: 1, angle: 0, vx: 0, vy: 0 },
    { path: new Path2D(LIGHT), tone: 1, x: 0, y: 0, scale: 1, angle: 0, vx: 0, vy: 0 },
  ]
  const seed = () => {
    sparks = Array.from({ length: Math.round((stage.width * stage.height) / 14000) }, () => ({
      x: Math.random() * stage.width,
      y: Math.random() * stage.height,
      speed: 0.2 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    }))
  }
  const at = home()
  for (const glass of glasses)
    Object.assign(glass, { x: at.x, y: at.y, scale: at.scale, vx: 0, vy: 0 })
  seed()
  const end = () => Math.max(0, Math.min(1, (shown - 0.7) / 0.3))

  /** Where each shape goes now: the hero at first, then beside the window, then the word. */
  const goal = (index: number) => {
    const at = home()
    const view = window.innerHeight
    const away = Math.min(1, Math.max(0, (top - stage.hero.height * 0.4) / (view * 0.6)))
    const side = index === 0 ? -1 : 1
    const drift = Math.sin(time * 0.004 + index * 2) * 40
    let x = at.x + (stage.width * 0.3 * side - (at.x - stage.width / 2) - 68 * at.scale) * away
    let y = at.y + (top + view * (index === 0 ? 0.3 : 0.62) - at.y) * away + drift * away
    let scale = at.scale * (1 + 0.4 * away)
    if (pointer) {
      x += (pointer.x - x) * 0.05
      y += (pointer.y - y) * 0.05
    }
    const word = stage.word
    const e = end()
    x += (word.x + word.width / 2 - 68 * scale * 0.7 - x) * e
    y += (word.y + word.height / 2 - 25 * scale * 0.7 - y) * e
    scale *= 1 - 0.3 * e
    return { x, y, scale }
  }

  /** The curtains: soft vertical bands that wave, over the part of the page in view. */
  const curtains = (ctx: CanvasRenderingContext2D, from: number, to: number) => {
    const height = Math.min(to, stage.height) - Math.max(0, from)
    if (height <= 0) return
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    CURTAINS.forEach(([r, g, b], index) => {
      const base = stage.width * (0.2 + index * 0.3)
      for (let k = 0; k < 6; k++) {
        const x =
          base +
          Math.sin(time * 0.006 + k * 0.9 + index * 2) * 120 +
          (k - 2.5) * 46 +
          (pointer ? (pointer.x - base) * 0.04 : 0)
        const width = 70 + 40 * Math.sin(time * 0.01 + k + index)
        const band = ctx.createLinearGradient(x - width, 0, x + width, 0)
        const alpha = 0.035 + 0.025 * Math.sin(time * 0.012 + k * 1.7 + index)
        band.addColorStop(0, `rgba(${r},${g},${b},0)`)
        band.addColorStop(0.5, `rgba(${r},${g},${b},${alpha})`)
        band.addColorStop(1, `rgba(${r},${g},${b},0)`)
        ctx.fillStyle = band
        ctx.fillRect(x - width, Math.max(0, from), width * 2, height)
      }
    })
    ctx.restore()
  }

  const drawGlass = (ctx: CanvasRenderingContext2D, glass: Glass) => {
    ctx.save()
    ctx.translate(glass.x + 68.5 * glass.scale, glass.y + 25 * glass.scale)
    ctx.rotate(glass.angle)
    ctx.scale(glass.scale, glass.scale)
    ctx.translate(-68.5, -25)
    // A wide glow around it: a gradient, not a shadow blur, which costs much more each frame.
    const halo = ctx.createRadialGradient(68.5, 25, 20, 68.5, 25, 150)
    halo.addColorStop(0, `rgba(180,200,255,${0.16 * glass.tone})`)
    halo.addColorStop(1, 'rgba(180,200,255,0)')
    ctx.fillStyle = halo
    ctx.fillRect(-90, -130, 320, 310)
    // Lit from inside, brighter towards the top.
    const body = ctx.createLinearGradient(0, -40, 0, 90)
    body.addColorStop(0, `rgba(255,255,255,${0.2 * glass.tone})`)
    body.addColorStop(1, `rgba(255,255,255,${0.04 * glass.tone})`)
    ctx.fillStyle = body
    ctx.fill(glass.path)
    // A highlight where the pointer is, inside the shape.
    if (pointer) {
      const inverse = ctx.getTransform().inverse()
      const local = inverse.transformPoint(
        new DOMPoint(pointer.x * devicePixelRatioOf(ctx), pointer.y * devicePixelRatioOf(ctx)),
      )
      const shine = ctx.createRadialGradient(local.x, local.y, 0, local.x, local.y, 70)
      shine.addColorStop(0, `rgba(255,255,255,${0.22 * glass.tone})`)
      shine.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = shine
      ctx.fill(glass.path)
    }
    // The rim.
    ctx.strokeStyle = `rgba(255,255,255,${0.45 * glass.tone})`
    ctx.lineWidth = 1.2 / glass.scale
    ctx.stroke(glass.path)
    ctx.restore()
  }

  const effect: HeroEffect = {
    // The page grew or shrank, as when a section below changes height: the shapes stay where
    // they are and go on towards their new places; the sparks are sown again only for a new width.
    resize(next: Stage) {
      const wider = next.width !== stage.width
      stage = next
      if (wider) seed()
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
      if (!options.still) time += 1
      shown += (progress - shown) * (options.still ? 1 : 0.08)
      glasses.forEach((glass, index) => {
        const to = goal(index)
        if (options.still) {
          Object.assign(glass, to)
          return
        }
        glass.vx = (glass.vx + (to.x - glass.x) * 0.02) * 0.86
        glass.vy = (glass.vy + (to.y - glass.y) * 0.02) * 0.86
        glass.x += glass.vx
        glass.y += glass.vy
        glass.scale += (to.scale - glass.scale) * 0.05
        glass.angle = Math.max(-0.3, Math.min(0.3, glass.vx * 0.004))
      })
      const ctx = context2d(canvas, stage.width, stage.height)
      if (!ctx) return
      const [from, to] = options.still ? drawBand(null) : drawBand(top)
      curtains(ctx, from, to)
      // Sparks rising through the curtains.
      ctx.fillStyle = '#ffffff'
      for (const spark of sparks) {
        if (!options.still) {
          spark.y -= spark.speed
          if (spark.y < 0) spark.y += stage.height
        }
        if (spark.y < from || spark.y > to) continue
        const fade =
          inside(spark.x, spark.y, stage.width, stage.height, 80) *
          calmness(spark.x, spark.y, stage.calm)
        ctx.globalAlpha = fade * (0.25 + 0.35 * Math.sin(time * 0.05 + spark.phase) ** 2)
        ctx.fillRect(spark.x, spark.y, 1.5, 1.5)
      }
      ctx.globalAlpha = 1
      for (const glass of glasses) drawGlass(ctx, glass)
      const e = end()
      if (e > 0) {
        const word = stage.word
        const size = Math.min(word.height * 0.82, word.width / 4.1)
        const light = ctx.createLinearGradient(word.x, 0, word.x + word.width, 0)
        const move = 0.5 + 0.35 * Math.sin(time * 0.01)
        light.addColorStop(0, 'rgba(170,200,255,0.55)')
        light.addColorStop(move, 'rgba(255,255,255,1)')
        light.addColorStop(1, 'rgba(180,160,255,0.55)')
        ctx.globalAlpha = e
        ctx.fillStyle = light
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = `800 ${size}px Inter, ui-sans-serif, system-ui, sans-serif`
        // Its glow: a soft light behind it, not a shadow blur.
        const cx = word.x + word.width / 2
        const cy = word.y + word.height / 2
        const behind = ctx.createRadialGradient(cx, cy, 0, cx, cy, word.width * 0.55)
        behind.addColorStop(0, 'rgba(180,200,255,0.14)')
        behind.addColorStop(1, 'rgba(180,200,255,0)')
        ctx.save()
        ctx.fillStyle = behind
        ctx.fillRect(word.x - 40, word.y - word.height, word.width + 80, word.height * 3)
        ctx.restore()
        ctx.fillStyle = light
        ctx.fillText('Shapeon', cx, cy)
        ctx.globalAlpha = 1
      }
      softBottom(ctx, stage.width, stage.height)
    },
    destroy() {
      sparks = []
    },
  }
  return effect
}

/** How many canvas pixels a stage pixel is: the context's scale before any shape's transform. */
function devicePixelRatioOf(ctx: CanvasRenderingContext2D) {
  return ctx.canvas.width / Math.max(1, ctx.canvas.clientWidth)
}
