import { useEffect, useState } from 'react'
import { PROJECTS, PLACEHOLDERS, FILTERS } from '../content/projects'
import HuddleArt from '../art/HuddleArt'
import QwestyArt from '../art/QwestyArt'
import ElephantArt from '../art/ElephantArt'

// each tile shape's height as a share of its width (matches home-bloom.css)
const SHAPE_H = { tall: 1.25, square: 1, wide: 0.75 }

// animated card art by project `art` key (content/projects.js)
const ART = { huddle: HuddleArt, qwesty: QwestyArt, elephant: ElephantArt }

function Media({ p }) {
  const Art = ART[p.art]
  if (Art) return <Art />
  if (p.image) return <img src={p.image} alt="" loading="lazy" />
  if (p.ph) return <div className="wk-ph" style={{ '--a': p.ph[0], '--b': p.ph[1] }} aria-hidden="true" />
  return <div className="media-ph" aria-hidden="true" />
}

/** 3 columns on desktop, 2 on tablets and phones. */
function useColumnCount() {
  const q = '(max-width: 900px)'
  const [n, setN] = useState(() => (matchMedia(q).matches ? 2 : 3))
  useEffect(() => {
    const mq = matchMedia(q)
    const on = () => setN(mq.matches ? 2 : 3)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return n
}

/**
 * Work, Pinterest-style: a heading and a row of filters, then a masonry of mixed-height tiles
 * (each project's `shape`: tall, square or wide), dealt left to right into columns so the order
 * still reads across. Under each tile: the title and a small line of its tags.
 * Filters come from each project's `tags`.
 */
export default function WorkGrid() {
  // chips: one at a time ("All" shows everything)
  const [filter, setFilter] = useState('All')
  const cols = useColumnCount()
  const all = [...PROJECTS, ...PLACEHOLDERS]
  const shown = filter === 'All' ? all : all.filter((p) => p.tags?.includes(filter))
  // like Pinterest: each tile goes in whichever column is shortest so far (by its shape's height;
  // ties go left), so the columns stay even and the order still reads roughly left to right
  const columns = Array.from({ length: cols }, () => [])
  const heights = Array(cols).fill(0)
  for (const p of shown) {
    const c = heights.indexOf(Math.min(...heights))
    columns[c].push(p)
    heights[c] += (SHAPE_H[p.shape] ?? SHAPE_H.wide) + 0.12 // + the caption under it
  }

  return (
    <section id="work" className="wk" aria-labelledby="wk-title" tabIndex={-1}>
      <div className="wk-head">
        <h2 id="wk-title" className="wk-label">
          Work
        </h2>
        <ul className="wk-filters" aria-label="Filter projects">
          {['All', ...FILTERS].map((f) => {
            const on = filter === f
            return (
              <li key={f}>
                <button
                  type="button"
                  className="wk-chip"
                  aria-pressed={on}
                  onClick={() => setFilter(f)}
                >
                  <span className="wk-chip-check" aria-hidden="true">
                    <svg viewBox="0 0 12 12" width="12" height="12">
                      <path d="M2.2 6.4 4.8 9 9.8 3.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {f}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="wk-grid" aria-live="polite">
        {columns.map((list, c) => (
          <ul key={c} className="wk-col">
            {list.map((p) => {
              const Tag = p.href ? 'a' : 'div'
              return (
                <li key={p.id} className="wk-item" data-shape={p.shape ?? 'wide'}>
                  <Tag className="wk-link" {...(p.href ? { href: p.href } : {})}>
                    <div className="wk-media">
                      <Media p={p} />
                    </div>
                    <h3 className="wk-title">
                      {p.title}
                      {!p.href && <span className="wk-soon">soon</span>}
                    </h3>
                    <p className="wk-kind">{(p.tags ?? []).join(' · ')}</p>
                  </Tag>
                </li>
              )
            })}
          </ul>
        ))}
      </div>
    </section>
  )
}
