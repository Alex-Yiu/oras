import type { Mark } from '../components/Calendar'
import { dayMinutes, isMakeUpDay } from './hours'
import type { Day, Profile } from './types'
import { ZERO_STATUSES } from './types'

/** One dot per logged day for the calendar. */
export function buildMarks(days: Day[], profile: Profile): Map<string, Mark> {
  const m = new Map<string, Mark>()
  for (const d of days) {
    if (ZERO_STATUSES.includes(d.status)) { m.set(d.date, 'off'); continue }
    const r = dayMinutes(d, profile)
    if (r.flags.length) m.set(d.date, 'warn')
    else if (r.minutes > 0) m.set(d.date, isMakeUpDay(d.date, profile) ? 'makeup' : 'ok')
  }
  return m
}
