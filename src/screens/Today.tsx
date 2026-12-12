import { useEffect, useRef, useState } from 'react'
import { db } from '../lib/db'
import {
  dayMinutes, formatShort, emptyDay, formatMinutes, formatTime, localDate, nowMinutes, prettyDate, progress,
  scheduledDayMinutes, weekday,
} from '../lib/hours'
import type { Day, DayStatus, Meta, Profile, Schedule } from '../lib/types'
import { STATUS_LABEL, ZERO_STATUSES } from '../lib/types'
import { DayEditor } from '../components/DayEditor'
import { Card, Icon, Sheet, Toast, cx } from '../components/ui'
import { InstallGuide } from '../components/InstallGuide'
import { promptInstall, useInstall } from '../lib/install'
import { useTheme } from '../lib/theme'

type Slot = 'amIn' | 'amOut' | 'pmIn' | 'pmOut'
const SLOT_LABEL: Record<Slot, string> = { amIn: 'Time in', amOut: 'Time out', pmIn: 'Time in', pmOut: 'Time out' }

function nextSlot(d: Day, now: number, s: Schedule): Slot | null {
  if (d.amIn != null && d.amOut == null) return 'amOut'
  if (d.pmIn != null && d.pmOut == null) return 'pmOut'
  if (d.amIn == null && d.pmIn == null && now < s.amEnd) return 'amIn'
  if (d.pmIn == null) return 'pmIn'
  if (d.pmOut == null) return 'pmOut'
  return null
}

function greeting(now: number) {
  return now < 12 * 60 ? 'Good morning' : now < 18 * 60 ? 'Good afternoon' : 'Good evening'
}

