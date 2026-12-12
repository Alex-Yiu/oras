# Oras

*Oras* is Filipino for "time" and "hour". A free, offline-first web app for OJT students: one tap to time in and out, always know your hours left, and print a DTR that's ready to sign. No account, no server — data stays on the student's device.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # hours logic + backup tests (Vitest)
npm run build      # production build with offline service worker → dist/
npm run demo       # single-file demo build (no service worker) → dist-demo/index.html
```

Deploy: push to GitHub, import the repo on Vercel (framework: Vite, output: `dist`). Free.

## What's in version 1

| Feature | Where |
|---|---|
| Setup in under a minute (welcome → about you → hours) | `src/screens/Onboarding.tsx` |
| Guided app tour after setup (spotlight walkthrough of Today, Log, DTR, backup) with Skip; replay from Settings | `src/components/Tour.tsx` |
| Custom calendar: animated, swipeable, dots for logged / make-up / needs-fix / day-off; used for dates and the Log calendar view | `src/components/Calendar.tsx` |
| One smart clock button (knows your next action), live "on the clock" status, undo for mis-taps | `src/screens/Today.tsx` |
| Progress ring, hours done/left, estimated finish date (skips weekends, holidays, suspensions) | `src/screens/Today.tsx` |
| Edit/add past days, "fill with my usual schedule", optional daily work note | `src/components/DayEditor.tsx` |
| Special days: half-day, absent, holiday, suspended; weekend make-up days count toward hours with no undertime | Today chips + day editor |
| Month log as a list or calendar, with Edited / Needs fix / In progress / Make-up day badges | `src/screens/Log.tsx` |
| Printable DTR in **Civil Service Form No. 48** layout (one clear copy on screen; prints 2 copies per page or 1 copy per page, undertime columns, SATURDAY/SUNDAY rows, VERIFIED block), or an "Hours summary" layout with totals. A4, Letter or Long (8.5×13) paper, always one page | `src/screens/DTR.tsx` |
| Backup/restore as versioned JSON (shares to Drive/Messenger on phones), 7-day backup reminder, persistent-storage request | `src/screens/Settings.tsx`, `src/lib/db.ts` |
| Installable PWA, works offline. One-tap **Install** button where the browser allows it (Android/desktop), step-by-step Share → Add to Home Screen guide on iPhone, and, when opened inside Messenger/Facebook (whose built-in browsers cannot install apps), steps to open it in Safari with a Copy link button; install banner on Today, install step in the tour | `src/lib/install.ts`, `src/components/InstallGuide.tsx` |
| Light mode by default, Dark mode switch on Today and in Settings | `src/lib/theme.ts` |
| Link preview for Messenger/Facebook/Viber (`public/og.png`), using the Vercel domain at build time | `index.html`, `vite.config.ts` |

## The hours rules (`src/lib/hours.ts`)

- Each day has a morning and an afternoon session; lunch is never counted.
- Times are whole minutes; totals show as `7 h 45 m`, never rounded decimals.
- Late minutes are deducted. **Overtime counts** (leaving at 6:00 instead of 5:00 adds 1 hour, e.g. to make up a short day). **Early arrival doesn't** (time counts from the scheduled start). Each rule has its own switch.
- Absent, holiday and suspended days count as 0 and are skipped when estimating the finish date.
- A time in without a time out is flagged, never guessed.
- Times typed or changed by hand mark the day as *edited* — on screen and on the printed DTR.

All of this lives in one tested module, so changing a rule never touches the screens.

## Still to confirm with the FSUU OJT coordinator

Do early arrivals and overtime count? How are late arrivals handled? Is the small "* entered by hand" note acceptable on the CS Form 48 printout? The DTR layout is in one file and easy to adjust.

## Later (not in v1)

Weekly accomplishment report (the daily notes are already being collected), Filipino language option, Excel export, time-out reminders, coordinator view.
