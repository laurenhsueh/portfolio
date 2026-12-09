// Shared pieces, built from the Assets page in Figma: buttons, inputs, nav, cards.
import { useEffect, useId, useRef, useState } from 'react'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' }
const PATHS = {
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
    </>
  ),
  dice: (
    <>
      <rect x="3" y="3" width="11" height="11" rx="2.5" />
      <path d="M10 14v2.5A2.5 2.5 0 0 0 12.5 19h4a2.5 2.5 0 0 0 2.5-2.5v-4a2.5 2.5 0 0 0-2.5-2.5H14" />
      <circle cx="6.5" cy="6.5" r=".6" fill="currentColor" />
      <circle cx="10.5" cy="10.5" r=".6" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r=".6" fill="currentColor" />
    </>
  ),
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9z" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
    </>
  ),
  external: (
    <path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
  ),
  trash: (
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  ),
  refresh: <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4" />,
  edit: <path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" />,
  home: <path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </>
  ),
}

export function Icon({ name, size = 20, filled = false }) {
  return (
    <svg
      className="m-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...P}
      fill={filled ? 'currentColor' : 'none'}
    >
      {PATHS[name]}
    </svg>
  )
}

export function Button({ variant = 'primary', icon, iconLeft, children, className = '', ...rest }) {
  return (
    <button type="button" className={`m-btn m-btn-${variant} ${className}`} {...rest}>
      {iconLeft && <Icon name={iconLeft} />}
      <span>{children}</span>
      {icon && <Icon name={icon} />}
    </button>
  )
}

/** Label + control + helper/error, wired up for screen readers. */
export function Field({ label, helper, error, optional, children, className = '' }) {
  const id = useId()
  const hint = error || helper
  return (
    <div className={`m-field ${error ? 'is-error' : ''} ${className}`}>
      {label && (
        <label className="m-label" htmlFor={id}>
          {label}
          {optional && ' '}
          {optional && <span className="m-optional">Optional</span>}
        </label>
      )}
      {children({ id, 'aria-invalid': !!error || undefined, 'aria-describedby': hint ? id + '-hint' : undefined })}
      {hint && (
        <p id={id + '-hint'} className="m-hint" role={error ? 'alert' : undefined}>
          {error && <Icon name="alert" size={16} />}
          {hint}
        </p>
      )}
    </div>
  )
}

export function TextInput({ icon, className = '', ...props }) {
  return (
    <div className={`m-input ${icon ? 'has-icon' : ''} ${className}`}>
      {icon && <Icon name={icon} />}
      <input {...props} />
    </div>
  )
}

export function Select({ options, placeholder, ...props }) {
  return (
    <div className="m-input m-select">
      <select {...props}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <Icon name="chevron" />
    </div>
  )
}

export function TextArea(props) {
  return (
    <div className="m-input m-textarea">
      <textarea rows={3} {...props} />
    </div>
  )
}

/** Toggle chips. multiple=false behaves like a radio group. */
export function Chips({ label, options, value, onChange, multiple = true }) {
  const set = new Set(multiple ? value : value ? [value] : [])
  const toggle = (o) => {
    if (!multiple) return onChange(value === o ? '' : o)
    // an updater, so quick clicks in a row each see the latest selection
    onChange((prev = []) => (prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]))
  }
  return (
    <div className="m-chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          className={`m-chip ${set.has(o) ? 'is-on' : ''}`}
          aria-pressed={set.has(o)}
          onClick={() => toggle(o)}
        >
          {set.has(o) && <Icon name="check" size={16} />}
          {o}
        </button>
      ))}
    </div>
  )
}

/**
 * Back steps one screen back. The Motif wordmark is home. Brands and Scripts are top-level sections, so they stay
 * in the bar on every screen; `activity` (work in progress) sits next to them while anything is running.
 */
export function Nav({ onBack, onHome, section, onSection, savedCount, videos }) {
  const tabs = [
    ['videos', 'Your videos', 'play'],
    ['brands', 'Brands', 'user'],
    ['saved', 'Scripts', 'star'],
  ]
  // Your videos shows a spinner while anything is running and a rose dot when something new is ready
  const badge = (k) =>
    k === 'videos' && videos.busy > 0 ? (
      <span className="m-spinner" role="img" aria-label={`${videos.busy} in progress`} />
    ) : k === 'videos' && videos.ready > 0 ? (
      <span className="m-count m-count-ready">
        {videos.ready}
        <span className="m-sr"> ready</span>
      </span>
    ) : k === 'saved' && savedCount > 0 ? (
      <span className="m-count">{savedCount}</span>
    ) : null
  return (
    <nav className="m-nav" aria-label="Motif">
      <div className="m-nav-left">
        {onBack && (
          <button type="button" className="m-nav-back" onClick={onBack} aria-label="Back">
            <Icon name="arrowLeft" />
          </button>
        )}
        <button
          type="button"
          className="m-wordmark"
          onClick={onHome}
          aria-label="Motif, home"
          aria-current={section === 'home' ? 'page' : undefined}
        >
          Motif
        </button>
      </div>
      <div className="m-seg">
        {tabs.map(([k, label, icon]) => (
          <button
            key={k}
            type="button"
            aria-current={section === k ? 'page' : undefined}
            className={section === k ? 'is-on' : ''}
            onClick={() => onSection(k)}
          >
            <Icon name={icon} size={18} />
            <span className="m-seg-label">{label}</span>
            {badge(k)}
          </button>
        ))}
      </div>
    </nav>
  )
}

