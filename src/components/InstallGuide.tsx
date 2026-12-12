import { useState } from 'react'
import { promptInstall, useInstall } from '../lib/install'
import { Button, Icon, cx } from './ui'

/** The iOS "Share" glyph, so students recognise the button they need to tap. */
function ShareGlyph({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 15V3M8 7l4-4 4 4M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
    </svg>
  )
}
function Kbd({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-1.5 py-0.5 text-[13px] font-semibold text-ink dark:bg-neutral-800 dark:text-white">{children}</span>
}

/**
 * Install instructions for the student's own device.
 * Android/desktop Chrome, Edge, Brave: a real one-tap Install button.
 * iPhone/iPad: Safari's Share → Add to Home Screen, shown step by step.
 */
export function InstallGuide({ compact }: { compact?: boolean }) {
  const { canPrompt, standalone, platform } = useInstall()
  const [done, setDone] = useState(false)

  if (standalone || done) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3 text-sm text-brand-900 dark:bg-brand-900/30 dark:text-brand-200">
        <Icon name="check" className="size-5 shrink-0" /> Oras is installed. Open it from your home screen anytime, even offline.
      </div>
    )
  }

  const steps: React.ReactNode[] =
    platform === 'ios' ? [
      <>Open this page in <b>Safari</b>.</>,
      <>Tap the <Kbd><ShareGlyph className="size-3.5" />Share</Kbd> button: at the bottom of the screen, or next to the address bar.</>,
      <>Scroll down and tap <Kbd>Add to Home Screen</Kbd>, then <Kbd>Add</Kbd>.</>,
    ] : platform === 'android' ? [
      <>Tap the <Kbd>⋮</Kbd> menu at the top right of Chrome (or the menu of your browser).</>,
      <>Tap <Kbd>Install app</Kbd> or <Kbd>Add to Home screen</Kbd>.</>,
      <>Tap <Kbd>Install</Kbd>. Oras appears with your other apps.</>,
    ] : [
      <>In Chrome or Edge, click the <Kbd>install</Kbd> icon at the right end of the address bar.</>,
      <>Or open the browser menu and choose <Kbd>Install Oras</Kbd> (Chrome: <i>Cast, save and share</i>).</>,
    ]

  return (
    <div className={cx(compact ? 'space-y-3' : 'space-y-4')}>
      {canPrompt && (
        <Button variant="primary" className="w-full" onClick={async () => setDone(await promptInstall())}>
          <Icon name="download" className="size-4" /> Install Oras
        </Button>
      )}
      <div>
        {canPrompt && <p className="mb-2 text-xs font-semibold text-stone-400 uppercase">Or do it yourself</p>}
        <ol className="space-y-2.5">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-stone-600 dark:text-neutral-300">
              <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-[12px] font-bold text-white">{i + 1}</span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </div>
      {!compact && (
        <p className="text-xs text-stone-500 dark:text-neutral-400">
          Installed, Oras opens like a normal app and works without internet or load.
          {platform === 'ios' && ' On iPhone, Chrome and other browsers also show Add to Home Screen under Share.'}
        </p>
      )}
    </div>
  )
}
