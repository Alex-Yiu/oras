import { useEffect, useRef, useState } from 'react'
import { dayMinutes, daysInMonth, localDate, prettyDate, totalMinutes, undertimeMinutes, weekday } from '../lib/hours'
import type { Day, Minutes, Profile } from '../lib/types'
import { STATUS_LABEL, ZERO_STATUSES } from '../lib/types'
import { MonthPicker, monthLabel } from '../components/MonthPicker'
import { Button, Icon, Segmented } from '../components/ui'

/** Paper style: "8:05" — AM/PM is given by the column. */
const t = (m: Minutes | null | undefined) => (m == null ? '' : `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`)
const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WD_FULL = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

type Format = 'cs48' | 'summary'
type Paper = 'a4' | 'letter' | 'long'
const PAPER: Record<Paper, { label: string; size: string; w: number }> = {
  a4: { label: 'A4', size: '210mm 297mm', w: 210 },
  letter: { label: 'Letter', size: '8.5in 11in', w: 216 },
  long: { label: 'Long', size: '8.5in 13in', w: 216 },
}
const load = <T extends string>(k: string, d: T): T => { try { return (localStorage.getItem(k) as T) || d } catch { return d } }
const save = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* ignore */ } }

interface Row { date: string; d?: Day; minutes: number; flags: number }

