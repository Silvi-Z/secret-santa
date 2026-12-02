/**
 * Demo backend: same API as supabaseApi.ts, but stored in localStorage
 * and pre-filled with fake colleagues. Enabled with VITE_DEMO=true.
 * Every demo participant's PIN is 1234; the demo admin password is "admin".
 */
import { AppError, MESSAGES } from './errors'
import type {
  ChatMessage,
  GrandchildThread,
  ItemInput,
  MyChats,
  Participant,
  ParticipantSummary,
  ProfileInput,
  SantaThread,
  WishlistItem,
} from './types'

const STORE_KEY = 'secret-santa-demo-db-v1'
export const DEMO_PIN = '1234'
export const DEMO_ADMIN_PASSWORD = 'admin'

interface DemoParticipant extends Participant {
  pin: string
}

interface DemoThread {
  id: string
  santa_id: string
  grandchild_id: string
  santa_read_at: string
  grandchild_read_at: string
  created_at: string
}

interface DemoMessage {
  id: string
  thread_id: string
  from_santa: boolean
  body: string
  created_at: string
}

interface DemoDB {
  participants: DemoParticipant[]
  items: WishlistItem[]
  // Optional: databases saved before the chat existed don't have them.
  threads?: DemoThread[]
  messages?: DemoMessage[]
}

// ---------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------

const img = (seed: string) => `https://picsum.photos/seed/${seed}/640/480`

type SeedItem = [title: string, description: string | null, image: string | null, price: string | null, url: string | null]

const SEED: { name: string; note: string | null; items: SeedItem[] }[] = [
  {
    name: 'Անի Մկրտչյան',
    note: 'Շատ եմ սիրում գրքեր և ամեն ինչ, ինչ կապված է սուրճի հետ։\nԻմ սիրելի գույներն են բեժն ու բորդոն։',
    items: [
      ['Բուրավետ մոմ', 'Վանիլի կամ փայտի բույրով, ապակե տարայով։', img('candle-winter'), '8 000 ֏', 'https://example.com/candle'],
      ['«Փոքրիկ իշխանը» նոր հրատարակությամբ', 'Կոշտ կազմով, նկարազարդ տարբերակը։', img('book-classic'), '12 000 ֏', 'https://example.com/book'],
      ['Կերամիկական գավաթ', 'Մինիմալիստական, մատով սեղմված ձևով։', null, '6 500 ֏', null],
      ['Բրդյա շարֆ', 'Բեժ կամ մոխրագույն, առանց նախշերի։', img('wool-scarf'), '15 000 ֏', 'https://example.com/scarf'],
    ],
  },
  {
    name: 'Դավիթ Հակոբյան',
    note: 'Սիրում եմ սարեր, արշավներ և լավ սուրճ։ Ամեն գործնական բան ուրախացնում է ինձ։',
    items: [
      ['Թերմոս', 'Պահի տաք առնվազն 12 ժամ, 500 մլ։', img('thermos-hike'), '14 000 ֏', 'https://www.example.com/thermos'],
      ['Ֆիլտր-սուրճի հավաքածու', null, img('pour-over'), '18 000 ֏', null],
      ['Գլխալապտեր', 'Վերալիցքավորվող, USB-C։', null, '9 000 ֏', 'https://example.com/headlamp'],
    ],
  },
  {
    name: 'Մարիամ Սարգսյան',
    note: 'Սիրում եմ մինիմալիստական աքսեսուարներ և բույսեր 🌿',
    items: [
      ['Փոքրիկ սուկուլենտ', 'Սպիտակ կերամիկական ամանով։', img('succulent'), '4 000 ֏', null],
      ['Ոսկեգույն ականջօղեր', 'Պարզ, փոքր օղակներ։', img('gold-earrings'), '10 000 ֏', 'https://example.com/earrings'],
    ],
  },
  {
    name: 'Արամ Պետրոսյան',
    note: null,
    items: [],
  },
  {
    name: 'Լիլիթ Գրիգորյան',
    note: 'Ամեն ինչ, ինչ կապված է նկարչության հետ, ինձ անչափ կուրախացնի։',
    items: [
      ['Ջրաներկի հավաքածու', '24 գույն, ճամփորդական տուփով։', img('watercolor'), '16 000 ֏', 'https://example.com/paints'],
      ['Էսքիզների տետր A5', 'Հաստ թղթով, 200 գ/մ²։', null, '5 000 ֏', null],
      ['Վրձինների հավաքածու', null, null, null, null],
    ],
  },
  {
    name: 'Գոռ Ավետիսյան',
    note: 'Թեյի մեծ սիրահար եմ։ Նաև սիրում եմ սեղանի խաղեր։',
    items: [
      ['Սեղանի խաղ «Codenames»', 'Լավ է ընկերների հետ երեկոների համար։', img('board-game'), '13 000 ֏', 'https://example.com/codenames'],
      ['Չինական կանաչ թեյ', null, img('green-tea'), '7 000 ֏', null],
    ],
  },
  {
    name: 'Նարե Մանուկյան',
    note: null,
    items: [],
  },
]

