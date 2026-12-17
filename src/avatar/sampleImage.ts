import { avatarConfig, type AvatarConfig } from '../config/avatar.config'

/** A photo reduced to one brightness value per character cell. */
export interface AsciiGrid {
  cols: number
  rows: number
  /** Brightness 0–1 after tone mapping, row-major. */
  lum: Float32Array
  /** Edge strength 0–1 (Sobel), used for shimmer. */
  edge: Float32Array
  /** 1 if the cell is inside the configured mouth/jaw box. */
  mouth: Uint8Array
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()
const gridCache = new Map<string, Promise<AsciiGrid>>()

function loadImage(src: string): Promise<HTMLImageElement> {
  let p = imageCache.get(src)
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`failed to load ${src}`))
      img.src = src
    })
    imageCache.set(src, p)
  }
  return p
}

async function loadSource(cfg: AvatarConfig): Promise<HTMLImageElement> {
  try {
    return await loadImage(cfg.src)
  } catch {
    return loadImage(cfg.fallbackSrc)
  }
}

/** Downscale in halving steps so a large photo doesn't alias at small sizes. */
function downscale(img: HTMLImageElement, w: number, h: number): CanvasRenderingContext2D {
  let srcW = img.naturalWidth || img.width || 512
  let srcH = img.naturalHeight || img.height || 640
  let source: CanvasImageSource = img
  while (srcW / 2 >= w * 2 && srcH / 2 >= h * 2) {
    const c = document.createElement('canvas')
    c.width = Math.round(srcW / 2)
    c.height = Math.round(srcH / 2)
    const cx = c.getContext('2d')!
    cx.imageSmoothingQuality = 'high'
    cx.drawImage(source, 0, 0, c.width, c.height)
    source = c
    srcW = c.width
    srcH = c.height
  }
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, w, h)
  return ctx
}

function percentile(sorted: Float32Array, p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * sorted.length)))]
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

function buildGrid(img: HTMLImageElement, cols: number, cfg: AvatarConfig): AsciiGrid {
  const iw = img.naturalWidth || img.width || 512
  const ih = img.naturalHeight || img.height || 640
  const rows = Math.max(1, Math.round((cols * (ih / iw)) / cfg.charAspect))
  const n = cols * rows
  const data = downscale(img, cols, rows).getImageData(0, 0, cols, rows).data

  const lum = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const o = i * 4
    const a = data[o + 3] / 255
    lum[i] = ((0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255) * a
  }

  // Auto-levels on the 2nd–98th percentile so any photo uses the full ramp.
  const sorted = Float32Array.from(lum).sort()
  const lo = percentile(sorted, 0.02)
  const hi = Math.max(lo + 1e-3, percentile(sorted, 0.98))
  const { contrast, gamma, invert, cutoff, vignette } = cfg.tone

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c
      let v = (lum[i] - lo) / (hi - lo)
      if (invert) v = 1 - v
      v = (v - 0.5) * contrast + 0.5
      v = Math.pow(Math.min(1, Math.max(0, v)), gamma)
      if (vignette > 0) {
        const dx = (c + 0.5) / cols - 0.5
        const dy = (r + 0.5) / rows - 0.48
        const d = Math.sqrt((dx / 0.5) ** 2 + (dy / 0.56) ** 2)
        v *= 1 - vignette * smoothstep(0.55, 1.05, d)
      }
      lum[i] = v < cutoff ? 0 : v
    }
  }

  // Sobel edge magnitude.
  const edge = new Float32Array(n)
  let maxEdge = 1e-6
  const at = (c: number, r: number) =>
    lum[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))]
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gx =
        -at(c - 1, r - 1) - 2 * at(c - 1, r) - at(c - 1, r + 1) +
        at(c + 1, r - 1) + 2 * at(c + 1, r) + at(c + 1, r + 1)
      const gy =
        -at(c - 1, r - 1) - 2 * at(c, r - 1) - at(c + 1, r - 1) +
        at(c - 1, r + 1) + 2 * at(c, r + 1) + at(c + 1, r + 1)
      const m = Math.hypot(gx, gy)
      edge[r * cols + c] = m
      if (m > maxEdge) maxEdge = m
    }
  }
  for (let i = 0; i < n; i++) edge[i] /= maxEdge

  const mouth = new Uint8Array(n)
  const { x0, x1, y0, y1 } = cfg.mouth
  for (let r = Math.floor(y0 * rows); r < Math.ceil(y1 * rows) && r < rows; r++) {
    for (let c = Math.floor(x0 * cols); c < Math.ceil(x1 * cols) && c < cols; c++) {
      mouth[r * cols + c] = 1
    }
  }

  return { cols, rows, lum, edge, mouth }
}

/** Load the configured photo and turn it into a grid (cached per size). */
export function getAsciiGrid(cols: number, cfg: AvatarConfig = avatarConfig): Promise<AsciiGrid> {
  const key = `${cfg.src}|${cols}`
  let p = gridCache.get(key)
  if (!p) {
    p = loadSource(cfg).then((img) => buildGrid(img, cols, cfg))
    gridCache.set(key, p)
  }
  return p
}
