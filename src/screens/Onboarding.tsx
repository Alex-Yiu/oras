import { useState } from 'react'
import { APP_VERSION, db, importBackup, requestPersistentStorage } from '../lib/db'
import type { Profile } from '../lib/types'
import { AboutFields, DEFAULT_PROFILE, HoursFields } from '../components/ProfileForm'
import { Button, Icon, Logo, cx } from '../components/ui'

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [p, setP] = useState<Profile>(DEFAULT_PROFILE)
  const [error, setError] = useState('')

  const finish = async () => {
    await db.profile.put({ ...p, name: p.name.trim() })
    await db.meta.put({ id: 'meta', appVersion: APP_VERSION, lastBackupAt: null })
    requestPersistentStorage()
  }
  const restore = async (file?: File) => {
    if (!file) return
    try { await importBackup(JSON.parse(await file.text())) } catch (e) { setError((e as Error).message) }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 [&_input]:bg-white [&_textarea]:bg-white [&_button[aria-expanded]]:bg-white dark:[&_input]:bg-neutral-900 dark:[&_button[aria-expanded]]:bg-neutral-900 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {step > 0 && (
        <div className="mb-8 flex items-center gap-3">
          <button onClick={() => setStep(step - 1)} className="grid size-10 place-items-center rounded-full bg-white shadow-sm dark:bg-neutral-900" aria-label="Back">
            <Icon name="chevl" className="size-5" />
          </button>
          <div className="flex flex-1 gap-1.5">
            {[1, 2].map((i) => <div key={i} className={cx('h-1.5 flex-1 rounded-full transition', i <= step ? 'bg-brand-600' : 'bg-stone-200 dark:bg-neutral-800')} />)}
          </div>
        </div>
      )}

      {step === 0 && (
        <div className="rise flex flex-1 flex-col">
          <div className="flex-1 pt-8">
            <Logo className="mb-10" />
            <h1 className="text-[32px] leading-tight font-bold tracking-tight">Your OJT hours,<br />counted right.</h1>
            <p className="mt-3 text-[17px] text-stone-600 dark:text-neutral-400">Tap in, tap out, and print a DTR that's ready to sign.</p>
            <ul className="mt-8 space-y-4">
              {[
                ['clock', 'One tap to time in and out', 'Lunch breaks and late minutes handled for you.'],
                ['flag', 'Always know your hours left', 'With an estimated finish date that skips holidays.'],
                ['shield', 'Private and offline', 'No account. Your data stays on this device.'],
              ].map(([icon, t, d]) => (
                <li key={t} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200"><Icon name={icon} /></span>
                  <span><b className="block font-semibold">{t}</b><span className="text-sm text-stone-600 dark:text-neutral-400">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <Button variant="primary" className="mt-10 min-h-14 text-base" onClick={() => setStep(1)}>Get started</Button>
          <label className="mt-3 block cursor-pointer text-center text-sm font-semibold text-brand-700 dark:text-brand-400">
            I have a backup file
            <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => restore(e.target.files?.[0])} />
          </label>
          {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}
        </div>
      )}

      {step === 1 && (
        <div className="rise flex flex-1 flex-col">
          <h1 className="text-2xl font-bold tracking-tight">About you</h1>
          <p className="mt-1 mb-6 text-stone-600 dark:text-neutral-400">This goes on the header of your DTR.</p>
          <div className="flex-1"><AboutFields p={p} set={setP} /></div>
          <Button variant="primary" className="mt-8 min-h-14 text-base" disabled={!p.name.trim()} onClick={() => setStep(2)}>Continue</Button>
        </div>
      )}

      {step === 2 && (
        <div className="rise flex flex-1 flex-col">
          <h1 className="text-2xl font-bold tracking-tight">Your hours</h1>
          <p className="mt-1 mb-6 text-stone-600 dark:text-neutral-400">You can change these anytime in Settings.</p>
          <div className="flex-1"><HoursFields p={p} set={setP} /></div>
          <Button variant="primary" className="mt-8 min-h-14 text-base" disabled={p.requiredMinutes <= 0 || !p.startDate} onClick={finish}>Start tracking</Button>
        </div>
      )}
    </main>
  )
}
