/** Decorative SVGs in the Triple Consulting palette. All are aria-hidden. */
import type { CSSProperties } from 'react'

interface Props {
  className?: string
  size?: number
  style?: CSSProperties
}

export function Star({ className, size = 14, style }: Props) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0z" fill="currentColor" />
    </svg>
  )
}

export function Snowflake({ className, size = 18 }: Props) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
      <path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.6 10.2L7 9.3 6.1 5.9M17.9 18.1L17 14.7l3.4-.9M3.6 13.8L7 14.7l-.9 3.4M17.9 5.9L17 9.3l3.4.9" />
    </svg>
  )
}

/** Bauble cut into segments like the 3C mark; colour comes from `currentColor`. */
export function Ornament({ className, size = 34 }: Props) {
  return (
    <svg className={className} width={size} height={size * 1.25} viewBox="0 0 40 50" aria-hidden="true">
      <rect x="15" y="0" width="10" height="6" rx="1.5" fill="var(--lav)" />
      <circle cx="20" cy="29" r="19" fill="currentColor" />
      <circle cx="20" cy="29" r="7" fill="#fff" />
      <path d="M20 10v12M20 36v12M1 29h12M27 29h12" stroke="#fff" strokeWidth="2.4" />
    </svg>
  )
}

/** Hero illustration: three wrapped presents with a gift tag. */
export function GiftStack({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 380 340" role="img" aria-label="Նվերներ" fill="none">
      <ellipse cx="190" cy="318" rx="150" ry="12" fill="#030744" opacity=".35" />

      {/* tall back box — lavender, white ribbon */}
      <g className="gift-box gift-box--back">
        <rect x="180" y="100" width="122" height="208" rx="10" fill="#c9ceff" />
        <rect x="232" y="100" width="18" height="208" fill="#fff" />
        <rect x="172" y="84" width="138" height="26" rx="8" fill="#dde0ff" />
        <rect x="232" y="84" width="18" height="26" fill="#fff" />
        <path className="gift-bow gift-bow--back" d="M241 84c-14-26-44-32-40-12 3 12 26 12 40 12zm0 0c14-26 44-32 40-12-3 12-26 12-40 12z" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      </g>

      {/* front box — white, bright-blue ribbon */}
      <g className="gift-box gift-box--front">
        <rect x="58" y="172" width="156" height="136" rx="10" fill="#fff" />
        <rect x="126" y="172" width="20" height="136" fill="#3d4af0" />
        <rect x="50" y="156" width="172" height="26" rx="8" fill="#eef0ff" />
        <rect x="126" y="156" width="20" height="26" fill="#3d4af0" />
        <path className="gift-bow" d="M136 156c-16-22-48-24-42-6 4 10 28 6 42 6zm0 0c16-22 48-24 42-6-4 10-28 6-42 6z" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      </g>

      {/* small box — light blue */}
      <g className="gift-box gift-box--small">
        <rect x="232" y="244" width="84" height="64" rx="8" fill="#9aa3ff" />
        <rect x="267" y="244" width="14" height="64" fill="#fff" />
        <rect x="232" y="269" width="84" height="14" fill="#fff" />
      </g>

      {/* gift tag */}
      <g className="gift-tag" transform="rotate(-14 60 130)">
        <path d="M26 118h52l13 12-13 12H26z" fill="#fff" />
        <circle cx="80" cy="130" r="3" fill="#0a15b0" />
        <path d="M36 127h30M36 134h18" stroke="#0a15b0" strokeWidth="2" strokeLinecap="round" opacity=".55" />
      </g>
      <path d="M84 134c16 10 28 18 42 22" stroke="#fff" strokeWidth="1" strokeDasharray="2 4" opacity=".7" />

      <path className="sparkle" d="M336 46c.4 4.6 4 8.2 8.6 8.6-4.6.4-8.2 4-8.6 8.6-.4-4.6-4-8.2-8.6-8.6 4.6-.4 8.2-4 8.6-8.6z" fill="#fff" />
      <path className="sparkle sparkle--2" d="M92 52c.3 3.4 3 6.1 6.4 6.4-3.4.3-6.1 3-6.4 6.4-.3-3.4-3-6.1-6.4-6.4 3.4-.3 6.1-3 6.4-6.4z" fill="#9aa3ff" />
      <path className="sparkle sparkle--3" d="M150 18c.2 2.4 2.1 4.3 4.5 4.5-2.4.2-4.3 2.1-4.5 4.5-.2-2.4-2.1-4.3-4.5-4.5 2.4-.2 4.3-2.1 4.5-4.5z" fill="#fff" />
    </svg>
  )
}

/** Small gift used as an image placeholder in wishlist cards. */
export function GiftPlaceholder({ className, variant = 0 }: Props & { variant?: number }) {
  const palettes = [
    { box: '#0a15b0', lid: '#1b28d6', ribbon: '#ffffff' },
    { box: '#ffffff', lid: '#eef0ff', ribbon: '#3d4af0' },
    { box: '#9aa3ff', lid: '#b3baff', ribbon: '#ffffff' },
  ]
  const p = palettes[variant % palettes.length]
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" fill="none">
      <ellipse cx="60" cy="106" rx="40" ry="5" fill="#0a15b0" opacity=".1" />
      <rect x="24" y="48" width="72" height="56" rx="6" fill={p.box} />
      <rect x="18" y="38" width="84" height="16" rx="5" fill={p.lid} />
      <rect x="55" y="38" width="10" height="66" fill={p.ribbon} />
      <path d="M60 38c-8-14-26-16-22-6 2 6 14 6 22 6zm0 0c8-14 26-16 22-6-2 6-14 6-22 6z" stroke={variant % 3 === 1 ? '#3d4af0' : '#0a15b0'} strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  )
}

/** A short blue accent bar under section titles. */
export function Divider() {
  return (
    <div className="divider" aria-hidden="true">
      <span />
      <Star size={10} />
      <span />
    </div>
  )
}
