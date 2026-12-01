import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as api from './api'
import { isConfigured } from './supabase'

const STORAGE_KEY = 'secret-santa-session'

export interface Session {
  id: string
  token: string
}

interface SessionContextValue {
  session: Session | null
  signIn: (s: Session) => void
  signOut: () => Promise<void>
  /** Call when the server says the token is no longer valid. */
  expire: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

function readStored(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const s = raw ? (JSON.parse(raw) as Session) : null
    return s?.id && s?.token ? s : null
  } catch {
    return null
  }
}

function store(s: Session | null) {
  try {
    if (s) localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage unavailable — the session lasts for this tab only */
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readStored)

  // Re-check a remembered token once on load; drop it if the server no longer accepts it.
  useEffect(() => {
    const stored = readStored()
    if (!stored || !isConfigured) return
    api
      .whoami(stored.token)
      .then((id) => {
        if (id !== stored.id) {
          store(null)
          setSession(null)
        }
      })
      .catch(() => {
        /* offline: keep it; writes re-check anyway */
      })
  }, [])

  const signIn = useCallback((s: Session) => {
    store(s)
    setSession(s)
  }, [])

  const expire = useCallback(() => {
    store(null)
    setSession(null)
  }, [])

  const signOut = useCallback(async () => {
    const s = readStored()
    store(null)
    setSession(null)
    if (s) await api.logout(s.token).catch(() => {})
  }, [])

  const value = useMemo(() => ({ session, signIn, signOut, expire }), [session, signIn, signOut, expire])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside SessionProvider')
  return ctx
}
