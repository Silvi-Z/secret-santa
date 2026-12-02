import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Divider, Star } from '../components/Decor'
import { GiftCard } from '../components/GiftCard'
import { LoginForm } from '../components/LoginForm'
import { Modal } from '../components/Modal'
import { EmptyState, ErrorState, FormMessage, Loader } from '../components/States'
import * as api from '../lib/api'
import { useChats } from '../lib/chats'
import { useSession } from '../lib/session'
import { useAsync } from '../lib/useAsync'

export function WishlistPage() {
  const { id = '' } = useParams()
  const { session } = useSession()
  const navigate = useNavigate()
  const [loginOpen, setLoginOpen] = useState(false)
  const [santaLoginOpen, setSantaLoginOpen] = useState(false)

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

        {session && !mine && <SantaPanel key={p.id} grandchildId={p.id} />}

        {!session && (
          <p className="owner-hint">
            Դո՞ւ ես նրա Secret Santa-ն։{' '}
            <button className="text-btn" onClick={() => setSantaLoginOpen(true)}>
              Մուտք գործիր՝ գաղտնի նամակ գրելու համար
            </button>
          </p>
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

      <Modal open={santaLoginOpen} title="Մուտք Սանտայի համար" onClose={() => setSantaLoginOpen(false)}>
        <SantaLogin exceptId={p.id} onSuccess={() => setSantaLoginOpen(false)} />
      </Modal>
    </section>
  )
}

/**
 * Signed-in visitor and this wishlist's owner:
 * - I have no grandchild yet → write the first message (this person becomes my grandchild);
 * - this person is my grandchild → link to the chat page;
 * - I already write to someone else → nothing to show.
 */
function SantaPanel({ grandchildId }: { grandchildId: string }) {
  const { session, expire } = useSession()
  const { chats, refresh } = useChats()
  const navigate = useNavigate()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!session || !chats) return null
  const token = session.token
  const mine = chats.grandchildren[0]

  if (mine && mine.grandchild_id === grandchildId)
    return (
      <div className="banner banner--chat">
        <span>🎅 Սա քո թոռնիկն է։ Ձեր զրույցը «Նամակներ» էջում է։</span>
        <Link to="/chat" className="btn btn--primary btn--sm">
          Բացել չատը
        </Link>
      </div>
    )
  if (mine) return null

  async function submit(e: FormEvent) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || busy) return
    setBusy(true)
    setError(null)
    try {
      await api.sendAsSanta(token, grandchildId, body)
      refresh()
      navigate('/chat')
    } catch (err) {
      if (api.isAuthError(err)) expire()
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <section className="chat-panel">
      <div className="section__sub">
        <h2 className="subhead">Գաղտնի նամակ 🎅</h2>
      </div>
      <p className="chat-panel__lead">
        Գրիր որպես Secret Santa․ նա չի իմանա, թե ով ես դու։ Առաջին նամակից հետո նա կկարողանա պատասխանել, և ձեր
        զրույցը կհայտնվի «Նամակներ» էջում։ Զրույցը տեսնում եք միայն դուք երկուսով։
      </p>
      <form className="chat-card chat-first" onSubmit={submit}>
        <p className="chat-first__warn">
          <strong>Ուշադրություն․</strong> Սանտան կարող է գրել միայն մեկ մարդու՝ իր թոռնիկին։ Առաջին նամակից հետո
          ուրիշին գրել չես կարողանա։
        </p>
        <textarea
          className="chat__input"
          rows={3}
          maxLength={1000}
          placeholder="Հո-հո-հո՜… Գրիր քո հարցը կամ մաղթանքը"
          aria-label="Առաջին նամակ"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        {error && <FormMessage tone="error">{error}</FormMessage>}
        <div className="form__actions">
          <button type="submit" className="btn btn--primary btn--sm" disabled={busy || !draft.trim()}>
            {busy ? 'Ուղարկվում է…' : 'Ուղարկել որպես Սանտա'}
          </button>
        </div>
      </form>
    </section>
  )
}

function SantaLogin({ exceptId, onSuccess }: { exceptId: string; onSuccess: () => void }) {
  const { data, error, loading, reload } = useAsync(api.listParticipants, [])
  if (loading) return <Loader />
  if (error) return <ErrorState error={error} onRetry={reload} />
  return <LoginForm participants={(data ?? []).filter((x) => x.id !== exceptId)} onSuccess={onSuccess} />
}
