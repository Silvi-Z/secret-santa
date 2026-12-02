import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import * as api from './api'
import { useSession } from './session'
import type { MyChats } from './types'

const POLL_MS = 30000

interface ChatsContextValue {
  /** `null` while signed out or before the first answer. */
  chats: MyChats | null
  unread: number
  /** At least one message exists in either role. */
  hasChats: boolean
  refresh: () => void
}

const ChatsContext = createContext<ChatsContextValue | null>(null)

/** One shared poll of the chat overview for the whole site. Must be inside the router. */
export function ChatsProvider({ children }: { children: ReactNode }) {
  const { session, expire } = useSession()
  const { pathname } = useLocation()
  // Remember whose overview it is, so a sign-out / account switch never shows stale data.
  const [state, setState] = useState<{ token: string; chats: MyChats } | null>(null)
  const [nonce, setNonce] = useState(0)
  const token = session?.token

  useEffect(() => {
    if (!token) return
    let alive = true
    const run = () =>
      api
        .getMyChats(token)
        .then((chats) => alive && setState({ token, chats }))
        .catch((e) => {
          if (api.isAuthError(e)) expire()
        })
    void run()
    const t = setInterval(() => document.visibilityState === 'visible' && void run(), POLL_MS)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [token, expire, pathname, nonce])

  const refresh = useCallback(() => setNonce((n) => n + 1), [])

  const value = useMemo(() => {
    const chats = state && state.token === token ? state.chats : null
    const all = chats ? [...chats.santas, ...chats.grandchildren] : []
    return {
      chats,
      unread: all.reduce((n, t) => n + Number(t.unread), 0),
      hasChats: all.length > 0,
      refresh,
    }
  }, [state, token, refresh])

  return <ChatsContext.Provider value={value}>{children}</ChatsContext.Provider>
}

export function useChats() {
  const ctx = useContext(ChatsContext)
  if (!ctx) throw new Error('useChats must be used inside ChatsProvider')
  return ctx
}
