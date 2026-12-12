import { Icon } from './ui'

/** month is "YYYY-MM" */
export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export function monthLabel(month: string) {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })
}

export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white p-1 ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/5">
      <button className="grid size-10 place-items-center rounded-xl hover:bg-stone-100 dark:hover:bg-neutral-800" onClick={() => onChange(shiftMonth(month, -1))} aria-label="Previous month"><Icon name="chevl" /></button>
      <span className="font-semibold">{monthLabel(month)}</span>
      <button className="grid size-10 place-items-center rounded-xl hover:bg-stone-100 dark:hover:bg-neutral-800" onClick={() => onChange(shiftMonth(month, 1))} aria-label="Next month"><Icon name="chev" /></button>
    </div>
  )
}
