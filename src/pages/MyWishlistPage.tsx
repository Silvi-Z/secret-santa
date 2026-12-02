import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Divider, Star } from '../components/Decor'
import { Field } from '../components/Field'
import { GiftCard } from '../components/GiftCard'
import { ItemFormModal } from '../components/ItemFormModal'
import { LoginForm } from '../components/LoginForm'
import { Modal } from '../components/Modal'
import { EmptyState, ErrorState, FormMessage, Loader } from '../components/States'
import * as api from '../lib/api'
import { useChats } from '../lib/chats'
import { useSession, type Session } from '../lib/session'
import { sparkleBurst } from '../lib/sparkle'
import type { ItemInput, Participant, ProfileInput, WishlistItem } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { hasErrors, validateProfile, type Errors } from '../lib/validation'

export function MyWishlistPage() {
  const { session } = useSession()
  const [params] = useSearchParams()
  const invited = params.get('u')
  // A personal link for someone else (e.g. a shared computer) shows that person's sign-in.
  const showEditor = session && (!invited || invited === session.id)
  return showEditor ? <Editor session={session} /> : <SignIn invitedId={invited} />
}

/* ------------------------------------------------------------------ */
/*  Not signed in                                                      */
/* ------------------------------------------------------------------ */

function SignIn({ invitedId }: { invitedId: string | null }) {
  const navigate = useNavigate()
  const { data, error, loading, reload } = useAsync(api.listParticipants, [])
  const invited = invitedId ? data?.find((p) => p.id === invitedId) : undefined
  const done = () => navigate('/me', { replace: true })

  return (
    <section className="section page">
      <div className="container container--narrow">
        <header className="section__head">
          {invited ? (
            <>
              <div className="signin-avatar">
                <Avatar name={invited.name} size="lg" />
              </div>
              <p className="eyebrow">
                <Star size={10} /> Բարի գալուստ
              </p>
              <h1 className="section__title">Բարև, {invited.name.split(/\s+/)[0]}</h1>
              <Divider />
              <p className="section__lead">Գրիր քո PIN-ը, և սկսենք լրացնել քո Wishlist-ը։</p>
            </>
          ) : (
            <>
              <p className="eyebrow">Իմ Wishlist-ը</p>
              <h1 className="section__title">Մուտք</h1>
              <Divider />
            </>
          )}
        </header>

        <div className="card">
          {loading ? (
            <Loader />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : invited ? (
            <LoginForm key={invited.id} participantId={invited.id} onSuccess={done} />
          ) : data && data.length > 0 ? (
            <LoginForm participants={data} onSuccess={done} />
          ) : (
            <EmptyState title="Դեռ մասնակիցներ չկան">Կազմակերպիչը շուտով կավելացնի բոլորին։</EmptyState>
          )}
        </div>

        {invited && (
          <p className="owner-hint">
            Սա դու չե՞ս։ <Link to="/me">Ընտրել այլ անուն</Link>
          </p>
        )}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/*  Signed in — the owner's editor                                     */
/* ------------------------------------------------------------------ */

function Editor({ session }: { session: Session }) {
  const { expire, signOut } = useSession()

  const { data, error, loading, reload, setData } = useAsync(async () => {
    const [participant, items] = await Promise.all([api.getParticipant(session.id), api.getItems(session.id)])
    return { participant, items }
  }, [session.id])

  // Nothing written yet → greet them like a first visit.
  const welcome = Boolean(data?.participant && data.items.length === 0 && !data.participant.note)

  const [itemModal, setItemModal] = useState<{ open: boolean; item: WishlistItem | null }>({ open: false, item: null })
  const [toDelete, setToDelete] = useState<WishlistItem | null>(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)

  // The participant was removed from the database — forget the stale session.
  useEffect(() => {
    if (!loading && data && !data.participant) expire()
  }, [loading, data, expire])

  // A little celebration on a first visit.
  useEffect(() => {
    if (!welcome) return
    const t = setTimeout(() => sparkleBurst(window.innerWidth / 2, 190, 22), 500)
    return () => clearTimeout(t)
  }, [welcome])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 2600)
    return () => clearTimeout(t)
  }, [flash])

  /** Run a write; on an expired token, drop the session (user lands on sign-in). */
  async function guarded<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn()
    } catch (e) {
      if (api.isAuthError(e)) expire()
      throw e
    }
  }

  async function refreshItems() {
    const items = await api.getItems(session.id)
    setData((d) => (d ? { ...d, items } : d))
  }

  async function saveItem(input: ItemInput) {
    const editing = itemModal.item
    await guarded<unknown>(() =>
      editing ? api.updateItem(session.token, editing.id, input) : api.addItem(session.token, input),
    )
    await refreshItems()
    setFlash(editing ? 'Նվերը թարմացվեց' : 'Նվերն ավելացվեց')
    if (!editing) sparkleBurst(window.innerWidth / 2, window.innerHeight - 70)
  }

  async function confirmDelete() {
    if (!toDelete) return
    await guarded(() => api.deleteItem(session.token, toDelete.id))
    setData((d) => (d ? { ...d, items: d.items.filter((i) => i.id !== toDelete.id) } : d))
    setToDelete(null)
    setFlash('Նվերը ջնջվեց')
  }

  async function saveProfile(p: ProfileInput) {
    await guarded(() => api.updateProfile(session.token, p))
    setData((d) =>
      d?.participant
        ? { ...d, participant: { ...d.participant, name: p.name.trim(), note: p.note.trim() || null } }
        : d,
    )
  }

  if (loading) return <Loader />
  if (error)
    return (
      <div className="container section">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  if (!data?.participant) return <Loader />

  const { participant: me, items } = data
  const firstName = me.name.split(/\s+/)[0]

  return (
    <section className="section page">
      <div className="container">
        <header className="profile">
          <Avatar name={me.name} size="lg" />
          <p className="eyebrow">
            <Star size={10} /> {welcome ? 'Բարի գալուստ' : 'Իմ Wishlist-ը'}
          </p>
          <h1 className="section__title">{welcome ? `Ուրախ ենք, ${firstName}` : me.name}</h1>
          <Divider />
          <div className="profile__actions">
            <ShareButton id={me.id} />
            <Link to={`/w/${me.id}`} className="btn btn--ghost btn--sm">
              Դիտել ինչպես մյուսները
            </Link>
            <button className="btn btn--ghost btn--sm" onClick={() => setProfileOpen(true)}>
              Պրոֆիլ
            </button>
            <button className="btn btn--link btn--sm" onClick={() => signOut()}>
              Ելք
            </button>
          </div>
        </header>

        <ChatsBanner />

        <NoteEditor participant={me} onSave={saveProfile} />

        <div className="section__sub">
          <h2 className="subhead">Նվերների գաղափարներ</h2>
          {items.length > 0 && <span className="count-chip">{items.length}</span>}
          <button className="btn btn--primary btn--sm section__sub-action" onClick={() => setItemModal({ open: true, item: null })}>
            + Ավելացնել նվեր
          </button>
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="Քո Wishlist-ը դեռ դատարկ է"
            action={
              <button className="btn btn--primary" onClick={() => setItemModal({ open: true, item: null })}>
                Ավելացնել առաջին նվերը
              </button>
            }
          >
            Ավելացրու մի քանի գաղափար՝ գրքեր, աքսեսուարներ, փոքրիկ հաճելի բաներ։ Որքան շատ տարբերակ, այնքան հեշտ է քո
            Santa-ի համար։
          </EmptyState>
        ) : (
          <div className="gifts">
            {items.map((item, i) => (
              <GiftCard
                key={item.id}
                item={item}
                index={i}
                onEdit={() => setItemModal({ open: true, item })}
                onDelete={() => setToDelete(item)}
              />
            ))}
            <button className="gift-add" data-reveal="scale" onClick={() => setItemModal({ open: true, item: null })}>
              <span className="gift-add__plus">+</span>
              <span>Ավելացնել ևս մեկը</span>
            </button>
          </div>
        )}
      </div>

      <ItemFormModal
        open={itemModal.open}
        item={itemModal.item}
        onClose={() => setItemModal((m) => ({ ...m, open: false }))}
        onSubmit={saveItem}
      />

      <ConfirmDelete item={toDelete} onCancel={() => setToDelete(null)} onConfirm={confirmDelete} />

      <ProfileModal open={profileOpen} participant={me} onClose={() => setProfileOpen(false)} onSave={saveProfile} />

      {flash && (
        <div className="toast" role="status">
          <Star className="toast__star" size={12} />
          {flash}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */

function NoteEditor({ participant, onSave }: { participant: Participant; onSave: (p: ProfileInput) => Promise<void> }) {
  const [note, setNote] = useState(participant.note ?? '')
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)
  const dirty = note.trim() !== (participant.note ?? '').trim()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (note.length > 600) return setError('Առավելագույնը 600 նիշ։')
    setState('saving')
    setError(null)
    try {
      await onSave({ name: participant.name, note })
      setState('saved')
    } catch (err) {
      setError((err as Error).message)
      setState('idle')
    }
  }

  return (
    <form className="letter letter--edit" onSubmit={submit} data-reveal>
      <label htmlFor="note" className="letter__label">
        Մի փոքրիկ հուշում իմ Secret Santa-ին…
      </label>
      <textarea
        id="note"
        className="letter__input"
        rows={4}
        maxLength={600}
        placeholder={'Օր.՝ Շատ եմ սիրում գրքեր։\nՍիրում եմ մինիմալիստական աքսեսուարներ։\nԻմ սիրելի գույներն են բեժն ու բորդոն։'}
        value={note}
        onChange={(e) => {
          setNote(e.target.value)
          setState('idle')
        }}
      />
      <div className="letter__foot">
        <span className="letter__count">{note.length}/600</span>
        {error && <FormMessage tone="error">{error}</FormMessage>}
        {state === 'saved' && !dirty && <span className="letter__saved">Պահպանված է ✓</span>}
        <button type="submit" className="btn btn--primary btn--sm" disabled={!dirty || state === 'saving'}>
          {state === 'saving' ? 'Պահպանվում է…' : 'Պահպանել հուշումը'}
        </button>
      </div>
    </form>
  )
}

