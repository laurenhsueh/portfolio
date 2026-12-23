import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Leva } from 'leva'
import { Flyer, CAMERA } from '../site/butterflies/StageButterfly'
import { useReducedMotion } from '../site/hooks/useReducedMotion'
import { easeInOut, lerp, smooth } from '../site/butterflies/math'
import BloomRender, { T_DOTS, T_HOLD, T_REVEAL } from './BloomRender'
import { useBloomTune } from './bloomTune'
import SiteNav from '../site/SiteNav'
import SafeBoundary from '../site/SafeBoundary'
import { CONTACT } from '../site/content/contact'

// Concept 3 · Bloom (+ the dot-matrix intro). The page opens on a plain field (white / near-black)
// with the butterfly in the centre as glowing dots. Then the whole screen resolves, top to bottom,
// through dots and square pixels into the poster (BloomRender.jsx: a grainy gradient field with a
// ghost of a white orchid, CC0 photo, Wikimedia "White Orchid2.jpg"), while the butterfly flies to
// its place on the left and the name and work list fade in lower right. Every colour, glow, grain
// and grading value is live in the tuning panel (bloomTune.js).

const MOVE_AT = T_DOTS + T_HOLD // seconds after the butterfly has loaded: it flies while the screen resolves
const MOVE_DUR = T_REVEAL + 0.8
const INTRO_MAX_MS = 12000 // if the intro hasn't finished by now (a stalled GPU, a failed download), show the page anyway
const CENTRE = { at: [0.5, 0.46], span: 0.5, rot: [0.42, 0, 0] } // front-on, for the dots
const SIDE_ROT = [0.38, 0.3, 0.26] // its resting 3/4 pose; where it rests is in the panel (Layout)

