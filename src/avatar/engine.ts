import { avatarConfig, type AvatarConfig } from '../config/avatar.config'
import type { AsciiGrid } from './sampleImage'

export type AvatarState = 'idle' | 'talking' | 'error'

/** Color steps along the palette gradient. */
const COLOR_STEPS = 24
/** Lavender blend levels layered on each color (0 = none). */
const HL = 5

/** Cheap deterministic hash → [0, 1). Keeps effects frame-rate independent. */
function hash(a: number, b: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mix(a: number[], b: number[], t: number): number[] {
  return a.map((v, i) => v + (b[i] - v) * t)
}

function gradient(stops: number[][], t: number): number[] {
  const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1)
  const i = Math.floor(x)
  return mix(stops[i], stops[i + 1] ?? stops[i], x - i)
}

export interface EngineOptions {
  /** Draw one still frame and never animate. */
  still?: boolean
  /** Play the rain-in intro. */
  intro?: boolean
  introMs?: number
  /** Highlight the mouth box (tuning aid). */
  debugMouth?: boolean
  config?: AvatarConfig
  /** Override the config palette (used by the theme switcher). */
  palette?: AvatarPalette
}

export interface AvatarPalette {
  stops: readonly string[]
  highlight: string
}

export class AsciiAvatarEngine {
  private ctx: CanvasRenderingContext2D
  private cfg: AvatarConfig
  private palette: AvatarPalette
  private ramp: string
  private rampLen: number

  private baseChar: Uint8Array
  private baseColor: Uint8Array
  private baseHl: Uint8Array
  private shown: Int32Array

  private atlas: HTMLCanvasElement | null = null
  private cellW = 0
  private cellH = 0

  private state: AvatarState = 'idle'
  private glitchUntil = 0
  private talkEnv = 0

  private intro: boolean
  private introMs: number
  private introStart = -1
  private colDelay: Float32Array
  private colSpeed: Float32Array
  private resolveAt: Float32Array

  private px = 0.5
  private py = 0.45
  private tx = 0.5
  private ty = 0.45
  private pIntensity = 0
  private pTarget = 0

  private raf = 0
  private running = false
  private visible = true
  private lastT = 0
  private readonly still: boolean
  private readonly debugMouth: boolean

  constructor(
    private canvas: HTMLCanvasElement,
    private grid: AsciiGrid,
    opts: EngineOptions = {},
  ) {
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) throw new Error('2D canvas unavailable')
    this.ctx = ctx
    this.cfg = opts.config ?? avatarConfig
    this.palette = opts.palette ?? this.cfg.palette
    this.ramp = this.cfg.ramp
    this.rampLen = this.ramp.length
    this.still = !!opts.still
    this.intro = !!opts.intro && !this.still
    this.introMs = opts.introMs ?? this.cfg.motion.introMs
    this.debugMouth = !!opts.debugMouth

    const n = grid.cols * grid.rows
    this.baseChar = new Uint8Array(n)
    this.baseColor = new Uint8Array(n)
    this.baseHl = new Uint8Array(n)
    this.shown = new Int32Array(n).fill(-1)

    const { highlightAbove } = this.cfg.palette
    for (let i = 0; i < n; i++) {
      const v = grid.lum[i]
      this.baseChar[i] = v <= 0 ? 0 : Math.max(1, Math.round(v * (this.rampLen - 1)))
      this.baseColor[i] = Math.round(Math.pow(v, 0.85) * (COLOR_STEPS - 1))
      this.baseHl[i] = v > highlightAbove ? 2 : 0
    }

