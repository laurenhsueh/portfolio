import { useCallback, useEffect, useRef, useState } from 'react'
import SkyScene from './SkyScene'
import { clamp, gardenHere } from './windows'
import { useOnScreen } from '../hooks/useOnScreen'
import { home, lastProject, zoomInto } from './zoom'
import { isPlainClick } from '../hooks/useHashRoute'
import { useReducedMotion } from '../hooks/useReducedMotion'
import SafeBoundary from '../SafeBoundary'
import { Loading } from '../Notice'
import '../styles/sky.css'

// "drag to look around" fills the sky once per visit, then waits at the bottom until you've moved around
let told = false
let tried = false

/** Keeps each window's link and name on top of its place in the 3D scene. */
export function useLabels() {
  const els = useRef([])
  const onFrame = useCallback((spots) => {
    spots.forEach((s, i) => {
      const el = els.current[i]
      if (!el || !s) return
      el.style.transform = `translate3d(${s.x - s.w / 2}px, ${s.y - s.h / 2}px, 0)`
      el.style.width = `${s.w}px`
      el.style.height = `${s.h}px`
      el.style.opacity = s.on
      el.style.zIndex = Math.round(s.z * 10) + 200 // closer ones take the click
    })
  }, [])
  return [els, onFrame]
}

/** A window's picture, and the opening it's in, measured from the top left of the screen. */
export function onPage(spot, box) {
  const r = box.getBoundingClientRect()
  const shift = ({ x, y, w, h }) => ({ x: x + r.left, y: y + r.top, w, h })
  return [shift(spot.pic), shift(spot)]
}

