import { useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Divider } from '../components/Decor'
import { Field } from '../components/Field'
import { Modal } from '../components/Modal'
import { EmptyState, ErrorState, FormMessage, Loader } from '../components/States'
import * as api from '../lib/api'
import { completeLabel, isComplete } from '../lib/status'
import { sparkleBurst } from '../lib/sparkle'
import type { ParticipantSummary } from '../lib/types'
import { useAsync } from '../lib/useAsync'
import { validateName, validatePin } from '../lib/validation'

const ADMIN_KEY = 'secret-santa-admin'

function readToken() {
  try {
    return sessionStorage.getItem(ADMIN_KEY)
  } catch {
    return null
  }
}

function storeToken(t: string | null) {
  try {
    if (t) sessionStorage.setItem(ADMIN_KEY, t)
    else sessionStorage.removeItem(ADMIN_KEY)
  } catch {
    /* tab-only */
  }
}

function randomPin() {
  const a = new Uint32Array(1)
  crypto.getRandomValues(a)
  return String(a[0] % 10000).padStart(4, '0')
}

function inviteText(name: string, id: string, pin: string) {
  const first = name.trim().split(/\s+/)[0]
  const link = `${window.location.origin}/me?u=${id}`
  return `Բարև, ${first} 🎄\n\nՄեր Secret Santa-ն սկսվում է։ Գրիր քո նվերների ցանկը այստեղ՝\n${link}\n\nՔո PIN-ը՝ ${pin}`
}

