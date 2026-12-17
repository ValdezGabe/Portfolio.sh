import { useEffect, useRef, useState } from 'react'
import { avatarConfig } from '../config/avatar.config'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'
import { AsciiAvatarEngine, type AvatarPalette, type AvatarState } from './engine'
import { getAsciiGrid } from './sampleImage'

interface Props {
  size: 'large' | 'small'
  state: AvatarState
  /** false = render one still frame (e.g. older messages). */
  live?: boolean
  intro?: boolean
  /** Follow cursor / touch / device tilt with a soft highlight. */
  trackPointer?: boolean
  /** Decorative avatars are hidden from screen readers. */
  decorative?: boolean
  /** Colors; defaults to avatarConfig.palette. */
  palette?: AvatarPalette
  /** Vertical placement of the portrait inside its frame. */
  align?: 'center' | 'end'

  className?: string
}

const debugMouth =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('avatar') === 'debug'

function fontsReady(): Promise<unknown> {
  if (!('fonts' in document)) return Promise.resolve()
  const load = document.fonts.load(`${avatarConfig.font.weight} 16px ${avatarConfig.font.family}`)
  return Promise.race([load, new Promise((r) => setTimeout(r, 1200))]).catch(() => undefined)
}

export function AsciiAvatar({
  size,
  state,
  live = true,
  intro = true,
  trackPointer = false,
  decorative = false,
  palette,
  align = 'center',
  className = '',
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<AsciiAvatarEngine | null>(null)
  const stateRef = useRef(state)
  const reduced = usePrefersReducedMotion()
  const [ready, setReady] = useState(false)

  stateRef.current = state

  // Create the engine once the grid and font are ready.
  useEffect(() => {
    let cancelled = false
    let engine: AsciiAvatarEngine | null = null
    let ro: ResizeObserver | null = null
    let io: IntersectionObserver | null = null

    Promise.all([getAsciiGrid(avatarConfig.cols[size]), fontsReady()])
      .then(([grid]) => {
        const canvas = canvasRef.current
        const wrap = wrapRef.current
        if (cancelled || !canvas || !wrap) return
        engine = new AsciiAvatarEngine(canvas, grid, {
          still: reduced || !live,
          intro: intro && !reduced,
          introMs: size === 'small' ? 650 : undefined,
          debugMouth,
          palette,
        })
        engineRef.current = engine
        engine.layout(wrap.clientWidth, wrap.clientHeight)
        engine.setState(stateRef.current)
        engine.start()
        setReady(true)

        ro = new ResizeObserver(() => engine?.layout(wrap.clientWidth, wrap.clientHeight))
        ro.observe(wrap)
        io = new IntersectionObserver(([e]) => engine?.setVisible(e.isIntersecting))
        io.observe(wrap)
      })
      .catch(() => {
        /* image failed and no fallback: leave the space empty */
      })

    const onVis = () => engine?.setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      ro?.disconnect()
      io?.disconnect()
      engine?.stop()
      engineRef.current = null
    }
  }, [size, reduced, live, intro, palette])

  useEffect(() => {
    engineRef.current?.setState(state)
  }, [state, ready])

  // Cursor / touch / tilt glow.
  useEffect(() => {
    if (!trackPointer || reduced || !ready) return
    const canvas = canvasRef.current
    if (!canvas) return
    let lastPointer = 0

    const onMove = (e: PointerEvent) => {
      lastPointer = performance.now()
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height
      const near = x > -0.35 && x < 1.35 && y > -0.25 && y < 1.25
      engineRef.current?.setPointer(x, y, near)
    }
    const onLeave = () => engineRef.current?.setPointer(0.5, 0.45, false)
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      if (performance.now() - lastPointer < 2000) return
      const x = Math.min(1, Math.max(0, 0.5 + e.gamma / 45))
      const y = Math.min(1, Math.max(0, 0.45 + (e.beta - 45) / 60))
      engineRef.current?.setPointer(x, y, true)
    }
    const coarse = window.matchMedia('(pointer: coarse)').matches

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    if (coarse) window.addEventListener('deviceorientation', onTilt, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [trackPointer, reduced, ready])

  return (
    <div
      ref={wrapRef}
      className={`flex justify-center ${align === 'end' ? 'items-end' : 'items-center'} ${className}`}
      style={{ aspectRatio: avatarConfig.frameAspect }}
    >
      <canvas
        ref={canvasRef}
        // 0×0 until the engine sizes it, so the default 300×150 never shows (no layout shift).
        width={0}
        height={0}
        className="block"
        {...(decorative
          ? { 'aria-hidden': true }
          : { role: 'img', 'aria-label': avatarConfig.alt })}
      />
    </div>
  )
}
