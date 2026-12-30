// P, particles for the dark theme: in the hero, points of light make the mark, the front shape
// bright and the back one grey. The pointer scatters them and they come back; a few faint ones
// drift down the page. At the end of the page points fly in from all sides and make the word.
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
  stretch,
  wordSpots,
} from './effect'

interface Point {
  x: number
  y: number
  vx: number
  vy: number
  /** Where it belongs, its light, and for the word's points where they come from and when. */
  hx: number
  hy: number
  tone: number
  fromX: number
  fromY: number
  delay: number
}

export const start: StartEffect = (canvas, options) => {
  if (!canvas.getContext('2d')) return null
  const reach = 90
  let stage: Stage = options
  let progress = 0
  let shown = 0
  let top = 0
  let pointer: { x: number; y: number } | null = null
  let time = 0
  let mark: Point[] = []
  let word: Point[] = []
  let dust: Point[] = []
  const point = (
    hx: number,
    hy: number,
    tone: number,
    fromX = hx,
    fromY = hy,
    delay = 0,
  ): Point => ({
    x: fromX,
    y: fromY,
    vx: 0,
    vy: 0,
    hx,
    hy,
    tone,
    fromX,
    fromY,
    delay,
  })
  /** The points of the mark, at home in the hero. */
  const lay = () => {
    const at = markIn(stage.mark, 0.8)
    const probe = document.createElement('canvas').getContext('2d')
    const back = new Path2D(DARK)
    const front = new Path2D(LIGHT)
    mark = []
    const gap = Math.max(5, at.scale * 5)
    for (let y = stage.mark.y; y < stage.mark.y + stage.mark.height; y += gap) {
      for (let x = stage.mark.x; x < stage.mark.x + stage.mark.width; x += gap) {
        const lx = (x - at.x) / at.scale
        const ly = (y - at.y) / at.scale
        if (probe?.isPointInPath(front, lx, ly)) mark.push(point(x, y, 1))
        else if (probe?.isPointInPath(back, lx, ly)) mark.push(point(x, y, 0.45))
      }
    }
  }
  /** The places of the word, which moves when the page above it changes height. */
  const spell = () => {
    // A point every 5 px of the letters, so the word reads; each leaves a little after the last,
    // and the last lands before the end of the page (0.7 + 0.1 + 0.18 < 1).
    word = wordSpots(stage.word, 5).map(([x, y], index) => {
      const angle = (index * 2.399) % (Math.PI * 2)
      const far = stage.width * 0.6
      return point(
        x,
        y,
        0.95,
        x + Math.cos(angle) * far,
        y + Math.sin(angle) * far * 0.5,
        ((index * 7) % 40) / 400,
      )
    })
  }
  const sow = () => {
    dust = Array.from({ length: Math.round((stage.width * stage.height) / 9000) }, () =>
      point(Math.random() * stage.width, Math.random() * stage.height, 0.18),
    )
  }
  lay()
  spell()
  sow()

  const push = (p: Point) => {
    if (!pointer) return
    const dx = p.x - pointer.x
    const dy = p.y - pointer.y
    const distance = Math.hypot(dx, dy) || 1
    if (distance > reach) return
    const force = (1 - distance / reach) * 3.2
    p.vx += (dx / distance) * force
    p.vy += (dy / distance) * force
  }

  const effect: HeroEffect = {
    // The page grew or shrank, as when a section below changes height: the word is placed again;
    // the mark and the dust only when what they stand in changed, so scattered points go on.
    resize(next: Stage) {
      const before = stage
      stage = next
      const moved = ['x', 'y', 'width', 'height'].some(
        (side) =>
          next.mark[side as keyof Stage['mark']] !== before.mark[side as keyof Stage['mark']],
      )
      if (moved) lay()
      spell()
      if (next.width !== before.width) sow()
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
      time += 1
      shown += (progress - shown) * (options.still ? 1 : 0.08)
      if (!options.still) {
        for (const p of mark) {
          push(p)
          p.vx = (p.vx + (p.hx - p.x) * 0.05) * 0.84
          p.vy = (p.vy + (p.hy - p.y) * 0.05) * 0.84
          p.x += p.vx
          p.y += p.vy
        }
        for (const d of dust) {
          d.y -= 0.15
          d.x += Math.sin(time * 0.01 + d.hy) * 0.1
          if (d.y < 0) d.y += stage.height
        }
      }
      const ctx = context2d(canvas, stage.width, stage.height)
      if (!ctx) return
      const [from, to] = options.still ? drawBand(null) : drawBand(top)
      ctx.fillStyle = '#ffffff'
      const dot = (x: number, y: number, alpha: number, size: number) => {
        if (y < from || y > to || alpha < 0.02) return
        ctx.globalAlpha = alpha
        ctx.fillRect(x - size / 2, y - size / 2, size, size)
      }
      for (const d of dust) {
        dot(
          d.x,
          d.y,
          d.tone * inside(d.x, d.y, stage.width, stage.height, 80) * calmness(d.x, d.y, stage.calm),
          1.4,
        )
      }
      const twinkle = (p: Point) => 0.85 + 0.15 * Math.sin(time * 0.05 + p.hx * 0.3 + p.hy * 0.2)
      for (const p of mark) dot(p.x, p.y, p.tone * twinkle(p), 2)
      for (const p of word) {
        const t = options.still ? 1 : stretch(shown, 0.7 + p.delay, 0.18)
        if (t <= 0) continue
        const ease = 1 - (1 - t) ** 3
        let x = p.fromX + (p.hx - p.fromX) * ease
        let y = p.fromY + (p.hy - p.fromY) * ease
        if (t >= 1 && pointer) {
          const dx = x - pointer.x
          const dy = y - pointer.y
          const near = Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach))
          x += dx * near * 0.25
          y += dy * near * 0.25
        }
        dot(x, y, p.tone * Math.min(1, t * 1.5) * twinkle(p), 2.2)
      }
      ctx.globalAlpha = 1
      softBottom(ctx, stage.width, stage.height)
    },
    destroy() {
      mark = []
      word = []
      dust = []
    },
  }
  return effect
}
