import { useEffect } from 'react'

/**
 * Scroll-reveal: any element with a `data-reveal` attribute gets `data-in`
 * the first time it scrolls into view. CSS does the animation.
 * New elements (e.g. after data loads) are picked up automatically.
 */
export function useRevealObserver() {
  useEffect(() => {
    const selector = '[data-reveal]:not([data-in])'
    const show = (el: Element) => el.setAttribute('data-in', '')

    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll(selector).forEach(show)
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            show(e.target)
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.12 },
    )

    const scan = () => document.querySelectorAll(selector).forEach((el) => io.observe(el))
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [])
}
