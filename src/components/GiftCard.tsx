import { useState, type CSSProperties } from 'react'
import type { WishlistItem } from '../lib/types'
import { GiftPlaceholder } from './Decor'

interface Props {
  item: WishlistItem
  index: number
  onEdit?: () => void
  onDelete?: () => void
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

export function GiftCard({ item, index, onEdit, onDelete }: Props) {
  const [broken, setBroken] = useState(false)
  const showImage = item.image_url && !broken
  const host = item.product_url ? hostOf(item.product_url) : null

  return (
    <article className="gift-card" data-reveal="scale" style={{ '--i': index % 3 } as CSSProperties}>
      <div className={`gift-card__media${showImage ? '' : ' gift-card__media--placeholder'}`}>
        {showImage ? (
          <img src={item.image_url!} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        ) : (
          <GiftPlaceholder className="gift-card__placeholder" variant={index} />
        )}
        <span className="gift-card__index">{String(index + 1).padStart(2, '0')}</span>
      </div>

      <div className="gift-card__body">
        <h3 className="gift-card__title">{item.title}</h3>
        {item.description && <p className="gift-card__desc">{item.description}</p>}

        <div className="gift-card__meta">
          {item.price && <span className="price-chip">≈ {item.price}</span>}
          {item.product_url && (
            <a className="gift-card__link" href={item.product_url} target="_blank" rel="noopener noreferrer nofollow">
              {host ?? 'Հղում'}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M7 17L17 7M9 7h8v8" />
              </svg>
            </a>
          )}
        </div>
      </div>

      {(onEdit || onDelete) && (
        <div className="gift-card__actions">
          {onEdit && (
            <button className="icon-btn icon-btn--soft" onClick={onEdit} aria-label={`Խմբագրել «${item.title}»`} title="Խմբագրել">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
              </svg>
            </button>
          )}
          {onDelete && (
            <button className="icon-btn icon-btn--soft" onClick={onDelete} aria-label={`Ջնջել «${item.title}»`} title="Ջնջել">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
              </svg>
            </button>
          )}
        </div>
      )}
    </article>
  )
}
