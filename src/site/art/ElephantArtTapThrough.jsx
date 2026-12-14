import { useEffect, useRef, useState } from 'react'

/**
 * Elephant's Work card art. Static: V3's Home screen in a phone, tilted in 3D, with a spotlight
 * tip ("Start here") and a group step ("I'll take it") floating beside it, on a warm tan gradient.
 * On hovering the card: the components grey out and shrink, the phone grows, and a finger
 * (a translucent circle) opens English Essay, the spotlight lights up its first step, the finger
 * checks it off, then the sheet scrolls down to "Get more steps" and "Add all" gets underlined.
 *
 * Screen coordinates are the Figma frame's own 390 × 850 pixels (Final Mockup v3).
 */
const ART = '/case-studies/elephant/art/'
const PHONE_W = 418 // 390 screen + 14px bezel each side
const PHONE_H = 878
const SHEET_TOP = 40 // the full-screen sheet starts below the status bar
const SHEET_SCROLL = 264 // sheet image is 1074 tall in an 810 window
const ZOOM_MS = 900 // keep in sync with .ea-zoom's transition in styles/art.css
const SCROLL_MS = 2800 // keep in sync with .ea-sheet-scroll / .ea-finger.is-slow

// one pass of the loop; each step sets some of the scene, then waits `ms`
const STEPS = [
  { ms: 500, finger: { x: 250, y: 700, on: false } },
  { ms: 750, finger: { x: 195, y: 509, on: true } },
  { ms: 170, press: true },
  { ms: 800, press: false, sheet: true, finger: { x: 195, y: 509, on: false } },
  { ms: 1100, spot: true },
  { ms: ZOOM_MS + 100, zoom: { s: 1.25, x: 52, y: 327 }, finger: { x: 52, y: 327, on: true } },
  { ms: 170, press: true },
  { ms: 700, press: false, done: true },
  { ms: ZOOM_MS + 100, zoom: { s: 1, x: 52, y: 327 }, spot: false, finger: { x: 240, y: 720, on: true } },
  { ms: SCROLL_MS + 150, scroll: SHEET_SCROLL, finger: { x: 240, y: 460, on: true, slow: true } },
  { ms: 300, finger: { x: 344, y: 562, on: true } },
  { ms: 1300, mark: true },
  { ms: 600, finger: { x: 344, y: 562, on: false } },
  { ms: 1000, scroll: 0, mark: false },
  { ms: 900, sheet: false, done: false },
  { ms: 600 },
]

// the zoom always keeps an origin, so scaling back to 1 never jumps to the centre
const START = {
  sheet: false,
  scroll: 0,
  zoom: { s: 1, x: 195, y: 425 },
  finger: { x: 250, y: 700, on: false },
  press: false,
  spot: false,
  done: false,
  mark: false,
}

export default function ElephantArtTapThrough() {
  const rootRef = useRef(null)
  const [fit, setFit] = useState(0.33)
  const [active, setActive] = useState(false)
  const [scene, setScene] = useState(START)

  // fit the phone to the art's height
  useEffect(() => {
    const el = rootRef.current
    const ro = new ResizeObserver(([e]) => setFit((e.contentRect.height * 0.8) / PHONE_H))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // hover is on the whole Work card, not just the art
  useEffect(() => {
    const card = rootRef.current?.closest('.work-card, .wk-link')
    if (!card || !matchMedia('(hover: hover)').matches) return
    const on = () => setActive(true)
    const off = () => setActive(false)
    card.addEventListener('mouseenter', on)
    card.addEventListener('mouseleave', off)
    return () => {
      card.removeEventListener('mouseenter', on)
      card.removeEventListener('mouseleave', off)
    }
  }, [])

  // run the tap-through while hovered; reset when the pointer leaves
  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setScene((s) => ({ ...START, zoom: { ...(s.zoom ?? START.zoom), s: 1 } }))
      return
    }
    let stop = false
    let timer = 0
    let i = 0
    const tick = () => {
      if (stop) return
      const st = STEPS[i]
      setScene((s) => {
        const next = { ...s }
        for (const k of Object.keys(START)) if (k in st) next[k] = st[k]
        return next
      })
      timer = setTimeout(tick, st.ms)
      i = (i + 1) % STEPS.length
    }
    tick()
    return () => {
      stop = true
      clearTimeout(timer)
    }
  }, [active])

  const { sheet, scroll, finger, press, spot, done, mark } = scene
  const zoom = scene.zoom ?? START.zoom
  const zoomStyle = {
    transform: `scale(${zoom.s})`,
    transformOrigin: `${((zoom.x + 14) / PHONE_W) * 100}% ${((zoom.y + 14) / PHONE_H) * 100}%`,
  }

  return (
    <div className={`ea${active ? ' is-active' : ''}`} ref={rootRef} aria-hidden="true">
      <div className="ea-items">
        <img className="ea-tip" src={`${ART}tip.webp`} alt="" width="300" height="80" />
        <img className="ea-step" src={`${ART}step.webp`} alt="" width="342" height="48" />
      </div>

      <div className="ea-stage" style={{ '--fit': fit }}>
        <div className="ea-zoom" style={zoomStyle}>
          <div className="ea-phone">
            <div className="ea-screen">
              <img className="ea-home" src={`${ART}home.webp`} alt="" />
              <span className={`ea-scrim${sheet ? ' is-on' : ''}`} />
              <div className={`ea-sheet${sheet ? ' is-on' : ''}`} style={{ top: SHEET_TOP }}>
                <div className="ea-sheet-scroll" style={{ transform: `translateY(${-scroll}px)` }}>
                  <img src={`${ART}sheet.webp`} alt="" />
                  {/* the first step's circle, checked off (sheet y 263–311, circle at x 40–64) */}
                  <span className={`ea-check${done ? ' is-on' : ''}`} style={{ left: 40, top: 275 }} />
                  {/* under "Add all" (sheet y 786–806) */}
                  <span className={`ea-mark${mark ? ' is-on' : ''}`} style={{ left: 323, top: 807, width: 43 }} />
                </div>
              </div>
              {/* the spotlight on the first step: a lit cut-out with a white ring, like the app's tips */}
              <span
                className={`ea-spot${spot ? ' is-on' : ''}`}
                style={{ left: 21, top: SHEET_TOP + 260, width: 348, height: 54 }}
              />
              <span
                className={`ea-finger${finger.on ? ' is-on' : ''}${press ? ' is-press' : ''}${finger.slow ? ' is-slow' : ''}`}
                style={{ left: finger.x, top: finger.y }}
              />
            </div>
            <span className="ea-island" />
          </div>
        </div>
      </div>
    </div>
  )
}