    // Intro timing: each column "rains" at its own speed; each cell resolves
    // shortly after the drop head passes it, all within introMs.
    const { cols, rows } = grid
    this.colDelay = new Float32Array(cols)
    this.colSpeed = new Float32Array(cols)
    this.resolveAt = new Float32Array(n)
    const ms = this.introMs
    for (let c = 0; c < cols; c++) {
      this.colDelay[c] = hash(c, 11) * ms * 0.18
      this.colSpeed[c] = rows / (ms * 0.5 * (0.8 + hash(c, 23) * 0.45))
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c
        const passes = this.colDelay[c] + r / this.colSpeed[c]
        this.resolveAt[i] = Math.min(ms, passes + 90 + hash(i, 37) * ms * 0.3)
      }
    }
  }

  /** Fit the canvas inside cssWidth × cssHeight and rebuild the glyph atlas. */
  layout(cssWidth: number, cssHeight = Infinity) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const { cols, rows } = this.grid
    const byWidth = (cssWidth * dpr) / cols
    const byHeight = (cssHeight * dpr) / (rows * this.cfg.charAspect)
    const cellW = Math.max(2, Math.floor(Math.min(byWidth, byHeight)))
    const cellH = Math.max(3, Math.round(cellW * this.cfg.charAspect))
    if (cellW === this.cellW && cellH === this.cellH && this.atlas) return
    this.cellW = cellW
    this.cellH = cellH
    this.canvas.width = cellW * cols
    this.canvas.height = cellH * rows
    this.canvas.style.width = `${(cellW * cols) / dpr}px`
    this.canvas.style.height = `${(cellH * rows) / dpr}px`
    this.buildAtlas()
    this.shown.fill(-1)
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    if (!this.running) this.frame(performance.now())
  }

  /** Pre-render every glyph in every color once; frames just copy from it. */
  private buildAtlas() {
    const { cellW, cellH, rampLen } = this
    const atlas = document.createElement('canvas')
    atlas.width = cellW * rampLen
    atlas.height = cellH * COLOR_STEPS * HL
    const a = atlas.getContext('2d')!
    const fontPx = Math.min(cellH * 0.92, cellW / 0.6)
    a.font = `${this.cfg.font.weight} ${fontPx}px ${this.cfg.font.family}`
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    const stops = this.palette.stops.map(hexToRgb)
    const lav = hexToRgb(this.palette.highlight)
    for (let k = 0; k < COLOR_STEPS; k++) {
      const base = gradient(stops, k / (COLOR_STEPS - 1))
      for (let l = 0; l < HL; l++) {
        const [r, g, b] = mix(base, lav, (l / (HL - 1)) * 0.9)
        a.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`
        const y = (k * HL + l) * cellH + cellH / 2
        for (let j = 1; j < rampLen; j++) a.fillText(this.ramp[j], j * cellW + cellW / 2, y)
      }
    }
    this.atlas = atlas
  }

  setState(s: AvatarState) {
    if (s === 'error' && this.state !== 'error') {
      this.glitchUntil = performance.now() + this.cfg.motion.glitchMs
    }
    this.state = s
  }

  /** Pointer in canvas-normalized coords (0–1). `active` fades the glow. */
  setPointer(x: number, y: number, active: boolean) {
    this.tx = x
    this.ty = y
    this.pTarget = active ? 1 : 0
  }

  setVisible(v: boolean) {
    this.visible = v
    if (v && this.running && !this.raf) this.loop()
  }

  start() {
    if (this.still) {
      this.frame(performance.now())
      return
    }
    if (this.running) return
    this.running = true
    this.loop()
  }

  stop() {
    this.running = false
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  private loop = () => {
    this.raf = 0
    if (!this.running || !this.visible || document.hidden) return
    this.frame(performance.now())
    this.raf = requestAnimationFrame(this.loop)
  }

  private frame(now: number) {
    if (!this.atlas) return
    const dt = this.lastT ? Math.min(64, now - this.lastT) : 16
    this.lastT = now
    if (this.introStart < 0) this.introStart = now
    const elapsed = now - this.introStart

    // Smooth the pointer and the talking envelope.
    const k = Math.min(1, dt / 90)
    this.px += (this.tx - this.px) * k
    this.py += (this.ty - this.py) * k
    this.pIntensity += (this.pTarget - this.pIntensity) * Math.min(1, dt / 220)
    const talkTarget = this.state === 'talking' ? 1 : 0
    this.talkEnv += (talkTarget - this.talkEnv) * Math.min(1, dt / 140)
    if (this.state === 'error' && now > this.glitchUntil) this.state = 'idle'

    const { cols, rows, lum, edge, mouth } = this.grid
    const { ctx, cellW, cellH, rampLen, atlas } = this
    const top = rampLen - 1
    const m = this.cfg.motion
    const animate = !this.still
    const introOn = animate && this.intro && elapsed < this.introMs
    const glitchOn = animate && now < this.glitchUntil
    const glitchTick = Math.floor(now / 40)
    const shimmerTick = Math.floor(now / m.shimmerTickMs)
    const talkTick = Math.floor(now / m.talkTickMs)
    const syllable =
      0.5 + 0.5 * Math.sin((now / 1000) * Math.PI * 2 * 4.2 + Math.sin((now / 1000) * 8) * 1.5)
    const talkAmt = animate ? this.talkEnv * (0.35 + 0.65 * syllable) * m.talkStrength * 1.6 : 0
    const glowR = m.glowRadius
    const glowR2 = glowR * glowR
    const aspectY = (rows * this.cfg.charAspect) / cols
    const glowOn = animate && this.pIntensity > 0.01

    for (let r = 0; r < rows; r++) {
      let rowShift = 0
      let rowHot = false
      if (glitchOn && hash(r + 101, glitchTick) < 0.3) {
        rowShift = Math.round((hash(r + 202, glitchTick) - 0.5) * cols * 0.28)
        rowHot = hash(r + 303, glitchTick) < 0.5
      }
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c
        const si = rowShift ? r * cols + Math.min(cols - 1, Math.max(0, c - rowShift)) : i
        let ch = this.baseChar[si]
        let col = this.baseColor[si]
        let hl = this.baseHl[si]

        if (introOn && elapsed < this.resolveAt[i]) {
          const head = (elapsed - this.colDelay[c]) * this.colSpeed[c]
          if (r > head) {
            ch = 0
          } else {
            ch = 1 + Math.floor(hash(i, Math.floor(elapsed / 70)) * top)
            const dist = head - r
            hl = dist < 1.5 ? HL - 1 : dist < 5 ? 2 : 0
            col = Math.round(COLOR_STEPS * 0.55)
          }
        } else if (animate) {
          // Idle shimmer on edges.
          if (ch > 0 && edge[si] > 0.22 && hash(i + 7919, shimmerTick + (i % 7)) < m.shimmer * edge[si] * 2.2) {
            ch = Math.min(top, Math.max(1, ch + (hash(i, shimmerTick) < 0.5 ? -1 : 1)))
          }
          // Talking pulse around the mouth/jaw.
          if (mouth[i] && lum[i] > 0.02) {
            if (talkAmt > 0.01 && hash(i * 3 + 1, talkTick) < talkAmt) {
              const d = 1 + Math.floor(hash(i * 5 + 2, talkTick) * 2)
              ch = Math.min(top, Math.max(1, ch + (hash(i * 7 + 3, talkTick) < 0.6 ? d : -d)))
              hl = Math.min(HL - 1, hl + 1 + Math.round(talkAmt * 2))
            }
            if (this.debugMouth) hl = HL - 1
          }
          // Cursor glow.
          if (glowOn) {
            const dx = (c + 0.5) / cols - this.px
            const dy = ((r + 0.5) / rows - this.py) * aspectY
            const d2 = dx * dx + dy * dy
            if (d2 < glowR2) {
              const f = 1 - Math.sqrt(d2) / glowR
              const s = f * f * this.pIntensity
              hl = Math.min(HL - 1, hl + Math.round(s * (HL - 1)))
              if (ch > 0 && ch < top && s > 0.45) ch += 1
              else if (ch === 0 && s > 0.3) {
                ch = 1
                col = 2
              }
            }
          }
          if (glitchOn) {
            if (rowHot) hl = HL - 1
            if (hash(i, glitchTick) < 0.04) ch = 1 + Math.floor(hash(i + 1, glitchTick) * top)
          }
        }

        const key = ch === 0 ? 0 : ((col * HL + hl) * rampLen + ch) | 0
        if (key === this.shown[i]) continue
        this.shown[i] = key
        const x = c * cellW
        const y = r * cellH
        ctx.clearRect(x, y, cellW, cellH)
        if (ch > 0) {
          ctx.drawImage(atlas!, ch * cellW, (col * HL + hl) * cellH, cellW, cellH, x, y, cellW, cellH)
        }
      }
    }
  }
}
