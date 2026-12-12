import { describe, expect, it } from 'vitest'
import {
  addDays, dayMinutes, emptyDay, estimateFinish, formatMinutes, formatTime, fromHHMM, progress,
  countRules, formatShort, scheduledDayMinutes, toHHMM, totalMinutes, undertimeMinutes, weekday, isMakeUpDay,
} from './hours'
import type { Day, Profile } from './types'

const t = (h: number, m = 0) => h * 60 + m

const profile: Profile = {
  id: 'me', name: 'Juan', school: 'FSUU', course: 'BSIT', hostOffice: 'OCD', supervisor: 'Ms. Cruz',
  requiredMinutes: 486 * 60, startDate: '2026-12-01',
  schedule: { amStart: t(8), amEnd: t(12), pmStart: t(13), pmEnd: t(17), workdays: [1, 2, 3, 4, 5] },
  countEarly: false, countOvertime: false,
}
const day = (date: string, p: Partial<Day> = {}): Day => ({ ...emptyDay(date), ...p })

describe('dayMinutes', () => {
  it('counts a normal full day as 8 h and never counts lunch', () => {
    const r = dayMinutes(day('2026-12-01', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(17) }), profile)
    expect(r.minutes).toBe(480)
    expect(r.flags).toEqual([])
  })

  it('clamps early arrival and overtime when outside time does not count', () => {
    const r = dayMinutes(day('2026-12-01', { amIn: t(7, 30), amOut: t(12, 10), pmIn: t(12, 50), pmOut: t(18) }), profile)
    expect(r.minutes).toBe(480)
  })

  it('counts early arrival and overtime when the setting is on', () => {
    const r = dayMinutes(
      day('2026-12-01', { amIn: t(7, 30), amOut: t(12), pmIn: t(13), pmOut: t(18) }),
      { ...profile, countEarly: true, countOvertime: true },
    )
    expect(r.minutes).toBe(480 + 30 + 60)
  })

  it('deducts late arrivals to the minute', () => {
    const r = dayMinutes(day('2026-12-01', { amIn: t(8, 17), amOut: t(12), pmIn: t(13), pmOut: t(17) }), profile)
    expect(r.minutes).toBe(480 - 17)
    expect(formatMinutes(r.minutes)).toBe('7 h 43 m')
  })

  it('counts a half-day with only the morning logged', () => {
    const r = dayMinutes(day('2026-12-01', { status: 'half-day', amIn: t(8), amOut: t(12) }), profile)
    expect(r.minutes).toBe(240)
  })

  it('flags a missing time out instead of guessing', () => {
    const r = dayMinutes(day('2026-12-01', { amIn: t(8), amOut: t(12), pmIn: t(13) }), profile)
    expect(r.minutes).toBe(240)
    expect(r.flags).toEqual(['pm-missing-out'])
  })

  it('flags a time out with no time in, and out-before-in', () => {
    expect(dayMinutes(day('2026-12-01', { amOut: t(12) }), profile).flags).toEqual(['am-missing-in'])
    const r = dayMinutes(day('2026-12-01', { pmIn: t(16), pmOut: t(14) }), profile)
    expect(r.flags).toEqual(['pm-out-before-in'])
    expect(r.minutes).toBe(0)
  })

  it('gives 0 when a session sits entirely outside the schedule', () => {
    expect(dayMinutes(day('2026-12-01', { amIn: t(6), amOut: t(7, 30) }), profile).minutes).toBe(0)
  })

  it('counts absent, holiday and suspended days as 0 even with times', () => {
    for (const status of ['absent', 'holiday', 'suspended'] as const) {
      expect(dayMinutes(day('2026-12-01', { status, amIn: t(8), amOut: t(12) }), profile).minutes).toBe(0)
    }
  })
})

describe('totals and progress', () => {
  it('ignores days before the start date and sums across a month boundary', () => {
    const days = [
      day('2026-11-28', { amIn: t(8), amOut: t(12) }),
      day('2026-12-31', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(17) }),
      day('2027-01-04', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(17) }),
    ]
    expect(totalMinutes(days, profile)).toBe(960)
  })

  it('reports done, left, percent and flagged days', () => {
    const days = [
      day('2026-12-01', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(17) }),
      day('2026-12-02', { amIn: t(8) }),
    ]
    const p = progress(days, { ...profile, requiredMinutes: 960 }, '2026-12-03')
    expect(p.done).toBe(480)
    expect(p.left).toBe(480)
    expect(p.percent).toBe(50)
    expect(p.flaggedDays).toEqual(['2026-12-02'])
  })

  it('caps percent at 100 and has no finish date once complete', () => {
    const days = [day('2026-12-01', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(17) })]
    const p = progress(days, { ...profile, requiredMinutes: 60 }, '2026-12-02')
    expect(p.percent).toBe(100)
    expect(p.left).toBe(0)
    expect(p.finishDate).toBeNull()
  })
})

describe('estimateFinish', () => {
  it('skips weekends', () => {
    // Fri 2026-12-04; 16 h left = 2 workdays → Fri + Mon
    expect(weekday('2026-12-04')).toBe(5)
    expect(estimateFinish([], profile, '2026-12-04', 960)).toBe('2026-12-07')
  })

  it('skips planned holidays and suspended days', () => {
    const days = [day('2026-12-07', { status: 'holiday' }), day('2026-12-08', { status: 'suspended' })]
    expect(estimateFinish(days, profile, '2026-12-04', 960)).toBe('2026-12-09')
  })

  it('does not count today again if hours were already logged today', () => {
    const days = [day('2026-12-03', { amIn: t(8), amOut: t(12) })]
    expect(estimateFinish(days, profile, '2026-12-03', 480)).toBe('2026-12-04')
  })

  it('starts from the start date if it is in the future', () => {
    expect(estimateFinish([], profile, '2026-11-20', 480)).toBe('2026-12-01')
  })
})

