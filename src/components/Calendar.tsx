import { useRef, useState } from 'react'
import { addDays, localDate, prettyDate, weekday } from '../lib/hours'
import { Icon, cx } from './ui'

export type Mark = 'ok' | 'warn' | 'off' | 'makeup'
const MARK_DOT: Record<Mark, string> = {
  ok: 'bg-brand-500',
  makeup: 'bg-sky-500',
  warn: 'bg-amber-500',
  off: 'bg-stone-400 dark:bg-neutral-500',
}
const WK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function monthOf(date: string) { return date.slice(0, 7) }
function shift(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/**
 * A modern month calendar: animated month changes, swipe left/right on touch,
 * a dot under each day that shows what was logged, and a Today shortcut.
 */
export function Calendar({ value, onChange, marks, workdays, month: ctrlMonth, onMonthChange, size = 'md', min }: {
  value: string | null
  onChange: (date: string) => void
  marks?: Map<string, Mark>
  workdays?: number[]
  month?: string
  onMonthChange?: (m: string) => void
  size?: 'md' | 'lg'
  min?: string
}) {
  const today = localDate()
  const [own, setOwn] = useState(monthOf(value ?? today))
  const month = ctrlMonth ?? own
  const [dir, setDir] = useState<1 | -1>(1)
  const go = (n: number) => {
    setDir(n > 0 ? 1 : -1)
    const next = shift(month, n)
    if (onMonthChange) onMonthChange(next); else setOwn(next)
  }
  const jumpToday = () => {
    setDir(today >= `${month}-01` ? 1 : -1)
    if (onMonthChange) onMonthChange(monthOf(today)); else setOwn(monthOf(today))
    onChange(today)
  }

  // swipe
  const startX = useRef<number | null>(null)
  const onPointerDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') startX.current = e.clientX }
  const onPointerUp = (e: React.PointerEvent) => {
    if (startX.current == null) return
    const dx = e.clientX - startX.current
    startX.current = null
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
  }

  const first = `${month}-01`
  const gridStart = addDays(first, -weekday(first))
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const lastRowNeeded = cells.slice(35).some((d) => monthOf(d) === month)
  const shown = lastRowNeeded ? cells : cells.slice(0, 35)
  const label = new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1)
  const big = size === 'lg'

  return (
    <div className="select-none" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      <div className="mb-3 flex items-center gap-1">
        <div key={month} className={cx('flex-1 pl-1', dir > 0 ? 'cal-in-r' : 'cal-in-l')}>
          <span className="text-[17px] font-bold tracking-tight">{label.toLocaleDateString('en-PH', { month: 'long' })}</span>{' '}
          <span className="text-[17px] font-medium text-stone-500 dark:text-neutral-400">{label.getFullYear()}</span>
        </div>
        {month !== monthOf(today) && (
          <button type="button" onClick={jumpToday} className="fade mr-1 rounded-full bg-brand-50 px-3 py-1.5 text-[12px] font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-900/40 dark:text-brand-200">
            Today
          </button>
        )}
        <button type="button" onClick={() => go(-1)} className="grid size-9 place-items-center rounded-full text-stone-600 transition hover:bg-stone-100 active:scale-90 dark:hover:bg-neutral-800 dark:text-neutral-400" aria-label="Previous month"><Icon name="chevl" className="size-[18px]" /></button>
        <button type="button" onClick={() => go(1)} className="grid size-9 place-items-center rounded-full text-stone-600 transition hover:bg-stone-100 active:scale-90 dark:hover:bg-neutral-800 dark:text-neutral-400" aria-label="Next month"><Icon name="chev" className="size-[18px]" /></button>
      </div>

      <div className="grid grid-cols-7 pb-1 text-center text-[11px] font-semibold text-stone-500 dark:text-neutral-400">
        {WK.map((w, i) => <span key={i} className={cx(workdays && !workdays.includes(i) && 'font-normal text-stone-500 dark:text-neutral-400')}>{w}</span>)}
      </div>

      <div key={month} className={cx('grid grid-cols-7 gap-y-1', dir > 0 ? 'cal-in-r' : 'cal-in-l')}>
        {shown.map((d) => {
          const inMonth = monthOf(d) === month
          const selected = d === value
          const isToday = d === today
          const disabled = !!min && d < min
          const mark = marks?.get(d)
          const offDay = workdays && !workdays.includes(weekday(d))
          if (!inMonth) return <span key={d} aria-hidden="true" className={big ? 'h-12' : 'size-10'} />
          return (
            <button
              key={d} type="button" disabled={disabled}
              onClick={() => { if (!inMonth) go(d < first ? -1 : 1); onChange(d) }}
              aria-label={prettyDate(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              aria-pressed={selected}
              className={cx('group relative mx-auto flex flex-col items-center justify-center rounded-2xl transition duration-150 active:scale-90 disabled:opacity-25',
                big ? 'h-12 w-full max-w-12' : 'size-10',
                selected ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                  : isToday ? 'text-brand-700 ring-2 ring-brand-500/60 ring-inset dark:text-brand-200'
                  : 'hover:bg-stone-100 dark:hover:bg-neutral-800',
                !inMonth && !selected && 'opacity-30',
              )}>
              <span className={cx('num text-[15px] leading-none', selected || isToday ? 'font-bold' : 'font-medium', !selected && offDay && !isToday && 'text-stone-500 dark:text-neutral-400')}>
                {Number(d.slice(8))}
              </span>
              <span className={cx('mt-1 size-1.5 rounded-full transition', mark ? (selected ? 'bg-white' : MARK_DOT[mark]) : 'bg-transparent')} />
            </button>
          )
        })}
      </div>

      {marks && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-stone-600 dark:text-neutral-400">
          {([['ok', 'Logged'], ['makeup', 'Make-up'], ['warn', 'Needs fix'], ['off', 'Day off']] as [Mark, string][]).map(([k, l]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className={cx('size-1.5 rounded-full', MARK_DOT[k])} />{l}</span>
          ))}
        </div>
      )}
    </div>
  )
}

/** A date field that opens the calendar inline, under the field, with a smooth expand. */
export function DateField({ value, onChange, marks, workdays, label, min }: {
  value: string; onChange: (d: string) => void; marks?: Map<string, Mark>; workdays?: number[]; label: string; min?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-stone-600 dark:text-neutral-400">{label}</span>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className={cx('flex min-h-12 w-full items-center gap-3 rounded-2xl bg-stone-100 px-4 text-left transition dark:bg-neutral-800',
          open && 'bg-white ring-2 ring-brand-500 dark:bg-neutral-900')}>
        <span className="grid size-8 place-items-center rounded-xl bg-brand-600 text-white"><Icon name="calendar" className="size-4" /></span>
        <span className="flex-1 text-[16px] font-medium">{value ? prettyDate(value, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }) : 'Pick a date'}</span>
        <Icon name="chev" className={cx('size-4 text-stone-500 transition dark:text-neutral-400', open ? '-rotate-90' : 'rotate-90')} />
      </button>
      <div className={cx('grid transition-[grid-template-rows] duration-300 ease-out', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="overflow-hidden">
          <div className="mt-2 rounded-3xl bg-white p-3 ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/10">
            <Calendar value={value} onChange={(d) => { onChange(d); setOpen(false) }} marks={marks} workdays={workdays} min={min} />
          </div>
        </div>
      </div>
    </div>
  )
}
