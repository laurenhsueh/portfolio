import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { Flyer, CAMERA } from '../site/butterflies/StageButterfly'
import { useReducedMotion } from '../site/hooks/useReducedMotion'
import DotMatrix from './DotMatrix'

// Concept 2 · dot-matrix reveal (the effect itself is in ./DotMatrix.jsx).


export default function MatrixConcept({ theme }) {
  const reduced = useReducedMotion()
  const pointer = useRef({ x: -1e4, y: -1e4, inside: false })
  const stage = useRef(null)
  const clock = useMemo(() => ({ ready: false }), [])
  const drive = useMemo(
    () => (t) => {
      clock.ready = true
      return { at: [0.5, 0.47], span: 0.52, rot: [0.42, Math.sin(t * 0.21) * 0.08, 0], fade: 1 }
    },
    [clock],
  )

  useEffect(() => {
    const move = (e) => {
      const r = stage.current.getBoundingClientRect()
      pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true }
    }
    const leave = () => (pointer.current = { ...pointer.current, inside: false })
    const el = stage.current
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  const roles = ['Lauren Hsueh', 'Product Manager', 'UI/UX Designer', 'Graphic Designer', '3D & Motion', 'Platform Owner']
  const line = (
    <span className="mx-roles">
      {roles.map((r) => (
        <span key={r}>
          {r}
          <i aria-hidden="true" />
        </span>
      ))}
    </span>
  )

  return (
    <section className="matrix" ref={stage}>
      <header className="cx-top">
        <a href="/concepts/matrix" className="mx-mark">
          Lauren Hsueh
        </a>
        <nav className="cx-nav">
          <a href="/work">Work</a>
          <a href="/garden">Garden</a>
          <a href="/about">About</a>
        </nav>
      </header>
      <Canvas
        camera={CAMERA}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: false }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <Suspense fallback={null}>
          <Flyer drive={drive} theme={theme} reduced={reduced} smokeAmount={0.06} haloGain={0.9} flapRate={0.32} />
        </Suspense>
        <DotMatrix theme={theme} reduced={reduced} pointer={pointer} clock={clock} />
      </Canvas>
      <div className="mx-marquee" aria-label={roles.join(', ')}>
        <div className="mx-track" aria-hidden="true">
          {line}
          {line}
        </div>
      </div>
      <a className="mx-down" href="/work" aria-label="See the work">
        <svg viewBox="0 0 24 12" width="24" height="12" aria-hidden="true">
          <path d="M1 1 L12 11 L23 1" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </a>
    </section>
  )
}