describe('helpers', () => {
  it('formats minutes and times', () => {
    expect(formatMinutes(0)).toBe('0 h 00 m')
    expect(formatMinutes(29160)).toBe('486 h 00 m')
    expect(formatTime(t(0, 5))).toBe('12:05 AM')
    expect(formatTime(t(12))).toBe('12:00 PM')
    expect(formatTime(t(17, 30))).toBe('5:30 PM')
  })
  it('formats short amounts', () => {
    expect(formatShort(40)).toBe('40 m'); expect(formatShort(60)).toBe('1 h'); expect(formatShort(75)).toBe('1 h 15 m')
  })
  it('round-trips HH:MM', () => {
    expect(fromHHMM('08:05')).toBe(485)
    expect(toHHMM(485)).toBe('08:05')
    expect(fromHHMM('')).toBeNull()
    expect(fromHHMM('25:00')).toBeNull()
  })
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
  it('knows a full scheduled day', () => {
    expect(scheduledDayMinutes(profile.schedule)).toBe(480)
  })
})

describe('undertimeMinutes', () => {
  it('reports late minutes and early departures as undertime', () => {
    expect(undertimeMinutes(day('2026-12-01', { amIn: t(8, 6), amOut: t(12), pmIn: t(13), pmOut: t(16, 50) }), profile)).toBe(16)
  })
  it('is 0 for a full day and full afternoon cut for a half-day', () => {
    expect(undertimeMinutes(day('2026-12-01', { amIn: t(7, 50), amOut: t(12, 4), pmIn: t(13), pmOut: t(17, 5) }), profile)).toBe(0)
    expect(undertimeMinutes(day('2026-12-01', { status: 'half-day', amIn: t(8), amOut: t(12) }), profile)).toBe(240)
  })
  it('is blank for empty, zero-status and unfinished days', () => {
    expect(undertimeMinutes(day('2026-12-01'), profile)).toBeNull()
    expect(undertimeMinutes(day('2026-12-01', { status: 'holiday' }), profile)).toBeNull()
    expect(undertimeMinutes(day('2026-12-01', { amIn: t(8) }), profile)).toBeNull()
  })
})

describe('weekend make-up days', () => {
  // Sat 2026-12-05, Sun 2026-12-06
  it('counts hours worked on a Saturday toward the total', () => {
    const sat = day('2026-12-05', { amIn: t(8), amOut: t(12) })
    expect(isMakeUpDay('2026-12-05', profile)).toBe(true)
    expect(dayMinutes(sat, profile).minutes).toBe(240)
    expect(totalMinutes([sat, day('2026-12-04', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(17) })], profile)).toBe(720)
  })
  it('makes up for an absence in the progress total', () => {
    const days = [
      day('2026-12-03', { status: 'absent' }),
      day('2026-12-05', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(17) }),
    ]
    expect(progress(days, { ...profile, requiredMinutes: 960 }, '2026-12-07').done).toBe(480)
  })
  it('never shows undertime on a make-up day', () => {
    expect(undertimeMinutes(day('2026-12-06', { amIn: t(9), amOut: t(11) }), profile)).toBeNull()
  })
  it('still uses the usual schedule window unless overtime counts', () => {
    expect(dayMinutes(day('2026-12-05', { amIn: t(7), amOut: t(12) }), profile).minutes).toBe(240)
    expect(dayMinutes(day('2026-12-05', { amIn: t(7), amOut: t(12) }), { ...profile, countEarly: true, countOvertime: true }).minutes).toBe(300)
  })
})

describe('overtime and early arrival (separate rules)', () => {
  const ot: Profile = { ...profile, countEarly: undefined, countOvertime: undefined } // app defaults
  it('defaults to: overtime counts, early arrival does not', () => {
    expect(countRules(ot)).toEqual({ early: false, overtime: true })
  })
  it('counts leaving at 6 PM as 1 h overtime, making up a 7 h day', () => {
    const short = day('2026-12-10', { amIn: t(9), amOut: t(12), pmIn: t(13), pmOut: t(17) })
    const long = day('2026-12-11', { amIn: t(8), amOut: t(12), pmIn: t(13), pmOut: t(18) })
    expect(dayMinutes(short, ot).minutes).toBe(420)
    const r = dayMinutes(long, ot)
    expect(r.minutes).toBe(540)
    expect(r.extraMinutes).toBe(60)
    expect(totalMinutes([short, long], ot)).toBe(960)
  })
  it('still ignores early arrival by default', () => {
    expect(dayMinutes(day('2026-12-11', { amIn: t(7), amOut: t(12), pmIn: t(13), pmOut: t(17) }), ot).minutes).toBe(480)
  })
  it('never counts lunch, even with both rules on', () => {
    const both = { ...profile, countEarly: true, countOvertime: true }
    expect(dayMinutes(day('2026-12-11', { amIn: t(8), amOut: t(12, 30), pmIn: t(12, 40), pmOut: t(17) }), both).minutes).toBe(480)
  })
  it('shows no undertime on an overtime day', () => {
    expect(undertimeMinutes(day('2026-12-11', { amIn: t(8, 30), amOut: t(12), pmIn: t(13), pmOut: t(18) }), ot)).toBe(0)
  })
  it('reads the old single setting from older backups', () => {
    const legacy = { ...profile, countEarly: undefined, countOvertime: undefined, countOutsideSchedule: true }
    expect(countRules(legacy)).toEqual({ early: true, overtime: true })
  })
})
