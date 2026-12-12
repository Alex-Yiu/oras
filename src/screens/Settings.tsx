import { useEffect, useState } from 'react'
import { db, exportBackup, importBackup, requestPersistentStorage, wipeAll, APP_VERSION } from '../lib/db'
import { countRules, formatMinutes, localDate, prettyDate, scheduledDayMinutes } from '../lib/hours'
import type { Meta, Profile } from '../lib/types'
import { AboutFields, HoursFields } from '../components/ProfileForm'
import { Button, Card, Icon, Segmented, Sheet, Toast } from '../components/ui'
import { InstallGuide } from '../components/InstallGuide'
import { useTheme } from '../lib/theme'


export function Settings({ profile, meta, dayCount, onReplayTour }: { profile: Profile; meta: Meta; dayCount: number; onReplayTour: () => void }) {
  const [sheet, setSheet] = useState<'about' | 'hours' | null>(null)
  const [draft, setDraft] = useState(profile)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [theme, setTheme] = useTheme()

  useEffect(() => { navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null)) }, [])
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500) }

  const open = (s: 'about' | 'hours') => { setDraft(profile); setSheet(s) }
  const saveProfile = async () => { await db.profile.put(draft); setSheet(null); say('Saved') }

  const backup = async () => {
    const data = await exportBackup()
    const name = `oras-backup-${localDate()}.json`
    const file = new File([JSON.stringify(data, null, 2)], name, { type: 'application/json' })
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Oras backup' }); say('Backup ready'); return } catch { /* fall back to download */ }
    }
    const url = URL.createObjectURL(file)
    const a = Object.assign(document.createElement('a'), { href: url, download: name })
    a.click(); URL.revokeObjectURL(url)
    say('Backup saved to your downloads')
  }
  const restore = async (file?: File) => {
    if (!file) return
    if (!confirm('Restoring replaces everything on this device with the backup. Continue?')) return
    try { const r = await importBackup(JSON.parse(await file.text())); say(`Restored ${r.days} days`) }
    catch (e) { say((e as Error).message) }
  }

  return (
    <div className="space-y-4">
      <header className="px-1 pt-2"><h1 className="text-[28px] font-bold tracking-tight">Settings</h1></header>

      <Card className="p-0! overflow-hidden">
        <Row icon="home" title={profile.name} sub={[profile.course, profile.school, profile.hostOffice].filter(Boolean).join(' · ') || 'Add your details'} onClick={() => open('about')} />
        <Row icon="clock" title={`${Math.round(profile.requiredMinutes / 60)} required hours`}
          sub={`From ${prettyDate(profile.startDate)} · ${formatMinutes(scheduledDayMinutes(profile.schedule))} a day · ${countRules(profile).overtime ? 'overtime counts' : 'no overtime'}`} onClick={() => open('hours')} />
        <Row icon="sparkle" title="Replay app tour" sub="A 30-second walkthrough of how Oras works" onClick={onReplayTour} />
      </Card>

      <Card tour="install">
        <div className="mb-4 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><Icon name="download" /></span>
          <div className="flex-1">
            <h2 className="font-semibold">Install Oras on your phone</h2>
            <p className="text-sm text-stone-600 dark:text-neutral-400">Opens like an app from your home screen and works offline.</p>
          </div>
        </div>
        <InstallGuide />
      </Card>

      <Card>
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-300"><Icon name={theme === 'dark' ? 'moon' : 'sun'} /></span>
          <h2 className="flex-1 font-semibold">Appearance</h2>
          <Segmented<'light' | 'dark'> value={theme} onChange={setTheme} className="w-44"
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        </div>
      </Card>

      <Card tour="backup">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/40"><Icon name="cloud" /></span>
          <div className="flex-1">
            <h2 className="font-semibold">Backup</h2>
            <p className="text-sm text-stone-600 dark:text-neutral-400">
              {meta.lastBackupAt ? `Last backup ${prettyDate(localDate(new Date(meta.lastBackupAt)))}` : 'No backup yet'} · {dayCount} days logged.
              Save the file to Google Drive or Messenger so you can restore it on any device.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="primary" onClick={backup}><Icon name="cloud" className="size-4" />Back up</Button>
          <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-stone-100 px-4 text-[15px] font-semibold hover:bg-stone-200 dark:bg-neutral-800 dark:hover:bg-neutral-700">
            <Icon name="upload" className="size-4" />Restore
            <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = '' }} />
          </label>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200"><Icon name="shield" /></span>
          <div className="flex-1">
            <h2 className="font-semibold">Keep data safe on this device</h2>
            <p className="text-sm text-stone-600 dark:text-neutral-400">
              {persisted ? 'Protected: your browser won’t clear this data to free up space.' : 'Ask the browser not to clear your data when storage runs low.'}
            </p>
          </div>
        </div>
        {!persisted && <Button className="w-full" onClick={async () => setPersisted(await requestPersistentStorage())}>Protect my data</Button>}
      </Card>

      <div className="flex items-center justify-between px-2 text-xs text-stone-600 dark:text-neutral-400">
        <span>Oras v{APP_VERSION} · data stays on this device</span>
        <button className="font-semibold text-red-700 dark:text-red-400" onClick={async () => {
          if (confirm('Erase all your data on this device? Make a backup first — this cannot be undone.')) await wipeAll()
        }}>Erase data</button>
      </div>

      <Sheet open={sheet === 'about'} onClose={() => setSheet(null)} title="Your details">
        <AboutFields p={draft} set={setDraft} />
        <Button variant="primary" className="mt-6 w-full" onClick={saveProfile} disabled={!draft.name.trim()}>Save</Button>
      </Sheet>
      <Sheet open={sheet === 'hours'} onClose={() => setSheet(null)} title="Hours and schedule">
        <HoursFields p={draft} set={setDraft} />
        <Button variant="primary" className="mt-6 w-full" onClick={saveProfile}>Save</Button>
      </Sheet>
      <Toast message={toast} />
    </div>
  )
}

function Row({ icon, title, sub, onClick }: { icon: string; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 border-b border-stone-100 p-4 text-left last:border-0 hover:bg-stone-50 dark:border-neutral-800 dark:hover:bg-neutral-800/50">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-300"><Icon name={icon} /></span>
      <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{title}</b><span className="block truncate text-sm text-stone-600 dark:text-neutral-400">{sub}</span></span>
      <Icon name="chev" className="size-4 text-stone-500 dark:text-neutral-400" />
    </button>
  )
}
