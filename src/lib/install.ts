import { useSyncExternalStore } from 'react'

interface InstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: InstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

// Must be registered as early as possible: browsers fire this once, soon after load.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallPromptEvent; emit() })
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; emit() })
}

export type Platform = 'ios' | 'android' | 'desktop'
export function platform(): Platform {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  return 'desktop'
}
/**
 * Which browser an iPhone student is in.
 * - safari: can Add to Home Screen
 * - other: Chrome/Edge/Firefox for iOS (can also add to home screen on iOS 16.4+)
 * - inapp: Messenger, Facebook, Instagram, etc. built-in browsers, which can't install apps
 */
export type IosBrowser = 'safari' | 'other' | 'inapp'
export function iosBrowser(ua = navigator.userAgent): IosBrowser {
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\/|musical_ly|BytedanceWebview|TikTok|Twitter|Snapchat|GSA\/|MicroMessenger|Viber/i.test(ua)) return 'inapp'
  if (/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|YaBrowser/i.test(ua)) return 'other'
  if (!/Safari\//.test(ua)) return 'inapp' // a plain web view inside another app
  return 'safari'
}
export function inAppName(ua = navigator.userAgent): string {
  if (/Messenger/i.test(ua)) return 'Messenger'
  if (/Instagram/i.test(ua)) return 'Instagram'
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return 'Facebook'
  if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return 'TikTok'
  if (/Line\//i.test(ua)) return 'LINE'
  if (/Viber/i.test(ua)) return 'Viber'
  if (/GSA\//.test(ua)) return 'the Google app'
  return 'this app'
}
/** Unofficial link format that asks iOS to open the page in Safari (works on iOS 15, 17, 18+; not iOS 16). */
export function safariLink(url = location.href): string {
  return 'x-safari-' + url
}

export function isStandalone(): boolean {
  return installed || window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

/** Opens the browser's own install dialog. Returns true if the student accepted. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const e = deferred
  deferred = null
  emit()
  await e.prompt()
  const { outcome } = await e.userChoice
  if (outcome === 'accepted') { installed = true; emit() }
  return outcome === 'accepted'
}

interface InstallState { canPrompt: boolean; standalone: boolean; platform: Platform; iosBrowser: IosBrowser }
let snapshot: InstallState | null = null
function getSnapshot(): InstallState {
  const next = { canPrompt: !!deferred, standalone: isStandalone(), platform: platform(), iosBrowser: iosBrowser() }
  if (!snapshot || snapshot.canPrompt !== next.canPrompt || snapshot.standalone !== next.standalone) snapshot = next
  return snapshot
}
export function useInstall(): InstallState {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, getSnapshot, getSnapshot)
}
