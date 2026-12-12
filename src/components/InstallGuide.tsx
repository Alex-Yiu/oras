import { useState } from 'react'
import { inAppName, promptInstall, safariLink, useInstall } from '../lib/install'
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
/** Shown on iPhone inside Messenger/Facebook/etc., whose built-in browsers can't install web apps. */
function OpenInSafari({ inApp, compact }: { inApp: boolean; compact?: boolean }) {
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)
  const url = location.origin + '/'
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied('yes') } catch { setCopied('failed') }
    setTimeout(() => setCopied(null), 4000)
  }
  const app = inAppName()
  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {inApp && (
        <p className="rounded-2xl bg-amber-50 p-3 text-[14px] leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          You opened Oras inside <b>{app}</b>. Its built-in browser can't add apps to your home screen, so open Oras in <b>Safari</b> first.
        </p>
      )}
      <a href={safariLink(url)}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-4 text-[15px] font-semibold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.98]">
        <Icon name="compass" className="size-5" /> Open in Safari
      </a>
      <div>
        <p className="mb-2 text-xs font-semibold text-stone-400 uppercase">If nothing happens</p>
        <ol className="space-y-2.5 text-[14px] leading-relaxed text-stone-600 dark:text-neutral-300">
          {inApp && (
            <li className="flex gap-3"><Num n={1} /><span className="pt-0.5">Tap <Kbd>⋯</Kbd> at the top or bottom right of the screen, then <Kbd>Open in external browser</Kbd> or <Kbd>Open in Safari</Kbd>.</span></li>
          )}
          <li className="flex gap-3"><Num n={inApp ? 2 : 1} />
            <span className="min-w-0 flex-1 pt-0.5">Or copy the link, open <b>Safari</b>, and paste it in the address bar.
              <span className="mt-2 flex items-center gap-2">
                <span className="num min-w-0 flex-1 truncate rounded-xl bg-stone-100 px-3 py-2 text-[13px] text-ink select-all dark:bg-neutral-800 dark:text-white">{url.replace('https://', '')}</span>
                <button type="button" onClick={copy} className="shrink-0 rounded-xl bg-stone-100 px-3 py-2 text-[13px] font-semibold text-brand-700 hover:bg-stone-200 dark:bg-neutral-800 dark:text-brand-400">
                  {copied === 'yes' ? 'Copied!' : 'Copy link'}
                </button>
              </span>
              {copied === 'failed' && <span className="mt-1 block text-xs text-stone-500">Couldn't copy here. Press and hold the link above to copy it.</span>}
            </span>
          </li>
        </ol>
      </div>
    </div>
  )
}
function Num({ n }: { n: number }) {
  return <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-[12px] font-bold text-white">{n}</span>
}

export function InstallGuide({ compact }: { compact?: boolean }) {
  const { canPrompt, standalone, platform, iosBrowser } = useInstall()
  const [done, setDone] = useState(false)

  if (standalone || done) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3 text-sm text-brand-900 dark:bg-brand-900/30 dark:text-brand-200">
        <Icon name="check" className="size-5 shrink-0" /> Oras is installed. Open it from your home screen anytime, even offline.
      </div>
    )
  }

  // iPhone inside Messenger/Facebook/etc.: get to Safari first.
  if (platform === 'ios' && iosBrowser === 'inapp') return <OpenInSafari inApp compact={compact} />

  const steps: React.ReactNode[] =
    platform === 'ios' && iosBrowser === 'other' ? [
      <>Tap the <Kbd><ShareGlyph className="size-3.5" />Share</Kbd> button in the address bar (top or bottom of the screen).</>,
      <>Tap <Kbd>Add to Home Screen</Kbd> (you may need to tap <Kbd>More</Kbd> first), then <Kbd>Add</Kbd>.</>,
    ] : platform === 'ios' ? [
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
              <Num n={i + 1} />
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </div>
      {platform === 'ios' && iosBrowser === 'other' && (
        <p className="text-[13px] text-stone-500 dark:text-neutral-400">
          Don't see it? <a href={safariLink(location.origin + '/')} className="font-semibold text-brand-700 underline underline-offset-2 dark:text-brand-400">Open Oras in Safari</a> and add it from there.
        </p>
      )}
      {!compact && (
        <p className="text-xs text-stone-500 dark:text-neutral-400">
          Installed, Oras opens like a normal app and works without internet or load.
        </p>
      )}
    </div>
  )
}
