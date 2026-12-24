import { useEffect, useMemo, useRef, useState } from 'react'
import SkyScene from './SkyScene'
import { peekWindows } from './windows'
import { useOnScreen } from '../hooks/useOnScreen'
import { onPage, useLabels } from './SkyGarden'
import { zoomInto } from './zoom'
import { isPlainClick } from '../hooks/useHashRoute'
import { useReducedMotion } from '../hooks/useReducedMotion'
import SafeBoundary from '../SafeBoundary'
import '../styles/sky.css'

/**
 * The homepage's way into the Garden, below the featured work: as you scroll, clouds roll up over
 * the page, then the openings rise through them. Scrolling drives it both ways, and then
 * carries on down to the contact details.
 */
export default function SkyPeek({ theme }) {
  const box = useRef(null)
  const inner = useRef(null)
  const spots = useRef([])
  const flipped = useRef(null)
  const view = useRef({ x: 0, y: 0, mx: 0, my: 0, show: 0 })
  const active = useOnScreen(box)
  const reduced = useReducedMotion()
  const [labels, onFrame] = useLabels()
  // re-placed only when the screen's shape changes enough to matter
  const [aspect, setAspect] = useState(() => Math.round((innerWidth / innerHeight) * 10) / 10)
  const windows = useMemo(() => peekWindows(aspect), [aspect])
  useEffect(() => {
    // measured off the preview itself, which keeps its height while a phone's address bar slides away
    const on = () => setAspect(Math.round((inner.current.clientWidth / inner.current.clientHeight) * 10) / 10)
    on()
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])
  // on phones there's one opening, and it changes into the next project every few seconds
  const { cycle } = windows[0]
  const [turn, setTurn] = useState(0)
  const [ready, setReady] = useState(false) // not before you can see the first one
  useEffect(() => {
    if (!cycle || !active || !ready || reduced) return
    const id = setInterval(() => setTurn((n) => n + 1), 3600)
    return () => clearInterval(id)
  }, [cycle, active, ready, reduced])
  view.current.turn = turn
  const items = cycle ? [cycle[turn % cycle.length]] : windows

  useEffect(() => {
    const read = () => {
      if (!box.current) return // already leaving the page
      const r = box.current.getBoundingClientRect()
      const vh = inner.current.clientHeight
      const p = Math.min(1, Math.max(0, (vh - r.top) / r.height)) // 0 as it arrives, 1 at its end
      view.current.show = reduced ? 1 : Math.min(1, Math.max(0, p / 0.6))
      // the sky's soft top edge starts right under the work, and climbs off the top once the
      // picture fills the screen, so there's never a line where the page ends
      const pin = Math.min(1, p / (vh / r.height))
      const rest = Math.min(1, Math.max(0, (p - vh / r.height) / 0.16))
      inner.current.style.setProperty('--edge', reduced && pin === 1 ? '140%' : `${(82 + rest * 40).toFixed(1)}%`)
      inner.current.style.setProperty('--say', reduced ? 1 : Math.min(1, Math.max(0, (p - 0.55) / 0.2)).toFixed(3))
    }
    read()
    addEventListener('scroll', read, { passive: true })
    addEventListener('resize', read)
    return () => {
      removeEventListener('scroll', read)
      removeEventListener('resize', read)
    }
  }, [reduced])

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return
    const r = inner.current.getBoundingClientRect()
    view.current.mx = ((e.clientX - r.left) / r.width) * 2 - 1
    view.current.my = ((e.clientY - r.top) / r.height) * 2 - 1
  }

  return (
    <section
      ref={box}
      className="sky-peek"
      aria-labelledby="peek-title"
      onPointerMove={onMove}
      onPointerLeave={() => Object.assign(view.current, { mx: 0, my: 0 })}
    >
      <div className="sky-peek-in" ref={inner}>
        <div className="sky-peek-art">
          <SafeBoundary>
            <SkyScene {...{ theme, windows, view, spots, reduced, active, onFrame, flipped }} onReady={setReady} />
          </SafeBoundary>
        </div>
        <ul className="sky-windows is-quiet" aria-hidden="true">
          {items.map((w, i) => (
            <li key={i} ref={(el) => (labels.current[i] = el)}>
              <a
                className="sky-window"
                href={w.href}
                tabIndex={-1}
                onClick={(e) => {
                  if (reduced || !isPlainClick(e)) return
                  e.preventDefault()
                  zoomInto(w, ...onPage(spots.current[i], inner.current))
                }}
              >
                <span className="sky-name" key={w.name}>
                  {w.name}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="sky-peek-say">
          <h2 id="peek-title">Interested in my other work?</h2>
          <a href="/garden">Explore my garden</a>
        </div>
      </div>
      <canvas className="sky-flip" ref={flipped} aria-hidden="true" />
    </section>
  )
}