export function AdminPage() {
  const [token, setToken] = useState<string | null>(readToken)

  const signIn = (t: string) => {
    storeToken(t)
    setToken(t)
  }
  const signOut = () => {
    if (token) void api.adminLogout(token).catch(() => {})
    storeToken(null)
    setToken(null)
  }

  return (
    <section className="section page">
      <div className={`container${token ? '' : ' container--narrow'}`}>
        <header className="section__head">
          <p className="eyebrow">Կազմակերպչի համար</p>
          <h1 className="section__title">Մասնակիցների կառավարում</h1>
          <Divider />
        </header>
        {token ? <AdminPanel token={token} onExpired={signOut} onSignOut={signOut} /> : <AdminLogin onSuccess={signIn} />}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

function AdminLogin({ onSuccess }: { onSuccess: (token: string) => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!password) return setError('Գրիր գաղտնաբառը։')
    setBusy(true)
    setError(null)
    try {
      onSuccess(await api.adminLogin(password))
    } catch (err) {
      setError((err as Error).message)
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card">
      <form className="form" onSubmit={submit} noValidate>
        <Field
          label="Ադմինի գաղտնաբառը"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
        />
        {error && <FormMessage tone="error">{error}</FormMessage>}
        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
          {busy ? 'Ստուգում ենք…' : 'Մուտք'}
        </button>
      </form>
    </div>
  )
}

/* ------------------------------------------------------------------ */

interface Invite {
  name: string
  id: string
  pin: string
  isNew: boolean
}

function AdminPanel({ token, onExpired, onSignOut }: { token: string; onExpired: () => void; onSignOut: () => void }) {
  const { data, error, loading, reload } = useAsync(api.listParticipants, [])
  const [invite, setInvite] = useState<Invite | null>(null)
  const [toDelete, setToDelete] = useState<ParticipantSummary | null>(null)
  const [resetting, setResetting] = useState<string | null>(null)
  const [rowError, setRowError] = useState<string | null>(null)

  /** Run an admin call; on an expired admin session, go back to the password screen. */
  async function guarded<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn()
    } catch (e) {
      if (api.isAdminAuthError(e)) onExpired()
      throw e
    }
  }

  async function create(name: string, pin: string) {
    const id = await guarded(() => api.adminCreateParticipant(token, name, pin))
    setInvite({ name: name.trim(), id, pin, isNew: true })
    reload()
    sparkleBurst(window.innerWidth / 2, window.innerHeight / 2, 20)
  }

  async function resetPin(p: ParticipantSummary) {
    const pin = randomPin()
    setResetting(p.id)
    setRowError(null)
    try {
      await guarded(() => api.adminResetPin(token, p.id, pin))
      setInvite({ name: p.name, id: p.id, pin, isNew: false })
    } catch (e) {
      setRowError((e as Error).message)
    } finally {
      setResetting(null)
    }
  }

  async function remove() {
    if (!toDelete) return
    await guarded(() => api.adminDeleteParticipant(token, toDelete.id))
    setToDelete(null)
    reload()
  }

  const list = data ?? []
  const ready = list.filter(isComplete).length

  return (
    <div className="admin">
      <AddParticipantForm onCreate={create} />

      <div className="section__sub">
        <h2 className="subhead">Մասնակիցներ</h2>
        {list.length > 0 && <span className="count-chip">{list.length}</span>}
        {list.length > 0 && (
          <span className="admin__summary">
            {ready} / {list.length} լրացրել են
          </span>
        )}
        <button className="btn btn--link btn--sm section__sub-action" onClick={onSignOut}>
          Ելք
        </button>
      </div>

      {rowError && <FormMessage tone="error">{rowError}</FormMessage>}

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState title="Դեռ մասնակիցներ չկան">Ավելացրու առաջինին վերևի ձևով։</EmptyState>
      ) : (
        <ul className="admin-list">
          {list.map((p, i) => (
            <li key={p.id} className={`admin-row${isComplete(p) ? ' admin-row--done' : ''}`} data-reveal style={{ '--i': i % 6 } as CSSProperties}>
              <Avatar name={p.name} size="sm" />
              <div className="admin-row__info">
                <Link to={`/w/${p.id}`} className="admin-row__name">
                  {p.name}
                </Link>
                <span className={`status ${isComplete(p) ? 'status--done' : 'status--pending'}`}>
                  <span className="status__dot" aria-hidden="true" />
                  {isComplete(p) ? completeLabel(p) : 'Դեռ դատարկ է'}
                </span>
              </div>
              <div className="admin-row__actions">
                <button className="btn btn--ghost btn--sm" onClick={() => resetPin(p)} disabled={resetting === p.id}>
                  {resetting === p.id ? '…' : 'Նոր PIN'}
                </button>
                <button className="btn btn--link btn--sm admin-row__delete" onClick={() => setToDelete(p)}>
                  Ջնջել
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <InviteModal invite={invite} onClose={() => setInvite(null)} />

      <ConfirmDelete participant={toDelete} onCancel={() => setToDelete(null)} onConfirm={remove} />
    </div>
  )
}

/* ------------------------------------------------------------------ */

function AddParticipantForm({ onCreate }: { onCreate: (name: string, pin: string) => Promise<void> }) {
  const [name, setName] = useState('')
  const [pin, setPin] = useState(randomPin)
  const [errors, setErrors] = useState<{ name?: string; pin?: string }>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = { name: validateName(name), pin: validatePin(pin) }
    setErrors(errs)
    if (errs.name || errs.pin) return
    setBusy(true)
    setError(null)
    try {
      await onCreate(name, pin)
      setName('')
      setPin(randomPin())
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card admin-add" onSubmit={submit} noValidate>
      <h2 className="admin-add__title">Ավելացնել մասնակից</h2>
      <div className="admin-add__fields">
        <Field
          label="Անուն Ազգանուն"
          placeholder="Օր.՝ Անի Մկրտչյան"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        <div className="admin-add__pin">
          <Field
            label="PIN"
            inputMode="numeric"
            maxLength={8}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            error={errors.pin}
          />
          <button type="button" className="icon-btn admin-add__regen" onClick={() => setPin(randomPin())} aria-label="Նոր պատահական PIN" title="Նոր պատահական PIN">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
            </svg>
          </button>
        </div>
      </div>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <button type="submit" className="btn btn--primary" disabled={busy}>
        {busy ? 'Ավելացնում ենք…' : '+ Ավելացնել'}
      </button>
    </form>
  )
}

function InviteModal({ invite, onClose }: { invite: Invite | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const text = invite ? inviteText(invite.name, invite.id, invite.pin) : ''

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* the text is selectable in the box */
    }
  }

  return (
    <Modal
      open={Boolean(invite)}
      title={invite?.isNew ? 'Մասնակիցն ավելացվեց ✨' : 'Նոր PIN'}
      onClose={() => {
        setCopied(false)
        onClose()
      }}
    >
      <p className="modal__text">
        Ուղարկիր այս հաղորդագրությունը <strong>{invite?.name}</strong>-ին։ PIN-ը պահվում է գաղտնագրված, ուստի հետո այն
        տեսնել հնարավոր չի լինի (բայց միշտ կարող ես տալ նորը)։
      </p>
      <textarea className="invite" readOnly rows={7} value={text} onFocus={(e) => e.currentTarget.select()} />
      <div className="form__actions">
        <button className="btn btn--primary" onClick={copy}>
          {copied ? 'Պատճենված է ✓' : 'Պատճենել հաղորդագրությունը'}
        </button>
      </div>
    </Modal>
  )
}

function ConfirmDelete({
  participant,
  onCancel,
  onConfirm,
}: {
  participant: ParticipantSummary | null
  onCancel: () => void
  onConfirm: () => Promise<void>
}) {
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
    <Modal open={Boolean(participant)} title="Ջնջե՞լ մասնակցին" onClose={onCancel}>
      <p className="modal__text">
        <strong>{participant?.name}</strong>-ը և նրա ամբողջ Wishlist-ը կջնջվեն։ Այս գործողությունը հնարավոր չէ հետ
        շրջել։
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
