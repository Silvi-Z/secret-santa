import type { ItemInput, ProfileInput } from './types'

export type Errors<T> = Partial<Record<keyof T, string>>

const URL_RE = /^https?:\/\/[^\s/]+\.[^\s]+$/i
const URL_MSG = 'Հղումը պետք է սկսվի https://-ով։'

export function validUrl(v: string) {
  return !v.trim() || URL_RE.test(v.trim())
}

export function validateName(name: string): string | undefined {
  const n = name.trim()
  if (n.length < 2) return 'Գրիր անունդ (առնվազն 2 տառ)։'
  if (n.length > 60) return 'Անունը շատ երկար է։'
}

export function validatePin(pin: string): string | undefined {
  if (!/^\d{4,8}$/.test(pin)) return 'PIN-ը պետք է լինի 4–8 թվանշան։'
}

export function validateProfile(p: ProfileInput): Errors<ProfileInput> {
  const e: Errors<ProfileInput> = {}
  const name = validateName(p.name)
  if (name) e.name = name
  if (p.note.length > 600) e.note = 'Առավելագույնը 600 նիշ։'
  return e
}

export function validateItem(i: ItemInput): Errors<ItemInput> {
  const e: Errors<ItemInput> = {}
  const t = i.title.trim()
  if (t.length < 2) e.title = 'Գրիր նվերի անվանումը։'
  else if (t.length > 120) e.title = 'Առավելագույնը 120 նիշ։'
  if (i.description.length > 500) e.description = 'Առավելագույնը 500 նիշ։'
  if (!validUrl(i.product_url)) e.product_url = URL_MSG
  if (!validUrl(i.image_url)) e.image_url = URL_MSG
  if (i.price.trim().length > 40) e.price = 'Առավելագույնը 40 նիշ։'
  return e
}

export const hasErrors = (e: object) => Object.keys(e).length > 0
