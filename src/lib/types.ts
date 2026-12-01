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

export interface ProfileInput {
  name: string
  note: string
}
