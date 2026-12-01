import { useEffect, useState } from 'react'

const RAW = import.meta.env.VITE_EVENT_DATE as string | undefined
const EVENT = RAW ? new Date(RAW) : null
const VALID = EVENT && !Number.isNaN(EVENT.getTime())

// Spelled out: many browsers ship without Armenian month names and fall back to English.
const MONTHS = ['հունվարի', 'փետրվարի', 'մարտի', 'ապրիլի', 'մայիսի', 'հունիսի', 'հուլիսի', 'օգոստոսի', 'սեպտեմբերի', 'հոկտեմբերի', 'նոյեմբերի', 'դեկտեմբերի']

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return [
    { v: Math.floor(s / 86400), l: 'օր' },
    { v: Math.floor((s % 86400) / 3600), l: 'ժամ' },
    { v: Math.floor((s % 3600) / 60), l: 'րոպե' },
    { v: s % 60, l: 'վայրկյան' },
  ]
}

/** White card overlapping the bottom of the hero. Renders only when VITE_EVENT_DATE is a valid date. */
export function Countdown() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!VALID) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  if (!VALID) return null
  const e = EVENT!
  const left = e.getTime() - now
  const dateLabel = `${MONTHS[e.getMonth()]} ${e.getDate()}, ${String(e.getHours()).padStart(2, '0')}:${String(e.getMinutes()).padStart(2, '0')}`

  return (
    <section className="countdown" aria-label="Մինչև նվերների փոխանակումը" data-reveal>
      <p className="countdown__label">
        Նվերների փոխանակում · <b>{dateLabel}</b>
      </p>
      {left > 0 ? (
        <div className="countdown__grid" role="timer">
          {parts(left).map((p) => (
            <div key={p.l} className="countdown__cell">
              {/* keyed by value so each change replays the tick animation */}
              <span key={p.v} className="countdown__num">
                {String(p.v).padStart(2, '0')}
              </span>
              <span className="countdown__unit">{p.l}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="countdown__done">Տոնն արդեն այստեղ է ✨</p>
      )}
    </section>
  )
}
