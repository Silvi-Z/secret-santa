import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import type { ChatMessage } from '../lib/types'
import { FormMessage } from './States'

const POLL_MS = 8000
const MAX = 1000

const timeFmt = new Intl.DateTimeFormat('hy-AM', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

interface Props {
  /** Loads the whole thread (also marks it as read). */
  load: () => Promise<ChatMessage[]>
  send: (body: string) => Promise<void>
  myLabel: string
  theirLabel: string
  /** Shown while the thread has no messages yet. */
  empty: ReactNode
  placeholder: string
  /** Called after the number of messages changes (incl. the first load) — e.g. to refresh unread badges. */
  onCountChange?: () => void
}

/** A private two-person thread. Refreshes itself every few seconds while the tab is visible. */
export function ChatBox({ load, send, myLabel, theirLabel, empty, placeholder, onCountChange }: Props) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const listRef = useRef<HTMLOListElement>(null)
  const loadRef = useRef(load)
  const countRef = useRef(onCountChange)

  useEffect(() => {
    loadRef.current = load
    countRef.current = onCountChange
  })

  const refresh = useCallback(async () => {
    try {
      setMessages(await loadRef.current())
      setLoadError(null)
    } catch (e) {
      setLoadError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, POLL_MS)
    const onVisible = () => document.visibilityState === 'visible' && void refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  // Keep the newest message in view (scrolls the list only, not the page).
  const count = messages?.length ?? -1
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
    if (count >= 0) countRef.current?.()
  }, [count])

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    const body = draft.trim()
    if (!body || busy) return
    if (body.length > MAX) return setSendError(`Առավելագույնը ${MAX} նիշ։`)
    setBusy(true)
    setSendError(null)
    try {
      await send(body)
      setDraft('')
      await refresh()
    } catch (err) {
      setSendError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void submit()
    }
  }

  return (
    <div className="chat">
      {messages === null && !loadError ? (
        <p className="chat__status">Բեռնվում է…</p>
      ) : messages && messages.length > 0 ? (
        <ol className="chat__list" ref={listRef} aria-live="polite">
          {messages.map((m) => (
            <li key={m.id} className={`chat__msg${m.mine ? ' chat__msg--mine' : ''}`}>
              <span className="chat__meta">
                {m.mine ? myLabel : theirLabel} · <time dateTime={m.created_at}>{timeFmt.format(new Date(m.created_at))}</time>
              </span>
              <p className="chat__bubble">{m.body}</p>
            </li>
          ))}
        </ol>
      ) : (
        !loadError && <p className="chat__status">{empty}</p>
      )}

      {loadError && <FormMessage tone="error">{loadError}</FormMessage>}

      <form className="chat__form" onSubmit={submit}>
        <textarea
          className="chat__input"
          rows={2}
          maxLength={MAX}
          placeholder={placeholder}
          aria-label="Հաղորդագրություն"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button type="submit" className="btn btn--primary btn--sm" disabled={busy || !draft.trim()}>
          {busy ? 'Ուղարկվում է…' : 'Ուղարկել'}
        </button>
      </form>
      <div className="chat__foot">
        {sendError ? (
          <FormMessage tone="error">{sendError}</FormMessage>
        ) : (
          <span className="chat__hint">Enter՝ ուղարկել · Shift+Enter՝ նոր տող</span>
        )}
        {draft.length > MAX * 0.8 && (
          <span className="chat__count">
            {draft.length}/{MAX}
          </span>
        )}
      </div>
    </div>
  )
}
