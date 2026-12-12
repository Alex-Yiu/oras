import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Card({ className, children, tour }: { className?: string; children: ReactNode; tour?: string }) {
  return (
    <section data-tour={tour} className={cx('rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.08)] ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/5', className)}>
      {children}
    </section>
  )
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
export function Button({ variant = 'secondary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const v: Record<Variant, string> = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-900/20',
    secondary: 'bg-stone-100 text-ink hover:bg-stone-200 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700',
    ghost: 'text-brand-700 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-white/5',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300',
  }
  return (
    <button
      {...p}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-semibold transition active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
        v[variant], className,
      )}
    />
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-stone-600 dark:text-neutral-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500 dark:text-neutral-500">{hint}</span>}
    </label>
  )
}

export function Input(p: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...p}
      className={cx(
        'block min-h-12 w-full rounded-2xl border-0 bg-stone-100 px-4 text-[16px] text-ink ring-1 ring-transparent transition outline-none placeholder:text-stone-400',
        'focus:bg-white focus:ring-2 focus:ring-brand-500 dark:bg-neutral-800 dark:text-neutral-100 dark:focus:bg-neutral-900',
        p.className,
      )}
    />
  )
}

export function Segmented<T extends string>({ value, onChange, options, className, ...rest }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string; 'data-tour'?: string
}) {
  return (
    <div data-tour={rest['data-tour']} className={cx('flex flex-wrap gap-1 rounded-2xl bg-stone-100 p-1 dark:bg-neutral-800', className)} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value} type="button" role="radio" aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-9 flex-auto whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition',
            value === o.value ? 'bg-white text-ink shadow-sm dark:bg-neutral-950 dark:text-white' : 'text-stone-500 hover:text-ink dark:text-neutral-400',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-start gap-3 text-left">
      <span className="flex-1">
        <span className="block text-[15px] font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-[13px] text-stone-500 dark:text-neutral-400">{hint}</span>}
      </span>
      <span className={cx('mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition', checked ? 'bg-brand-600' : 'bg-stone-300 dark:bg-neutral-700')}>
        <span className={cx('size-6 rounded-full bg-white shadow transition', checked && 'translate-x-5')} />
      </span>
    </button>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fade absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="sheet relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px] dark:bg-neutral-900">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-stone-200 sm:hidden dark:bg-neutral-700" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-stone-100 text-stone-500 hover:text-ink dark:bg-neutral-800" aria-label="Close">
            <Icon name="x" className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Toast({ message, action, onAction }: { message: string | null; action?: string; onAction?: () => void }) {
  if (!message) return null
  return (
    <div className="no-print rise fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
      <div className="flex items-center gap-4 rounded-2xl bg-neutral-900 py-3 pr-3 pl-4 text-sm text-white shadow-xl dark:bg-white dark:text-neutral-900">
        <span>{message}</span>
        {action && <button onClick={onAction} className="rounded-lg px-2 py-1 font-semibold text-brand-200 hover:bg-white/10 dark:text-brand-700">{action}</button>}
      </div>
    </div>
  )
}

const paths: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  print: 'M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2M7 14h10v7H7z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  x: 'M18 6 6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  chev: 'm9 18 6-6-6-6',
  chevl: 'm15 18-6-6 6-6',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  cloud: 'M12 13v8M8 17l4 4 4-4M20.4 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3',
  upload: 'M12 21V9M8 13l4-4 4 4M4 4h16',
  pencil: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  check: 'M20 6 9 17l-5-5',
  sun: 'M12 4V2M12 22v-2M4.9 4.9 3.5 3.5M20.5 20.5l-1.4-1.4M4 12H2M22 12h-2M4.9 19.1l-1.4 1.4M20.5 3.5l-1.4 1.4M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  clock: 'M12 7v5l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  flag: 'M4 22V4M4 4h13l-2 4 2 4H4',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15',
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  sparkle: 'M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z',
  wand: 'M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5',
}
export function Icon({ name, className = 'size-5' }: { name: keyof typeof paths | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

/** Oras wordmark: the clock mark plus the name. */
export function Logo({ className, small }: { className?: string; small?: boolean }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <span className={cx('grid place-items-center bg-brand-600 text-white shadow-lg shadow-brand-600/30', small ? 'size-8 rounded-[11px]' : 'size-12 rounded-[16px]')}>
        <svg viewBox="0 0 24 24" className={small ? 'size-5' : 'size-7'} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
          <circle cx="12" cy="12" r="7.5" /><path d="M12 8.2V12l2.6 1.6" />
        </svg>
      </span>
      <span className={cx('font-extrabold tracking-[-0.035em]', small ? 'text-xl' : 'text-[30px]')}>Oras</span>
    </div>
  )
}
