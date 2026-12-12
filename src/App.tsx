import { lazy, Suspense, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMeta } from './lib/db'
import { Today } from './screens/Today'

// Screens load only when opened, so the first visit downloads less.
// The service worker still saves every piece for offline use.
const Onboarding = lazy(() => import('./screens/Onboarding').then((m) => ({ default: m.Onboarding })))
const Log = lazy(() => import('./screens/Log').then((m) => ({ default: m.Log })))
const DTR = lazy(() => import('./screens/DTR').then((m) => ({ default: m.DTR })))
const Settings = lazy(() => import('./screens/Settings').then((m) => ({ default: m.Settings })))
import { Icon, cx } from './components/ui'
const Tour = lazy(() => import('./components/Tour').then((m) => ({ default: m.Tour })))

type Tab = 'today' | 'log' | 'dtr' | 'settings'
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'log', label: 'Log', icon: 'list' },
  { id: 'dtr', label: 'DTR', icon: 'print' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
]

export default function App() {
  const data = useLiveQuery(async () => {
    const [profile, days, meta] = await Promise.all([db.profile.get('me'), db.days.toArray(), getMeta()])
    return { profile: profile ?? null, days, meta }
  })
  const [tab, setTab] = useState<Tab>('today')

  if (!data) return <div className="min-h-dvh" />
  if (!data.profile) return <Suspense fallback={<div className="min-h-dvh" />}><Onboarding /></Suspense>
  const { profile, days, meta } = data

  return (
    <div className="min-h-dvh">
      <main className={cx('mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] print:p-0', tab === 'dtr' ? 'max-w-3xl' : 'max-w-lg')}>
        <Suspense fallback={<div className="min-h-[60dvh]" />}>
        {tab === 'today' && <Today profile={profile} days={days} meta={meta} goTo={setTab} />}
        {tab === 'log' && <Log profile={profile} days={days} />}
        {tab === 'dtr' && <DTR profile={profile} days={days} />}
        {tab === 'settings' && <Settings profile={profile} meta={meta} dayCount={days.length}
          onReplayTour={() => { db.meta.put({ ...meta, tourDone: false }); setTab('today') }} />}
        </Suspense>
      </main>

      {!meta.tourDone && <Suspense fallback={null}><Tour onTab={setTab} onClose={() => { db.meta.put({ ...meta, tourDone: true }); setTab('today'); window.scrollTo({ top: 0 }) }} /></Suspense>}

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/5 dark:bg-neutral-950/85">
        <div className="mx-auto flex max-w-lg">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => { setTab(t.id); window.scrollTo({ top: 0 }) }} aria-current={tab === t.id ? 'page' : undefined}
              className={cx('flex flex-1 flex-col items-center gap-0.5 pt-2.5 pb-2 text-[11px] font-semibold transition',
                tab === t.id ? 'text-brand-700 dark:text-brand-400' : 'text-stone-500 hover:text-stone-600 dark:text-neutral-400')}>
              <span className={cx('grid h-8 w-14 place-items-center rounded-full transition', tab === t.id && 'bg-brand-100 dark:bg-brand-900/50')}>
                <Icon name={t.icon} className="size-[22px]" />
              </span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
