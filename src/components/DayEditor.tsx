import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { DateField } from './Calendar'
import { buildMarks } from '../lib/marks'
import { db } from '../lib/db'
import { dayMinutes, formatShort, emptyDay, FLAG_TEXT, formatMinutes, fromHHMM, prettyDate, toHHMM } from '../lib/hours'
import type { Day, DayStatus, Profile } from '../lib/types'
import { STATUS_LABEL, ZERO_STATUSES } from '../lib/types'
import { Button, Field, Icon, Input, Segmented, Sheet } from './ui'

const timeKeys = ['amIn', 'amOut', 'pmIn', 'pmOut'] as const

/** Edit or add any day. Changing a time by hand marks the day "edited" so records stay honest. */
export function DayEditor({ date, profile, onClose, allowDate = false }: {
  date: string | null; profile: Profile; onClose: () => void; allowDate?: boolean
}) {
  const [draft, setDraft] = useState<Day | null>(null)
  const [original, setOriginal] = useState<Day | null>(null)
  const allDays = useLiveQuery(() => db.days.toArray(), [])

  useEffect(() => {
    setDraft(null)
    if (!date) return
    db.days.get(date).then((d) => {
      const day = d ?? emptyDay(date)
      setDraft(day); setOriginal(d ?? null)
    })
  }, [date])

  if (!date || !draft) return null
  const zero = ZERO_STATUSES.includes(draft.status)
  const result = dayMinutes(draft, profile)
  const s = profile.schedule
  const timesChanged = timeKeys.some((k) => (original?.[k] ?? null) !== draft[k])

  const changeDate = async (newDate: string) => {
    if (!newDate) return
    const d = await db.days.get(newDate)
    setDraft(d ?? { ...emptyDay(newDate), status: draft.status })
    setOriginal(d ?? null)
  }

  const save = async () => {
    await db.days.put({ ...draft, edited: draft.edited || timesChanged })
    onClose()
  }
  const remove = async () => {
    await db.days.delete(draft.date)
    onClose()
  }
  const fill = () => setDraft({
    ...draft,
    amIn: s.amStart, amOut: s.amEnd,
    pmIn: draft.status === 'half-day' ? null : s.pmStart,
    pmOut: draft.status === 'half-day' ? null : s.pmEnd,
  })

  return (
    <Sheet open onClose={onClose} title={original ? 'Edit day' : 'Add a day'}>
      <div className="space-y-5">
        {allowDate
          ? <DateField label="Date" value={draft.date} onChange={changeDate} workdays={profile.schedule.workdays} marks={allDays ? buildMarks(allDays, profile) : undefined} />
          : <p className="-mt-2 text-sm text-stone-600 dark:text-neutral-400">{prettyDate(draft.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>}

        <Segmented<DayStatus> value={draft.status} onChange={(status) => setDraft({ ...draft, status })}
          options={(['normal', 'half-day', 'absent', 'holiday', 'suspended'] as DayStatus[]).map((v) => ({ value: v, label: STATUS_LABEL[v] }))} />

        {zero ? (
          <p className="rounded-2xl bg-stone-100 p-4 text-sm text-stone-600 dark:bg-neutral-800 dark:text-neutral-300">
            {STATUS_LABEL[draft.status]} days count as 0 hours and are skipped when estimating your finish date.
          </p>
        ) : (
          <div className="space-y-3">
            {(['am', 'pm'] as const).map((k) => (
              <div key={k}>
                <div className="mb-1.5 text-[13px] font-medium text-stone-600 dark:text-neutral-400">{k === 'am' ? 'Morning' : 'Afternoon'}</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['In', 'Out'] as const).map((io) => {
                    const key = `${k}${io}` as (typeof timeKeys)[number]
                    return (
                      <div key={io} className="relative min-w-0 overflow-hidden rounded-2xl">
                        <span className="pointer-events-none absolute top-1.5 left-4 text-[11px] font-medium text-stone-600 dark:text-neutral-400">Time {io.toLowerCase()}</span>
                        <Input type="time" className="pt-4" value={toHHMM(draft[key])} aria-label={`${k === 'am' ? 'Morning' : 'Afternoon'} time ${io.toLowerCase()}`}
                          onChange={(e) => setDraft({ ...draft, [key]: fromHHMM(e.target.value) })} />
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
            <button type="button" onClick={fill} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-400">
              <Icon name="wand" className="size-4" /> Fill with my usual schedule
            </button>
          </div>
        )}

        <Field label="What did you work on? (optional)" hint="Handy later for your weekly accomplishment report.">
          <textarea value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} rows={2}
            className="block w-full resize-none rounded-2xl bg-stone-100 px-4 py-3 text-[16px] outline-none focus:bg-white focus:ring-2 focus:ring-brand-500 dark:bg-neutral-800 dark:focus:bg-neutral-900"
            placeholder="e.g. Encoded records, helped at the front desk" />
        </Field>

        {result.flags.length > 0 && (
          <div className="space-y-1 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {result.flags.map((f) => <div key={f} className="flex gap-2"><Icon name="alert" className="mt-0.5 size-4 shrink-0" />{FLAG_TEXT[f]}</div>)}
          </div>
        )}

        <div className="flex items-center justify-between rounded-2xl bg-brand-50 px-4 py-3 dark:bg-brand-900/30">
          <span className="text-sm text-brand-900 dark:text-brand-200">Counts as</span>
          <span className="text-right">
            <span className="num block text-lg font-semibold text-brand-700 dark:text-brand-200">{formatMinutes(result.minutes)}</span>
            {result.extraMinutes > 0 && <span className="num block text-xs text-brand-700/80 dark:text-brand-200/80">includes {formatShort(result.extraMinutes)} overtime</span>}
          </span>
        </div>
        {timesChanged && <p className="-mt-2 text-xs text-stone-600 dark:text-neutral-400">Changed times are marked as edited on screen and on your DTR.</p>}

        <div className="flex gap-2">
          {original && <Button variant="danger" onClick={remove} aria-label="Delete day"><Icon name="trash" className="size-4" /></Button>}
          <Button variant="primary" className="flex-1" onClick={save}>Save</Button>
        </div>
      </div>
    </Sheet>
  )
}
