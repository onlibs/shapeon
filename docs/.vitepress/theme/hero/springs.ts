// E, with the story Q: the tiles of the mark on springs fill the hero. The pointer pushes them and
// drags them along; they spring home and breathe while nothing touches them. Scrolling down, they
// let go row by row from the bottom, rain down the page and land in the word at its end.
import {
  calmness,
  context2d,
  DARK,
  drawBand,
  GREY,
  type HeroEffect,
  inside,
  LIGHT,
  pageColor,
  pair,
  pointerTracker,
  push,
  type Spring,
  type Stage,
  type StartEffect,
  softBottom,
  stretch,
  wordSpots,
} from './effect'

type Tile = Spring & {
  tx: number
  ty: number
  delay: number
  sway: number
  spin: number
  /** How much of it shows at home: full by the mark, fading out to the edges of the field. */
  weight: number
  /** One of the sparse tiles down the page: it stays, and is smaller. */
  trail: boolean
  /** It shares its home with the tile before: hidden until it leaves home. */
  twin: boolean
}

const GAP = 36
const SPAN = 0.45

export const start: StartEffect = (canvas, options) => {
  if (!canvas.getContext('2d')) return null
  const dark = new Path2D(DARK)
  const light = new Path2D(LIGHT)
  const pointer = pointerTracker()
  let stage: Stage = options
  let cut = pageColor()
  let tiles: Tile[] = []
  let time = 0
  let progress = 0
  let view: number | null = null
  let from = Number.NEGATIVE_INFINITY
  let to = Number.POSITIVE_INFINITY
  let shown = 0
  const layout = () => {
    // The field of the hero, the whole width; the word's places at the end of the page.
    // The field: dense by the mark, thinning out to the edges, gone before the hero ends.
    const cx = stage.mark.x + stage.mark.width / 2
    const cy = stage.mark.y + stage.mark.height / 2
    const reach = Math.max(stage.mark.width * 1.15, 460)
    const bottom = stage.hero.y + stage.hero.height
    const weightAt = (x: number, y: number) => {
      const d = Math.hypot(x - cx, (y - cy) * 1.25) / reach
      const round = 1 - Math.min(1, Math.max(0, (d - 0.45) / 0.65))
      const end = Math.min(1, Math.max(0, (bottom - y) / 180))
      return round * round * end
    }
    const homes: [number, number, number][] = []
    for (let y = GAP / 2; y < bottom; y += GAP) {
      for (let x = GAP / 2; x < stage.width; x += GAP) {
        const weight = weightAt(x, y)
        if (weight > 0.03) homes.push([x, y, weight])
      }
    }
    homes.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const targets = wordSpots(stage.word, Math.max(9, Math.round(stage.word.height / 34)))
    targets.sort((a, b) => a[0] - b[0])
    let seed = 7
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    // With no word to go to, the field stays a field.
    const pairs =
      targets.length > 0
        ? pair(targets, homes)
        : homes.map((h) => [[h[0], h[1]] as [number, number], h, false] as const)
    tiles = pairs.map(([[tx, ty], [hx, hy, weight], twin]) => ({
      hx,
      hy,
      tx,
      ty,
      weight,
      trail: false,
      twin,
      // The lower in the field, the sooner it lets go.
      delay: (1 - hy / bottom) * 0.45 + rand() * 0.1,
      sway: (rand() - 0.5) * 140,
      spin: (rand() - 0.5) * 7,
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
      a: 0,
    }))
    // Down the page, between the hero and the word: a few tiles, fewer the further down.
    const end = stage.word.y - 40
    for (let y = bottom + 30; y < end; y += GAP * 2) {
      for (let x = GAP; x < stage.width; x += GAP * 2) {
        const depth = (y - bottom) / Math.max(1, end - bottom)
        if (rand() > 0.55 - depth * 0.3) continue
        const jx = x + (rand() - 0.5) * GAP
        const jy = y + (rand() - 0.5) * GAP
        tiles.push({
          hx: jx,
          hy: jy,
          tx: jx,
          ty: jy,
          weight: 0.5 * (1 - depth * 0.6),
          trail: true,
          twin: false,
          delay: 2,
          sway: 0,
          spin: (rand() - 0.5) * 2,
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
          a: 0,
        })
      }
    }
  }
  layout()
  const draw = (ctx: CanvasRenderingContext2D, tile: Tile, k: number, wave: number) => {
    const fall = k * k
    const land = k > 0.9 && k < 1 ? Math.sin(((k - 0.9) / 0.1) * Math.PI) * 6 : 0
    const x = tile.hx + (tile.tx - tile.hx) * k + Math.sin(k * Math.PI) * tile.sway + tile.ox
    const y = tile.hy + (tile.ty - tile.hy) * fall - land + tile.oy + wave
    if (y < from || y > to) return
    const alpha =
      k > 0
        ? (tile.twin ? Math.min(1, k * 6) : 1) * Math.max(tile.weight, k)
        : tile.twin
          ? 0
          : tile.weight *
            inside(tile.hx, tile.hy, stage.width, stage.height, 80) *
            calmness(tile.hx, tile.hy, stage.calm)
    if (alpha < 0.02) return
    const lift = Math.min(1, Math.hypot(tile.ox, tile.oy) / 26)
    const size =
      (GAP / 149) * (0.58 + 0.5 * lift) * (k >= 1 ? 0.62 : 1 - 0.38 * k) * (tile.trail ? 0.7 : 1)
    const ink = Math.round(214 - 197 * Math.max(lift, k))
    const mid = Math.round(232 - 94 * Math.max(lift, k))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(tile.a + tile.spin * Math.sin(k * Math.PI))
    ctx.scale(size, size)
    ctx.translate(-68, -25)
    ctx.fillStyle = GREY[ink] ?? '#000'
    ctx.fill(dark)
    ctx.strokeStyle = cut
    ctx.stroke(light)
    ctx.fillStyle = GREY[mid] ?? '#888'
    ctx.fill(light)
    ctx.restore()
  }
  const effect: HeroEffect = {
    resize(next) {
      stage = next
      cut = pageColor()
      layout()
    },
    move: (x, y) => {
      if (!options.still) pointer.move(x, y)
    },
    leave: () => pointer.leave(),
    scroll(next, at) {
      progress = next
      view = at
    },
    frame() {
      if (!options.still) {
        time += 1
        shown += (progress - shown) * 0.12
        for (const tile of tiles) {
          const k = stretch(shown, tile.delay, SPAN)
          // Before it lets go it answers the pointer in the field; once it lands, in the word.
          if (k <= 0 || k >= 1) {
            const home = { hx: tile.hx, hy: tile.hy }
            if (k >= 1) {
              tile.hx = tile.tx
              tile.hy = tile.ty
            }
            push(tile, pointer.at, pointer.velocity, k >= 1 ? 110 : 170, k >= 1 ? 7 : 5.5)
            tile.hx = home.hx
            tile.hy = home.hy
          } else {
            tile.ox *= 0.9
            tile.oy *= 0.9
          }
        }
        pointer.rest()
      }
      const ctx = context2d(canvas, stage.width, stage.height)
      if (!ctx) return
      ctx.lineWidth = 11.146
      ctx.lineJoin = 'round'
      // A still frame is drawn once, for the whole page; a moving one, around the window.
      ;[from, to] = options.still ? drawBand(null) : drawBand(view)
      for (const tile of tiles) {
        if (options.still) {
          // Without motion: the field at the top and the word at the end, both at rest; the tiles
          // down the page never go to the word.
          draw(ctx, tile, 0, 0)
          if (!tile.trail) draw(ctx, tile, 1, 0)
          continue
        }
        const k = stretch(shown, tile.delay, SPAN)
        const wave = k <= 0 ? Math.sin(time * 0.02 + tile.hx * 0.012 + tile.hy * 0.008) * 1.6 : 0
        draw(ctx, tile, k, wave)
      }
      softBottom(ctx, stage.width, stage.height)
    },
    destroy() {
      tiles = []
    },
  }
  return effect
}
