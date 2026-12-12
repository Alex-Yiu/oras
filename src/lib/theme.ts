import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'oras-theme'
const listeners = new Set<() => void>()

export function getTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

/** Light is the default; dark only when the student picks it. */
export function setTheme(t: Theme) {
  document.documentElement.classList.toggle('dark', t === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0a0a0a' : '#f5f5f4')
  try { localStorage.setItem(KEY, t) } catch { /* private mode */ }
  listeners.forEach((l) => l())
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const t = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, getTheme, () => 'light' as Theme)
  return [t, setTheme]
}
