import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Button, Icon, Logo, cx } from './ui'
import { InstallGuide } from './InstallGuide'
import { Confetti, PartyPopper } from './Confetti'
import { isStandalone } from '../lib/install'

export type TourTab = 'today' | 'log' | 'dtr' | 'settings'
interface Step {
  tab: TourTab
  /** data-tour value of the element to spotlight; none = centered card */
  target?: string
  title: string
  body: string
  /** show the install guide inside the card */
  install?: boolean
}

export const TOUR_STEPS: Step[] = [
  { tab: 'today', title: 'Welcome to Oras', body: 'Here’s a 30-second tour of how to log your OJT hours. You can skip it anytime.' },
  { tab: 'today', target: 'clock', title: 'One tap to time in and out', body: 'This button always shows your next step: morning in, morning out, afternoon in, afternoon out. It saves the exact time for you. Tapped by mistake? Hit Undo.' },
  { tab: 'today', target: 'sessions', title: 'Today at a glance', body: 'Your times for today show here. Tap a box to fix a time you forgot.' },
  { tab: 'today', target: 'status', title: 'Special days', body: 'Mark a half-day, absence, holiday or work suspension. Absent, holiday and suspended days count as 0 hours.' },
  { tab: 'today', target: 'progress', title: 'Know where you stand', body: 'Hours done, hours left, and your estimated finish date. Hours from weekend make-up days count too.' },
  { tab: 'log', target: 'log', title: 'Forgot to tap? Fix it here', body: 'See your days as a list or a calendar. Tap any day to edit it, or use Add day for days you wrote on paper. Times you type in are marked Edited.' },
  { tab: 'dtr', target: 'dtr', title: 'Print your DTR', body: 'Pick the month and paper size, then tap Print. Your Civil Service Form No. 48 is filled in and ready to sign.' },
  { tab: 'settings', target: 'backup', title: 'Back up every week', body: 'Your hours are saved only on this phone. Save a backup to Google Drive or Messenger so a lost phone never means lost hours.' },
  { tab: 'today', install: true, title: 'Install Oras on your phone', body: 'Add it to your home screen so it opens like a normal app, even without internet or load.' },
  { tab: 'today', title: 'You’re all set!', body: 'Tap Time in when you arrive. You can replay this tour anytime in Settings.' },
]

interface Rect { top: number; left: number; width: number; height: number }

export function Tour({ onTab, onClose }: { onTab: (t: TourTab) => void; onClose: () => void }) {
  // Already installed? Skip the install step.
  const [steps] = useState(() => TOUR_STEPS.filter((s) => !(s.install && isStandalone())))
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const step = steps[i]
  const last = i === steps.length - 1
  const [fire, setFire] = useState(0)
  useEffect(() => { if (last) setFire((f) => f + 1) }, [last])
  const centered = !step.target || !rect

  const measure = useCallback(() => {
    if (!step.target) { setRect(null); return }
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)
    if (!el) { setRect(null); return }
    const r = el.getBoundingClientRect()
    const pad = 8
    setRect({ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 })
  }, [step.target])

  // Switch tab, scroll the target into view, then measure once it settles.
  useLayoutEffect(() => {
    onTab(step.tab)
    let t2: number | undefined
    const t1 = window.setTimeout(() => {
      const el = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null
      if (el) {
        const r = el.getBoundingClientRect()
        const below = window.innerHeight - r.bottom
        // keep room for the card: put the target in the upper part of the screen
        if (r.top < 70 || below < 260) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 90), behavior: 'smooth' })
      } else window.scrollTo({ top: 0 })
      t2 = window.setTimeout(measure, 380)
      measure()
    }, 60)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, { passive: true })
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure) }
  }, [measure])

  const next = () => (last ? onClose() : setI(i + 1))
  const back = () => i > 0 && setI(i - 1)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' || e.key === 'Enter') next()
      if (e.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  // Card placement: below the spotlight if there's room, else above.
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  let cardStyle: React.CSSProperties = {}
  if (!centered && rect) {
    const spaceBelow = vh - (rect.top + rect.height)
    cardStyle = spaceBelow > 250
      ? { top: rect.top + rect.height + 14 }
      : { bottom: Math.max(16, vh - rect.top + 14) }
  }

  return (
    <div className="no-print fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={step.title}>
      <Confetti fire={fire} />
      {/* dim + spotlight hole */}
      {centered ? (
        <div className="fade absolute inset-0 bg-neutral-950/65 backdrop-blur-[3px]" />
      ) : (
        <>
          <div className="absolute inset-0" />
          <div
            className="pointer-events-none absolute rounded-[28px] ring-2 ring-white/80 transition-all duration-300 ease-out"
            style={{ ...rect!, boxShadow: '0 0 0 9999px rgba(10,10,10,0.65)' }}
          />
        </>
      )}

      <div
        key={i}
        className={cx('pop absolute inset-x-4 mx-auto max-h-[88dvh] max-w-sm overflow-y-auto rounded-[26px] bg-white p-5 shadow-2xl dark:bg-neutral-900',
          centered && 'top-1/2 -translate-y-1/2')}
        style={centered ? undefined : cardStyle}
      >
        {i === 0 ? <Logo small className="mb-4" /> : last ? (
          <button type="button" onClick={() => setFire((f) => f + 1)} aria-label="Celebrate again"
            className="mb-3 grid size-16 place-items-center rounded-3xl bg-amber-50 transition active:scale-90 dark:bg-amber-400/10">
            <PartyPopper className="size-11" />
          </button>
        ) : (
          <p className="mb-1.5 text-[12px] font-semibold text-brand-700 dark:text-brand-400">Step {i} of {steps.length - 2}</p>
        )}
        <h2 className="text-[19px] leading-snug font-bold tracking-tight">{step.title}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-stone-600 dark:text-neutral-300">{step.body}</p>
        {step.install && <div className="mt-4"><InstallGuide compact /></div>}

        <div className="mt-5 flex items-center gap-2">
          {!last && (
            <button onClick={onClose} className="mr-auto rounded-xl px-1 py-2 text-[14px] font-semibold whitespace-nowrap text-stone-600 hover:text-ink dark:text-neutral-400 dark:hover:text-white">
              Skip
            </button>
          )}
          {last && <span className="mr-auto" />}
          <div className="mr-1 hidden gap-1 min-[400px]:flex" aria-hidden="true">
            {steps.map((_, j) => <span key={j} className={cx('h-1.5 rounded-full transition-all', j === i ? 'w-4 bg-brand-600' : 'w-1.5 bg-stone-200 dark:bg-neutral-700')} />)}
          </div>
          {i > 0 && !last && (
            <button onClick={back} className="grid size-11 place-items-center rounded-2xl bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-neutral-800 dark:text-neutral-300" aria-label="Back">
              <Icon name="chevl" className="size-5" />
            </button>
          )}
          <Button variant="primary" onClick={next} className="px-5">
            {i === 0 ? 'Show me' : last ? 'Start using Oras' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  )
}
