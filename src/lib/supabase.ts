import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Demo mode: fake data kept in this browser only, no Supabase needed. */
export const isDemo = import.meta.env.VITE_DEMO === 'true'

const url = isDemo ? undefined : (import.meta.env.VITE_SUPABASE_URL as string | undefined)
const key = isDemo ? undefined : (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)

export const isConfigured = isDemo || Boolean(url && key)

// We never use Supabase Auth sessions — access is via our own PIN tokens.
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