export function DTR({ profile, days }: { profile: Profile; days: Day[] }) {
  const [month, setMonth] = useState(localDate().slice(0, 7))
  const [format, setFormat] = useState<Format>(() => load('dtr-format', 'cs48'))
  const [paper, setPaper] = useState<Paper>(() => load('dtr-paper', 'a4'))
  const [copies, setCopies] = useState<'2' | '1'>(() => load('dtr-copies', '2'))

  const byDate = new Map(days.map((d) => [d.date, d]))
  const [y, m] = month.split('-').map(Number)
  const n = daysInMonth(y, m)
  const rows: Row[] = Array.from({ length: 31 }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`
    const d = i < n && date >= profile.startDate ? byDate.get(date) : undefined
    const r = d ? dayMinutes(d, profile) : null
    return { date: i < n ? date : '', d, minutes: r?.minutes ?? 0, flags: r?.flags.length ?? 0 }
  })
  const anyFlag = rows.some((x) => x.flags > 0)

  return (
    <div className="space-y-4">
      <style>{`@page { size: ${PAPER[paper].size}; margin: ${format === 'cs48' ? '8mm' : '12mm'}; }`}</style>
      <div data-tour="dtr" className="no-print space-y-4">
      <header className="no-print flex items-end justify-between px-1 pt-2">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">DTR</h1>
          <p className="text-sm text-stone-500 dark:text-neutral-400">Print it or save as PDF, then have it signed.</p>
        </div>
        <Button variant="primary" className="min-h-10 rounded-full pr-4 pl-3" onClick={() => window.print()}>
          <Icon name="print" className="size-4" /> Print
        </Button>
      </header>
      <div className="no-print space-y-2">
        <MonthPicker month={month} onChange={setMonth} />
        <div className="space-y-2">
          <Segmented<Format> value={format} onChange={(v) => { setFormat(v); save('dtr-format', v) }}
            options={[{ value: 'cs48', label: 'CS Form 48' }, { value: 'summary', label: 'Hours summary' }]} />
          <Segmented<Paper> value={paper} onChange={(v) => { setPaper(v); save('dtr-paper', v) }}
            options={(Object.keys(PAPER) as Paper[]).map((p) => ({ value: p, label: PAPER[p].label }))} />
          {format === 'cs48' && (
            <Segmented<'2' | '1'> value={copies} onChange={(v) => { setCopies(v); save('dtr-copies', v) }}
              options={[{ value: '2', label: '2 copies per page' }, { value: '1', label: '1 copy per page' }]} />
          )}
        </div>
      </div>
      </div>
      {anyFlag && (
        <p className="no-print rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Some days this month are missing a time in or out. Fix them in the Log before printing.
        </p>
      )}

      {format === 'cs48' ? (
        <>
          {/* On screen: one copy, sized to fit the phone. */}
          <Scaled width={420} className="no-print">
            <article className="rounded-xl bg-white p-6 text-black shadow-lg ring-1 ring-black/5">
              <Cs48 profile={profile} rows={rows} month={month} />
            </article>
          </Scaled>
          <p className="no-print px-1 text-xs text-stone-500 dark:text-neutral-400">
            {copies === '2'
              ? 'Prints 2 copies side by side on one page, like the official Civil Service Form No. 48.'
              : 'Prints 1 copy, larger, on its own page.'}
          </p>
          {/* On paper: 2 copies side by side, or 1 large copy. */}
          <div className="print-only text-black">
            {copies === '2' ? (
              <div className="grid grid-cols-2 gap-[8mm]">
                <Cs48 profile={profile} rows={rows} month={month} />
                <Cs48 profile={profile} rows={rows} month={month} />
              </div>
            ) : (
              <div className="cs48-single mx-auto"><Cs48 profile={profile} rows={rows} month={month} /></div>
            )}
          </div>
        </>
      ) : (
        <Scaled width={760}>
          <article className="dtr-sheet rounded-xl bg-white p-6 text-black shadow-lg ring-1 ring-black/5">
            <Summary profile={profile} rows={rows} month={month} days={days} n={n} />
          </article>
        </Scaled>
      )}
    </div>
  )
}

/**
 * Shows a fixed-width sheet shrunk to fit the screen. Uses transform: scale (works the same in
 * Safari, Chrome and Firefox) and sets the outer height so the page doesn't leave a gap.
 * When printing, the scaling is switched off and the sheet takes the page width.
 */
function Scaled({ width, children, className = '' }: { width: number; children: React.ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [h, setH] = useState<number | undefined>(undefined)
  useEffect(() => {
    const o = outer.current, i = inner.current
    if (!o || !i) return
    const update = () => {
      const s = Math.min(1, o.clientWidth / width)
      setScale(s)
      setH(i.offsetHeight * s)
    }
    const ro = new ResizeObserver(update)
    ro.observe(o); ro.observe(i)
    update()
    return () => ro.disconnect()
  }, [width])
  return (
    <div ref={outer} className={`scaled-outer ${className}`} style={{ height: h }}>
      <div ref={inner} className="scaled-inner mx-auto" style={{ width, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: 'top left' }}>
        {children}
      </div>
    </div>
  )
}

/* ---------------- Civil Service Form No. 48 ---------------- */

function Cs48({ profile, rows, month }: { profile: Profile; rows: Row[]; month: string }) {
  const s = profile.schedule
  const regular = `${t(s.amStart)}–${t(s.amEnd)}, ${t(s.pmStart)}–${t(s.pmEnd)}`
  const saturdays = s.workdays.includes(6) ? regular : ''
  const undertimes = rows.map((r) => (r.d ? undertimeMinutes(r.d, profile) : null))
  const totalUnder = undertimes.reduce<number>((a, u) => a + (u ?? 0), 0)
  const anyUnder = totalUnder > 0
  const anyEdited = rows.some((r) => r.d?.edited)
  const c = 'border border-black text-center leading-none'
  const line = 'border-b border-black'

  return (
    <div className="font-[Arial,Helvetica,sans-serif] text-[10px]">
      <p className="text-[10px] italic">Civil Service Form No. 48</p>
      <h2 className="text-center text-[19px] leading-tight font-bold">DAILY TIME RECORD</h2>
      <p className="text-center text-[9px] leading-none">-----o0o-----</p>

      <div className={`mt-2 ${line} pb-0.5 text-center text-[11px] font-bold`}>{profile.name || ' '}</div>
      <p className="text-center text-[10px] font-semibold">(Name)</p>

      <div className="mt-2 flex items-end gap-2 italic">
        <span>For the month of</span>
        <span className={`ml-auto w-[48%] ${line} text-right font-bold not-italic`}>{monthLabel(month)}</span>
      </div>
      <div className="mt-0.5 grid grid-cols-[46%_1fr] items-center italic">
        <div className="text-center leading-tight">Official hours for<br />arrival and departure</div>
        <div className="space-y-0.5">
          <div className="flex items-end gap-1"><span className="w-16 text-right">Regular days</span><span className={`flex-1 ${line} text-center text-[8.5px] not-italic`}>{regular}</span></div>
          <div className="flex items-end gap-1"><span className="w-16 text-right">Saturdays</span><span className={`flex-1 ${line} text-center text-[8.5px] not-italic`}>{saturdays || ' '}</span></div>
        </div>
      </div>

      <table className="mt-1.5 w-full border-collapse border-2 border-black">
        <colgroup><col className="w-[11%]" /><col /><col /><col /><col /><col className="w-[10%]" /><col className="w-[12%]" /></colgroup>
        <thead className="text-[8.5px] font-bold">
          <tr>
            <th rowSpan={2} className={c + ' py-1 text-[9.5px]'}>DAY</th>
            <th colSpan={2} className={c + ' py-[3px]'}>A.M.</th>
            <th colSpan={2} className={c + ' py-[3px]'}>P.M.</th>
            <th colSpan={2} className={c + ' py-[3px]'}>Undertime</th>
          </tr>
          <tr>
            <th className={c + ' py-[3px]'}>Arrival</th><th className={c}>Departure</th>
            <th className={c}>Arrival</th><th className={c}>Departure</th>
            <th className={c}>Hours</th><th className={c}>Minutes</th>
          </tr>
        </thead>
        <tbody className="num text-[10px]">
          {rows.map((r, i) => {
            const d = r.d
            const label = !r.date ? null
              : d && ZERO_STATUSES.includes(d.status) ? STATUS_LABEL[d.status].toUpperCase()
              : !d && !profile.schedule.workdays.includes(weekday(r.date)) ? WD_FULL[weekday(r.date)]
              : null
            const u = undertimes[i]
            return (
              <tr key={i} className="h-[17px] print:h-[19px]">
                <td className={c + ' font-bold'}>{i + 1}{d?.edited && <sup className="font-normal">*</sup>}</td>
                {label ? (
                  <td colSpan={4} className={c + ' font-bold tracking-wide'}>{label}</td>
                ) : (
                  <>
                    <td className={c}>{t(d?.amIn)}</td><td className={c}>{t(d?.amOut)}</td>
                    <td className={c}>{t(d?.pmIn)}</td><td className={c}>{t(d?.pmOut)}</td>
                  </>
                )}
                <td className={c}>{u ? Math.floor(u / 60) : ''}</td>
                <td className={c}>{u ? u % 60 : ''}</td>
              </tr>
            )
          })}
          <tr className="h-[17px] print:h-[19px]">
            <td colSpan={5} className="border border-black border-r-0 pr-1 text-right font-bold">Total</td>
            <td className={c + ' border-l-2 font-semibold'}>{anyUnder ? Math.floor(totalUnder / 60) : ''}</td>
            <td className={c + ' font-semibold'}>{anyUnder ? totalUnder % 60 : ''}</td>
          </tr>
        </tbody>
      </table>
      {anyEdited && <p className="mt-0.5 text-[7.5px] text-neutral-600">* Time entered or corrected by hand after the day.</p>}

      <p className="mt-3 text-[9.5px] leading-snug italic">
        I certify on my honor that the above is a true and correct report of the hours of work performed, record of which was made daily at the time of arrival and departure from office.
      </p>
      <div className="mt-7 border-b-2 border-black pb-0.5 text-center text-[10.5px] font-bold uppercase">{profile.name || ' '}</div>
      <p className="mt-3 pl-3 text-[9.5px] italic">VERIFIED as to the prescribed office hours:</p>
      <div className="mt-6 border-b-2 border-black pb-0.5 text-center text-[10.5px] font-bold uppercase">{profile.supervisor || ' '}</div>
      <p className="mt-0.5 text-center text-[9.5px]">{profile.supervisorTitle || ' '}</p>
    </div>
  )
}

/* ---------------- Hours summary (app layout) ---------------- */

function Summary({ profile, rows, month, days, n }: { profile: Profile; rows: Row[]; month: string; days: Day[]; n: number }) {
  const monthEnd = `${month}-${String(n).padStart(2, '0')}`
  const real = rows.slice(0, n)
  const monthTotal = real.reduce((s, x) => s + x.minutes, 0)
  const toDate = totalMinutes(days.filter((d) => d.date <= monthEnd), profile)
  const anyEdited = real.some((x) => x.d?.edited)
  const cell = 'border border-black px-1.5 py-[3px] print:py-[1.5px] text-center'
  return (
    <div className="px-2 font-sans text-[11px]">
      <div className="text-center">
        <h2 className="text-[17px] font-bold tracking-[0.2em] print:text-[15px]">DAILY TIME RECORD</h2>
        <p className="mt-0.5 text-[10px] tracking-wide text-neutral-600 uppercase">On-the-Job Training</p>
      </div>
      <table className="mt-5 w-full text-[11px] print:mt-3">
        <tbody>
          <tr><Info k="Name" v={profile.name} /><Info k="For the month of" v={monthLabel(month)} /></tr>
          <tr><Info k="School / Course" v={[profile.school, profile.course].filter(Boolean).join(' – ')} /><Info k="Required hours" v={`${Math.round(profile.requiredMinutes / 60)} hours`} /></tr>
          <tr><Info k="Host office" v={profile.hostOffice} /><Info k="Regular hours" v={`${t(profile.schedule.amStart)}–${t(profile.schedule.amEnd)}, ${t(profile.schedule.pmStart)}–${t(profile.schedule.pmEnd)}`} /></tr>
        </tbody>
      </table>
      <table className="mt-4 w-full border-collapse">
        <thead className="bg-neutral-100 text-[10px] font-semibold">
          <tr>
            <th rowSpan={2} className={cell + ' w-14'}>Day</th>
            <th colSpan={2} className={cell}>A.M.</th>
            <th colSpan={2} className={cell}>P.M.</th>
            <th rowSpan={2} className={cell + ' w-16'}>Hours</th>
            <th rowSpan={2} className={cell}>Remarks</th>
          </tr>
          <tr><th className={cell}>Arrival</th><th className={cell}>Departure</th><th className={cell}>Arrival</th><th className={cell}>Departure</th></tr>
        </thead>
        <tbody className="num">
          {real.map(({ date, d, minutes }) => {
            const zero = d && ZERO_STATUSES.includes(d.status)
            const weekend = !profile.schedule.workdays.includes(weekday(date))
            return (
              <tr key={date} className={weekend && !d ? 'bg-neutral-50 text-neutral-400' : ''}>
                <td className={cell + ' text-left'}><b>{Number(date.slice(8))}</b> <span className="text-[9px] text-neutral-500">{WD[weekday(date)]}</span></td>
                {zero ? (
                  <td colSpan={4} className={cell + ' font-semibold tracking-wider uppercase'}>{STATUS_LABEL[d.status]}</td>
                ) : (
                  <><td className={cell}>{t(d?.amIn)}</td><td className={cell}>{t(d?.amOut)}</td><td className={cell}>{t(d?.pmIn)}</td><td className={cell}>{t(d?.pmOut)}</td></>
                )}
                <td className={cell + ' font-semibold'}>{minutes > 0 ? hm(minutes) : ''}</td>
                <td className={cell + ' text-left text-[9.5px]'}>{[d?.edited && '* edited', d?.status === 'half-day' && 'Half-day', d && !zero && weekend && 'Make-up day'].filter(Boolean).join(', ')}</td>
              </tr>
            )
          })}
        </tbody>
        <tfoot className="num font-semibold">
          <tr><td colSpan={5} className={cell + ' text-right'}>Total this month</td><td className={cell}>{hm(monthTotal)}</td><td className={cell} /></tr>
          <tr><td colSpan={5} className={cell + ' text-right font-normal'}>Total hours to date (since {prettyDate(profile.startDate, { month: 'short', day: 'numeric', year: 'numeric' })})</td><td className={cell}>{hm(toDate)}</td><td className={cell + ' text-left text-[9.5px] font-normal'}>of {Math.round(profile.requiredMinutes / 60)}:00</td></tr>
        </tfoot>
      </table>
      {anyEdited && <p className="mt-1.5 text-[9.5px] text-neutral-600">* Time entered or changed by hand after the day, not tapped in real time.</p>}
      <p className="mt-5 text-[10.5px] leading-relaxed print:mt-3">I certify on my honor that the above is a true and correct record of the hours I rendered during my on-the-job training.</p>
      <div className="mt-10 grid break-inside-avoid grid-cols-2 gap-12 text-center text-[10.5px] print:mt-9">
        <div><div className="border-t border-black pt-1 font-semibold uppercase">{profile.name}</div><div className="text-neutral-600">Trainee</div></div>
        <div><div className="border-t border-black pt-1 font-semibold uppercase">{profile.supervisor || ' '}</div><div className="text-neutral-600">{profile.supervisorTitle || `Supervisor, ${profile.hostOffice || 'Host office'}`}</div></div>
      </div>
      <p className="mt-6 text-center text-[8.5px] text-neutral-400 print:mt-4">Prepared with Oras · printed {prettyDate(localDate())}</p>
    </div>
  )
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <td className="w-1/2 py-0.5 pr-4 align-bottom">
      <span className="text-neutral-500">{k}: </span>
      <span className="inline-block min-w-[60%] border-b border-black font-semibold">{v || ' '}</span>
    </td>
  )
}
