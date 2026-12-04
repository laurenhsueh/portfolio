import { useEffect, useRef, useState } from 'react'
import { PROJECTS } from '../content/projects'
import { ButterflyIcon } from '../NeonIcons'
import { guide } from '../butterflies/guide'
import { invalidateLayout } from '../butterflies/layout'
import MaskedTitle from '../motion/MaskedTitle'
import HuddleArt from '../art/HuddleArt'
import QwestyArt from '../art/QwestyArt'
import ElephantArt from '../art/ElephantArt'

// animated card art by project `art` key (content/projects.js)
const ART = { huddle: HuddleArt, qwesty: QwestyArt, elephant: ElephantArt }
function CardArt({ name }) {
  const Art = ART[name]
  return <Art />
}

const ONE_COLUMN = '(max-width: 899px)' // keep in sync with styles/responsive.css

/** 2 columns on desktop, 1 on small screens. */
function useColumns() {
  const [cols, setCols] = useState(() => (matchMedia(ONE_COLUMN).matches ? 1 : 2))
  useEffect(() => {
    const mq = matchMedia(ONE_COLUMN)
    const on = () => setCols(mq.matches ? 1 : 2)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return cols
}

/**
 * Featured work: a grid of cards (2 × 2 on desktop, one column on small screens), image on top,
 * three short lines below. The scroll butterfly (butterflies/GuideButterfly.jsx) lands on one card
 * per row, alternating sides as you go down: row 1 its right card (top-right corner), row 2 its
 * left card (top-left corner), and so on. Those cards carry `data-perch` (their row) and
 * `data-perch-side`. A rail of dots, one per row, sticks to the right edge; the row in view gets
 * the butterfly icon, and clicking a dot jumps to that row.
 */
export default function WorkSection() {
  const cols = useColumns()
  const rows = Math.ceil(PROJECTS.length / cols)
  // the card the butterfly lands on in row r: alternate the first and last card of each row
  const perchOf = (r) => {
    const first = r * cols
    const last = Math.min(first + cols, PROJECTS.length) - 1
    return r % 2 === 0 ? last : first
  }
  const [active, setActive] = useState(0)
  const cardRefs = useRef([])

  // the perches moved: let the butterfly re-measure
  useEffect(() => {
    invalidateLayout()
  }, [cols])

  // the row in view = the one whose perch card's centre is nearest the screen's middle
  useEffect(() => {
    let raf = 0
    const measure = () => {
      raf = 0
      const line = window.innerHeight * 0.5
      let best = 0
      let bestD = Infinity
      for (let r = 0; r < rows; r++) {
        const el = cardRefs.current[perchOf(r)]
        if (!el) continue
        const b = el.getBoundingClientRect()
        const d = Math.abs(b.top + b.height / 2 - line)
        if (d < bestD) {
          bestD = d
          best = r
        }
      }
      guide.active = best
      setActive(best)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
    // perchOf only depends on cols
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cols, rows])

  const goTo = (r) => {
    const el = cardRefs.current[perchOf(r)]
    if (!el) return
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' })
  }

  const rowLabel = (r) =>
    PROJECTS.slice(r * cols, r * cols + cols)
      .map((p) => p.title)
      .join(' and ')

  return (
    <section id="work" className="work" aria-labelledby="work-title" tabIndex={-1}>
      <header className="section-head">
        <h2 id="work-title" className="section-title">
          <MaskedTitle text="Work" />
        </h2>
      </header>
      <div className="work-body">
        <ol className="work-grid">
          {PROJECTS.map((p, i) => {
            const r = Math.floor(i / cols)
            const isPerch = perchOf(r) === i
            return (
              <li
                key={p.id}
                className="work-card"
                data-reveal="fade"
                {...(isPerch ? { 'data-perch': r, 'data-perch-side': r % 2 === 0 ? 'right' : 'left' } : {})}
                ref={(el) => {
                  cardRefs.current[i] = el
                }}
              >
                <div className="work-card-media">
                  {ART[p.art] ? (
                    <CardArt name={p.art} />
                  ) : p.image ? (
                    <img src={p.image} alt="" loading="lazy" />
                  ) : (
                    <div className="media-ph" aria-hidden="true" />
                  )}
                </div>
                <div className="work-card-text">
                  <h3 className="work-card-title">{p.href ? <a href={p.href}>{p.title}</a> : p.title}</h3>
                  <p className="work-card-meta">
                    {p.dates}
                    <span className="work-card-sep" aria-hidden="true">
                      |
                    </span>
                    <span className="sr-only">, </span>
                    {p.role}
                  </p>
                  <p className="work-card-line">{p.line}</p>
                </div>
              </li>
            )
          })}
        </ol>
        <div className="work-rail">
          <nav className="work-dots" aria-label="Projects">
            {Array.from({ length: rows }, (_, r) => (
              <button
                key={r}
                type="button"
                className={`work-dot${r === active ? ' is-active' : ''}`}
                aria-label={`Go to ${rowLabel(r)}`}
                aria-current={r === active ? 'true' : undefined}
                onClick={() => goTo(r)}
              >
                {r === active ? <ButterflyIcon size={26} /> : <span className="work-dot-pip" />}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </section>
  )
}
