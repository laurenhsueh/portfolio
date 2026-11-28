// Shared pieces from the Figma components: Button, back button, nav bar, sheets, toasts, cards.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { AnimalArt, Icon, Svg, eatenShare } from './art/Art'
import { COLORS, dueIsSoon, formatDue } from './model'

export const AppCtx = createContext(null)
export const useApp = () => useContext(AppCtx)

export function Button({ kind = 'primary', children, className = '', ...rest }) {
  return (
    <button type="button" className={`el-btn el-btn--${kind} ${className}`} {...rest}>
      {children}
    </button>
  )
}

export function IconButton({ icon, label, className = '', ...rest }) {
  return (
    <button type="button" className={`el-iconbtn ${className}`} aria-label={label} {...rest}>
      <Svg art={icon} className="el-icon24" />
    </button>
  )
}

export function BackHeader({ title, onBack, children }) {
  const { nav } = useApp()
  return (
    <div className="el-header">
      <IconButton icon={Icon.back} label="Back" onClick={onBack || nav.pop} />
      {title && <h1 className="el-h1 el-header-title">{title}</h1>}
      {children}
    </div>
  )
}

export function Avatar({ color, size = 48, name, className = '' }) {
  return (
    <span className={`el-avatar ${className}`} style={{ background: color, width: size, height: size }} aria-hidden>
      {name ? <span style={{ fontSize: size * 0.42 }}>{name.trim().charAt(0).toUpperCase()}</span> : null}
    </span>
  )
}

export function NavBar({ active }) {
  const { nav, state, dispatch } = useApp()
  const onAdd = () => {
    if (state.tour === 5) dispatch({ type: 'tour', step: null })
    nav.push('create')
  }
  return (
    <nav className="el-nav" aria-label="Main">
      <button
        type="button"
        className={`el-tab ${active === 'home' ? 'is-active' : ''}`}
        aria-current={active === 'home' ? 'page' : undefined}
        onClick={() => nav.reset('home')}
      >
        <Svg art={Icon.home} className="el-tab-home" />
        <span>Home</span>
      </button>
      <button type="button" className="el-add" aria-label="New elephant" data-tour="add" onClick={onAdd}>
        <Svg art={Icon.plus} className="el-icon28" />
      </button>
      <button
        type="button"
        className={`el-tab ${active === 'groups' ? 'is-active' : ''}`}
        aria-current={active === 'groups' ? 'page' : undefined}
        onClick={() => nav.reset('groups')}
      >
        <Svg art={Icon.groups} className="el-icon32" />
        <span>Groups</span>
      </button>
    </nav>
  )
}

