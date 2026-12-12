import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMeta } from './lib/db'
import { Onboarding } from './screens/Onboarding'
import { Today } from './screens/Today'
import { Log } from './screens/Log'
import { DTR } from './screens/DTR'
import { Settings } from './screens/Settings'
import { Icon, cx } from './components/ui'
import { Tour } from './components/Tour'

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
  if (!data.profile) return <Onboarding />
  const { profile, days, meta } = data

  return (
    <div className="min-h-dvh">
      <main className={cx('mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] print:p-0', tab === 'dtr' ? 'max-w-3xl' : 'max-w-lg')}>
        {tab === 'today' && <Today profile={profile} days={days} meta={meta} goTo={setTab} />}
        {tab === 'log' && <Log profile={profile} days={days} />}
        {tab === 'dtr' && <DTR profile={profile} days={days} />}
        {tab === 'settings' && <Settings profile={profile} meta={meta} dayCount={days.length}
          onReplayTour={() => { db.meta.put({ ...meta, tourDone: false }); setTab('today') }} />}
      </main>

      {!meta.tourDone && <Tour onTab={setTab} onClose={() => { db.meta.put({ ...meta, tourDone: true }); setTab('today'); window.scrollTo({ top: 0 }) }} />}

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/5 dark:bg-neutral-950/85">
        <div className="mx-auto flex max-w-lg">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => { setTab(t.id); window.scrollTo({ top: 0 }) }} aria-current={tab === t.id ? 'page' : undefined}
              className={cx('flex flex-1 flex-col items-center gap-0.5 pt-2.5 pb-2 text-[11px] font-semibold transition',
                tab === t.id ? 'text-brand-700 dark:text-brand-400' : 'text-stone-400 hover:text-stone-600 dark:text-neutral-500')}>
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
