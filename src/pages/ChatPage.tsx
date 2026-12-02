import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { ChatBox } from '../components/ChatBox'
import { Divider, Star } from '../components/Decor'
import { EmptyState, Loader } from '../components/States'
import * as api from '../lib/api'
import { useChats } from '../lib/chats'
import { useSession } from '../lib/session'

/** Two private chats per person: with my (anonymous) Santa, and with my grandchild. */
export function ChatPage() {
  const { session, expire } = useSession()
  const { chats, refresh } = useChats()

  if (!session)
    return (
      <div className="container section">
        <EmptyState
          title="Նամակներ"
          action={
            <Link to="/me" className="btn btn--primary">
              Մուտք
            </Link>
          }
        >
          Մուտք գործիր՝ քո Սանտայի և թոռնիկի հետ նամակագրությունը տեսնելու համար։
        </EmptyState>
      </div>
    )
  if (!chats) return <Loader />

  const token = session.token
  const { santas } = chats
  const grandchild = chats.grandchildren[0]

  async function guarded<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn()
    } catch (e) {
      if (api.isAuthError(e)) expire()
      throw e
    }
  }

  return (
    <section className="section page">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">
            <Star size={10} /> Secret Santa
          </p>
          <h1 className="section__title">Նամակներ</h1>
          <Divider />
          <p className="section__lead">Ամեն զրույց տեսնում եք միայն դուք երկուսով։</p>
        </header>

        <div className="chat-columns">
          <article className="chat-card">
            <header className="chat-card__head">
              <span className="chat-card__icon" aria-hidden="true">
                🎅
              </span>
              <div>
                <h2 className="chat-card__title">Իմ Սանտան</h2>
                <p className="chat-card__sub">Ով է նա՝ գաղտնիք է 🤫</p>
              </div>
            </header>

            {santas.length === 0 ? (
              <p className="chat__status">Քո Սանտան դեռ չի գրել։ Երբ գրի, զրույցը կհայտնվի այստեղ։</p>
            ) : (
              santas.map((t, i) => {
                const label = santas.length > 1 ? `Սանտա ${i + 1}` : 'Սանտա'
                return (
                  <div key={t.thread_id} className="chat-card__thread">
                    {santas.length > 1 && <h3 className="chat-card__thread-title">{label}</h3>}
                    <ChatBox
                      load={() => guarded(() => api.getGrandchildChat(token, t.thread_id))}
                      send={(body) => guarded(() => api.sendAsGrandchild(token, t.thread_id, body))}
                      onCountChange={refresh}
                      myLabel="Դու"
                      theirLabel={`🎅 ${label}`}
                      empty="Դեռ նամակներ չկան։"
                      placeholder="Պատասխանիր քո Սանտային…"
                    />
                  </div>
                )
              })
            )}
          </article>

          <article className="chat-card">
            <header className="chat-card__head">
              {grandchild ? (
                <Avatar name={grandchild.name} size="sm" />
              ) : (
                <span className="chat-card__icon" aria-hidden="true">
                  🎁
                </span>
              )}
              <div>
                <h2 className="chat-card__title">Իմ թոռնիկը</h2>
                <p className="chat-card__sub">
                  {grandchild ? (
                    <Link to={`/w/${grandchild.grandchild_id}`}>{grandchild.name} · Wishlist</Link>
                  ) : (
                    'Դեռ չես գրել քո թոռնիկին'
                  )}
                </p>
              </div>
            </header>

            {grandchild ? (
              <ChatBox
                load={() => guarded(() => api.getSantaChat(token, grandchild.grandchild_id))}
                send={(body) => guarded(() => api.sendAsSanta(token, grandchild.grandchild_id, body))}
                onCountChange={refresh}
                myLabel="Դու (Սանտա)"
                theirLabel={grandchild.name.split(/\s+/)[0]}
                empty="Դեռ նամակներ չկան։"
                placeholder="Հո-հո-հո՜…"
              />
            ) : (
              <div className="chat__status">
                <p>Բացիր քո թոռնիկի Wishlist-ը և գրիր առաջին նամակը։ Նա չի իմանա, որ դա դու ես։</p>
                <Link to="/participants" className="btn btn--ghost btn--sm chat__cta">
                  Մասնակիցներ
                </Link>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  )
}