export function Today({ profile, days, meta, goTo }: { profile: Profile; days: Day[]; meta: Meta; goTo: (t: 'settings') => void }) {
  const [clock, setClock] = useState(() => new Date())
  useEffect(() => { const i = setInterval(() => setClock(new Date()), 15_000); return () => clearInterval(i) }, [])
  const today = localDate(clock)
  const now = nowMinutes(clock)

  const [editing, setEditing] = useState<string | null>(null)
  const [theme, setTheme] = useTheme()
  const install = useInstall()
  const [installOpen, setInstallOpen] = useState(false)
  const [installHidden, setInstallHidden] = useState(() => { try { return localStorage.getItem('oras-install-hidden') === '1' } catch { return false } })
  const hideInstall = () => { setInstallHidden(true); try { localStorage.setItem('oras-install-hidden', '1') } catch { /* ignore */ } }
  const [toast, setToast] = useState<{ msg: string; undo?: Day | null } | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const showToast = (msg: string, undo?: Day | null) => {
    setToast({ msg, undo }); clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 5000)
  }

  const day = days.find((d) => d.date === today) ?? emptyDay(today)
  const exists = days.some((d) => d.date === today)
  const zero = ZERO_STATUSES.includes(day.status)
  const p = progress(days, profile, today)
  const result = dayMinutes(day, profile)
  const next = zero ? null : nextSlot(day, now, profile.schedule)
  const openSession = day.amIn != null && day.amOut == null ? day.amIn : day.pmIn != null && day.pmOut == null ? day.pmIn : null
  // Live total: count the open session as if timing out now, using the same rules as the rest of the app.
  const liveMinutes = openSession == null ? result.minutes
    : dayMinutes(day.amIn != null && day.amOut == null ? { ...day, amOut: Math.max(now, day.amIn) } : { ...day, pmOut: Math.max(now, day.pmIn ?? now) }, profile).minutes
  const isWorkday = profile.schedule.workdays.includes(weekday(today))

  const tap = async (slot: Slot) => {
    const before = exists ? { ...day } : null
    await db.days.put({ ...day, [slot]: now })
    showToast(`${slot.startsWith('am') ? 'Morning' : 'Afternoon'} ${SLOT_LABEL[slot].toLowerCase()} · ${formatTime(now)}`, before)
  }
  const undo = async () => {
    if (!toast) return
    if (toast.undo) await db.days.put(toast.undo); else await db.days.delete(today)
    setToast(null)
  }
  const setStatus = async (status: DayStatus) => {
    const before = exists ? { ...day } : null
    const nextStatus = day.status === status ? 'normal' : status
    await db.days.put({ ...day, status: nextStatus })
    showToast(nextStatus === 'normal' ? 'Back to a normal day' : `Today marked ${STATUS_LABEL[nextStatus].toLowerCase()}`, before)
  }

  const daysSinceBackup = meta.lastBackupAt ? Math.floor((Date.now() - new Date(meta.lastBackupAt).getTime()) / 864e5) : null
  const needsBackup = days.length > 0 && (daysSinceBackup == null || daysSinceBackup >= 7)
  const flagged = p.flaggedDays.filter((d) => d !== today || openSession == null)

  // progress ring
  const R = 52, C = 2 * Math.PI * R
  const workdaysLeft = Math.ceil(p.left / Math.max(1, scheduledDayMinutes(profile.schedule)))

  return (
    <div className="space-y-4">
      <header className="rise flex items-start gap-3 px-1 pt-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-stone-600 dark:text-neutral-400">{prettyDate(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="text-[28px] font-bold tracking-tight">{greeting(now)}, {profile.name.split(' ')[0]}</h1>
        </div>
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="mt-1 grid size-11 shrink-0 place-items-center rounded-full bg-white text-stone-600 shadow-sm ring-1 ring-black/5 transition active:scale-90 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-white/10">
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="size-5" />
        </button>
      </header>

      {/* Clock card */}
      <Card className="rise" tour={next ? undefined : 'clock'}>
        <div className="mb-4 flex items-center justify-between">
          {openSession != null ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-[13px] font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
              <span className="pulse-dot size-2 rounded-full bg-brand-500" /> On the clock
            </span>
          ) : zero ? (
            <span className="rounded-full bg-stone-100 px-3 py-1 text-[13px] font-semibold text-stone-600 dark:bg-neutral-800 dark:text-neutral-300">{STATUS_LABEL[day.status]}</span>
          ) : (
            <span className="rounded-full bg-stone-100 px-3 py-1 text-[13px] font-semibold text-stone-600 dark:bg-neutral-800 dark:text-neutral-300">
              {next == null && exists ? 'Done for today' : isWorkday ? 'Off the clock' : 'Make-up day · hours count'}
            </span>
          )}
          <span className="num text-right text-sm text-stone-600 dark:text-neutral-400">Today <b className="text-ink dark:text-white">{formatMinutes(liveMinutes)}</b>
            {result.extraMinutes > 0 && <span className="block text-xs text-brand-700 dark:text-brand-400">+{formatShort(result.extraMinutes)} overtime</span>}</span>
        </div>

        {next && (
          <button data-tour="clock" onClick={() => tap(next)}
            className="group relative mb-4 flex min-h-24 w-full items-center justify-between overflow-hidden rounded-[22px] bg-brand-600 px-6 text-left text-white shadow-lg shadow-brand-600/25 transition active:scale-[0.985] hover:bg-brand-700">
            <span>
              <span className="block text-[13px] font-medium text-white">{next.startsWith('am') ? 'Morning' : 'Afternoon'}</span>
              <span className="block text-2xl font-bold tracking-tight">{SLOT_LABEL[next]}</span>
            </span>
            <span className="num text-3xl font-semibold tracking-tight">{formatTime(now).replace(/ (AM|PM)/, '')}<span className="ml-1 text-base font-medium text-white">{now < 720 ? 'AM' : 'PM'}</span></span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2" data-tour="sessions">
          {(['am', 'pm'] as const).map((k) => (
            <button key={k} onClick={() => setEditing(today)} className="rounded-2xl bg-stone-50 p-3 text-left transition hover:bg-stone-100 dark:bg-neutral-800/60 dark:hover:bg-neutral-800">
              <span className="block text-[12px] font-semibold tracking-wide text-stone-500 uppercase dark:text-neutral-400">{k === 'am' ? 'Morning' : 'Afternoon'}</span>
              <span className="num mt-1 block text-[15px] font-medium">
                {day[`${k}In`] == null && day[`${k}Out`] == null ? <span className="text-stone-500 dark:text-neutral-400">—</span> : (
                  <>{formatTime(day[`${k}In`]) || '?'} <span className="text-stone-500 dark:text-neutral-400">→</span> {formatTime(day[`${k}Out`]) || <span className="text-stone-500 dark:text-neutral-400">…</span>}</>
                )}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5" data-tour="status">
          {(['half-day', 'absent', 'holiday', 'suspended'] as DayStatus[]).map((s) => (
            <button key={s} onClick={() => setStatus(s)}
              className={cx('rounded-full px-3 py-1.5 text-[13px] font-medium whitespace-nowrap ring-1 transition',
                day.status === s ? 'bg-ink text-white ring-ink dark:bg-white dark:text-neutral-900 dark:ring-white' : 'text-stone-600 ring-stone-200 hover:bg-stone-50 dark:text-neutral-400 dark:ring-neutral-700 dark:hover:bg-neutral-800')}>
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </Card>

      {/* Progress */}
      <Card className="rise" tour="progress">
        <div className="flex items-center gap-5">
          <div className="relative size-32 shrink-0">
            <svg viewBox="0 0 120 120" className="size-full -rotate-90">
              <circle cx="60" cy="60" r={R} fill="none" strokeWidth="12" className="stroke-stone-100 dark:stroke-neutral-800" />
              <circle cx="60" cy="60" r={R} fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-brand-500 transition-[stroke-dashoffset] duration-700"
                strokeDasharray={C} strokeDashoffset={C * (1 - p.percent / 100)} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div><div className="num text-[26px] leading-none font-bold">{Math.floor(p.percent)}<span className="text-base">%</span></div><div className="mt-1 text-[11px] text-stone-600 dark:text-neutral-400">complete</div></div>
            </div>
          </div>
          <dl className="grid flex-1 gap-3">
            <div><dt className="text-[12px] font-medium text-stone-600 dark:text-neutral-400">Hours done</dt><dd className="num text-lg font-semibold">{formatMinutes(p.done)}</dd></div>
            <div><dt className="text-[12px] font-medium text-stone-600 dark:text-neutral-400">Hours left</dt><dd className="num text-lg font-semibold">{formatMinutes(p.left)}</dd></div>
          </dl>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-stone-50 px-4 py-3 text-sm dark:bg-neutral-800/60">
          {p.left === 0 ? (
            <span className="font-semibold text-brand-700 dark:text-brand-200">🎉 You've completed your {Math.round(profile.requiredMinutes / 60)} hours!</span>
          ) : (
            <>
              <span className="text-stone-600 dark:text-neutral-400">Estimated finish</span>
              <span className="text-right"><b className="font-semibold">{p.finishDate ? prettyDate(p.finishDate) : '—'}</b>
                <span className="block text-xs text-stone-600 dark:text-neutral-400">about {workdaysLeft} work {workdaysLeft === 1 ? 'day' : 'days'} to go</span></span>
            </>
          )}
        </div>
      </Card>

      {!install.standalone && !installHidden && (
        <div className="rise relative overflow-hidden rounded-3xl bg-brand-600 p-4 pr-12 text-white shadow-lg shadow-brand-600/20">
          <button onClick={hideInstall} className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-white hover:bg-white/10 hover:text-white" aria-label="Hide install tip">
            <Icon name="x" className="size-4" />
          </button>
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/15"><Icon name="download" /></span>
            <div>
              <p className="font-semibold">Install Oras on your phone</p>
              <p className="text-sm text-white">{install.platform === 'ios' && install.iosBrowser === 'inapp' ? 'Open it in Safari first, then add it to your home screen.' : 'Opens like an app and works offline.'}</p>
            </div>
          </div>
          <button onClick={() => (install.canPrompt ? promptInstall() : setInstallOpen(true))} className="mt-3 w-full rounded-2xl bg-white py-2.5 text-[15px] font-semibold text-brand-700 transition active:scale-[0.98]">
            {install.canPrompt ? 'Install now' : 'Show me how'}
          </button>
        </div>
      )}
      <Sheet open={installOpen} onClose={() => setInstallOpen(false)} title="Install Oras">
        <InstallGuide />
      </Sheet>

      {/* Attention */}
      {flagged.length > 0 && (
        <Card className="rise border-l-4 border-amber-400 py-4!">
          <div className="flex items-start gap-3">
            <Icon name="alert" className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="flex-1">
              <p className="font-semibold">{flagged.length === 1 ? 'A day needs a fix' : `${flagged.length} days need a fix`}</p>
              <p className="text-sm text-stone-600 dark:text-neutral-400">Missing time in or out. These aren't counted until fixed.</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {flagged.slice(0, 4).map((d) => (
                  <button key={d} onClick={() => setEditing(d)} className="rounded-full bg-amber-50 px-3 py-1 text-[13px] font-semibold text-amber-900 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200">
                    {prettyDate(d, { month: 'short', day: 'numeric' })}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}
      {needsBackup && (
        <button onClick={() => goTo('settings')} className="rise flex w-full items-center gap-3 rounded-3xl bg-sky-50 p-4 text-left ring-1 ring-sky-100 dark:bg-sky-950/30 dark:ring-sky-900/40">
          <Icon name="cloud" className="size-5 shrink-0 text-sky-600" />
          <span className="flex-1 text-sm"><b className="block font-semibold text-sky-950 dark:text-sky-100">Back up your hours</b>
            <span className="text-sky-800/80 dark:text-sky-200/70">{daysSinceBackup == null ? 'You haven’t made a backup yet.' : `Last backup was ${daysSinceBackup} days ago.`} A lost phone shouldn't mean lost hours.</span></span>
          <Icon name="chev" className="size-4 text-sky-600" />
        </button>
      )}

      <DayEditor date={editing} profile={profile} onClose={() => setEditing(null)} />
      <Toast message={toast?.msg ?? null} action="Undo" onAction={undo} />
    </div>
  )
}
