import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Flyer, CAMERA } from './Flyer'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { easeInOut, lerp, smooth } from './math'
import BloomRender, { T_DOTS, T_HOLD, T_REVEAL } from './BloomRender'
import { LOOK } from './look'
import SiteNav from '../SiteNav'
import SafeBoundary from '../SafeBoundary'
import { heroStyle, HeroText, intro } from './HeroText'

// The homepage's hero. It opens on a plain field (white / near-black) with the butterfly in the centre as
// glowing dots. Then the whole screen resolves, top to bottom, through dots and square pixels into the
// poster (BloomRender.jsx: a grainy gradient field with a ghost of a white orchid, CC0 photo, Wikimedia
// "White Orchid2.jpg"), while the butterfly flies to its place and the name fades in lower right.
// Every colour, glow, grain and grading value is in look.js.

// the tuning panel is only for trying things out: ?tune
const BloomPanel = lazy(() => import('./BloomPanel'))
const TUNING = new URLSearchParams(location.search).has('tune')

const MOVE_AT = T_DOTS + T_HOLD // seconds after the butterfly has loaded: it flies while the screen resolves
const MOVE_DUR = T_REVEAL + 0.8
const INTRO_MAX_MS = 12000 // if the intro hasn't finished by now (a stalled GPU), show the page anyway
const START_MAX_MS = 6000 // and if it hasn't even started (a slow connection), don't keep anyone waiting
const CENTRE = { at: [0.5, 0.46], span: 0.5, rot: [0.42, 0, 0] } // front-on, for the dots
const SIDE_ROT = [0.38, 0.3, 0.26] // its resting 3/4 pose; where it rests is in the panel (Layout)

const DPR_MAX = typeof window !== 'undefined' ? Math.min(1.5, window.devicePixelRatio || 1) : 1

function Stage({ theme, reduced, skip, pointer, onPhase, tune, started, active = true }) {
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
      started.current = true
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
  }, [clock, reduced, skip, onPhase, tune, started])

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