function ChatsBanner() {
  const { hasChats, unread } = useChats()
  if (!hasChats) return null
  return (
    <div className="banner banner--chat">
      <span>{unread > 0 ? `🎅 Դու ունես ${unread} նոր նամակ` : '🎅 Քո Սանտայի և թոռնիկի հետ նամակները'}</span>
      <Link to="/chat" className="btn btn--primary btn--sm">
        Բացել նամակները
      </Link>
    </div>
  )
}

function ShareButton({ id }: { id: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    const url = `${window.location.origin}/w/${id}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Պատճենիր հղումը՝', url)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button className="btn btn--ghost btn--sm" onClick={copy}>
      {copied ? 'Պատճենված է ✓' : 'Պատճենել հղումը'}
    </button>
  )
}

function ConfirmDelete({ item, onCancel, onConfirm }: { item: WishlistItem | null; onCancel: () => void; onConfirm: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function go() {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={Boolean(item)} title="Ջնջե՞լ նվերը" onClose={onCancel}>
      <p className="modal__text">
        «{item?.title}»-ը կհեռացվի քո Wishlist-ից։ Այս գործողությունը հնարավոր չէ հետ շրջել։
      </p>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <div className="form__actions">
        <button className="btn btn--ghost" onClick={onCancel}>
          Չեղարկել
        </button>
        <button className="btn btn--danger" onClick={go} disabled={busy}>
          {busy ? 'Ջնջվում է…' : 'Ջնջել'}
        </button>
      </div>
    </Modal>
  )
}

function ProfileModal({
  open,
  participant,
  onClose,
  onSave,
}: {
  open: boolean
  participant: Participant
  onClose: () => void
  onSave: (p: ProfileInput) => Promise<void>
}) {
  return (
    <Modal open={open} title="Իմ պրոֆիլը" onClose={onClose}>
      <ProfileForm participant={participant} onClose={onClose} onSave={onSave} />
    </Modal>
  )
}

function ProfileForm({
  participant,
  onClose,
  onSave,
}: {
  participant: Participant
  onClose: () => void
  onSave: (p: ProfileInput) => Promise<void>
}) {
  const [values, setValues] = useState<ProfileInput>(() => ({
    name: participant.name,
    note: participant.note ?? '',
  }))
  const [errors, setErrors] = useState<Errors<ProfileInput>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = validateProfile(values)
    setErrors(errs)
    if (hasErrors(errs)) return
    setBusy(true)
    setError(null)
    try {
      // Keep the note as currently saved; it has its own editor.
      await onSave({ ...values, note: participant.note ?? '' })
      onClose()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
        <div className="join-preview">
          <Avatar name={values.name || '✦'} size="lg" />
        </div>
        <Field
          label="Անուն Ազգանուն"
          value={values.name}
          maxLength={60}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          error={errors.name}
        />
        {error && <FormMessage tone="error">{error}</FormMessage>}
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Չեղարկել
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Պահպանվում է…' : 'Պահպանել'}
          </button>
        </div>
      </form>
  )
}
