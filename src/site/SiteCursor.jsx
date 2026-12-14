import { useEffect, useRef } from 'react'
import { useReducedMotion } from './hooks/useReducedMotion'

/**
 * The hero's "heavy" circle cursor, everywhere on the site: the real pointer is hidden and a small
 * ink dot trails it; over anything clickable it opens into a thin accent ring. Same look and lag
 * as BloomConcept's .bl-cursor (cursorLag 0.5). Mouse/trackpad only.
 *
 * It steps aside where a page draws its own: the Bloom hero (its own dot, in the poster's colours),
 * the Garden swirl (the pink DRAG disc), the tuning panel, and text fields (they keep the caret).
 */
const LINK = 'a, button, [role="button"], label, summary, .work-card, .wk-link, .orbit-window .win-bar'
const OWN = '.bloom, .swirl-stage, [class*="leva-c-"], input, textarea, select, [contenteditable="true"]'

export default function SiteCursor() {
  const ref = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const root = document.documentElement
    root.classList.add('has-site-cursor')

    const raw = { x: -1e4, y: -1e4, inside: false, link: false, own: false }
    const p = { x: -1e4, y: -1e4 }
    const move = (e) => {
      const t = e.target
      const first = !raw.inside
      Object.assign(raw, {
        x: e.clientX,
        y: e.clientY,
        inside: true,
        link: !!t.closest?.(LINK),
        own: !!t.closest?.(OWN),
      })
      // entering: start where the real pointer is, so it doesn't sweep in from a corner
      if (first) Object.assign(p, { x: raw.x, y: raw.y })
    }
    const leave = () => (raw.inside = false)
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)

    let id, last = performance.now()
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const rate = reduced ? 1 : 1 - Math.exp(-dt * 22) // about 0.1 s to catch up, like the hero
      p.x += (raw.x - p.x) * rate
      p.y += (raw.y - p.y) * rate
      const c = ref.current
      if (c) {
        c.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
        c.classList.toggle('is-on', raw.inside && !raw.own)
        c.classList.toggle('is-link', raw.link)
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
      root.classList.remove('has-site-cursor')
    }
  }, [reduced])

  return (
    <div className="site-cursor" ref={ref} aria-hidden="true">
      <span />
    </div>
  )
}
