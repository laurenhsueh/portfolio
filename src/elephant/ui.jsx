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
  const { nav } = useApp()
  const onAdd = () => nav.push('create')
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
      <button type="button" className="el-add" aria-label="New task" data-tour="add" onClick={onAdd}>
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

/**
 * Bottom sheet with scrim and grabber. Drag it down from anywhere (once it's scrolled to the top)
 * or tap the scrim to close. Rows you drag to reorder, and text fields, don't start a sheet drag.
 */
export function Sheet({ open, onClose, children, className = '', label }) {
  const [drag, setDrag] = useState(0)
  const [shown, setShown] = useState(open)
  // swipe up: full screen; swipe down: back to normal height, then closed
  const [full, setFull] = useState(false)
  const fullRef = useRef(false)
  fullRef.current = full
  const sheet = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (open) setShown(true)
    else setFull(false)
  }, [open])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    const el = sheet.current
    if (!shown || !el) return
    let startY = null
    let dragging = false // 'down' | 'up' once a swipe is under way
    let dy = 0
    let swallowClick = false
    const blocked = (t) => t.closest?.('.el-grip, input, textarea, select')
    const begin = (y, target) => {
      startY = blocked(target) ? null : y
      dragging = false
      dy = 0
    }
    const track = (y) => {
      if (startY == null) return false
      const d = y - startY
      if (!dragging && d > 6 && el.scrollTop <= 0) dragging = 'down'
      // not full yet: an upward swipe grows the sheet instead of scrolling it
      else if (!dragging && d < -6 && !fullRef.current) dragging = 'up'
      if (dragging === 'down') {
        dy = Math.max(0, d - 6)
        setDrag(dy)
      } else if (dragging === 'up') {
        dy = Math.min(0, d + 6)
        setDrag(Math.max(dy, -40) / 2) // a little give, then it snaps up on release
      }
      return Boolean(dragging)
    }
    const end = () => {
      if (dragging) {
        swallowClick = true
        if (dragging === 'up' && dy < -40) setFull(true)
        else if (dragging === 'down' && dy > 90) {
          if (fullRef.current) setFull(false)
          else closeRef.current()
        }
      }
      startY = null
      dragging = false
      setDrag(0)
    }
    // touch: decide on the first move so the browser doesn't take it as a scroll
    const ts = (e) => begin(e.touches[0].clientY, e.target)
    const tm = (e) => {
      if (track(e.touches[0].clientY) && e.cancelable) e.preventDefault()
    }
    // mouse
    const md = (e) => e.pointerType === 'mouse' && e.button === 0 && begin(e.clientY, e.target)
    const mm = (e) => e.pointerType === 'mouse' && track(e.clientY)
    const mu = (e) => e.pointerType === 'mouse' && end()
    const click = (e) => {
      if (!swallowClick) return
      swallowClick = false
      e.stopPropagation()
      e.preventDefault()
    }
    el.addEventListener('touchstart', ts, { passive: true })
    el.addEventListener('touchmove', tm, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    el.addEventListener('pointerdown', md)
    window.addEventListener('pointermove', mm)
    window.addEventListener('pointerup', mu)
    el.addEventListener('click', click, true)
    return () => {
      el.removeEventListener('touchstart', ts)
      el.removeEventListener('touchmove', tm)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
      el.removeEventListener('pointerdown', md)
      window.removeEventListener('pointermove', mm)
      window.removeEventListener('pointerup', mu)
      el.removeEventListener('click', click, true)
    }
  }, [shown])

  if (!shown) return null
  return (
    <div
      className={`el-sheet-layer ${open ? 'is-open' : 'is-closing'}`}
      onAnimationEnd={(e) => e.target === e.currentTarget.lastChild && !open && setShown(false)}
    >
      <div
        className="el-scrim"
        onClick={onClose}
        style={drag ? { opacity: Math.max(0.2, 1 - drag / 400) } : undefined}
      />
      <div
        ref={sheet}
        className={`el-sheet ${className} ${drag ? 'is-dragging' : ''} ${full ? 'is-full' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
      >
        <button
          type="button"
          className="el-grabber-hit"
          aria-label={full ? 'Shrink sheet' : 'Expand sheet to full screen'}
          onClick={() => setFull((f) => !f)}
        >
          <div className="el-grabber" />
        </button>
        {/* children can be a function to show extra content when full screen */}
        {typeof children === 'function' ? children({ full }) : children}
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

/** Big pinned card: name, due and the next step */
export function BigCard({ e, preview = false, onBite, style, ...rest }) {
  const next = nextBite(e)
  // the button sits on a card that opens on tap and pins on hold, so keep its presses to itself
  const stop = (ev) => ev.stopPropagation()
  return (
    <div
      className={`el-bigcard ${preview ? 'is-preview' : ''}`}
      style={{ ...style, background: COLORS[e.color].surface }}
      {...rest}
    >
      <AnimalArt style={e.style} color={e.color} size="card" className="el-bigcard-art" progress={eatenShare(e)} />
      <div className="el-bigcard-info">
        <div className="el-h1 el-ellipsis">{e.name || 'Name your task'}</div>
        <Due e={e} keepDate />
      </div>
      {!preview && (
        <div className="el-bigcard-action">
          <div className="el-bodybold el-clamp2">
            {e.finishedAt ? 'All steps done' : next ? next.text : 'Add a step'}
          </div>
          {onBite && next && !e.finishedAt && (
            <button
              type="button"
              className="el-takebite"
              aria-label={`Mark ${next.text} as done`}
              onPointerDown={stop}
              onPointerUp={stop}
              onContextMenu={stop}
              onKeyDown={stop}
              onClick={(ev) => {
                ev.stopPropagation()
                onBite(e, next)
              }}
            >
              Mark as done
            </button>
          )}
        </div>
      )}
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
/**
 * The phone's own date-time picker, laid invisibly over whatever shows the date. A tap lands on
 * the real input, which is the only way iOS and Android will open their pickers; on desktop it
 * also asks for the picker straight away.
 */
export function DateOverlay({ value, onChange, label }) {
  return (
    <input
      type="datetime-local"
      className="el-date-overlay"
      aria-label={label}
      value={value ? toLocalInput(value.at) : ''}
      onClick={(ev) => {
        try {
          ev.currentTarget.showPicker()
        } catch {
          /* the browser opens its own picker */
        }
      }}
      onChange={(ev) => onChange(ev.target.value ? { at: new Date(ev.target.value).toISOString() } : null)}
    />
  )
}

/** The due date as a pill you can tap to change, with a clear button */
export function DueButton({ e, onChange }) {
  const soon = !e.finishedAt && dueIsSoon(e.due)
  return (
    <span className="el-duebtn-wrap">
      <span className={`el-duebtn ${soon ? 'is-soon' : ''} ${e.due ? '' : 'is-empty'}`}>
        <svg viewBox="0 0 16 16" className="el-icon14" aria-hidden>
          <rect x="2.5" y="3.5" width="11" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <span aria-hidden>{e.due ? formatDue(e.due) : 'Add due date'}</span>
        <DateOverlay
          value={e.due}
          onChange={onChange}
          label={e.due ? `Due ${formatDue(e.due)}. Change due date` : 'Add a due date'}
        />
      </span>
      {e.due && (
        <button type="button" className="el-duebtn-x" aria-label="Clear due date" onClick={() => onChange(null)}>
          <svg viewBox="0 0 12 12" className="el-icon12" aria-hidden>
            <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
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
