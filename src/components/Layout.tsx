import { useEffect, useState, type CSSProperties } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useChats } from '../lib/chats'
import { useSession } from '../lib/session'
import { useRevealObserver } from '../lib/useReveal'
import { Snowflake, Star } from './Decor'
import { ClosingLights } from './Garland'

const QUOTE = 'Christmas is better when we make each other smile.'

const CLOSING_STARS = [
  { left: '12%', top: '30%', size: 10, d: '0s' },
  { left: '22%', top: '74%', size: 7, d: '-1.3s' },
  { left: '84%', top: '70%', size: 9, d: '-2.1s' },
  { left: '70%', top: '28%', size: 6, d: '-0.6s' },
]

export function Layout() {
  const { session } = useSession()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const { unread, hasChats } = useChats()

  useRevealObserver()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Անցնել բովանդակությանը
      </a>

      <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`}>
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="Triple Consulting · Secret Santa — գլխավոր էջ">
            <img className="brand__logo" src="/brand/logo.png" alt="Triple Consulting" width={104} height={34} />
            <span className="brand__sep" aria-hidden="true" />
            <span className="brand__tag">Secret Santa</span>
          </Link>
          <nav className="nav" aria-label="Հիմնական">
            <NavLink to="/participants" className="nav__link nav__link--hide-sm">
              Մասնակիցներ
            </NavLink>
            {session && hasChats && (
              <NavLink to="/chat" className="nav__link nav__link--chat">
                Նամակներ
                {unread > 0 && (
                  <span className="nav__badge" aria-label={`${unread} չկարդացված`}>
                    {unread}
                  </span>
                )}
              </NavLink>
            )}
            <NavLink to="/me" className="btn btn--primary btn--sm">
              {session ? 'Իմ Wishlist-ը' : 'Մուտք'}
            </NavLink>
          </nav>
        </div>
      </header>

      <main id="main">
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>

      <section className="closing">
        <ClosingLights />
        <img className="closing__mark" src="/brand/mark.png" alt="" aria-hidden="true" />
        <img className="closing__mark closing__mark--2" src="/brand/mark.png" alt="" aria-hidden="true" />
        {CLOSING_STARS.map((s) => (
          <Star key={s.left} className="closing__star" size={s.size} style={{ left: s.left, top: s.top, animationDelay: s.d }} />
        ))}
        <div className="container closing__inner" data-reveal="fade">
          <Snowflake className="closing__flake" size={26} />
          <p className="closing__quote" aria-label={QUOTE}>
            {QUOTE.split(' ').map((w, i) => (
              <span key={i} className="closing__word" style={{ '--i': i } as CSSProperties} aria-hidden="true">
                {w.startsWith('smile') ? <em>{w}</em> : w}
              </span>
            ))}
          </p>
        </div>
      </section>
    </div>
  )
}
