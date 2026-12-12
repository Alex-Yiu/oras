import { useSyncExternalStore } from 'react'

interface InstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: InstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

// Must be registered as early as possible: browsers fire this once, soon after load.
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallPromptEvent; emit() })
window.addEventListener('appinstalled', () => { installed = true; deferred = null; emit() })

export type Platform = 'ios' | 'android' | 'desktop'
export function platform(): Platform {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  return 'desktop'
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

interface InstallState { canPrompt: boolean; standalone: boolean; platform: Platform }
let snapshot: InstallState | null = null
function getSnapshot(): InstallState {
  const next = { canPrompt: !!deferred, standalone: isStandalone(), platform: platform() }
  if (!snapshot || snapshot.canPrompt !== next.canPrompt || snapshot.standalone !== next.standalone) snapshot = next
  return snapshot
}
export function useInstall(): InstallState {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, getSnapshot, getSnapshot)
}
