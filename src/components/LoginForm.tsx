import { useState, type FormEvent } from 'react'
import * as api from '../lib/api'
import { useSession } from '../lib/session'
import type { ParticipantSummary } from '../lib/types'
import { validatePin } from '../lib/validation'
import { Field } from './Field'
import { FormMessage } from './States'
import { UserSelect } from './UserSelect'

interface Props {
  /** Fixed participant (e.g. on their wishlist page). Otherwise a name picker is shown. */
  participantId?: string
  participants?: ParticipantSummary[]
  onSuccess?: () => void
}

export function LoginForm({ participantId, participants, onSuccess }: Props) {
  const { signIn } = useSession()
  const [who, setWho] = useState(participantId ?? '')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!who) return setError('Ընտրիր քո անունը։')
    const pinErr = validatePin(pin)
    if (pinErr) return setError(pinErr)
    setBusy(true)
    setError(null)
    try {
      signIn(await api.login(who, pin))
      onSuccess?.()
    } catch (err) {
      setError((err as Error).message)
      setPin('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {!participantId && participants && (
        <div className="field">
          <label htmlFor="login-who" className="field__label">
            Ո՞վ ես դու
          </label>
          <UserSelect id="login-who" participants={participants} value={who} onChange={setWho} />
        </div>
      )}
      <Field
        label="Քո PIN-ը"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        pattern="\d*"
        maxLength={8}
        placeholder="••••"
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
        autoFocus={Boolean(participantId)}
      />
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
        {busy ? 'Ստուգում ենք…' : 'Մուտք գործել'}
      </button>
      <p className="form__footnote">
        Մոռացե՞լ ես PIN-ը։ Գրիր կազմակերպչին՝ նա կօգնի վերականգնել։
      </p>
    </form>
  )
}
