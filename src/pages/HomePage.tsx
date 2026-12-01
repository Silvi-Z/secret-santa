import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Countdown } from '../components/Countdown'
import { GiftStack } from '../components/Decor'
import { Bokeh, Garland } from '../components/Garland'
import { Snowfall } from '../components/Snowfall'
import * as api from '../lib/api'
import { isComplete } from '../lib/status'
import { useSession } from '../lib/session'
import { isConfigured } from '../lib/supabase'
import { useAsync } from '../lib/useAsync'

/*
  "Ինչպե՞ս է աշխատում" (how it works) is hidden on purpose.
  To bring it back, render <HowItWorks /> under the countdown.

const STEPS = [
  { n: '01', text: 'Ստացիր քո անձնական հղումը և PIN-ը, ու լրացրու քո Wishlist-ը։' },
  { n: '02', text: 'Թղթով քաշիր քո Secret Santa-ի անունը։' },
  { n: '03', text: 'Դիտիր նրա Wishlist-ը և պատրաստիր անակնկալը։' },
]

function HowItWorks() {
  return (
    <section className="section">
      <div className="container">
        <header className="section__head" data-reveal>
          <p className="eyebrow">Երեք պարզ քայլ</p>
          <h2 className="section__title">Ինչպե՞ս է աշխատում</h2>
        </header>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.n} className="step" data-reveal style={{ '--i': i } as CSSProperties}>
              <span className="step__num">{s.n}</span>
              <p className="step__text">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
*/

export function HomePage() {
  const { session } = useSession()
  const people = useAsync(() => (isConfigured ? api.listParticipants() : Promise.resolve([])), [])
  const list = people.data ?? []
  const ready = list.filter(isComplete).length

  return (
    <>
      <div className="hero-wrap">
        <section className="hero">
          <Snowfall className="hero__snow" />
          <img className="hero__watermark" src="/brand/mark.png" alt="" aria-hidden="true" />
          <Bokeh />
          <Garland />

          <div className="container hero__inner">
            <div className="hero__copy">
              <p className="eyebrow eyebrow--light">Triple Consulting · Ձմեռ 2026</p>
              <h1 className="hero__title">
                <span className="hero__shine">Secret Santa</span> <span className="hero__emoji">🎁</span>
              </h1>
              <p className="hero__subtitle">Մի փոքրիկ հրաշք՝ մեծ ժպիտների համար</p>
              <p className="hero__text">
                Մեր տոնական խաղը սկսվում է այստեղ։ Կիսվիր քո ցանկություններով և օգնիր քո Secret Santa-ին ընտրել
                կատարյալ նվերը։
              </p>
              <div className="hero__actions">
                <Link to="/me" className="btn btn--white btn--lg btn--pulse">
                  {session ? 'Բացել իմ Wishlist-ը' : 'Ստեղծել իմ Wishlist-ը'}
                </Link>
                <Link to="/participants" className="btn btn--outline-white btn--lg">
                  Մասնակիցներ <span className="arrow">→</span>
                </Link>
              </div>
            </div>

            <div className="hero__art">
              <GiftStack className="hero__gifts" />
            </div>
          </div>
        </section>
      </div>

      <div className="container">
        <Countdown />
      </div>

      {list.length > 0 && (
        <section className="section joined">
          <div className="container">
            <div className="joined__inner" data-reveal>
              <div className="joined__avatars">
                {list.slice(0, 7).map((p) => (
                  <Avatar key={p.id} name={p.name} size="sm" />
                ))}
                {list.length > 7 && <span className="avatar avatar--sm avatar--more">+{list.length - 7}</span>}
              </div>
              <p className="joined__text">
                Արդեն միացել է <strong>{list.length}</strong> մասնակից, որոնցից <strong>{ready}</strong>-ի Wishlist-ը
                պատրաստ է։
              </p>
              <Link to="/participants" className="btn btn--ghost btn--sm">
                Բոլոր մասնակիցները <span className="arrow">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
