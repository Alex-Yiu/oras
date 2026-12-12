/** Minutes since midnight (0–1439). Times are always whole minutes. */
export type Minutes = number

export interface Schedule {
  amStart: Minutes
  amEnd: Minutes
  pmStart: Minutes
  pmEnd: Minutes
  /** Working weekdays, 0 = Sunday … 6 = Saturday */
  workdays: number[]
}

export interface Profile {
  id: 'me'
  name: string
  school: string
  course: string
  hostOffice: string
  supervisor: string
  /** Supervisor's position, printed under their name on the DTR */
  supervisorTitle?: string
  requiredMinutes: number
  /** YYYY-MM-DD */
  startDate: string
  schedule: Schedule
  /** Count time before the morning start (e.g. arriving 7:30 for an 8:00 start). Default off. */
  countEarly?: boolean
  /** Count time after the afternoon end (e.g. leaving 6:00 PM instead of 5:00). Default on. */
  countOvertime?: boolean
  /** Older single setting (both early and overtime). Read only for old data and backups. */
  countOutsideSchedule?: boolean
}

export type DayStatus = 'normal' | 'absent' | 'holiday' | 'suspended' | 'half-day'

export interface Day {
  /** YYYY-MM-DD (local date) */
  date: string
  amIn: Minutes | null
  amOut: Minutes | null
  pmIn: Minutes | null
  pmOut: Minutes | null
  status: DayStatus
  note: string
  /** true when any time was typed or changed by hand instead of one-tap */
  edited: boolean
}

export interface Meta {
  id: 'meta'
  appVersion: string
  lastBackupAt: string | null
  /** true once the guided tour was finished or skipped */
  tourDone?: boolean
}

export const ZERO_STATUSES: DayStatus[] = ['absent', 'holiday', 'suspended']

export const STATUS_LABEL: Record<DayStatus, string> = {
  normal: 'Normal',
  absent: 'Absent',
  holiday: 'Holiday',
  suspended: 'Suspended',
  'half-day': 'Half-day',
}
