import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Divider } from '../components/Decor'
import { EmptyState, ErrorState, Loader } from '../components/States'
import * as api from '../lib/api'
import { completeLabel, isComplete } from '../lib/status'
import { useSession } from '../lib/session'
import { useAsync } from '../lib/useAsync'

export function ParticipantsPage() {
  const { session } = useSession()
  const { data, error, loading, reload } = useAsync(api.listParticipants, [])
  const [query, setQuery] = useState('')

  const list = (data ?? []).filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <section className="section page">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">Մեր փոքրիկ տոնական ընտանիքը</p>
          <h1 className="section__title">Մասնակիցներ</h1>
          <Divider />
          <p className="section__lead">Գտիր այն մարդուն, ում անունը քաշել ես, և բացիր նրա Wishlist-ը։</p>
        </header>

        <div className="toolbar">
          {(data?.length ?? 0) > 6 && (
            <input
              className="field__control toolbar__search"
              type="search"
              placeholder="Որոնել անունով…"
              aria-label="Որոնել մասնակից"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
        </div>

        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState title="Մասնակիցները շուտով այստեղ կլինեն">
            Կազմակերպիչը դեռ ավելացնում է մասնակիցներին։
          </EmptyState>
        ) : !list.length ? (
          <EmptyState title="Ոչինչ չգտնվեց">Փորձիր այլ անուն։</EmptyState>
        ) : (
          <ul className="people">
            {list.map((p, i) => {
              const done = isComplete(p)
              const mine = session?.id === p.id
              return (
                <li key={p.id} data-reveal="scale" style={{ '--i': i % 4 } as CSSProperties}>
                  <Link to={`/w/${p.id}`} className={`person${done ? ' person--done' : ''}`}>
                    {done && <span className="person__ribbon">Պատրաստ է</span>}
                    <span className="person__ring">
                      <Avatar name={p.name} size="lg" />
                      {done && <CheckBadge />}
                    </span>
                    <span className="person__name">
                      {p.name}
                      {mine && <span className="person__you">դու</span>}
                    </span>
                    <span className={`status ${done ? 'status--done' : 'status--pending'}`}>
                      <span className="status__dot" aria-hidden="true" />
                      {done ? completeLabel(p) : 'Դեռ լրացնում է'}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

function CheckBadge() {
  return (
    <span className="check-badge" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  )
}
