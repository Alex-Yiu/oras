import { useEffect, useRef } from 'react'

const COLORS = ['#0f8a73', '#34c3a2', '#f5b301', '#ff7a59', '#3b82f6', '#ec4899', '#a3e635']

interface Piece {
  x: number; y: number; vx: number; vy: number
  rot: number; vr: number; w: number; h: number
  color: string; shape: 0 | 1 | 2; life: number
}

/**
 * A party-popper burst: two cannons fire confetti up from the bottom corners,
 * then it drifts down and fades. Canvas-based, ~2.8 s, no library.
 * Skipped entirely when the phone asks for reduced motion.
 */
export function Confetti({ fire }: { fire: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!fire) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = window.innerWidth, H = window.innerHeight
    canvas.width = W * dpr; canvas.height = H * dpr
    ctx.scale(dpr, dpr)

    const pieces: Piece[] = []
    const burst = (fromLeft: boolean) => {
      const x0 = fromLeft ? -10 : W + 10
      for (let i = 0; i < 90; i++) {
        const angle = (fromLeft ? -60 : -120) + (Math.random() - 0.5) * 40 // degrees, pointing up and inward
        const speed = 11 + Math.random() * 10
        const a = (angle * Math.PI) / 180
        pieces.push({
          x: x0, y: H * 0.78 + (Math.random() - 0.5) * 40,
          vx: Math.cos(a) * speed * (W / 420), vy: Math.sin(a) * speed,
          rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
          w: 6 + Math.random() * 6, h: 4 + Math.random() * 6,
          color: COLORS[(Math.random() * COLORS.length) | 0],
          shape: Math.floor(Math.random() * 3) as 0 | 1 | 2, life: 1,
        })
      }
    }
    burst(true); burst(false)
    // a second, smaller pop a beat later
    const t2 = window.setTimeout(() => { burst(true); burst(false) }, 260)

    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      ctx.clearRect(0, 0, W, H)
      for (const p of pieces) {
        p.vy += 0.32            // gravity
        p.vx *= 0.985; p.vy *= 0.985 // air
        p.x += p.vx + Math.sin(t * 6 + p.rot) * 0.6
        p.y += p.vy
        p.rot += p.vr
        if (t > 1.9) p.life = Math.max(0, p.life - 0.02)
        ctx.save()
        ctx.globalAlpha = p.life
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        const flip = Math.abs(Math.cos(t * 10 + p.rot)) // paper flutter
        if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.6, 0, Math.PI * 2); ctx.fill() }
        else if (p.shape === 2) { ctx.fillRect(-p.w, -1.2, p.w * 2, 2.4 * flip + 0.6) } // streamer strip
        else ctx.fillRect(-p.w / 2, (-p.h / 2) * flip, p.w, p.h * flip + 0.5)
        ctx.restore()
      }
      if (t < 3.2) raf = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, W, H)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); clearTimeout(t2); ctx.clearRect(0, 0, W, H) }
  }, [fire])

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[70] h-full w-full" aria-hidden="true" />
}

/** A small party popper drawing that pops when it appears. */
export function PartyPopper({ className = 'size-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`popper ${className}`} aria-hidden="true">
      {/* cone */}
      <path d="M8 58 L22 22 L42 42 Z" fill="#f5b301" />
      <path d="M8 58 L15 40 L26 51 Z" fill="#ff7a59" />
      <path d="M22 22 L42 42" stroke="#c98a00" strokeWidth="3" strokeLinecap="round" />
      {/* bursts */}
      <g className="popper-burst" strokeLinecap="round" strokeWidth="3.2" fill="none">
        <path d="M34 14 q4 -6 10 -4" stroke="#ec4899" />
        <path d="M44 26 q6 -2 8 -8" stroke="#3b82f6" />
        <path d="M50 36 q6 2 10 -2" stroke="#0f8a73" />
        <circle cx="30" cy="6" r="2.6" fill="#0f8a73" stroke="none" />
        <circle cx="56" cy="12" r="2.6" fill="#f5b301" stroke="none" />
        <circle cx="58" cy="46" r="2.6" fill="#ec4899" stroke="none" />
        <rect x="46" y="4" width="5" height="5" rx="1" fill="#34c3a2" stroke="none" transform="rotate(20 48 6)" />
        <rect x="38" y="30" width="5" height="5" rx="1" fill="#ff7a59" stroke="none" transform="rotate(-15 40 32)" />
      </g>
    </svg>
  )
}
