/**
 * The hours rules. Everything that decides how many minutes count lives here,
 * so changing a rule never touches the screens. Fully covered by hours.test.ts.
 */
import type { Day, DayStatus, Minutes, Profile, Schedule } from './types'
import { ZERO_STATUSES } from './types'

export type DayFlag =
  | 'am-missing-out'
  | 'am-missing-in'
  | 'am-out-before-in'
  | 'pm-missing-out'
  | 'pm-missing-in'
  | 'pm-out-before-in'

export interface DayResult {
  minutes: number
  amMinutes: number
  pmMinutes: number
  /** Minutes counted from early arrival or overtime (already included in minutes) */
  extraMinutes: number
  flags: DayFlag[]
}

export type HoursRules = Pick<Profile, 'schedule' | 'countEarly' | 'countOvertime' | 'countOutsideSchedule'>

/** Which time outside the schedule counts. Overtime counts unless turned off; early arrival doesn't unless turned on. */
export function countRules(p: HoursRules): { early: boolean; overtime: boolean } {
  return {
    early: p.countEarly ?? p.countOutsideSchedule ?? false,
    overtime: p.countOvertime ?? true,
  }
}

type Session = 'am' | 'pm'

function sessionMinutes(
  session: Session,
  tin: Minutes | null,
  tout: Minutes | null,
  schedule: Schedule,
  rules: { early: boolean; overtime: boolean },
  flags: DayFlag[],
): number {
  if (tin == null && tout == null) return 0
  if (tin != null && tout == null) {
    flags.push(`${session}-missing-out`)
    return 0
  }
  if (tin == null && tout != null) {
    flags.push(`${session}-missing-in`)
    return 0
  }
  let a = tin as number
  let b = tout as number
  if (b < a) {
    flags.push(`${session}-out-before-in`)
    return 0
  }
  // Lunch is never counted: the morning always ends at amEnd and the afternoon always starts at pmStart.
  // Early arrival (before amStart) and overtime (after pmEnd) count only if their rule is on.
  if (session === 'am') {
    if (!rules.early) a = Math.max(a, schedule.amStart)
    b = Math.min(b, schedule.amEnd)
  } else {
    a = Math.max(a, schedule.pmStart)
    if (!rules.overtime) b = Math.min(b, schedule.pmEnd)
  }
  return b > a ? b - a : 0
}

/** Minutes credited for one day, plus anything that needs the student's attention. */
export function dayMinutes(day: Day, profile: HoursRules): DayResult {
  if (ZERO_STATUSES.includes(day.status)) return { minutes: 0, amMinutes: 0, pmMinutes: 0, extraMinutes: 0, flags: [] }
  const flags: DayFlag[] = []
  const rules = countRules(profile)
  const am = sessionMinutes('am', day.amIn, day.amOut, profile.schedule, rules, flags)
  const pm = sessionMinutes('pm', day.pmIn, day.pmOut, profile.schedule, rules, flags)
  const strict = { early: false, overtime: false }
  const inside = sessionMinutes('am', day.amIn, day.amOut, profile.schedule, strict, [])
    + sessionMinutes('pm', day.pmIn, day.pmOut, profile.schedule, strict, [])
  return { minutes: am + pm, amMinutes: am, pmMinutes: pm, extraMinutes: am + pm - inside, flags }
}

/** Minutes a full scheduled day is worth. */
export function scheduledDayMinutes(s: Schedule): number {
  return Math.max(0, s.amEnd - s.amStart) + Math.max(0, s.pmEnd - s.pmStart)
}

export function totalMinutes(days: Day[], profile: Profile): number {
  return days
    .filter((d) => d.date >= profile.startDate)
    .reduce((sum, d) => sum + dayMinutes(d, profile).minutes, 0)
}

export interface Progress {
  done: number
  left: number
  percent: number
  finishDate: string | null
  flaggedDays: string[]
}

export function progress(days: Day[], profile: Profile, today: string): Progress {
  const done = totalMinutes(days, profile)
  const left = Math.max(0, profile.requiredMinutes - done)
  const percent = profile.requiredMinutes > 0 ? Math.min(100, (done / profile.requiredMinutes) * 100) : 0
  const flaggedDays = days
    .filter((d) => d.date >= profile.startDate && dayMinutes(d, profile).flags.length > 0)
    .map((d) => d.date)
    .sort()
  return { done, left, percent, finishDate: estimateFinish(days, profile, today, left), flaggedDays }
}

/**
 * Estimated date the required hours are reached, working forward on scheduled workdays.
 * Today counts as a remaining workday only if nothing has been credited for it yet.
 * Days already marked absent/holiday/suspended (planned ahead) are skipped; half-days count as half.
 */
