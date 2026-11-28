import { useEffect, useRef, useState } from 'react'

/**
 * Huddle's Work card art. Static: the Home screen in a phone, tilted in 3D, with the West Coast
 * Office community card and a Wordle chip beside it, on a light warm-neutral linear gradient
 * (so the McCarthy reds read) with a soft drop shadow under the phone.
 * On hovering the card: the components grey out and shrink, the phone grows, and a finger
 * (a translucent circle) taps through Home → Feed → scroll → a community → back Home, on loop.
 *
 * Screen coordinates are the Figma frame's own 402 × 874 pixels.
 */
const ART = '/case-studies/huddle/art/'
const PHONE_W = 430 // 402 screen + 14px bezel each side
const PHONE_H = 902
const FEED_SCROLL = 1250 // lands "West Coast Office" (feed y 1498) at screen y 248
const ZOOM_MS = 900 // keep in sync with .ha-zoom's transition in styles/art.css
const SCROLL_MS = 3400 // keep in sync with .ha-feed-scroll / .ha-finger.is-slow

// one pass of the loop; each step sets some of the scene, then waits `ms`.
// `mark` underlines a community name: 'feed' (in the post header) or 'community' (page title).
const STEPS = [
  { ms: 500, screen: 'home', finger: { x: 250, y: 640, on: false } },
  { ms: 450, finger: { x: 250, y: 640, on: true } },
  { ms: ZOOM_MS + 100, zoom: { s: 1.2, x: 126, y: 838 }, finger: { x: 126, y: 838, on: true } },
  { ms: 170, press: true },
  { ms: 280, press: false, screen: 'feed' },
  { ms: ZOOM_MS + 100, zoom: { s: 1, x: 126, y: 838 }, finger: { x: 240, y: 700, on: true } },
  { ms: SCROLL_MS + 150, scroll: FEED_SCROLL, finger: { x: 240, y: 300, on: true, slow: true } },
  { ms: ZOOM_MS + 100, zoom: { s: 1.2, x: 133, y: 248 }, finger: { x: 133, y: 252, on: true } },
  { ms: 650, mark: 'feed' },
  { ms: 170, press: true },
  { ms: 320, press: false, screen: 'community', mark: null },
  { ms: ZOOM_MS + 100, zoom: { s: 1, x: 133, y: 248 }, finger: { x: 200, y: 520, on: true } },
  { ms: 1100, mark: 'community' },
  { ms: ZOOM_MS + 100, zoom: { s: 1.16, x: 49, y: 838 }, finger: { x: 49, y: 838, on: true } },
  { ms: 170, press: true },
  { ms: 320, press: false, screen: 'home', mark: null, scrollReset: true },
  { ms: ZOOM_MS + 100, zoom: { s: 1, x: 49, y: 838 }, finger: { x: 49, y: 838, on: false } },
  { ms: 700 },
]

// the zoom always keeps an origin, so scaling back to 1 never jumps to the centre
const START = {
  screen: 'home',
  scroll: 0,
  zoom: { s: 1, x: 201, y: 437 },
  finger: { x: 250, y: 640, on: false },
  press: false,
  mark: null,
}

export default function HuddleArt() {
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
    const card = rootRef.current?.closest('.work-card')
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
      // keep the current zoom origin while settling back, so leaving mid-zoom doesn't jump
      setScene((s) => ({ ...START, zoom: { ...(s.zoom ?? START.zoom), s: 1 } }))
      return
    }
    let stop = false
    let timer = 0
    let i = 0
    const tick = () => {
      if (stop) return
      const st = STEPS[i]
      setScene((s) => ({
        screen: st.screen ?? s.screen,
        scroll: st.scrollReset ? 0 : (st.scroll ?? s.scroll),
        zoom: st.zoom ?? s.zoom ?? START.zoom,
        finger: st.finger ?? s.finger,
        press: st.press ?? s.press,
        mark: 'mark' in st ? st.mark : s.mark,
      }))
      timer = setTimeout(tick, st.ms)
      i = (i + 1) % STEPS.length
    }
    tick()
    return () => {
      stop = true
      clearTimeout(timer)
    }
  }, [active])

  const { screen, scroll, finger, press, mark } = scene
  const zoom = scene.zoom ?? START.zoom
  const zoomStyle = {
    transform: `scale(${zoom.s})`,
    transformOrigin: `${((zoom.x + 14) / PHONE_W) * 100}% ${((zoom.y + 14) / PHONE_H) * 100}%`,
  }

  return (
    <div className={`ha${active ? ' is-active' : ''}`} ref={rootRef} aria-hidden="true">
      <div className="ha-items">
        <img className="ha-card" src={`${ART}card-west-coast.webp`} alt="" width="519" height="678" />
        <div className="ha-wordle">
          {[...'CRAFT'].map((ch, i) => (
            <span key={i}>{ch}</span>
          ))}
        </div>
      </div>

      <div className="ha-stage" style={{ '--fit': fit }}>
        <div className="ha-zoom" style={zoomStyle}>
          <div className="ha-phone">
            <div className="ha-screen">
              <img className={`ha-layer${screen === 'home' ? ' is-on' : ''}`} src={`${ART}home.webp`} alt="" />
              <div className={`ha-layer ha-feed${screen === 'feed' ? ' is-on' : ''}`}>
                <div className="ha-feed-scroll" style={{ transform: `translateY(${-scroll}px)` }}>
                  <img className="ha-feed-body" src={`${ART}feed-body.webp`} alt="" />
                  {/* under "West Coast Office" in the post header (feed y 1494–1503) */}
                  <span
                    className={`ha-mark${mark === 'feed' ? ' is-on' : ''}`}
                    style={{ left: 78, top: 1507, width: 111 }}
                  />
                </div>
                <img className="ha-feed-nav" src={`${ART}feed-nav.webp`} alt="" />
              </div>
              <div className={`ha-layer${screen === 'community' ? ' is-on' : ''}`}>
                <img src={`${ART}community.webp`} alt="" />
                {/* under the page title "West Coast Office" (y 167–181) */}
                <span
                  className={`ha-mark is-title${mark === 'community' ? ' is-on' : ''}`}
                  style={{ left: 25, top: 186, width: 159 }}
                />
              </div>
              <span
                className={`ha-finger${finger.on ? ' is-on' : ''}${press ? ' is-press' : ''}${finger.slow ? ' is-slow' : ''}`}
                style={{ left: finger.x, top: finger.y }}
              />
            </div>
            <span className="ha-island" />
          </div>
        </div>
      </div>
    </div>
  )
}
