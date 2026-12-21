import { PROJECTS } from '../content/projects'
import HuddleArt from '../art/HuddleArt'
import QwestyArt from '../art/QwestyArt'
import ElephantArt from '../art/ElephantArt'
import LampArt from '../art/LampArt'
import HoverVideoArt from '../art/HoverVideoArt'

// animated card art by project `art` key (content/projects.js)
const ART = { huddle: HuddleArt, qwesty: QwestyArt, elephant: ElephantArt, lamp: LampArt }

// laptops show three columns of two: projects 1 and 4, 2 and 5, 3 and 6
const COLS = [0, 1, 2].map((c) => PROJECTS.filter((_, i) => i % 3 === c))

function Media({ p }) {
  const Art = ART[p.art]
  if (Art) return <Art />
  if (p.image && p.video) return <HoverVideoArt still={p.image} video={p.video} pan={p.pan} />
  if (p.image) return <img src={p.image} alt="" loading="lazy" />
  if (p.ph) return <div className="wk-ph" style={{ '--a': p.ph[0], '--b': p.ph[1] }} aria-hidden="true" />
  return <div className="media-ph" aria-hidden="true" />
}

function Card({ p }) {
  const Tag = p.href ? 'a' : 'div'
  return (
    <div
      className="wk-item"
      role="listitem"
      style={{ '--ratio': p.ratio, '--focus': p.focus, '--order': PROJECTS.indexOf(p) }}
    >
      <Tag className="wk-link" {...(p.href ? { href: p.href } : {})}>
        <div className="wk-media">
          <Media p={p} />
        </div>
        <div className="wk-text">
          <h3 className="wk-title">
            {p.title} <span className="wk-short">— {p.short}</span>
          </h3>
          <p className="wk-date">{p.year}</p>
        </div>
      </Tag>
    </div>
  )
}

/**
 * Work: Lauren's featured projects in a staggered grid, three columns on laptops (square cards, two
 * across on tablets and one on phones). Order and shapes: content/projects.js. Each card: the art, then
 * one line under it, "name — what it is" on the left and the year on the right. Cards without a case
 * study yet aren't links.
 */
export default function WorkGrid() {
  return (
    <section id="work" className="wk" aria-labelledby="wk-title" tabIndex={-1}>
      <h2 id="wk-title" className="wk-label">
        Work
      </h2>

      <div className="wk-grid" role="list">
        {COLS.map((col) => (
          <div key={col[0].id} className="wk-col" role="presentation">
            {col.map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
