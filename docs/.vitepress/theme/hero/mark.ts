// F, with the story R: the mark, made of small tiles, in the hero. The pointer scatters them and the
// mark comes back together. Scrolling down, it runs out like sand from its top, through a narrow
// stream down the middle of the page, and fills the word at the end, from left to right.
import {
  type Box,
  calmness,
  context2d,
  DARK,
  drawBand,
  GREY,
  type HeroEffect,
  inside,
  LIGHT,
  markIn,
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
  shade: number
  /** One of the faint tiles around the mark: it stays, and fades as the reader goes down. */
  ring: boolean
  travels: boolean
  /** It shares its home with the tile before: hidden until it leaves home. */
  twin: boolean
  tx: number
  ty: number
  delay: number
  neck: number
}

const SPAN = 0.45

export const start: StartEffect = (canvas, options) => {
  if (!canvas.getContext('2d')) return null
  const dark = new Path2D(DARK)
  const light = new Path2D(LIGHT)
  const pointer = pointerTracker()
  let stage: Stage = options
  let gap = 15
  let area: Box = stage.mark
  let tiles: Tile[] = []
  let time = 0
  let progress = 0
  let shown = 0
  let neckY = 0
  let view: number | null = null
  let from = Number.NEGATIVE_INFINITY
  let to = Number.POSITIVE_INFINITY
  const layout = () => {
    const box = stage.mark
    const place = markIn(box)
    gap = Math.max(10, Math.round(place.scale * 4))
    const probe = document.createElement('canvas').getContext('2d')
    if (!probe) return
    probe.lineWidth = 11.146
    probe.lineJoin = 'round'
    // Around the mark, a ring of faint tiles that stays where it is.
    const x0 = Math.max(0, box.x - box.width * 0.5)
    const y0 = Math.max(0, box.y - box.height * 0.4)
    area = {
      x: x0,
      y: y0,
      width: Math.min(stage.width, box.x + box.width * 1.5) - x0,
      height: Math.min(stage.height, box.y + box.height * 1.4) - y0,
    }
    const homes: [number, number, number][] = []
    const ring: Tile[] = []
    for (let y = area.y + gap / 2; y < area.y + area.height; y += gap) {
      for (let x = area.x + gap / 2; x < area.x + area.width; x += gap) {
        const lx = (x - place.x) / place.scale
        const ly = (y - place.y) / place.scale
        if (probe.isPointInPath(light, lx, ly)) homes.push([x, y, 138])
        else if (probe.isPointInStroke(light, lx, ly)) continue
        else if (probe.isPointInPath(dark, lx, ly)) homes.push([x, y, 17])
        else
          ring.push({
            hx: x,
            hy: y,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
            a: 0,
            shade: 226,
            ring: true,
            travels: false,
            twin: false,
            tx: x,
            ty: y,
            delay: 0,
            neck: 0,
          })
      }
    }
    // The top of the mark runs out first; the word fills in the same order, across.
    homes.sort((a, b) => a[1] - b[1])
    const targets = wordSpots(stage.word, Math.max(8, Math.round(stage.word.height / 36)))
    targets.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    neckY = (stage.hero.y + stage.hero.height + stage.word.y) / 2
    let seed = 11
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const travel: Tile[] =
      targets.length > 0
        ? pair(targets, homes).map(([[tx, ty], [hx, hy, shade], twin], i) => ({
            hx,
            hy,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
            a: 0,
            shade,
            ring: false,
            travels: true,
            twin,
            tx,
            ty,
            delay: (i / Math.max(targets.length, homes.length)) * 0.55,
            neck: stage.width / 2 + (rand() - 0.5) * 18,
          }))
        : homes.map(([hx, hy, shade]) => ({
            hx,
            hy,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
            a: 0,
            shade,
            ring: false,
            travels: false,
            twin: false,
            tx: hx,
            ty: hy,
            delay: 0,
            neck: 0,
          }))
    tiles = [...ring, ...travel]
  }
  layout()
  const draw = (ctx: CanvasRenderingContext2D, tile: Tile, k: number, wave: number) => {
    // Through the neck of the glass: a curve from home, by the neck, to the word.
    const u = 1 - k
    const x = u * u * tile.hx + 2 * u * k * tile.neck + k * k * tile.tx + tile.ox
    const y = u * u * tile.hy + 2 * u * k * neckY + k * k * tile.ty + tile.oy + wave
    if (y < from || y > to) return
    const ring = tile.ring
    const alpha = ring
      ? inside(tile.hx - area.x, tile.hy - area.y, area.width, area.height, 90) *
        calmness(tile.hx, tile.hy, stage.calm) *
        (1 - shown)
      : tile.twin
        ? Math.min(1, Math.max(0, k) * 6)
        : 1
    if (alpha < 0.02) return
    const lift = Math.min(1, Math.hypot(tile.ox, tile.oy) / 22)
    const size = (gap / 100) * ((ring ? 0.34 : 0.62) + 0.45 * lift) * (k >= 1 ? 0.8 : 1)
    const tone = ring
      ? Math.round(tile.shade - 150 * lift)
      : Math.round(tile.shade + (24 - tile.shade) * k)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(tile.a + Math.sin(k * Math.PI) * 1.5)
    ctx.scale(size, size)
    ctx.translate(-50, -13)
    ctx.fillStyle = GREY[tone] ?? '#000'
    ctx.fill(dark)
    ctx.restore()
  }
  const effect: HeroEffect = {
    resize(next) {
      stage = next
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
          const k = tile.travels ? stretch(shown, tile.delay, SPAN) : 0
          if (k <= 0 || k >= 1) {
            const home = { hx: tile.hx, hy: tile.hy }
            if (k >= 1) {
              tile.hx = tile.tx
              tile.hy = tile.ty
            }
            push(tile, pointer.at, pointer.velocity, k >= 1 ? 100 : 120, 7)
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
      if (!ctx)
        return // A still frame is drawn once, for the whole page; a moving one, around the window.
      ;[from, to] = options.still ? drawBand(null) : drawBand(view)
      for (const tile of tiles) {
        if (options.still) {
          draw(ctx, tile, 0, 0)
          if (tile.travels) draw(ctx, tile, 1, 0)
          continue
        }
        const k = tile.travels ? stretch(shown, tile.delay, SPAN) : 0
        const wave =
          k <= 0
            ? Math.sin(time * 0.025 + tile.hx * 0.02 + tile.hy * 0.015) * (tile.travels ? 0.5 : 1.2)
            : 0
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
