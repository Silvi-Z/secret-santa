import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Divider, Star } from '../components/Decor'
import { GiftCard } from '../components/GiftCard'
import { LoginForm } from '../components/LoginForm'
import { Modal } from '../components/Modal'
import { EmptyState, ErrorState, Loader } from '../components/States'
import * as api from '../lib/api'
import { useSession } from '../lib/session'
import { useAsync } from '../lib/useAsync'

export function WishlistPage() {
  const { id = '' } = useParams()
  const { session } = useSession()
  const navigate = useNavigate()
  const [loginOpen, setLoginOpen] = useState(false)

  const { data, error, loading, reload } = useAsync(async () => {
    const [participant, items] = await Promise.all([api.getParticipant(id), api.getItems(id)])
    return { participant, items }
  }, [id])

  if (loading) return <Loader />
  if (error)
    return (
      <div className="container section">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  if (!data?.participant)
    return (
      <div className="container section">
        <EmptyState
          title="Wishlist-ը չի գտնվել"
          action={
            <Link to="/participants" className="btn btn--ghost">
              Դեպի մասնակիցներ
            </Link>
          }
        >
          Հնարավոր է՝ հղումը սխալ է։
        </EmptyState>
      </div>
    )

  const { participant: p, items } = data
  const mine = session?.id === p.id
  const firstName = p.name.split(/\s+/)[0]

  return (
    <section className="section page">
      <div className="container">
        <Link to="/participants" className="back-link">
          ← Բոլոր մասնակիցները
        </Link>

        <header className="profile">
          <Avatar name={p.name} size="lg" />
          <p className="eyebrow">
            <Star size={10} /> Wishlist
          </p>
          <h1 className="section__title">{p.name}</h1>
          <Divider />
        </header>

        {mine && (
          <div className="banner">
            <span>Սա քո Wishlist-ն է․ այսպես են այն տեսնում մյուսները։</span>
            <Link to="/me" className="btn btn--primary btn--sm">
              Խմբագրել
            </Link>
          </div>
        )}

        {p.note && (
          <figure className="letter" data-reveal>
            <figcaption className="letter__label">Մի փոքրիկ հուշում իմ Secret Santa-ին…</figcaption>
            <blockquote className="letter__text">{p.note}</blockquote>
            <span className="letter__sign">— {firstName}</span>
          </figure>
        )}

        <div className="section__sub">
          <h2 className="subhead">Նվերների գաղափարներ</h2>
          {items.length > 0 && <span className="count-chip">{items.length}</span>}
        </div>

        {items.length === 0 ? (
          <EmptyState title="Դեռ նվերներ չկան">
            Ստուգիր մի փոքր ուշ։ Մինչ այդ՝ գուցե հուշումը քեզ կոգեշնչի։
          </EmptyState>
        ) : (
          <div className="gifts">
            {items.map((item, i) => (
              <GiftCard key={item.id} item={item} index={i} />
            ))}
          </div>
        )}

        {!mine && (
          <p className="owner-hint">
            Սա քո՞ էջն է։{' '}
            <button className="text-btn" onClick={() => setLoginOpen(true)}>
              Մուտք գործիր՝ խմբագրելու համար
            </button>
          </p>
        )}
      </div>

      <Modal open={loginOpen} title={`Բարև, ${firstName}`} onClose={() => setLoginOpen(false)}>
        <LoginForm participantId={p.id} onSuccess={() => navigate('/me')} />
      </Modal>
    </section>
  )
}
