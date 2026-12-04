import { PROJECTS } from '../content/projects'
import HuddleArt from '../art/HuddleArt'
import QwestyArt from '../art/QwestyArt'
import ElephantArt from '../art/ElephantArt'

// animated card art by project `art` key (content/projects.js)
const ART = { huddle: HuddleArt, qwesty: QwestyArt, elephant: ElephantArt }

function Media({ p }) {
  const Art = ART[p.art]
  if (Art) return <Art />
  if (p.image) return <img src={p.image} alt="" loading="lazy" />
  if (p.ph) return <div className="wk-ph" style={{ '--a': p.ph[0], '--b': p.ph[1] }} aria-hidden="true" />
  return <div className="media-ph" aria-hidden="true" />
}

/**
 * Work: Lauren's top four, as big cards in a 2 × 2 grid (one column on phones). Each card: the art,
 * then the title, role · dates, and one line on what it is, so a reviewer gets the story without
 * clicking. Cards without a case study yet say so.
 */
export default function WorkGrid() {
  return (
    <section id="work" className="wk" aria-labelledby="wk-title" tabIndex={-1}>
      <h2 id="wk-title" className="wk-label">
        Work
      </h2>

      <ul className="wk-grid">
        {PROJECTS.map((p) => {
          const Tag = p.href ? 'a' : 'div'
          return (
            <li key={p.id} className="wk-item">
              <Tag className="wk-link" {...(p.href ? { href: p.href } : {})}>
                <div className="wk-media">
                  <Media p={p} />
                </div>
                <div className="wk-text">
                  <h3 className="wk-title">
                    {p.title}
                    {!p.href && <span className="wk-soon">Case study soon</span>}
                  </h3>
                  <p className="wk-meta">
                    {p.role} · {p.dates}
                  </p>
                  <p className="wk-line">{p.line}</p>
                </div>
              </Tag>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
