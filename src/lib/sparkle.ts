/** A small burst of gold stars at a screen position. Skipped for reduced-motion users. */
export function sparkleBurst(x: number, y: number, count = 16) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const wrap = document.createElement('div')
  wrap.className = 'burst'
  wrap.style.left = `${x}px`
  wrap.style.top = `${y}px`

  for (let i = 0; i < count; i++) {
    const p = document.createElement('span')
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4
    const dist = 46 + Math.random() * 60
    p.className = `burst__p${i % 5 === 0 ? ' burst__p--b' : i % 7 === 0 ? ' burst__p--g' : ''}`
    p.textContent = i % 3 === 0 ? '•' : '✦'
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`)
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 20}px`)
    p.style.setProperty('--r', `${Math.random() * 240 - 120}deg`)
    p.style.setProperty('--s', `${9 + Math.random() * 9}px`)
    p.style.setProperty('--d', `${Math.random() * 120}ms`)
    wrap.append(p)
  }

  document.body.append(wrap)
  setTimeout(() => wrap.remove(), 1400)
}
