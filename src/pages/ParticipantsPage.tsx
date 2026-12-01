import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Divider } from '../components/Decor'
import { EmptyState, ErrorState, Loader } from '../components/States'
import * as api from '../lib/api'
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
              const done = p.item_count > 0
              const mine = session?.id === p.id
              return (
                <li key={p.id} data-reveal="scale" style={{ '--i': i % 4 } as CSSProperties}>
                  <Link to={`/w/${p.id}`} className="person">
                    <span className="person__ring">
                      <Avatar name={p.name} size="lg" />
                    </span>
                    <span className="person__name">
                      {p.name}
                      {mine && <span className="person__you">դու</span>}
                    </span>
                    <span className={`status ${done ? 'status--done' : 'status--pending'}`}>
                      <span className="status__dot" aria-hidden="true" />
                      {done ? `Wishlist-ը պատրաստ է · ${p.item_count}` : 'Դեռ լրացնում է'}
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
