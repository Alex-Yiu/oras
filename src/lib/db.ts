import Dexie, { type EntityTable } from 'dexie'
import type { Day, Meta, Profile } from './types'

export const APP_VERSION = '1.0.0'
export const BACKUP_VERSION = 1

class DtrDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>
  days!: EntityTable<Day, 'date'>
  meta!: EntityTable<Meta, 'id'>
  constructor() {
    super('ojt-dtr')
    this.version(1).stores({ profile: 'id', days: 'date, status', meta: 'id' })
  }
}

export const db = new DtrDB()

export async function getMeta(): Promise<Meta> {
  return (await db.meta.get('meta')) ?? { id: 'meta', appVersion: APP_VERSION, lastBackupAt: null }
}

export interface BackupFile {
  app: 'ojt-dtr-tracker'
  backupVersion: number
  appVersion: string
  exportedAt: string
  profile: Profile | null
  days: Day[]
  meta: Meta
}

export async function exportBackup(): Promise<BackupFile> {
  const [profile, days, meta] = await Promise.all([db.profile.get('me'), db.days.toArray(), getMeta()])
  const now = new Date().toISOString()
  const next = { ...meta, lastBackupAt: now, appVersion: APP_VERSION }
  await db.meta.put(next)
  return {
    app: 'ojt-dtr-tracker', backupVersion: BACKUP_VERSION, appVersion: APP_VERSION,
    exportedAt: now, profile: profile ?? null, days, meta: next,
  }
}

/** Validates and upgrades older backup shapes, then replaces local data. */
export async function importBackup(raw: unknown): Promise<{ days: number }> {
  const b = raw as Partial<BackupFile>
  if (!b || b.app !== 'ojt-dtr-tracker' || typeof b.backupVersion !== 'number') {
    throw new Error('This file is not an Oras backup.')
  }
  if (b.backupVersion > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of the app. Update the app first.')
  }
  if (!Array.isArray(b.days)) throw new Error('The backup has no days list.')
  const days: Day[] = b.days.map((d) => ({
    date: String(d.date),
    amIn: d.amIn ?? null, amOut: d.amOut ?? null, pmIn: d.pmIn ?? null, pmOut: d.pmOut ?? null,
    status: d.status ?? 'normal', note: d.note ?? '', edited: !!d.edited,
  }))
  await db.transaction('rw', db.profile, db.days, db.meta, async () => {
    await db.days.clear()
    await db.days.bulkPut(days)
    if (b.profile) await db.profile.put({ ...b.profile, id: 'me' })
    await db.meta.put({ id: 'meta', appVersion: APP_VERSION, lastBackupAt: b.meta?.lastBackupAt ?? b.exportedAt ?? null, tourDone: true })
  })
  return { days: days.length }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export async function wipeAll() {
  await db.transaction('rw', db.profile, db.days, db.meta, async () => {
    await db.profile.clear(); await db.days.clear(); await db.meta.clear()
  })
}