export default function Bloom({ theme, onToggleTheme, skipIntro = false }) {
  const [skip, setSkip] = useState(() => intro.played || skipIntro)
  const [replay, setReplay] = useState(0)
  useEffect(() => {
    intro.played = true
  }, [])
  const reduced = useReducedMotion()
  const dark = theme !== 'light'
  const [phase, setPhase] = useState(0) // 0 intro · 2 settled (the copy fades in)
  const stage = useRef(null)
  // the real pointer, and a smoothed one that trails it (drives the cursor, the smear and the parallax)
  const raw = useRef({ x: -1e4, y: -1e4, inside: false })
  const pointer = useRef({ x: -1e4, y: -1e4, inside: false, nx: 0, ny: 0 })
  const settled = useRef(false)
  const started = useRef(false) // the butterfly has been drawn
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
        if (!on && !settled.current) {
          setSkip(true)
          setPhase(2)
        }
      },
      { threshold: [0, 0.001] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const [tuned, setTuned] = useState(null)
  const v = tuned?.theme === theme ? tuned.values : LOOK[theme]
  const tune = useRef(v) // the renderer reads it every frame
  tune.current = v

  // a replay restarts the intro; a theme switch doesn't (the new theme radiates in over the settled page)
  useEffect(() => {
    setPhase(0)
    const end = setTimeout(() => setPhase(2), INTRO_MAX_MS)
    const start = setTimeout(() => {
      if (started.current) return
      setSkip(true) // the poster comes in as it downloads, without the intro
      setPhase(2)
    }, START_MAX_MS)
    return () => {
      clearTimeout(end)
      clearTimeout(start)
    }
  }, [replay])
  // the rest of the homepage stays hidden until the intro is done, so no 3D must count as done
  const onStageError = useCallback(() => setPhase(2), [])

  useEffect(() => {
    const el = stage.current
    // a finger scrolls the page, so there the water answers a tap, not a drag
    let down = null
    const press = (e) => (down = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null)
    const lift = (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return
      const r = el.getBoundingClientRect()
      const at = { x: e.clientX - r.left, y: e.clientY - r.top, inside: false }
      raw.current = at
      Object.assign(pointer.current, at, { tap: {} })
    }
    const move = (e) => {
      if (e.pointerType === 'touch') return
      const r = el.getBoundingClientRect()
      const first = !raw.current.inside
      raw.current = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true }
      // entering: start the trailing cursor where the real one is, so it doesn't sweep in from a corner
      if (first) Object.assign(pointer.current, { x: raw.current.x, y: raw.current.y })
    }
    const leave = () => (raw.current = { ...raw.current, inside: false })
    el.addEventListener('pointerdown', press)
    el.addEventListener('pointerup', lift)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)

    // the "heavy" cursor: every frame the smoothed pointer eases toward the real one
    let id,
      last = performance.now(),
      nx = 0,
      ny = 0,
      lastPx = '',
      lastPy = ''
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visible.current) {
        id = requestAnimationFrame(tick)
        return
      }
      const lag = Math.min(0.95, Math.max(0, tune.current?.cursorLag ?? 0.5))
      const rate = reduced ? 1 : 1 - Math.exp(-dt * (40 * (1 - lag) + 2)) // lag 0.5 → about 0.1 s to catch up
      const p = pointer.current,
        q = raw.current
      p.x += (q.x - p.x) * rate
      p.y += (q.y - p.y) * rate
      p.inside = q.inside
      // parallax: -1..1 from the centre, eased further still, so the layers drift
      const w = el.clientWidth || 1,
        h = el.clientHeight || 1
      const k = settled.current && q.inside && !reduced ? 1 : 0
      const ease = 1 - Math.exp(-dt * 2.2)
      nx += ((k ? (p.x / w) * 2 - 1 : 0) - nx) * ease
      ny += ((k ? (p.y / h) * 2 - 1 : 0) - ny) * ease
      p.nx = nx
      p.ny = ny
      const par = tune.current?.parallax ?? 1
      const px = (nx * par).toFixed(4),
        py = (ny * par).toFixed(4)
      if (px !== lastPx || py !== lastPy) {
        el.style.setProperty('--bl-px', px)
        el.style.setProperty('--bl-py', py)
        lastPx = px
        lastPy = py
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(id)
      el.removeEventListener('pointerdown', press)
      el.removeEventListener('pointerup', lift)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [tune, reduced])

  return (
    <section
      className={`bloom ${dark ? 'is-dark' : 'is-light'} ${phase >= 2 || skip ? 'is-settled' : ''} is-home${skip ? ' is-instant' : ''}`}
      ref={stage}
      style={heroStyle(v, dark)}
    >
      <div className="bl-fly" aria-hidden="true">
        {/* keyed on replay, so it restarts the intro cleanly; theme changes are applied live */}
        {/* no WebGL on this machine: the hero is its plain background, and the page still works */}
        <SafeBoundary key={replay} onError={onStageError}>
          <Stage
            theme={theme}
            reduced={reduced}
            skip={skip}
            pointer={pointer}
            onPhase={onPhase}
            tune={tune}
            started={started}
            active={onScreen}
          />
        </SafeBoundary>
      </div>

      <SiteNav theme={theme} onToggleTheme={onToggleTheme} />

      <HeroText />

      {/* phones only, during the loading screen: a heads-up that it's made for a bigger screen */}
      {!skip && (
        <p className="bl-note" role="note">
          Best viewed on desktop
        </p>
      )}

      {/* the poster fades into the work section's colour below */}
      <div className="bl-fade" aria-hidden="true" />

      {TUNING && (
        <Suspense fallback={null}>
          <BloomPanel key={theme} theme={theme} onChange={setTuned} onReplay={() => setReplay((n) => n + 1)} />
        </Suspense>
      )}
    </section>
  )
}
