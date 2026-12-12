import { useState } from 'react'
import { dayMinutes, daysInMonth, formatMinutes, localDate, weekday } from '../lib/hours'
import type { Minutes } from '../lib/types'
import type { Day, Profile } from '../lib/types'
import { STATUS_LABEL, ZERO_STATUSES } from '../lib/types'
import { DayEditor } from '../components/DayEditor'
import { MonthPicker } from '../components/MonthPicker'
import { Button, Card, Icon, Segmented, cx } from '../components/ui'
import { Calendar } from '../components/Calendar'
import { buildMarks } from '../lib/marks'

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const t = (m: Minutes | null) => (m == null ? '—' : `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`)
const span = (a: Minutes | null, b: Minutes | null) => (a == null && b == null ? null : `${t(a)}–${t(b)}`)

export function Log({ profile, days }: { profile: Profile; days: Day[] }) {
  const today = localDate()
  const [month, setMonth] = useState(today.slice(0, 7))
  const [editing, setEditing] = useState<{ date: string; add?: boolean } | null>(null)
  const [view, setView] = useState<'list' | 'calendar'>(() => { try { return (localStorage.getItem('log-view') as 'list') || 'list' } catch { return 'list' } })
  const changeView = (v: 'list' | 'calendar') => { setView(v); try { localStorage.setItem('log-view', v) } catch { /* ignore */ } }

  const byDate = new Map(days.map((d) => [d.date, d]))
  const [y, m] = month.split('-').map(Number)
  const rows: string[] = []
  for (let i = daysInMonth(y, m); i >= 1; i--) {
    const date = `${month}-${String(i).padStart(2, '0')}`
    const has = byDate.has(date)
    const expected = date >= profile.startDate && date <= today && profile.schedule.workdays.includes(weekday(date))
    if (has || expected) rows.push(date)
  }
  const monthTotal = rows.reduce((s, d) => s + (byDate.has(d) && d >= profile.startDate ? dayMinutes(byDate.get(d)!, profile).minutes : 0), 0)

  return (
    <div className="space-y-4">
      <div data-tour="log" className="space-y-4">
      <header className="flex items-end justify-between px-1 pt-2">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">Log</h1>
          <p className="num text-sm text-stone-600 dark:text-neutral-400">{formatMinutes(monthTotal)} this month</p>
        </div>
        <Button variant="primary" className="min-h-10 rounded-full pr-4 pl-3" onClick={() => setEditing({ date: today, add: true })}>
          <Icon name="plus" className="size-4" /> Add day
        </Button>
      </header>
      <Segmented<'list' | 'calendar'> value={view} onChange={changeView}
        options={[{ value: 'list', label: 'List' }, { value: 'calendar', label: 'Calendar' }]} />
      </div>

      {view === 'calendar' ? (
        <Card className="rise px-3! sm:px-5!">
          <Calendar size="lg" value={null} month={month} onMonthChange={setMonth} onChange={(d) => setEditing({ date: d })}
            marks={buildMarks(days, profile)} workdays={profile.schedule.workdays} />
          <p className="mt-3 text-center text-xs text-stone-500 dark:text-neutral-400">Tap a day to view or edit it. Swipe to change months.</p>
        </Card>
      ) : <MonthPicker month={month} onChange={setMonth} />}

      {view === 'calendar' ? null : rows.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-stone-200 p-10 text-center text-stone-600 dark:border-neutral-800 dark:text-neutral-400">
          Nothing logged this month.
        </div>
      ) : (
        <ul className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/5">
          {rows.map((date) => {
            const d = byDate.get(date)
            const r = d ? dayMinutes(d, profile) : null
            const zero = d && ZERO_STATUSES.includes(d.status)
            const dt = Number(date.slice(8))
            const inProgress = date === today && !!r && r.flags.length > 0 && r.flags.every((f) => f.endsWith('missing-out'))
            return (
              <li key={date} className="border-b border-stone-100 last:border-0 dark:border-neutral-800">
                <button onClick={() => setEditing({ date })} className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                  <span className={cx('grid size-12 shrink-0 place-items-center rounded-2xl text-center leading-none',
                    date === today ? 'bg-brand-600 text-white' : 'bg-stone-100 dark:bg-neutral-800')}>
                    <span><span className="num block text-lg font-bold">{dt}</span><span className="block text-[10px] font-semibold uppercase">{WD[weekday(date)]}</span></span>
                  </span>
                  <span className="min-w-0 flex-1">
                    {!d ? (
                      <span className="text-[15px] text-stone-500 dark:text-neutral-400">No entry · tap to add</span>
                    ) : zero ? (
                      <span className="text-[15px] font-medium">{STATUS_LABEL[d.status]}</span>
                    ) : (
                      <span className="num block truncate text-[15px] font-medium">
                        {[span(d.amIn, d.amOut), span(d.pmIn, d.pmOut)].filter(Boolean).join('  ·  ') || <span className="font-normal text-stone-500 dark:text-neutral-400">No times yet</span>}
                      </span>
                    )}
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px]">
                      {d?.status === 'half-day' && <Badge>Half-day</Badge>}
                      {d && !zero && profile.schedule.workdays.length > 0 && !profile.schedule.workdays.includes(weekday(date)) && <Badge live>Make-up day</Badge>}
                      {d?.edited && <Badge><Icon name="pencil" className="size-3" />Edited</Badge>}
                      {inProgress && <Badge live><span className="pulse-dot size-1.5 rounded-full bg-brand-500" />In progress</Badge>}
                      {r && r.flags.length > 0 && !inProgress && <Badge warn><Icon name="alert" className="size-3" />Needs fix</Badge>}
                      {d?.note && <span className="truncate text-stone-600 dark:text-neutral-400">{d.note}</span>}
                    </span>
                  </span>
                  <span className={cx('num shrink-0 text-[15px] font-semibold', (!r || r.minutes === 0) && 'font-medium text-stone-500 dark:text-neutral-400')}>
                    {r ? formatMinutes(r.minutes).replace(' m', 'm').replace(' h', 'h') : ''}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <DayEditor date={editing?.date ?? null} allowDate={editing?.add} profile={profile} onClose={() => setEditing(null)} />
    </div>
  )
}

function Badge({ children, warn, live }: { children: React.ReactNode; warn?: boolean; live?: boolean }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium',
    warn ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200' : live ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200' : 'bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-300')}>{children}</span>
}
