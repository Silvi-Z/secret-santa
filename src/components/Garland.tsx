import type { CSSProperties } from 'react'

/** Bulb colour classes, cycled along a strand. */
const COLORS = ['', 'light--blue', 'light--warm', 'light--lav', '', 'light--blue', 'light--warm']

interface StrandOpts {
  swags: number
  top: number // rope height at the hooks (of 80)
  sag: number // lowest point of each swag (of 80)
  step: number // % between bulbs
  size: number // bulb px
  delay: number // s
  shift: number // colour offset
}

const HERO_FRONT: StrandOpts = { swags: 2, top: 6, sag: 62, step: 2.2, size: 6, delay: 0.1, shift: 0 }
const HERO_BACK: StrandOpts = { swags: 3, top: 2, sag: 40, step: 2.6, size: 4, delay: 0.5, shift: 3 }
const CLOSING: StrandOpts = { swags: 4, top: 4, sag: 46, step: 1.8, size: 5, delay: 0, shift: 1 }

/** Rope made of quadratic swags whose lowest point is `sag`. Returns the path and y(x%) as a fraction. */
function rope({ swags, top, sag }: StrandOpts) {
  const control = sag * 2 - top
  const y = (x: number) => {
    const seg = 100 / swags
    const t = Math.min(x % seg, seg) / seg
    return ((1 - t) ** 2 * top + 2 * (1 - t) * t * control + t ** 2 * top) / 80
  }
  const d = Array.from({ length: swags }, (_, i) => {
    const w = 1200 / swags
    const x0 = i * w
    return `${i === 0 ? `M${x0},${top}` : ''} Q${x0 + w / 2},${control} ${x0 + w},${top}`
  }).join(' ')
  return { y, d }
}

function Strand(o: StrandOpts) {
  const { y, d } = rope(o)
  const bulbs: { x: number; n: number }[] = []
  for (let x = o.step / 2, n = 0; x < 100; x += o.step, n++) bulbs.push({ x, n })

  return (
    <div className="strand">
      <svg className="garland__rope" style={{ '--rd': `${o.delay}s` } as CSSProperties} viewBox="0 0 1200 80" preserveAspectRatio="none">
        <path d={d} />
      </svg>
      {bulbs.map(({ x, n }) => (
        <span
          key={n}
          className={`light ${COLORS[(n + o.shift) % COLORS.length]}`}
          style={
            {
              left: `${x}%`,
              top: `${y(x) * 100}%`,
              '--s': `${o.size + (n % 3 === 0 ? 1 : 0)}px`,
              '--d': `${o.delay + 0.2 + (x / 100) * 1.4}s`,
              '--g': `${((n * 7) % 10) * 0.25}s`,
              '--gd': `${1.8 + (n % 4) * 0.5}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

/** Christmas bauble drawn like the 3C mark: a ball cut into segments. */
export function Bauble({ size, fill, cut }: { size: number; fill: string; cut: string }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 40 50" aria-hidden="true">
      <rect x="15" y="0" width="10" height="6" rx="1.5" fill="#fff" />
      <circle cx="20" cy="29" r="19" fill={fill} />
      <circle cx="20" cy="29" r="7" fill={cut} />
      <path d="M20 10v12M20 36v12M1 29h12M27 29h12" stroke={cut} strokeWidth="2.4" />
    </svg>
  )
}

const BAUBLES = [
  { x: 6, len: 12, size: 20, fill: '#ffffff', wide: false },
  { x: 17, len: 12, size: 22, fill: '#c9ceff', wide: true },
  { x: 29, len: 8, size: 18, fill: '#9aa3ff', wide: true },
  { x: 71, len: 14, size: 22, fill: '#ffffff', wide: true },
  { x: 83, len: 20, size: 18, fill: '#c9ceff', wide: true },
  { x: 94, len: 12, size: 22, fill: '#9aa3ff', wide: false },
]

/** Hero decoration: two layered strands of lights + hanging baubles. */
export function Garland() {
  const front = rope(HERO_FRONT)
  return (
    <>
      <div className="garland garland--back" aria-hidden="true">
        <Strand {...HERO_BACK} />
      </div>
      <div className="garland" aria-hidden="true">
        <Strand {...HERO_FRONT} />
        {BAUBLES.map((b, i) => (
          <span
            key={b.x}
            className={`hang${b.wide ? ' hang--wide' : ''}`}
            style={{ left: `${b.x}%`, top: `${front.y(b.x) * 100}%`, '--d': `${0.6 + i * 0.15}s`, '--len': `${b.len}px` } as CSSProperties}
          >
            <span className="hang__string" />
            <Bauble size={b.size} fill={b.fill} cut="#0a15b0" />
          </span>
        ))}
      </div>
    </>
  )
}

/** A single strand for the closing band. */
export function ClosingLights() {
  return (
    <div className="garland garland--closing" aria-hidden="true">
      <Strand {...CLOSING} />
    </div>
  )
}

/** Soft out-of-focus lights floating in the hero. */
export function Bokeh() {
  return (
    <div className="bokeh" aria-hidden="true">
      {Array.from({ length: 18 }, (_, b) => {
        const size = 10 + ((b * 37) % 28)
        return (
          <span
            key={b}
            className={b % 3 === 0 ? 'b' : undefined}
            style={
              {
                width: size,
                height: size,
                left: `${((b * 53) % 97) + 2}%`,
                top: `${18 + ((b * 29) % 78)}%`,
                '--t': `${5 + (b % 5)}s`,
                '--dl': `${-(b * 0.7)}s`,
              } as CSSProperties
            }
          />
        )
      })}
    </div>
  )
}
