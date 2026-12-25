// J, with the story O: the mark as a glossy liquid, and at the end of the page the word Shapeon in
// the same liquid. Drops sit deep inside them; the pointer pulls them out like a magnet, the liquid
// stretches after it, and it all flows back.
import {
  type Box,
  DARK,
  type HeroEffect,
  LIGHT,
  markIn,
  type Stage,
  type StartEffect,
} from './effect'

const VERTEX =
  'attribute vec2 aPos; varying vec2 vUv; void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }'

const FRAGMENT = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 vUv;
uniform sampler2D uField;
uniform sampler2D uSlope;
uniform vec2 uRes;
uniform float uSlopeScale;
uniform vec3 uA[32];
uniform vec3 uB[32];
void add(vec2 p, vec3 d, inout float f, inout vec2 g) {
  if (d.z > 0.0) {
    vec2 q = p - d.xy;
    float dd = dot(q, q) + 1.0;
    float k = d.z * d.z / dd;
    f += k;
    g += -2.0 * k * q / dd;
  }
}
float shade(float f, vec2 g, float base, out float mask) {
  float w = clamp(fwidth(f), 0.0001, 0.35);
  mask = smoothstep(1.0 - w, 1.0 + w, f);
  float k = exp(-max(f - 1.0, 0.0) * 2.5);
  vec3 n = normalize(vec3(-g * 2.5 * k * 18.0, 1.0));
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float spec = pow(max(dot(r, normalize(vec3(-0.5, 0.6, 0.62))), 0.0), 34.0);
  float soft = smoothstep(0.55, 0.9, dot(r, normalize(vec3(0.2, 0.8, 0.55))));
  float rim = pow(1.0 - n.z, 2.0);
  return base + spec * 0.95 + soft * 0.18 + rim * 0.22;
}
void main() {
  vec2 p = vUv * uRes;
  vec4 F = texture2D(uField, vUv);
  vec4 S = texture2D(uSlope, vUv);
  float fa = F.r * 2.0;
  float fb = F.g * 2.0;
  vec2 ga = (S.rg * 2.0 - 1.0) / uSlopeScale;
  vec2 gb = (S.ba * 2.0 - 1.0) / uSlopeScale;
  for (int i = 0; i < 32; i++) {
    add(p, uA[i], fa, ga);
    add(p, uB[i], fb, gb);
  }
  float shadow = smoothstep(0.5, 1.0, texture2D(uField, vUv + vec2(-10.0, 16.0) / uRes).r * 2.0) * 0.06;
  float ma;
  float mb;
  float ca = shade(fa, ga, 0.035, ma);
  float cb = shade(fb, gb, 0.42, mb);
  float alpha = max(max(ma, mb), shadow);
  vec3 c = mix(vec3(0.0), vec3(clamp(ca, 0.0, 1.0)), ma);
  c = mix(c, vec3(clamp(cb, 0.0, 1.0)), mb);
  float liquid = max(ma, mb);
  float edge = smoothstep(0.0, 90.0, p.y);
  gl_FragColor = vec4(c * liquid, alpha) * edge;
}`

interface Drop {
  hx: number
  hy: number
  x: number
  y: number
  vx: number
  vy: number
}

/** A box blur, three times over: soft edges for the fields of the mark. */
function soften(src: Float32Array, w: number, h: number, r: number) {
  const once = (input: Float32Array) => {
    const tmp = new Float32Array(input.length)
    const out = new Float32Array(input.length)
    for (let y = 0; y < h; y++) {
      let sum = 0
      for (let x = -r; x <= r; x++) sum += input[y * w + Math.min(w - 1, Math.max(0, x))] ?? 0
      for (let x = 0; x < w; x++) {
        tmp[y * w + x] = sum / (2 * r + 1)
        sum +=
          (input[y * w + Math.min(w - 1, x + r + 1)] ?? 0) -
          (input[y * w + Math.max(0, x - r)] ?? 0)
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0
      for (let y = -r; y <= r; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x] ?? 0
      for (let y = 0; y < h; y++) {
        out[y * w + x] = sum / (2 * r + 1)
        sum +=
          (tmp[Math.min(h - 1, y + r + 1) * w + x] ?? 0) - (tmp[Math.max(0, y - r) * w + x] ?? 0)
      }
    }
    return out
  }
  return once(once(once(src)))
}

export const start: StartEffect = (canvas, options) => {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true })
  if (!gl?.getExtension('OES_standard_derivatives')) return null
  const compile = (type: number, src: string) => {
    const shader = gl.createShader(type)
    if (!shader) throw new Error('shader')
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? 'shader')
    return shader
  }
  const release = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  const program = gl.createProgram()
  if (!program) return null
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link')
  } catch {
    release()
    return null
  }
  // A lost context (the GPU was reset) does not come back here: another effect takes over.
  const onLost = (event: Event) => {
    event.preventDefault()
    options.lost()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook.
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const u = (name: string) => gl.getUniformLocation(program, name)
  const textures: (WebGLTexture | null)[] = [gl.createTexture(), gl.createTexture()]
  gl.uniform1i(u('uField'), 0)
  gl.uniform1i(u('uSlope'), 1)
  const SLOPE = 8
  gl.uniform1f(u('uSlopeScale'), SLOPE)

  let width = options.width
  let height = options.height
  let box: Box = options.mark
  let wordBox: Box = options.word
  let A: Drop[] = []
  let B: Drop[] = []
  let radius = 17
  const upload = (unit: number, w: number, h: number, bytes: Uint8Array) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, textures[unit] ?? null)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  const layout = () => {
    // The two shapes as soft fields at half size, with their slopes, worked out in floats.
    // One pixel per CSS pixel: the liquid is soft, and the page is large.
    canvas.width = Math.round(width)
    canvas.height = Math.round(height)
    const tw = Math.max(2, Math.round(width / 2))
    const th = Math.max(2, Math.round(height / 2))
    const place = markIn(box)
    const dark = new Path2D(DARK)
    const light = new Path2D(LIGHT)
    const mask = (draw: (ctx: CanvasRenderingContext2D) => void) => {
      const c = document.createElement('canvas')
      c.width = tw
      c.height = th
      const ctx = c.getContext('2d')
      const out = new Float32Array(tw * th)
      if (!ctx) return out
      ctx.setTransform(place.scale / 2, 0, 0, place.scale / 2, place.x / 2, place.y / 2)
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = '#fff'
      draw(ctx)
      const data = ctx.getImageData(0, 0, tw, th).data
      for (let i = 0; i < out.length; i++) out[i] = (data[i * 4 + 3] ?? 0) / 255
      return out
    }
    const blur = Math.max(2, Math.round(place.scale * 0.9))
    const fa = soften(
      mask((ctx) => {
        ctx.fill(dark)
        ctx.globalCompositeOperation = 'destination-out'
        ctx.lineWidth = 12
        ctx.lineJoin = 'round'
        ctx.stroke(light)
        ctx.fill(light)
        // The word, in the same liquid as the dark shape, in its place at the end of the page.
        ctx.globalCompositeOperation = 'source-over'
        ctx.setTransform(0.5, 0, 0, 0.5, 0, 0)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = `800 ${Math.min(wordBox.height * 0.82, wordBox.width / 4.1)}px Inter, ui-sans-serif, system-ui, sans-serif`
        ctx.fillText('Shapeon', wordBox.x + wordBox.width / 2, wordBox.y + wordBox.height / 2)
      }),
      tw,
      th,
      blur,
    )
    const fb = soften(
      mask((ctx) => ctx.fill(light)),
      tw,
      th,
      blur,
    )
    const field = new Uint8Array(tw * th * 4)
    const slope = new Uint8Array(tw * th * 4)
    const enc = (v: number) => Math.round((Math.max(-1, Math.min(1, v * SLOPE)) * 0.5 + 0.5) * 255)
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const i = y * tw + x
        const o = ((th - 1 - y) * tw + x) * 4
        const l = y * tw + Math.max(0, x - 1)
        const r = y * tw + Math.min(tw - 1, x + 1)
        const up = Math.max(0, y - 1) * tw + x
        const down = Math.min(th - 1, y + 1) * tw + x
        const a = fa[i] ?? 0
        const b = fb[i] ?? 0
        field[o] = Math.round(a * 255)
        field[o + 1] = Math.round(b * 255)
        field[o + 3] = 255
        // The slope of 2 x the soft field, per box pixel (one step at half size is two), y up.
        const cell = (f: Float32Array, k: number) => f[k] ?? 0
        slope[o] = enc((cell(fa, r) - cell(fa, l)) / 2)
        slope[o + 1] = enc(-(cell(fa, down) - cell(fa, up)) / 2)
        slope[o + 2] = enc((cell(fb, r) - cell(fb, l)) / 2)
        slope[o + 3] = enc(-(cell(fb, down) - cell(fb, up)) / 2)
      }
    }
    upload(0, tw, th, field)
    upload(1, tw, th, slope)
    gl.uniform2f(u('uRes'), width, height)
    // Drops deep inside each shape: still part of the mark until the pointer pulls them out.
    const step = Math.max(6, Math.round(place.scale * 2))
    const deep = (f: Float32Array, within: Box, most: number, gap = step) => {
      const spots: [number, number][] = []
      const x0 = Math.max(2, Math.round(within.x / 2))
      const y0 = Math.max(2, Math.round(within.y / 2))
      const x1 = Math.min(tw, Math.round((within.x + within.width) / 2))
      const y1 = Math.min(th, Math.round((within.y + within.height) / 2))
      for (let y = y0; y < y1; y += gap) {
        for (let x = x0; x < x1; x += gap)
          if ((f[y * tw + x] ?? 0) > 0.97) spots.push([x * 2, y * 2])
      }
      const picked =
        spots.length <= most
          ? spots
          : Array.from(
              { length: most },
              (_, i) => spots[Math.floor((i * spots.length) / most)] ?? spots[0],
            )
      return picked
        .filter((spot): spot is [number, number] => spot !== undefined)
        .map(([x, y]) => ({ hx: x, hy: y, x, y, vx: 0, vy: 0 }))
    }
    // The dark shape and the word share one liquid: 12 drops in the mark, 18 in the word.
    A = [...deep(fa, box, 12), ...deep(fa, wordBox, 18, Math.max(4, Math.round(step / 2)))]
    B = deep(fb, box, 24)
    radius = Math.max(8, place.scale * 4.9)
  }
  layout()

  let pointer: { x: number; y: number } | null = null
  const cursor = { x: box.x + box.width / 2, y: box.y + box.height / 2, r: 0 }
  const ua = new Float32Array(96)
  const ub = new Float32Array(96)
  const physics = (list: Drop[], pull: number) => {
    const reach = Math.max(box.width, box.height) * 1.6
    for (const d of list) {
      // A spring home that grows stiffer the further the drop goes: it stretches, then comes back.
      const away = Math.hypot(d.hx - d.x, d.hy - d.y)
      const spring = 0.025 + Math.min(0.14, away / 1400)
      let ax = (d.hx - d.x) * spring
      let ay = (d.hy - d.y) * spring
      if (pointer) {
        const dx = pointer.x - d.x
        const dy = pointer.y - d.y
        const dist = Math.hypot(dx, dy) || 1
        if (dist < reach) {
          const f = 1 - dist / reach
          ax += (dx / dist) * f * f * pull
          ay += (dy / dist) * f * f * pull
        }
      }
      d.vx = (d.vx + ax) * 0.86
      d.vy = (d.vy + ay) * 0.86
      d.x += d.vx
      d.y += d.vy
    }
  }
  const pack = (
    list: Drop[],
    out: Float32Array,
    extra: { x: number; y: number; r: number } | null,
  ) => {
    out.fill(0)
    for (let i = 0; i < list.length; i++) {
      const d = list[i]
      if (!d) continue
      out[i * 3] = d.x
      out[i * 3 + 1] = height - d.y
      out[i * 3 + 2] = radius
    }
    if (extra) {
      out[93] = extra.x
      out[94] = height - extra.y
      out[95] = extra.r
    }
  }
  const effect: HeroEffect = {
    resize(stage: Stage) {
      width = stage.width
      height = stage.height
      box = stage.mark
      wordBox = stage.word
      layout()
    },
    scroll() {
      // The liquid needs no scroll: the mark and the word wait in their places.
    },
    move(x, y) {
      if (!options.still) pointer = { x, y }
    },
    leave() {
      pointer = null
    },
    frame() {
      if (!options.still) {
        physics(A, 14)
        physics(B, 10)
        if (pointer) {
          cursor.x += (pointer.x - cursor.x) * 0.2
          cursor.y += (pointer.y - cursor.y) * 0.2
        }
        cursor.r += ((pointer ? radius * 1.4 : 0) - cursor.r) * 0.12
      }
      pack(A, ua, cursor.r > 0.5 ? cursor : null)
      pack(B, ub, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform3fv(u('uA'), ua)
      gl.uniform3fv(u('uB'), ub)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onLost)
      release()
    },
  }
  return effect
}