/** Bottom sheet with scrim and grabber. Drag the grabber down (or tap the scrim) to close. */
export function Sheet({ open, onClose, children, className = '', label }) {
  const [drag, setDrag] = useState(0)
  const start = useRef(null)
  const [shown, setShown] = useState(open)
  useEffect(() => {
    if (open) setShown(true)
  }, [open])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!shown) return null
  const down = (e) => {
    start.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => start.current != null && setDrag(Math.max(0, e.clientY - start.current))
  const up = () => {
    if (drag > 90) onClose()
    start.current = null
    setDrag(0)
  }
  return (
    <div
      className={`el-sheet-layer ${open ? 'is-open' : 'is-closing'}`}
      onAnimationEnd={() => !open && setShown(false)}
    >
      <div className="el-scrim" onClick={onClose} />
      <div
        className={`el-sheet ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
      >
        <div className="el-grabber-hit" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <div className="el-grabber" />
        </div>
        {children}
      </div>
    </div>
  )
}

export function Toast({ toast, onUndo }) {
  if (!toast) return null
  return (
    <div className="el-toast" role="status" key={toast.id}>
      <span>{toast.text}</span>
      {toast.undo && (
        <button type="button" className="el-toast-undo" onClick={onUndo}>
          Undo
        </button>
      )}
    </div>
  )
}

export function Due({ e, keepDate = false, className = '' }) {
  const soon = !e.finishedAt && dueIsSoon(e.due)
  const text = e.finishedAt && !keepDate ? 'Finished' : formatDue(e.due)
  return <span className={`el-due ${soon || (e.finishedAt && !keepDate) ? 'is-soon' : ''} ${className}`}>{text}</span>
}

export const nextBite = (e) => e.bites.find((b) => !b.done)

/** Big pinned card: name, due, next bite, "Take a bite" */
export function BigCard({ e, preview = false, style, ...rest }) {
  const next = nextBite(e)
  return (
    <div className="el-bigcard" style={{ ...style, background: COLORS[e.color].surface }} {...rest}>
      <AnimalArt style={e.style} color={e.color} size="card" className="el-bigcard-art" progress={eatenShare(e)} />
      <div className="el-bigcard-info">
        <div className="el-h1 el-ellipsis">{e.name || 'Name your elephant'}</div>
        <Due e={e} keepDate />
      </div>
      <div className="el-bigcard-action">
        <div className="el-bodybold el-clamp2">{e.finishedAt ? 'Finished' : next ? next.text : 'Add a bite'}</div>
        {!e.finishedAt && (
          <span className={`el-takebite ${preview ? '' : 'is-live'}`} aria-hidden={preview}>
            Take a bite
          </span>
        )}
      </div>
    </div>
  )
}

/** Stacked "Up next" card */
export function DeckCard({ e, style, ...rest }) {
  return (
    <div className="el-deckcard" style={{ ...style, background: COLORS[e.color].surface }} {...rest}>
      <AnimalArt style={e.style} color={e.color} size="mini" className="el-deckcard-art" progress={eatenShare(e)} />
      <div className="el-deckcard-info">
        <div className="el-h3 el-ellipsis">{e.name}</div>
        <Due e={e} />
      </div>
    </div>
  )
}

export function Check({ done }) {
  return (
    <span className={`el-check ${done ? 'is-done' : ''}`} aria-hidden>
      {done && (
        <svg viewBox="0 0 24 24">
          <path
            d="M7 12.5l3.2 3.2L17 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  )
}

/** six-dot grip for dragging a row */
export function Grip() {
  return (
    <svg viewBox="0 0 16 16" className="el-icon16" aria-hidden>
      {[4, 8, 12].map((y) =>
        [6, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="currentColor" />),
      )}
    </svg>
  )
}

/**
 * Rows you can drag by their grip to reorder (mouse, touch or pen), or move with the arrow keys
 * when the grip has focus. `onMove(from, to)` swaps neighbours as the row passes them.
 */
export function SortableList({ items, keyOf, onMove, renderItem, className = '' }) {
  const rows = useRef(new Map())
  const [drag, setDrag] = useState(null) // { key, y, dy }
  const dragRef = useRef(null)
  dragRef.current = drag

  const down = (key) => (e) => {
    if (e.button && e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ key, y: e.clientY, dy: 0 })
  }
  const move = (e) => {
    const d = dragRef.current
    if (!d) return
    let { y } = d
    let dy = e.clientY - y
    const from = items.findIndex((it, i) => keyOf(it, i) === d.key)
    let to = from
    // walk past every row the pointer has crossed, so fast drags keep up
    for (;;) {
      const next = to < items.length - 1 && rows.current.get(keyOf(items[to + 1], to + 1))
      const prev = to > 0 && rows.current.get(keyOf(items[to - 1], to - 1))
      if (next && dy > next.offsetHeight / 2 + 4) {
        to++
        y += next.offsetHeight + 8
      } else if (prev && dy < -(prev.offsetHeight / 2 + 4)) {
        to--
        y -= prev.offsetHeight + 8
      } else break
      dy = e.clientY - y
    }
    if (to !== from) onMove(from, to)
    setDrag({ ...d, y, dy })
  }
  const up = () => setDrag(null)
  const key = (i) => (e) => {
    if (e.key === 'ArrowUp' && i > 0) {
      e.preventDefault()
      onMove(i, i - 1)
    } else if (e.key === 'ArrowDown' && i < items.length - 1) {
      e.preventDefault()
      onMove(i, i + 1)
    }
  }

  return (
    <div className={`el-sortable ${className}`}>
      {items.map((it, i) => {
        const k = keyOf(it, i)
        const dragging = drag?.key === k
        const handle = {
          onPointerDown: down(k),
          onPointerMove: move,
          onPointerUp: up,
          onPointerCancel: up,
          onKeyDown: key(i),
        }
        return (
          <div
            key={k}
            ref={(el) => (el ? rows.current.set(k, el) : rows.current.delete(k))}
            className={`el-sortrow ${dragging ? 'is-dragging' : ''}`}
            style={dragging ? { transform: `translateY(${drag.dy}px)` } : undefined}
          >
            {renderItem(it, i, handle)}
          </div>
        )
      })}
    </div>
  )
}

/** keys for a list of strings that may repeat: "Outline", "Outline#2" */
export const textKeys = (list) => {
  const seen = {}
  return list.map((t) => {
    seen[t] = (seen[t] || 0) + 1
    return seen[t] > 1 ? `${t}#${seen[t]}` : t
  })
}

export const moveItem = (list, from, to) => {
  const a = [...list]
  const [x] = a.splice(from, 1)
  a.splice(to, 0, x)
  return a
}

const toLocalInput = (iso) => {
  const x = new Date(iso)
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset())
  return x.toISOString().slice(0, 16)
}

/** The due date as a pill you can tap to change (native date-time picker), with a clear button */
export function DueButton({ e, onChange }) {
  const input = useRef(null)
  const soon = !e.finishedAt && dueIsSoon(e.due)
  const open = () => {
    try {
      input.current.showPicker()
    } catch {
      input.current.focus()
      input.current.click()
    }
  }
  return (
    <span className="el-duebtn-wrap">
      <button
        type="button"
        className={`el-duebtn ${soon ? 'is-soon' : ''} ${e.due ? '' : 'is-empty'}`}
        onClick={open}
        aria-label={e.due ? `Due ${formatDue(e.due)}. Change due date` : 'Add a due date'}
      >
        <svg viewBox="0 0 16 16" className="el-icon14" aria-hidden>
          <rect x="2.5" y="3.5" width="11" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        {e.due ? formatDue(e.due) : 'Add due date'}
      </button>
      {e.due && (
        <button type="button" className="el-duebtn-x" aria-label="Clear due date" onClick={() => onChange(null)}>
          <svg viewBox="0 0 12 12" className="el-icon12" aria-hidden>
            <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
      <input
        ref={input}
        type="datetime-local"
        className="el-duefield-native"
        tabIndex={-1}
        aria-hidden
        value={e.due ? toLocalInput(e.due.at) : ''}
        onChange={(ev) => onChange(ev.target.value ? { at: new Date(ev.target.value).toISOString() } : null)}
      />
    </span>
  )
}

/**
 * The screen's main action(s), pinned to the bottom however long the page gets. Content that
 * scrolls under it fades out above it.
 */
export function Footer({ children }) {
  return <div className="el-footer">{children}</div>
}
