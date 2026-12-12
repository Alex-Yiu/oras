import type { Profile } from '../lib/types'
import { countRules, formatTime, fromHHMM, localDate, scheduledDayMinutes, toHHMM, formatMinutes } from '../lib/hours'
import { Field, Input, Toggle, cx } from './ui'
import { DateField } from './Calendar'

export const DEFAULT_PROFILE: Profile = {
  id: 'me', name: '', school: '', course: '', hostOffice: '', supervisor: '', supervisorTitle: '',
  requiredMinutes: 486 * 60, startDate: localDate(),
  schedule: { amStart: 8 * 60, amEnd: 12 * 60, pmStart: 13 * 60, pmEnd: 17 * 60, workdays: [1, 2, 3, 4, 5] },
  countEarly: false,
  countOvertime: true,
}

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const WEEK_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function AboutFields({ p, set }: { p: Profile; set: (p: Profile) => void }) {
  const f = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) => set({ ...p, [k]: e.target.value })
  return (
    <div className="space-y-4">
      <Field label="Your full name"><Input value={p.name} onChange={f('name')} placeholder="e.g. Juan Dela Cruz" autoComplete="name" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="School"><Input value={p.school} onChange={f('school')} placeholder="Your school" /></Field>
        <Field label="Course/Program"><Input value={p.course} onChange={f('course')} placeholder="Your course or program" /></Field>
      </div>
      <Field label="Host office / company"><Input value={p.hostOffice} onChange={f('hostOffice')} placeholder="Company or office you train at" /></Field>
      <Field label="Supervisor"><Input value={p.supervisor} onChange={f('supervisor')} placeholder="Who signs your DTR" /></Field>
      <Field label="Supervisor's position"><Input value={p.supervisorTitle ?? ''} onChange={f('supervisorTitle')} placeholder="e.g. HR Manager" /></Field>
    </div>
  )
}

export function HoursFields({ p, set }: { p: Profile; set: (p: Profile) => void }) {
  const s = p.schedule
  const time = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = fromHHMM(e.target.value)
    if (v != null) set({ ...p, schedule: { ...s, [k]: v } })
  }
  const toggleDay = (d: number) => {
    const workdays = s.workdays.includes(d) ? s.workdays.filter((x) => x !== d) : [...s.workdays, d].sort()
    set({ ...p, schedule: { ...s, workdays } })
  }
  return (
    <div className="space-y-5">
      <Field label="Required hours">
        <div className="flex gap-2">
          <Input type="number" inputMode="numeric" min={1} value={Math.round(p.requiredMinutes / 60) || ''} className="w-auto! min-w-0 flex-1"
            onChange={(e) => set({ ...p, requiredMinutes: Math.max(0, Number(e.target.value)) * 60 })} />
          {[300, 486, 600].map((h) => (
            <button key={h} type="button" onClick={() => set({ ...p, requiredMinutes: h * 60 })}
              className={cx('shrink-0 rounded-2xl px-3 text-sm font-semibold transition', p.requiredMinutes === h * 60 ? 'bg-brand-600 text-white' : 'bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-300')}>{h}</button>
          ))}
        </div>
      </Field>
      <DateField label="Start date" value={p.startDate} onChange={(d) => set({ ...p, startDate: d })} workdays={s.workdays} />

      <div>
        <span className="mb-1.5 block text-[13px] font-medium text-stone-600 dark:text-neutral-400">Usual schedule</span>
        <div className="space-y-2 rounded-2xl bg-stone-100 p-3 dark:bg-neutral-800">
          {(['am', 'pm'] as const).map((k) => (
            <div key={k}>
              <span className="mb-1 block text-[12px] font-semibold text-stone-600 dark:text-neutral-400">{k === 'am' ? 'Morning' : 'Afternoon'}</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Start', 'End'] as const).map((se) => (
                  <div key={se} className="relative min-w-0 overflow-hidden rounded-2xl">
                    <span className="pointer-events-none absolute top-1.5 left-4 text-[11px] font-medium text-stone-600 dark:text-neutral-400">{se === 'Start' ? 'From' : 'To'}</span>
                    <Input type="time" className="bg-white! pt-4 dark:bg-neutral-900!" value={toHHMM(s[`${k}${se}`])} onChange={time(`${k}${se}`)} aria-label={`${k === 'am' ? 'Morning' : 'Afternoon'} ${se === 'Start' ? 'from' : 'to'}`} />
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p className="pt-1 text-xs text-stone-600 dark:text-neutral-400">A full day is worth <b className="num">{formatMinutes(scheduledDayMinutes(s))}</b>. Lunch is never counted.</p>
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-[13px] font-medium text-stone-600 dark:text-neutral-400">Work days</span>
        <div className="flex gap-1.5">
          {WEEK.map((d, i) => (
            <button key={i} type="button" onClick={() => toggleDay(i)} aria-pressed={s.workdays.includes(i)} aria-label={WEEK_FULL[i]}
              className={cx('size-11 flex-1 rounded-2xl text-sm font-semibold transition',
                s.workdays.includes(i) ? 'bg-brand-600 text-white' : 'bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-300')}>
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <Toggle checked={countRules(p).overtime} onChange={(v) => set({ ...p, countOvertime: v, countEarly: countRules(p).early })}
          label="Count overtime"
          hint={`Staying past ${formatTime(s.pmEnd)} adds to your hours, e.g. to make up a short day.`} />
        <Toggle checked={countRules(p).early} onChange={(v) => set({ ...p, countEarly: v, countOvertime: countRules(p).overtime })}
          label="Count early arrival"
          hint={`Off: time only counts from ${formatTime(s.amStart)}, even if you arrive earlier.`} />
      </div>
    </div>
  )
}
