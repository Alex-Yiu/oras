import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, exportBackup, importBackup, wipeAll } from './db'
import { emptyDay } from './hours'

describe('backup and restore', () => {
  beforeEach(wipeAll)

  it('round-trips profile and days through a JSON file', async () => {
    await db.profile.put({
      id: 'me', name: 'Ana', school: 'FSUU', course: 'BSIT', hostOffice: 'OCD', supervisor: 'Ms. Cruz',
      requiredMinutes: 29160, startDate: '2026-12-01',
      schedule: { amStart: 480, amEnd: 720, pmStart: 780, pmEnd: 1020, workdays: [1, 2, 3, 4, 5] },
      countEarly: false, countOvertime: true,
    })
    await db.days.put({ ...emptyDay('2026-12-01'), amIn: 480, amOut: 720, edited: true })
    const json = JSON.parse(JSON.stringify(await exportBackup()))
    await wipeAll()
    expect(await db.days.count()).toBe(0)
    const r = await importBackup(json)
    expect(r.days).toBe(1)
    expect((await db.profile.get('me'))?.name).toBe('Ana')
    expect((await db.days.get('2026-12-01'))?.edited).toBe(true)
  })

  it('rejects files that are not backups', async () => {
    await expect(importBackup({ hello: 1 })).rejects.toThrow(/not an Oras backup/)
    await expect(importBackup({ app: 'ojt-dtr-tracker', backupVersion: 99, days: [] })).rejects.toThrow(/newer/)
  })
})
