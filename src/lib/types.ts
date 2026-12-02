export interface Participant {
  id: string
  name: string
  note: string | null
  created_at: string
}

export interface ParticipantSummary extends Participant {
  item_count: number
}

export interface WishlistItem {
  id: string
  participant_id: string
  title: string
  description: string | null
  product_url: string | null
  image_url: string | null
  price: string | null
  created_at: string
}

export interface ItemInput {
  title: string
  description: string
  product_url: string
  image_url: string
  price: string
}

/** One chat message; `mine` is relative to whoever asked. */
export interface ChatMessage {
  id: string
  mine: boolean
  body: string
  created_at: string
}

interface ChatSummary {
  started_at: string
  unread: number
  last_body: string | null
  last_at: string | null
  last_mine: boolean | null
}

/** A Santa who wrote to me. Anonymous: only an opaque thread id. */
export interface SantaThread extends ChatSummary {
  thread_id: string
}

/** Someone I write to as their Santa. */
export interface GrandchildThread extends ChatSummary {
  grandchild_id: string
  name: string
}

export interface MyChats {
  santas: SantaThread[]
  grandchildren: GrandchildThread[]
}

export interface ProfileInput {
  name: string
  note: string
}
