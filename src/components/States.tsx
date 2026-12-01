import type { ReactNode } from 'react'
import { Ornament, Snowflake } from './Decor'

export function Loader({ label = 'Բեռնվում է…' }: { label?: string }) {
  return (
    <div className="state state--loading" role="status">
      <Snowflake className="state__spin" size={28} />
      <p>{label}</p>
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <Ornament className="state__ornament" size={28} />
      <h3>Ինչ-որ բան այն չգնաց</h3>
      <p>{error.message}</p>
      {onRetry && (
        <button className="btn btn--ghost" onClick={onRetry}>
          Փորձել նորից
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="state state--empty">
      <Ornament className="state__ornament" size={28} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

/** Inline form-level error / success line. */
export function FormMessage({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  return (
    <p className={`form-msg form-msg--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  )
}