/** One sideways row. Arrow buttons page through it on wider screens; touch and trackpads just scroll. */
export function Shelf({ label, head, children, className = '' }) {
  const ref = useRef(null)
  const [ends, setEnds] = useState([true, true])
  useEffect(() => {
    const el = ref.current
    const check = () => setEnds([el.scrollLeft <= 1, el.scrollLeft + el.clientWidth >= el.scrollWidth - 1])
    check()
    el.addEventListener('scroll', check, { passive: true })
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', check)
      ro.disconnect()
    }
  }, [children])
  const page = (d) => {
    const el = ref.current
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: d * el.clientWidth * 0.85, behavior: smooth ? 'smooth' : 'instant' })
  }
  return (
    <div className={`m-shelf ${className}`}>
      <div className="m-shelf-top">
        {head}
        {!(ends[0] && ends[1]) && (
          <div className="m-shelf-nav">
            <button
              type="button"
              className="m-shelf-btn"
              onClick={() => page(-1)}
              disabled={ends[0]}
              aria-label="Scroll back"
            >
              <Icon name="arrowLeft" size={18} />
            </button>
            <button
              type="button"
              className="m-shelf-btn"
              onClick={() => page(1)}
              disabled={ends[1]}
              aria-label="Scroll forward"
            >
              <Icon name="arrowRight" size={18} />
            </button>
          </div>
        )}
      </div>
      <ul className="m-shelf-row" ref={ref} aria-label={label}>
        {children}
      </ul>
    </div>
  )
}

/** A preview image that falls back to a plain tile if it can't load. */
export function Preview({ src, fallback, label, platform }) {
  const [state, setState] = useState('loading') // loading | ok | failed
  const [url, setUrl] = useState(src)
  useEffect(() => {
    setUrl(src)
    setState(src ? 'loading' : 'failed')
  }, [src])
  const miss = () => (fallback && url !== fallback ? setUrl(fallback) : setState('failed'))
  return (
    <span className={`m-thumb m-preview is-${state}`}>
      {url && state !== 'failed' && (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={(e) =>
            // YouTube answers a missing thumbnail with a 120×90 grey placeholder instead of an error
            e.currentTarget.naturalWidth <= 120 ? miss() : setState('ok')
          }
          onError={miss}
        />
      )}
      {state === 'failed' && (
        <span className="m-thumb-ig-text" aria-hidden="true">
          {label}
        </span>
      )}
      {platform && <span className="m-platform">{platform}</span>}
    </span>
  )
}

export function Header({ title, children }) {
  const ref = useRef(null)
  // move focus to the new screen's heading, so screen reader and keyboard users know the screen changed
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])
  return (
    <header className="m-header">
      <h1 ref={ref} tabIndex={-1}>
        {title}
      </h1>
      {children && <p className="m-subtitle">{children}</p>}
    </header>
  )
}

export function StarButton({ on, onClick, label }) {
  const [pop, setPop] = useState(0)
  return (
    <button
      type="button"
      className={`m-star ${on ? 'is-on' : ''}`}
      aria-pressed={on}
      aria-label={on ? `Remove ${label} from Scripts` : `Save ${label}`}
      onClick={() => {
        if (!on) setPop((p) => p + 1)
        onClick()
      }}
    >
      <span key={pop} className={pop ? 'm-pop' : ''}>
        <Icon name="star" filled={on} />
      </span>
      <span>{on ? 'Saved' : 'Save'}</span>
    </button>
  )
}

export function Alert({ children, actions }) {
  return (
    <div className="m-alert" role="alert">
      <Icon name="alert" />
      <div>
        <p>{children}</p>
        {actions && <div className="m-alert-actions">{actions}</div>}
      </div>
    </div>
  )
}

/** One toast at a time; pass { text, action?: [label, fn] }. */
export function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onDone, toast.action ? 6000 : 3000)
    return () => clearTimeout(t)
  }, [toast, onDone])
  return (
    <div className="m-toast-region" aria-live="polite">
      {toast && (
        <div key={toast.key} className="m-toast">
          <span>{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action[1]()
                onDone()
              }}
            >
              {toast.action[0]}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Seconds since `since` (or since mount), for honest progress text. */
export function useElapsed(since) {
  const [start] = useState(() => since || Date.now())
  const from = since || start
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return Math.max(0, Math.floor((now - from) / 1000))
}

export const mmss = (t) => `${Math.floor((t || 0) / 60)}:${String(Math.floor((t || 0) % 60)).padStart(2, '0')}`

export function compact(n) {
  if (n == null) return null
  return Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}