function seed(): DemoDB {
  const db: DemoDB = { participants: [], items: [], threads: [], messages: [] }
  const base = Date.now() - 1000 * 60 * 60 * 24 * 5
  SEED.forEach((p, pi) => {
    const id = crypto.randomUUID()
    db.participants.push({
      id,
      name: p.name,
      note: p.note,
      created_at: new Date(base + pi * 3_600_000).toISOString(),
      pin: DEMO_PIN,
    })
    p.items.forEach(([title, description, image_url, price, product_url], ii) => {
      db.items.push({
        id: crypto.randomUUID(),
        participant_id: id,
        title,
        description,
        image_url,
        price,
        product_url,
        created_at: new Date(base + pi * 3_600_000 + ii * 60_000).toISOString(),
      })
    })
  })
  // A Santa (the 2nd person) has already written to the 1st one.
  const [ani, davit] = db.participants
  const at = new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString()
  const threadId = crypto.randomUUID()
  db.threads!.push({
    id: threadId,
    santa_id: davit.id,
    grandchild_id: ani.id,
    santa_read_at: at,
    grandchild_read_at: new Date(0).toISOString(),
    created_at: at,
  })
  db.messages!.push({
    id: crypto.randomUUID(),
    thread_id: threadId,
    from_santa: true,
    body: 'Հո-հո-հո՜ 🎅 Բարև, Անի։ Շարֆը բեժ լինի՞, թե՞ մոխրագույն։',
    created_at: at,
  })
  return db
}

// ---------------------------------------------------------------------
// Storage helpers
// ---------------------------------------------------------------------

let memory: DemoDB | null = null

function load(): DemoDB {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) return (memory = JSON.parse(raw) as DemoDB)
  } catch {
    /* fall through to seeding */
  }
  memory = seed()
  save(memory)
  return memory
}

function save(db: DemoDB) {
  memory = db
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db))
  } catch {
    /* in-memory only */
  }
}

export function resetDemo() {
  try {
    localStorage.removeItem(STORE_KEY)
  } catch {
    /* ignore */
  }
  memory = null
}

/** Small artificial delay so loading states are visible. */
const delay = <T>(value: T, ms = 350) => new Promise<T>((r) => setTimeout(() => r(value), ms))

const pub = ({ pin: _pin, ...p }: DemoParticipant): Participant => p
const tokenFor = (id: string) => `demo-${id}`
const clean = (s: string) => s.trim() || null

function auth(token: string): string {
  const id = token.startsWith('demo-') ? token.slice(5) : ''
  if (!load().participants.some((p) => p.id === id)) throw new AppError(MESSAGES.NOT_AUTHORIZED)
  return id
}

function nameTaken(name: string, exceptId?: string) {
  const n = name.trim().toLowerCase()
  return load().participants.some((p) => p.name.toLowerCase() === n && p.id !== exceptId)
}

function itemFields(i: ItemInput) {
  return {
    title: i.title.trim(),
    description: clean(i.description),
    product_url: clean(i.product_url),
    image_url: clean(i.image_url),
    price: clean(i.price),
  }
}

// ---------------------------------------------------------------------
// API (mirrors supabaseApi.ts)
// ---------------------------------------------------------------------

export async function listParticipants(): Promise<ParticipantSummary[]> {
  const db = load()
  const list = db.participants
    .map((p) => ({ ...pub(p), item_count: db.items.filter((i) => i.participant_id === p.id).length }))
    .sort((a, b) => a.name.localeCompare(b.name, 'hy'))
  return delay(list)
}

export async function getParticipant(id: string): Promise<Participant | null> {
  const p = load().participants.find((x) => x.id === id)
  return delay(p ? pub(p) : null)
}

