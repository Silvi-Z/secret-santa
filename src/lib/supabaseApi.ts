import { AppError, MESSAGES } from './errors'
import { supabase } from './supabase'
import type {
  ChatMessage,
  ItemInput,
  MyChats,
  Participant,
  ParticipantSummary,
  ProfileInput,
  WishlistItem,
} from './types'

const PUBLIC_COLUMNS = 'id, name, note, created_at'

function db() {
  if (!supabase) throw new AppError('Կայքը դեռ միացված չէ տվյալների բազային։')
  return supabase
}

function toAppError(err: { message?: string } | null): AppError {
  const raw = err?.message ?? ''
  const code = Object.keys(MESSAGES).find((k) => raw.includes(k))
  if (code) return new AppError(MESSAGES[code])
  if (/fetch|network/i.test(raw)) return new AppError('Կապի խնդիր։ Ստուգիր ինտերնետը և փորձիր նորից։')
  console.error(err)
  return new AppError('Ինչ-որ բան այն չգնաց։ Փորձիր մի փոքր ուշ։')
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  let res
  try {
    res = await db().rpc(fn, args)
  } catch (e) {
    throw toAppError(e as Error)
  }
  if (res.error) throw toAppError(res.error)
  return res.data as T
}

// ---------- Reads (public) ----------

export async function listParticipants(): Promise<ParticipantSummary[]> {
  // Two plain queries, counted here. (Embedded `wishlist_items(count)` depends on the
  // PostgREST version/settings and can silently come back as 0.)
  const [people, items] = await Promise.all([
    db().from('participants').select(PUBLIC_COLUMNS).order('name'),
    db().from('wishlist_items').select('participant_id'),
  ])
  if (people.error) throw toAppError(people.error)
  if (items.error) throw toAppError(items.error)
  const counts = new Map<string, number>()
  for (const row of items.data ?? []) {
    const id = (row as { participant_id: string }).participant_id
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return ((people.data ?? []) as Participant[]).map((p) => ({ ...p, item_count: counts.get(p.id) ?? 0 }))
}

export async function getParticipant(id: string): Promise<Participant | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const { data, error } = await db().from('participants').select(PUBLIC_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw toAppError(error)
  return data as Participant | null
}

export async function getItems(participantId: string): Promise<WishlistItem[]> {
  const { data, error } = await db()
    .from('wishlist_items')
    .select('id, participant_id, title, description, product_url, image_url, price, created_at')
    .eq('participant_id', participantId)
    .order('created_at')
  if (error) throw toAppError(error)
  return (data ?? []) as WishlistItem[]
}

// ---------- Session ----------

export async function login(participantId: string, pin: string) {
  const res = await rpc<{ ok: boolean; error?: string; id?: string; token?: string }>('login_participant', {
    p_participant: participantId,
    p_pin: pin,
  })
  if (!res.ok) throw new AppError(MESSAGES[res.error ?? ''] ?? MESSAGES.WRONG_PIN)
  return { id: res.id!, token: res.token! }
}

export function whoami(token: string) {
  return rpc<string | null>('whoami', { p_token: token })
}

export function logout(token: string) {
  return rpc<void>('logout_participant', { p_token: token })
}

// ---------- Writes (require a session token) ----------

export function updateProfile(token: string, p: ProfileInput) {
  return rpc<void>('update_profile', {
    p_token: token,
    p_name: p.name.trim(),
    p_avatar_url: null, // photos are not used; initials are shown instead
    p_note: p.note.trim() || null,
  })
}

function itemArgs(i: ItemInput) {
  return {
    p_title: i.title.trim(),
    p_description: i.description.trim() || null,
    p_product_url: i.product_url.trim() || null,
    p_image_url: i.image_url.trim() || null,
    p_price: i.price.trim() || null,
  }
}

export function addItem(token: string, item: ItemInput) {
  return rpc<string>('add_wishlist_item', { p_token: token, ...itemArgs(item) })
}

export function updateItem(token: string, id: string, item: ItemInput) {
  return rpc<void>('update_wishlist_item', { p_token: token, p_item: id, ...itemArgs(item) })
}

export function deleteItem(token: string, id: string) {
  return rpc<void>('delete_wishlist_item', { p_token: token, p_item: id })
}

// ---------- Santa ↔ grandchild chat (require a session token) ----------

export function getMyChats(token: string) {
  return rpc<MyChats>('my_chats', { p_token: token })
}

/** I am the Santa: my thread with this grandchild (empty until I write). */
export function getSantaChat(token: string, grandchildId: string) {
  return rpc<ChatMessage[]>('santa_chat', { p_token: token, p_grandchild: grandchildId })
}

export function sendAsSanta(token: string, grandchildId: string, body: string) {
  return rpc<void>('santa_send_message', { p_token: token, p_grandchild: grandchildId, p_body: body.trim() })
}

/** I am the grandchild: a thread an anonymous Santa opened with me. */
export function getGrandchildChat(token: string, threadId: string) {
  return rpc<ChatMessage[]>('grandchild_chat', { p_token: token, p_thread: threadId })
}

export function sendAsGrandchild(token: string, threadId: string, body: string) {
  return rpc<void>('grandchild_send_message', { p_token: token, p_thread: threadId, p_body: body.trim() })
}

// ---------- Admin (organizer) ----------

export async function adminLogin(password: string) {
  const res = await rpc<{ ok: boolean; error?: string; token?: string }>('admin_login', { p_password: password })
  if (!res.ok) throw new AppError(MESSAGES[res.error ?? ''] ?? MESSAGES.WRONG_PASSWORD)
  return res.token!
}

export function adminLogout(token: string) {
  return rpc<void>('admin_logout', { p_token: token })
}

export function adminCreateParticipant(token: string, name: string, pin: string) {
  return rpc<string>('admin_create_participant', { p_token: token, p_name: name.trim(), p_pin: pin })
}

export function adminResetPin(token: string, participantId: string, pin: string) {
  return rpc<void>('admin_reset_pin', { p_token: token, p_participant: participantId, p_pin: pin })
}

export function adminDeleteParticipant(token: string, participantId: string) {
  return rpc<void>('admin_delete_participant', { p_token: token, p_participant: participantId })
}
