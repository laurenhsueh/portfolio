import { useEffect, useRef } from 'react'
import { useReducedMotion } from './hooks/useReducedMotion'

/**
 * The site's one cursor: the real pointer is hidden and a small white dot trails it. Over anything you
 * can click (or grab, `data-grab`) it opens into a white ring. Only the garden's open sky has a word
 * (`data-cursor="Drag"`): there it's a filled white circle. Mouse/trackpad only.
 *
 * The real pointer comes back in text fields (they keep the caret) and the tuning panel.
 */
const LINK = 'a, button, [role="button"], label, summary, .work-card, [data-grab]'
const OWN = '[class*="leva-c-"], input, textarea, select, [contenteditable="true"]'

export default function SiteCursor() {
  const ref = useRef(null)
  const label = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const root = document.documentElement

    const raw = { x: -1e4, y: -1e4, inside: false, link: false, own: false, word: '' }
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
        word: t.closest?.('[data-cursor]')?.dataset.cursor ?? '',
      })
      // entering: start where the real pointer is, so it doesn't sweep in from a corner
      // the real pointer is only hidden once this one is there to replace it
      root.classList.add('has-site-cursor')
      if (first) Object.assign(p, { x: raw.x, y: raw.y })
    }
    // over the live app in a garden project, which has the pointer to itself (garden/Inside.jsx)
    const inApp = ({ detail }) => {
      root.classList.add('has-site-cursor')
      Object.assign(raw, detail, { inside: true, own: false, word: '' })
    }
    window.addEventListener('site-cursor', inApp)
    const leave = () => (raw.inside = false)
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)

    let id,
      last = performance.now()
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
        const dragging = raw.word && document.querySelector('.is-dragging')
        const word = raw.link && !dragging ? '' : raw.word
        c.classList.toggle('is-link', raw.link && !word)
        c.classList.toggle('is-word', !!word)
        if (word && label.current.textContent !== word) label.current.textContent = word
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('site-cursor', inApp)
      document.removeEventListener('pointerleave', leave)
      root.classList.remove('has-site-cursor')
    }
  }, [reduced])

  return (
    <div className="site-cursor" ref={ref} aria-hidden="true">
      <span />
      <b ref={label} />
    </div>
  )
}