const rgba = (hex, a) => {
  const v = parseInt(hex.slice(1, 7), 16)
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`
}
// contact icons, bottom left: thin line icons in the nav's style (1.6 stroke, currentColor)
const ICON = { viewBox: '0 0 24 24', width: 26, height: 26, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
function LinkedInGlyph() {
  return (
    <svg {...ICON}>
      <rect x="3" y="3" width="18" height="18" rx="4.5" />
      <path d="M8 10.5V16.5M12 16.5V10.5M12 13.2C12 11.6 13.2 10.5 14.6 10.5S17 11.6 17 13.2V16.5" />
      <circle cx="8" cy="7.6" r="0.4" fill="currentColor" />
    </svg>
  )
}
function MailGlyph() {
  return (
    <svg {...ICON}>
      <rect x="3" y="5.5" width="18" height="13" rx="3" />
      <path d="M4 7.5L12 13L20 7.5" />
    </svg>
  )
}

const DPR_MAX = typeof window !== 'undefined' ? Math.min(1.5, window.devicePixelRatio || 1) : 1

function Stage({ theme, reduced, skip, pointer, onPhase, tune, active = true }) {
  const [dpr, setDpr] = useState(DPR_MAX)
  // shared with BloomRender: the reveal starts on the first frame the butterfly is drawn, and
  // `settle` eases dark mode's bloom from its intro to its resting strength
  const clock = useMemo(() => ({ ready: false, settle: 0 }), [])
  const drive = useMemo(() => {
    let phase = 0
    const to = (p) => {
      if (p > phase) onPhase((phase = p))
    }
    return (t) => {
      clock.ready = true
      const { flyX = 0.6, restY = 0.38, flySpan = 0.6 } = tune.current ?? {}
      // the tuned spot is for landscape. Portrait (phones, upright tablets): its span is measured off
      // the narrow width, so it grows to stay the hero, and it settles over the orchids, a little
      // right of centre. Ultrawide: it drifts back toward the flowers so the middle doesn't go empty.
      const aspect = innerWidth / Math.max(1, innerHeight)
      const land = smooth(0.7, 1.15, aspect)
      const wide = smooth(1.9, 2.6, aspect)
      const SIDE = {
        at: [lerp(lerp(0.56, flyX, land), 0.46, wide), lerp(0.41, restY, land)],
        span: flySpan * lerp(1.7, 1, land),
        rot: SIDE_ROT,
      }
      const k = reduced || skip ? 1 : easeInOut(Math.min(1, Math.max(0, (t - MOVE_AT) / MOVE_DUR)))
      clock.settle = k
      if (k >= 0.7) to(2)
      const sway = Math.sin(t * 0.21) * 0.06 * (1 - k)
      const at = [lerp(CENTRE.at[0], SIDE.at[0], k), lerp(CENTRE.at[1], SIDE.at[1], k) - Math.sin(Math.PI * k) * 0.03]
      clock.at = at // the reveal blooms out from here
      clock.span = lerp(CENTRE.span, SIDE.span, k) // the dust around it scales with it
      return {
        // a slight lift mid-glide, so it reads as flying rather than sliding
        at,
        span: lerp(CENTRE.span, SIDE.span, k),
        rot: CENTRE.rot.map((r, i) => lerp(r, SIDE.rot[i], k) + (i === 1 ? sway : 0)),
        flying: smooth(0, 0.3, k) * (1 - smooth(0.7, 1, k)),
        // no halo while it's dots (only the wings become dots); it glows in as the screen resolves
        haloGain: 0.9 * smooth(0, 0.5, k),
        fade: 1,
      }
    }
  }, [clock, reduced, skip, onPhase, tune])

  return (
    <Canvas
      camera={CAMERA}
      // sharp at 1.5× on retina; if a machine (or a huge screen) can't hold the frame rate, it steps
      // down toward 1× and back up when it recovers. Drawing stops while the hero is scrolled away.
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      // the screen only ever gets one full-screen quad (the butterfly is drawn into its own buffer),
      // so no multisampling, depth or stencil on it: those cost a resolve every frame for nothing
      gl={{ alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)))}
        onIncline={() => setDpr((d) => Math.min(DPR_MAX, +(d + 0.25).toFixed(2)))}
        onFallback={() => setDpr(1)}
      />
      <Suspense fallback={null}>
        <Flyer drive={drive} theme={theme} reduced={reduced} flapRate={0.4} smokeAmount={0.08} haloGain={0.9} />
      </Suspense>
      <BloomRender theme={theme} reduced={reduced} skip={skip} pointer={pointer} clock={clock} tune={tune} />
    </Canvas>
  )
}

// the intro (dots → bloom) plays once per page load: coming back to the homepage from a case
// study shows the finished poster straight away (a full reload plays it again)
let introPlayed = false

export default function BloomConcept({ theme, replay, onReplay, onToggleTheme, home = false, skipIntro = false }) {
  const [skip, setSkip] = useState(() => home && (introPlayed || skipIntro))
  useEffect(() => {
    if (home) introPlayed = true
  }, [home])
  const reduced = useReducedMotion()
  const dark = theme !== 'light'
  const [phase, setPhase] = useState(0) // 0 intro · 2 settled (the copy fades in)
  const stage = useRef(null)
  // the real pointer, and a smoothed one that trails it (drives the cursor, the smear and the parallax)
  const raw = useRef({ x: -1e4, y: -1e4, inside: false })
  const pointer = useRef({ x: -1e4, y: -1e4, inside: false, nx: 0, ny: 0 })
  const cursor = useRef(null)
  const settled = useRef(false)
  settled.current = phase >= 2
  const onPhase = useCallback((p) => setPhase(p), [])
  // only animate while the hero is on screen (scrolled down to Work, it stops drawing)
  const [onScreen, setOnScreen] = useState(true)
  const visible = useRef(true)
  useEffect(() => {
    const el = stage.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    // ratio > 0: snapped to Work, the hero's bottom edge touches the top of the screen, which still
    // counts as "intersecting" with nothing of it showing
    const io = new IntersectionObserver(
      ([e]) => {
        const on = e.isIntersecting && e.intersectionRatio > 0
        visible.current = on
        setOnScreen(on)
        // reloaded while scrolled down to Work: the hero doesn't draw off screen, so the intro would
        // never finish and the projects it hides would never show. Skip straight to the end of it.
        if (home && !on && !settled.current) {
          setSkip(true)
          setPhase(2)
        }
      },
      { threshold: [0, 0.001] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [home])
  // the tuning panel: always on the prototype page; on the homepage only with ?tune in the URL
  const tuning = typeof location !== 'undefined' && new URLSearchParams(location.search).has('tune')
  const [v, tune] = useBloomTune(theme, { onReplay, tuning: !home || tuning })

  // a replay restarts the intro; a theme switch doesn't (the new theme radiates in over the settled page)
  useEffect(() => {
    setPhase(0)
    const id = setTimeout(() => setPhase(2), INTRO_MAX_MS)
    return () => clearTimeout(id)
  }, [replay])
  // the rest of the homepage stays hidden until the intro is done, so no 3D must count as done
  const onStageError = useCallback(() => setPhase(2), [])

  useEffect(() => {
    const el = stage.current
    const move = (e) => {
      const r = el.getBoundingClientRect()
      const first = !raw.current.inside
      raw.current = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true, panel: !!e.target.closest?.('[class*="leva-c-"]'), link: !!e.target.closest?.('a, button') }
      // entering: start the trailing cursor where the real one is, so it doesn't sweep in from a corner
      if (first) Object.assign(pointer.current, { x: raw.current.x, y: raw.current.y })
    }
    const leave = () => (raw.current = { ...raw.current, inside: false })
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)

    // the "heavy" cursor: every frame the smoothed pointer eases toward the real one
    let id, last = performance.now(), nx = 0, ny = 0, lastPx = '', lastPy = ''
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visible.current) {
        id = requestAnimationFrame(tick)
        return
      }
      const lag = Math.min(0.95, Math.max(0, tune.current?.cursorLag ?? 0.5))
      const rate = reduced ? 1 : 1 - Math.exp(-dt * (40 * (1 - lag) + 2)) // lag 0.5 → about 0.1 s to catch up
      const p = pointer.current, q = raw.current
      p.x += (q.x - p.x) * rate
      p.y += (q.y - p.y) * rate
      p.inside = q.inside
      // parallax: -1..1 from the centre, eased further still, so the layers drift
      const w = el.clientWidth || 1, h = el.clientHeight || 1
      const k = settled.current && q.inside && !reduced ? 1 : 0
      const ease = 1 - Math.exp(-dt * 2.2)
      nx += ((k ? (p.x / w) * 2 - 1 : 0) - nx) * ease
      ny += ((k ? (p.y / h) * 2 - 1 : 0) - ny) * ease
      p.nx = nx
      p.ny = ny
      const par = tune.current?.parallax ?? 1
      const px = (nx * par).toFixed(4), py = (ny * par).toFixed(4)
      if (px !== lastPx || py !== lastPy) {
        el.style.setProperty('--bl-px', px)
        el.style.setProperty('--bl-py', py)
        lastPx = px
        lastPy = py
      }
      const c = cursor.current
      if (c) {
        c.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
        c.classList.toggle('is-on', q.inside && !q.panel)
        c.classList.toggle('is-link', !!q.link)
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(id)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [tune, reduced])

  return (
    <section
      className={`bloom ${dark ? 'is-dark' : 'is-light'} ${phase >= 2 || skip ? 'is-settled' : ''}${home ? ' is-home' : ''}${skip ? ' is-instant' : ''}`}
      ref={stage}
      style={{
        background: v.startBg,
        '--bl-ink': v.text,
        '--bl-soft': rgba(v.text, dark ? 0.66 : 0.7),
        '--bl-accent': v.accent,
        '--nav-ink': v.text,
        '--nav-accent': v.accent,
        '--bl-text-x': `${v.textX}px`,
        '--bl-text-y': `${v.textY}px`,
      }}
    >
      <div className="bl-fly" aria-hidden="true">
        {/* keyed on replay, so it restarts the intro cleanly; theme changes are applied live */}
        {/* no WebGL on this machine: the hero is its plain background, and the page still works */}
        <SafeBoundary key={replay} onError={onStageError}>
          <Stage theme={theme} reduced={reduced} skip={skip} pointer={pointer} onPhase={onPhase} tune={tune} active={onScreen} />
        </SafeBoundary>
      </div>

      <SiteNav theme={theme} onToggleTheme={onToggleTheme} />

      <div className="bl-copy">
        <h1 className="bl-name">Lauren Hsueh</h1>
        <p className="bl-intro">Multidisciplinary designer making magic with art and technology.</p>
      </div>

      <footer className="bl-foot">
        <span className="bl-contact">
          {CONTACT.linkedin && (
            <a href={CONTACT.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" title="LinkedIn">
              <LinkedInGlyph />
            </a>
          )}
          {CONTACT.email && (
            <a href={`mailto:${CONTACT.email}`} aria-label={`Email ${CONTACT.email}`} title={CONTACT.email}>
              <MailGlyph />
            </a>
          )}
        </span>
        <a className="bl-down" href="/work">
          <span>View projects</span>
          <svg viewBox="0 0 24 12" width="18" height="9" aria-hidden="true">
            <path d="M2 2 L12 10 L22 2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
        <span className="bl-foot-end" />
      </footer>

      {/* phones only, during the loading screen: a heads-up that it's made for a bigger screen */}
      {home && !skip && (
        <p className="bl-note" role="note">
          Best viewed on desktop
        </p>
      )}

      {/* on the homepage: the poster fades into the work section's colour below */}
      {home && <div className="bl-fade" aria-hidden="true" />}

      <div className="bl-cursor" ref={cursor} aria-hidden="true">
        <span />
      </div>

      {/* prototype tuning panel (not part of the design); drag it by its title bar */}
      <Leva
        hidden={home && !tuning}
        collapsed
        titleBar={{ title: `Bloom · ${dark ? 'dark' : 'light'} · tune`, position: { x: 0, y: 84 } }}
        theme={{ fonts: { mono: 'var(--cx-mono)', sans: 'var(--cx-mono)' }, sizes: { rootWidth: '300px' } }}
      />
    </section>
  )
}