export function estimateFinish(days: Day[], profile: Profile, today: string, left: number): string | null {
  if (left <= 0) return null
  const perDay = scheduledDayMinutes(profile.schedule)
  if (perDay <= 0 || profile.schedule.workdays.length === 0) return null
  const byDate = new Map(days.map((d) => [d.date, d]))
  let cursor = today < profile.startDate ? profile.startDate : today
  let remaining = left
  for (let i = 0; i < 366 * 5; i++) {
    const d = byDate.get(cursor)
    const workday = profile.schedule.workdays.includes(weekday(cursor))
    const alreadyCredited = d ? dayMinutes(d, profile).minutes > 0 : false
    if (workday && !alreadyCredited && !(d && ZERO_STATUSES.includes(d.status))) {
      remaining -= d?.status === 'half-day' ? perDay / 2 : perDay
      if (remaining <= 0) return cursor
    }
    cursor = addDays(cursor, 1)
  }
  return null
}

/* ---------- formatting & date helpers ---------- */

/** 465 → "7 h 45 m". Never decimals. */
export function formatMinutes(m: number): string {
  const sign = m < 0 ? '-' : ''
  const abs = Math.abs(Math.round(m))
  const h = Math.floor(abs / 60)
  const min = abs % 60
  return `${sign}${h} h ${min.toString().padStart(2, '0')} m`
}

/** 13*60+5 → "1:05 PM" (12h) */
export function formatTime(m: Minutes | null): string {
  if (m == null) return ''
  const h = Math.floor(m / 60)
  const min = m % 60
  const h12 = ((h + 11) % 12) + 1
  return `${h12}:${min.toString().padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

/** "13:05" ↔ minutes, for <input type="time"> */
export function toHHMM(m: Minutes | null): string {
  if (m == null) return ''
  return `${Math.floor(m / 60).toString().padStart(2, '0')}:${(m % 60).toString().padStart(2, '0')}`
}
export function fromHHMM(s: string): Minutes | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(s)
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (h > 23 || m > 59) return null
  return h * 60 + m
}

export function localDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function nowMinutes(d: Date = new Date()): Minutes {
  return d.getHours() * 60 + d.getMinutes()
}
function parse(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 12) // noon avoids DST edge cases
}
export function addDays(date: string, n: number): string {
  const d = parse(date)
  d.setDate(d.getDate() + n)
  return localDate(d)
}
export function weekday(date: string): number {
  return parse(date).getDay()
}
export function daysInMonth(year: number, month1: number): number {
  return new Date(year, month1, 0).getDate()
}
export function prettyDate(date: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }): string {
  return parse(date).toLocaleDateString('en-PH', opts)
}

/** A day outside the student's usual work days, e.g. a Saturday worked to catch up on absences. */
export function isMakeUpDay(date: string, profile: Pick<Profile, 'schedule'>): boolean {
  return !profile.schedule.workdays.includes(weekday(date))
}

export function emptyDay(date: string, status: DayStatus = 'normal'): Day {
  return { date, amIn: null, amOut: null, pmIn: null, pmOut: null, status, note: '', edited: false }
}

export const FLAG_TEXT: Record<DayFlag, string> = {
  'am-missing-out': 'Morning has a time in but no time out',
  'am-missing-in': 'Morning has a time out but no time in',
  'am-out-before-in': 'Morning time out is before time in',
  'pm-missing-out': 'Afternoon has a time in but no time out',
  'pm-missing-in': 'Afternoon has a time out but no time in',
  'pm-out-before-in': 'Afternoon time out is before time in',
}

/**
 * Undertime for the CS Form 48 columns: scheduled minutes minus credited minutes.
 * null on make-up days, and when there's nothing to report (no times, a 0-hour status, or a day that still needs a fix).
 */
export function undertimeMinutes(day: Day, profile: HoursRules): number | null {
  if (ZERO_STATUSES.includes(day.status)) return null
  // Make-up days (weekends or other non-work days): every minute is extra, so there's no undertime.
  if (isMakeUpDay(day.date, profile)) return null
  if ([day.amIn, day.amOut, day.pmIn, day.pmOut].every((x) => x == null)) return null
  const r = dayMinutes(day, profile)
  if (r.flags.length > 0) return null
  return Math.max(0, scheduledDayMinutes(profile.schedule) - r.minutes)
}

/** Short form for small amounts: 40 → "40 m", 60 → "1 h", 75 → "1 h 15 m". */
export function formatShort(m: number): string {
  const h = Math.floor(m / 60), min = Math.round(m % 60)
  return h === 0 ? `${min} m` : min === 0 ? `${h} h` : `${h} h ${min} m`
}
