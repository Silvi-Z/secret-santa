import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { ParticipantSummary } from '../lib/types'
import { Avatar } from './Avatar'

interface Props {
  id?: string
  participants: ParticipantSummary[]
  value: string
  onChange: (id: string) => void
  placeholder?: string
}

/**
 * Branded, searchable name picker (replaces the native <select>, whose list can't be styled).
 * Button + popup listbox with a scrollable list; full keyboard support.
 */
export function UserSelect({ id, participants, value, onChange, placeholder = 'Ընտրիր անունդ…' }: Props) {
  const autoId = useId()
  const buttonId = id ?? `${autoId}-btn`
  const listId = `${autoId}-list`
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const selected = participants.find((p) => p.id === value)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? participants.filter((p) => p.name.toLowerCase().includes(q)) : participants
  }, [participants, query])

  function openList() {
    setQuery('')
    const idx = participants.findIndex((p) => p.id === value)
    setActive(idx >= 0 ? idx : 0)
    setOpen(true)
  }

  function close(returnFocus = true) {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  function choose(p: ParticipantSummary) {
    onChange(p.id)
    close()
  }

  // Focus the search box when the panel opens.
  useEffect(() => {
    if (open) searchRef.current?.focus()
  }, [open])

  // Close on outside click.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  // Keep the highlighted option visible inside the scroll area.
  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  function onButtonKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openList()
    }
  }

  function onSearchKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(filtered.length - 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filtered[active]) choose(filtered[active])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'Tab') {
      close(false)
    }
  }

  return (
    <div ref={rootRef} className={`uselect${open ? ' uselect--open' : ''}`}>
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        className="uselect__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
      >
        {selected ? (
          <>
            <Avatar name={selected.name} size="xs" />
            <span className="uselect__value">{selected.name}</span>
          </>
        ) : (
          <span className="uselect__placeholder">{placeholder}</span>
        )}
        <svg className="uselect__chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="uselect__panel">
          <div className="uselect__search-wrap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              ref={searchRef}
              className="uselect__search"
              type="text"
              placeholder="Որոնել անունով…"
              aria-label="Որոնել անունով"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={filtered[active] ? `${listId}-${filtered[active].id}` : undefined}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={onSearchKey}
            />
          </div>

          <ul ref={listRef} id={listId} className="uselect__list" role="listbox" aria-label="Մասնակիցներ">
            {filtered.length === 0 ? (
              <li className="uselect__empty">Ոչինչ չգտնվեց</li>
            ) : (
              filtered.map((p, i) => {
                const isSelected = p.id === value
                return (
                  <li
                    key={p.id}
                    id={`${listId}-${p.id}`}
                    data-index={i}
                    role="option"
                    aria-selected={isSelected}
                    className={`uselect__option${i === active ? ' is-active' : ''}${isSelected ? ' is-selected' : ''}`}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => choose(p)}
                  >
                    <Avatar name={p.name} size="xs" />
                    <span className="uselect__name">{p.name}</span>
                    {isSelected && (
                      <svg className="uselect__check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
