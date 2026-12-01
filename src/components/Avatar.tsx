const TONES = ['blue', 'bright', 'lav', 'white'] as const

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '✦'
}

function toneFor(name: string) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return TONES[h % TONES.length]
}

interface Props {
  name: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

/** Initials in a brand-coloured circle. */
export function Avatar({ name, size = 'md' }: Props) {
  return (
    <span className={`avatar avatar--${size} avatar--${toneFor(name)}`} aria-hidden="true">
      {initials(name)}
    </span>
  )
}