/** The Garden: a sky you can move around in, with each project in an opening. */
export default function SkyGarden({ theme, onFail }) {
  const box = useRef(null)
  const spots = useRef([])
  const { phone, windows, bounds, backAt } = gardenHere()
  // coming back from a project, it opens where you left it
  const [start] = useState(() => {
    const was = windows.find((w) => w.href === lastProject())
    if (!was) return { x: phone ? bounds.x[0] : 0.2, y: phone ? 1 : 0.5, glide: 2.4 }
    return backAt(was)
  })
  const view = useRef({ mx: 0, my: 0, show: 1, ...start })
  const drag = useRef(null)
  const moved = useRef(false)
  const active = useOnScreen(box)
  const reduced = useReducedMotion()
  const [labels, place] = useLabels()
  const settle = useRef(0)
  useEffect(() => () => clearTimeout(settle.current), [])
  // the words step back while you're moving, and come back once you stop
  const moving = () => {
    view.current.touched = true
    box.current.classList.add('is-moving')
    clearTimeout(settle.current)
    settle.current = setTimeout(() => {
      if (!drag.current) box.current?.classList.remove('is-moving')
    }, 600)
  }

  // on the way in the sky dims, says what to do, and clears again. The words then stay, small, until you
  // move around, which clears them at any point.
  const [hint, setHint] = useState(tried ? 'gone' : told ? 'stay' : 'wait')
  const ready = useRef(false)
  const [drawn, setDrawn] = useState(false)
  const onFrame = useCallback(
    (s) => {
      place(s)
      if (ready.current) return
      ready.current = true // the sky is drawn: now it can dim
      setDrawn(true)
      const back = home() // and if you've just closed a project, the sky can show around its picture
      setTimeout(() => setHint((h) => (h === 'wait' ? 'on' : h)), back ? 900 : 0) // after the zoom, not under it
    },
    [place],
  )
  useEffect(() => {
    if (hint === 'on') told = true
    const next = { on: ['off', 2300], off: [tried ? 'gone' : 'stay', 700], leave: ['gone', 400] }[hint]
    if (!next) return
    const id = setTimeout(() => setHint(next[0] === 'stay' && tried ? 'gone' : next[0]), next[1])
    return () => clearTimeout(id)
  }, [hint])

  // the picture you click grows into the project's page (zoom.js)
  const enter = (e, i) => {
    if (reduced || !isPlainClick(e)) return
    e.preventDefault()
    zoomInto(windows[i], ...onPage(spots.current[i], box.current))
    leaving.current = true
  }
  const leaving = useRef(false)

  const pan = (dx, dy) => {
    if (leaving.current) return
    moving()
    if (!tried) {
      tried = true
      setHint((h) => ({ wait: 'gone', on: 'off', stay: 'leave' })[h] ?? h)
    }
    view.current.x = clamp(view.current.x + dx, bounds.x)
    view.current.y = clamp(view.current.y + dy, bounds.y)
  }
  // sideways on a trackpad pans too; up and down still scrolls the page
  useEffect(() => {
    const el = box.current
    const wheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      pan(e.deltaX * 0.01, 0)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
    // pan only touches refs, so the first one is as good as any
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onMove = (e) => {
    const r = box.current.getBoundingClientRect()
    if (e.pointerType === 'mouse') {
      view.current.mx = ((e.clientX - r.left) / r.width) * 2 - 1
      view.current.my = ((e.clientY - r.top) / r.height) * 2 - 1
    }
    if (!drag.current) return
    const dx = e.clientX - drag.current[0]
    const dy = e.clientY - drag.current[1]
    if (!moved.current && Math.hypot(e.clientX - drag.current[2], e.clientY - drag.current[3]) > 6) {
      moved.current = true
      box.current.setPointerCapture(e.pointerId)
      box.current.classList.add('is-dragging')
    }
    // one screen height is 8.83 units at the main layer; it moves further than your hand, a finger most of all
    const mouse = e.pointerType === 'mouse'
    const unit = (8.83 / r.height) * (mouse ? 1.5 : 2.4)
    pan(-dx * unit, mouse ? dy * unit : 0) // a finger only goes sideways: everything hangs in one row there
    drag.current = [e.clientX, e.clientY, drag.current[2], drag.current[3]]
  }
  const drop = () => {
    drag.current = null
    if (moved.current) moving()
    box.current.classList.remove('is-dragging')
  }
  const onKey = (e) => {
    const step = { ArrowLeft: [-1.2, 0], ArrowRight: [1.2, 0], ArrowUp: [0, 0.8], ArrowDown: [0, -0.8] }[e.key]
    if (!step) return
    e.preventDefault()
    pan(...step)
  }

  return (
    <section
      ref={box}
      className="sky-garden"
      data-cursor="Drag"
      aria-labelledby="sky-title"
      onPointerDown={(e) => {
        if (e.button) return
        moved.current = false
        drag.current = [e.clientX, e.clientY, e.clientX, e.clientY]
      }}
      onPointerMove={onMove}
      onPointerUp={drop}
      onPointerCancel={drop}
      onPointerLeave={() => Object.assign(view.current, { mx: 0, my: 0 })}
      onKeyDown={onKey}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        if (!moved.current) return
        e.preventDefault() // that was a drag, not a click
        e.stopPropagation()
        moved.current = false
      }}
    >
      <SafeBoundary onError={onFail}>
        <SkyScene {...{ theme, windows, view, spots, reduced, active, onFrame }} />
      </SafeBoundary>
      <ul className="sky-windows">
        {windows.map((w, i) => (
          <li key={w.name} ref={(el) => (labels.current[i] = el)}>
            <a
              className="sky-window"
              href={w.href}
              onClick={(e) => enter(e, i)}
              // tabbing to a window brings it into view
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) Object.assign(view.current, { x: w.at[0], y: 0.5 })
              }}
            >
              <span className="sky-name">{w.name}</span>
              <span className="sky-note">{w.note}</span>
            </a>
          </li>
        ))}
      </ul>
      {!drawn && (
        <Loading>
          <button type="button" onClick={onFail}>
            See the projects as a list
          </button>
        </Loading>
      )}
      <header className="sky-head">
        <h1 id="sky-title">Garden</h1>
        <p>More work, experiments, and explorations.</p>
      </header>
      {hint !== 'gone' && (drawn || hint === 'wait') && (
        <p className={`sky-hint is-${hint}`}>
          <svg viewBox="0 0 32 16" width="48" height="24" aria-hidden="true">
            <path d="M8 3 3 8l5 5M24 3l5 5-5 5M3 8h26" />
          </svg>
          {matchMedia('(hover: none)').matches ? 'Swipe' : 'Click and drag'} to look around
        </p>
      )}
    </section>
  )
}