export async function getItems(participantId: string): Promise<WishlistItem[]> {
  const items = load()
    .items.filter((i) => i.participant_id === participantId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
  return delay(items)
}

export async function login(participantId: string, pin: string) {
  await delay(null)
  const p = load().participants.find((x) => x.id === participantId)
  if (!p) throw new AppError(MESSAGES.NOT_FOUND)
  if (p.pin !== pin) throw new AppError(MESSAGES.WRONG_PIN)
  return { id: p.id, token: tokenFor(p.id) }
}

export async function whoami(token: string) {
  try {
    return auth(token)
  } catch {
    return null
  }
}

export async function logout(_token: string) {}

export async function updateProfile(token: string, input: ProfileInput) {
  await delay(null)
  const id = auth(token)
  if (nameTaken(input.name, id)) throw new AppError(MESSAGES.NAME_TAKEN)
  const db = load()
  const p = db.participants.find((x) => x.id === id)!
  p.name = input.name.trim()
  p.note = clean(input.note)
  save(db)
}

export async function addItem(token: string, input: ItemInput) {
  await delay(null)
  const id = auth(token)
  const db = load()
  if (db.items.filter((i) => i.participant_id === id).length >= 30) throw new AppError(MESSAGES.TOO_MANY_ITEMS)
  const itemId = crypto.randomUUID()
  db.items.push({ id: itemId, participant_id: id, created_at: new Date().toISOString(), ...itemFields(input) })
  save(db)
  return itemId
}

export async function updateItem(token: string, itemId: string, input: ItemInput) {
  await delay(null)
  const id = auth(token)
  const db = load()
  const item = db.items.find((i) => i.id === itemId && i.participant_id === id)
  if (!item) throw new AppError(MESSAGES.NOT_AUTHORIZED)
  Object.assign(item, itemFields(input))
  save(db)
}

export async function deleteItem(token: string, itemId: string) {
  await delay(null)
  const id = auth(token)
  const db = load()
  const before = db.items.length
  db.items = db.items.filter((i) => !(i.id === itemId && i.participant_id === id))
  if (db.items.length === before) throw new AppError(MESSAGES.NOT_AUTHORIZED)
  save(db)
}

// ---------- Santa ↔ grandchild chat ----------

function chatTables(db: DemoDB) {
  db.threads ??= []
  db.messages ??= []
  return { threads: db.threads, messages: db.messages }
}

function chatJson(db: DemoDB, threadId: string, asSanta: boolean): ChatMessage[] {
  return chatTables(db)
    .messages.filter((m) => m.thread_id === threadId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((m) => ({ id: m.id, mine: m.from_santa === asSanta, body: m.body, created_at: m.created_at }))
}

function chatInsert(db: DemoDB, thread: DemoThread, fromSanta: boolean, body: string) {
  const text = body.trim()
  if (text.length < 1 || text.length > 1000) throw new AppError(MESSAGES.INVALID_MESSAGE)
  const { messages } = chatTables(db)
  if (messages.filter((m) => m.thread_id === thread.id).length >= 500) throw new AppError(MESSAGES.CHAT_FULL)
  const now = new Date().toISOString()
  messages.push({ id: crypto.randomUUID(), thread_id: thread.id, from_santa: fromSanta, body: text, created_at: now })
  if (fromSanta) thread.santa_read_at = now
  else thread.grandchild_read_at = now
  save(db)
}

function summary(db: DemoDB, t: DemoThread, asSanta: boolean) {
  const msgs = chatTables(db).messages.filter((m) => m.thread_id === t.id)
  const readAt = asSanta ? t.santa_read_at : t.grandchild_read_at
  const last = msgs.reduce<DemoMessage | null>((a, m) => (!a || m.created_at > a.created_at ? m : a), null)
  return {
    started_at: t.created_at,
    unread: msgs.filter((m) => m.from_santa !== asSanta && m.created_at > readAt).length,
    last_body: last?.body ?? null,
    last_at: last?.created_at ?? null,
    last_mine: last ? last.from_santa === asSanta : null,
  }
}

export async function getMyChats(token: string): Promise<MyChats> {
  await delay(null, 150)
  const me = auth(token)
  const db = load()
  const { threads } = chatTables(db)
  const santas: SantaThread[] = threads
    .filter((t) => t.grandchild_id === me)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((t) => ({ thread_id: t.id, ...summary(db, t, false) }))
  const grandchildren: GrandchildThread[] = threads
    .filter((t) => t.santa_id === me)
    .map((t) => ({
      grandchild_id: t.grandchild_id,
      name: db.participants.find((p) => p.id === t.grandchild_id)?.name ?? '—',
      ...summary(db, t, true),
    }))
    .sort((a, b) => (b.last_at ?? '').localeCompare(a.last_at ?? ''))
  return { santas, grandchildren }
}

export async function getSantaChat(token: string, grandchildId: string) {
  await delay(null, 150)
  const me = auth(token)
  const db = load()
  const t = chatTables(db).threads.find((x) => x.santa_id === me && x.grandchild_id === grandchildId)
  if (!t) return []
  t.santa_read_at = new Date().toISOString()
  save(db)
  return chatJson(db, t.id, true)
}

export async function sendAsSanta(token: string, grandchildId: string, body: string) {
  await delay(null)
  const me = auth(token)
  if (me === grandchildId) throw new AppError(MESSAGES.SELF_CHAT)
  const db = load()
  if (!db.participants.some((p) => p.id === grandchildId)) throw new AppError(MESSAGES.NOT_FOUND)
  const { threads } = chatTables(db)
  if (threads.some((x) => x.santa_id === me && x.grandchild_id !== grandchildId)) throw new AppError(MESSAGES.SANTA_TAKEN)
  let t = threads.find((x) => x.santa_id === me && x.grandchild_id === grandchildId)
  if (!t) {
    if (!body.trim() || body.trim().length > 1000) throw new AppError(MESSAGES.INVALID_MESSAGE)
    const now = new Date().toISOString()
    t = {
      id: crypto.randomUUID(),
      santa_id: me,
      grandchild_id: grandchildId,
      santa_read_at: now,
      grandchild_read_at: new Date(0).toISOString(),
      created_at: now,
    }
    threads.push(t)
  }
  chatInsert(db, t, true, body)
}

function ownThread(db: DemoDB, me: string, threadId: string) {
  const t = chatTables(db).threads.find((x) => x.id === threadId && x.grandchild_id === me)
  if (!t) throw new AppError(MESSAGES.NO_SUCH_CHAT)
  return t
}

export async function getGrandchildChat(token: string, threadId: string) {
  await delay(null, 150)
  const me = auth(token)
  const db = load()
  const t = ownThread(db, me, threadId)
  t.grandchild_read_at = new Date().toISOString()
  save(db)
  return chatJson(db, t.id, false)
}

export async function sendAsGrandchild(token: string, threadId: string, body: string) {
  await delay(null)
  const me = auth(token)
  const db = load()
  chatInsert(db, ownThread(db, me, threadId), false, body)
}

// ---------- Admin (organizer) ----------

const ADMIN_TOKEN = 'demo-admin'

function requireAdmin(token: string) {
  if (token !== ADMIN_TOKEN) throw new AppError(MESSAGES.ADMIN_AUTH)
}

function checkPin(pin: string) {
  if (!/^\d{4,8}$/.test(pin)) throw new AppError(MESSAGES.INVALID_PIN)
}

export async function adminLogin(password: string) {
  await delay(null)
  if (password !== DEMO_ADMIN_PASSWORD) throw new AppError(MESSAGES.WRONG_PASSWORD)
  return ADMIN_TOKEN
}

export async function adminLogout(_token: string) {}

export async function adminCreateParticipant(token: string, name: string, pin: string) {
  await delay(null)
  requireAdmin(token)
  checkPin(pin)
  if (nameTaken(name)) throw new AppError(MESSAGES.NAME_TAKEN)
  const db = load()
  const id = crypto.randomUUID()
  db.participants.push({ id, name: name.trim(), note: null, created_at: new Date().toISOString(), pin })
  save(db)
  return id
}

export async function adminResetPin(token: string, participantId: string, pin: string) {
  await delay(null)
  requireAdmin(token)
  checkPin(pin)
  const db = load()
  const p = db.participants.find((x) => x.id === participantId)
  if (!p) throw new AppError(MESSAGES.NOT_FOUND)
  p.pin = pin
  save(db)
}

export async function adminDeleteParticipant(token: string, participantId: string) {
  await delay(null)
  requireAdmin(token)
  const db = load()
  if (!db.participants.some((p) => p.id === participantId)) throw new AppError(MESSAGES.NOT_FOUND)
  db.participants = db.participants.filter((p) => p.id !== participantId)
  db.items = db.items.filter((i) => i.participant_id !== participantId)
  const { threads, messages } = chatTables(db)
  const gone = new Set(threads.filter((t) => t.santa_id === participantId || t.grandchild_id === participantId).map((t) => t.id))
  db.threads = threads.filter((t) => !gone.has(t.id))
  db.messages = messages.filter((m) => !gone.has(m.thread_id))
  save(db)
}
